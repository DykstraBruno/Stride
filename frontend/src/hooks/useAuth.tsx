import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from 'react'
import type { Session, User } from '@supabase/auth-js'
import { getAuth, isLocalMode } from '../lib/supabase'
import { OAuthProvider } from '../types/auth'

interface AuthContextValue {
  session: Session | null
  user: User | null
  /** true até a sessão inicial ser resolvida (evita flash de tela de login). */
  loading: boolean
  /** true quando o Supabase não está configurado: app roda sem login. */
  localMode: boolean
  signInWithProvider: (provider: OAuthProvider) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

/** Para onde o usuário volta após autenticar no provedor. */
const redirectTo = `${window.location.origin}/auth/callback`

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(!isLocalMode)

  useEffect(() => {
    if (isLocalMode) return
    let cancelled = false
    let unsubscribe: (() => void) | undefined

    // O cliente de auth é carregado sob demanda (chunk separado)
    getAuth().then((auth) => {
      if (!auth || cancelled) return

      // Sessão já existente (refresh da página / retorno do OAuth)
      auth.getSession().then(({ data }) => {
        if (cancelled) return
        setSession(data.session)
        setLoading(false)
      })

      // Mantém o estado em sincronia (login, logout, refresh de token)
      const { data: sub } = auth.onAuthStateChange((_event, newSession) => {
        setSession(newSession)
        setLoading(false)
      })
      unsubscribe = () => sub.subscription.unsubscribe()
    })

    return () => {
      cancelled = true
      unsubscribe?.()
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      localMode: isLocalMode,
      signInWithProvider: async (provider) => {
        const auth = await getAuth()
        if (!auth) throw new Error('Login indisponível: Supabase não configurado')
        const { error } = await auth.signInWithOAuth({
          provider,
          options: { redirectTo },
        })
        if (error) throw error
      },
      signOut: async () => {
        const auth = await getAuth()
        if (!auth) return
        const { error } = await auth.signOut()
        if (error) throw error
      },
    }),
    [session, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>')
  return ctx
}
