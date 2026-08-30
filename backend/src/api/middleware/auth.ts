import { Request, Response, NextFunction } from 'express'
import { createClient, SupabaseClient } from '@supabase/supabase-js'

/** Usuário autenticado anexado em req.user pelo requireAuth. */
export interface AuthUser {
  /** null = modo local (sem Supabase): acessa só registros sem dono. */
  id: string | null
  email: string | null
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser
    }
  }
}

let client: SupabaseClient | null = null

function getClient(): SupabaseClient | null {
  if (client) return client
  const url = process.env.SUPABASE_URL
  const anonKey = process.env.SUPABASE_ANON_KEY
  if (!url || !anonKey) return null
  client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } })
  return client
}

let warnedLocalMode = false

/**
 * Exige um JWT válido do Supabase no header `Authorization: Bearer <token>`.
 *
 * Sem SUPABASE_URL/SUPABASE_ANON_KEY:
 * - fora de produção → modo local, sem login; acessa só registros sem dono
 *   (userId null), nunca dados de contas Supabase;
 * - com NODE_ENV=production → fail-closed, 503.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const supabase = getClient()
  if (!supabase) {
    if (process.env.NODE_ENV === 'production') {
      return res.status(503).json({ error: 'Autenticação indisponível: SUPABASE_URL/SUPABASE_ANON_KEY não configurados' })
    }
    if (!warnedLocalMode) {
      warnedLocalMode = true
      console.warn('[auth] Supabase não configurado: modo local sem login (apenas fora de produção).')
    }
    req.user = { id: null, email: null }
    return next()
  }

  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token de autenticação ausente' })
  }
  const token = header.slice('Bearer '.length).trim()

  const { data, error } = await supabase.auth.getUser(token)
  if (error || !data.user) {
    return res.status(401).json({ error: 'Token inválido ou expirado' })
  }

  req.user = { id: data.user.id, email: data.user.email ?? null }
  next()
}
