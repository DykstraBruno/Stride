import { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

/** Bloqueia rotas privadas: redireciona para /login se não houver sessão. */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { session, loading, localMode } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" />
      </div>
    )
  }

  if (!session && !localMode) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <>{children}</>
}
