import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

/**
 * Destino do `redirectTo` do OAuth. O cliente Supabase troca o code da URL
 * por uma sessão (detectSessionInUrl + PKCE) automaticamente; aqui só
 * aguardamos a sessão resolver e mandamos o usuário para a dashboard.
 */
export function AuthCallback() {
  const { session, loading, localMode } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')

  useEffect(() => {
    if (loading) return
    if (session || localMode) {
      navigate('/', { replace: true })
    } else {
      // Sem sessão após o callback => algo falhou no fluxo
      const params = new URLSearchParams(window.location.search)
      setError(params.get('error_description') ?? 'Não foi possível concluir o login.')
    }
  }, [session, loading, navigate])

  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center">
      {error ? (
        <>
          <p className="text-sm text-rose-500">{error}</p>
          <button onClick={() => navigate('/login', { replace: true })} className="btn-primary text-xs">
            Voltar ao login
          </button>
        </>
      ) : (
        <>
          <div className="w-8 h-8 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" />
          <p className="text-sm" style={{ color: 'var(--c-muted)' }}>Concluindo login…</p>
        </>
      )}
    </div>
  )
}
