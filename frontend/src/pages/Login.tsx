import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Zap } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { OAuthProvider } from '../types/auth'

interface ProviderButton {
  id: OAuthProvider
  label: string
  icon: JSX.Element
}

const GoogleIcon = (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z" />
    <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z" />
    <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33Z" />
    <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z" />
  </svg>
)

const AppleIcon = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M16.36 12.71c.02 2.34 2.05 3.12 2.08 3.13-.02.06-.33 1.12-1.08 2.22-.65.95-1.32 1.9-2.38 1.92-1.04.02-1.38-.62-2.57-.62-1.19 0-1.56.6-2.55.64-1.02.04-1.8-1.03-2.46-1.98-1.34-1.95-2.37-5.5-.99-7.9.68-1.19 1.9-1.94 3.23-1.96 1-.02 1.95.68 2.57.68.61 0 1.77-.84 2.98-.72.51.02 1.94.2 2.86 1.55-.07.05-1.71 1-1.69 2.99M14.44 5.5c.55-.67.92-1.6.82-2.53-.79.03-1.75.53-2.32 1.2-.51.59-.96 1.54-.84 2.45.88.07 1.79-.45 2.34-1.12" />
  </svg>
)

const GithubIcon = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2c-3.34.72-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.5 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.34-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.3-1.55 3.3-1.23 3.3-1.23.66 1.66.25 2.88.12 3.18.77.84 1.23 1.91 1.23 3.22 0 4.61-2.8 5.62-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.83.58A12 12 0 0 0 12 .5Z" />
  </svg>
)

const PROVIDERS: ProviderButton[] = [
  { id: 'google', label: 'Continuar com Google', icon: GoogleIcon },
  { id: 'apple', label: 'Continuar com Apple', icon: AppleIcon },
  { id: 'github', label: 'Continuar com GitHub', icon: GithubIcon },
]

export function Login() {
  const { session, loading, localMode, signInWithProvider } = useAuth()
  const [pending, setPending] = useState<OAuthProvider | null>(null)
  const [error, setError] = useState('')

  // Já autenticado -> manda pra dashboard
  if (localMode || (!loading && session)) return <Navigate to="/" replace />

  const handleSignIn = async (provider: OAuthProvider) => {
    setError('')
    setPending(provider)
    try {
      await signInWithProvider(provider)
      // Redireciona para o provedor; nada além disso roda nesta página.
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao iniciar login')
      setPending(null)
    }
  }

  return (
    <div className="flex min-h-full items-center justify-center px-4 py-10"
         style={{ backgroundColor: 'var(--c-bg, var(--c-sidebar))' }}>
      <div className="w-full max-w-sm rounded-2xl shadow-xl px-6 py-8"
           style={{ backgroundColor: 'var(--c-card)', border: '1px solid var(--c-border)' }}>

        {/* Logo */}
        <div className="flex flex-col items-center text-center mb-7">
          <div className="w-11 h-11 rounded-xl bg-primary-500 flex items-center justify-center mb-3">
            <Zap size={20} className="text-white" strokeWidth={2.5} />
          </div>
          <h1 className="text-lg font-bold" style={{ color: 'var(--c-text)' }}>
            Entrar no Stride
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--c-muted)' }}>
            Use uma conta social para continuar
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2 text-sm text-rose-600 dark:text-rose-400
                          bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800/40
                          px-3.5 py-2.5 rounded-xl mb-4">
            <span>⚠</span> {error}
          </div>
        )}

        {/* Botões de provedores */}
        <div className="space-y-2.5">
          {PROVIDERS.map(({ id, label, icon }) => (
            <button
              key={id}
              onClick={() => handleSignIn(id)}
              disabled={pending !== null}
              className="w-full flex items-center justify-center gap-2.5 h-11 rounded-xl
                         text-sm font-medium transition-all duration-150 active:scale-[0.99]
                         disabled:opacity-60 disabled:cursor-not-allowed"
              style={{
                backgroundColor: 'var(--c-hover)',
                color: 'var(--c-text)',
                border: '1px solid var(--c-border)',
              }}
            >
              {pending === id ? (
                <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
              ) : (
                icon
              )}
              {label}
            </button>
          ))}
        </div>

        <p className="text-[11px] text-center mt-6 leading-relaxed" style={{ color: 'var(--c-muted)' }}>
          Ao continuar, você concorda com os Termos de Uso e a Política de Privacidade.
        </p>
      </div>
    </div>
  )
}
