import { Request, Response, NextFunction } from 'express'
import { createClient, SupabaseClient } from '@supabase/supabase-js'

/** Usuário autenticado anexado em req.user pelo requireAuth. */
export interface AuthUser {
  id: string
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

/**
 * Exige um JWT válido do Supabase no header `Authorization: Bearer <token>`.
 * Fail-closed: se o provedor não estiver configurado, retorna 503 em vez de
 * liberar acesso anônimo.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const supabase = getClient()
  if (!supabase) {
    return res.status(503).json({ error: 'Autenticação indisponível: SUPABASE_URL/SUPABASE_ANON_KEY não configurados' })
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
