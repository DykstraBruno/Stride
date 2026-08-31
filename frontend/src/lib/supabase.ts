import type { GoTrueClient } from '@supabase/auth-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/**
 * true quando VITE_SUPABASE_URL/VITE_SUPABASE_ANON_KEY não estão definidas:
 * o app roda em modo local, sem login (o backend aceita isso apenas fora de
 * produção).
 */
export const isLocalMode = !(supabaseUrl && supabaseAnonKey)

let authPromise: Promise<GoTrueClient | null> | null = null

/**
 * Cliente de autenticação do Supabase (ou null no modo local).
 *
 * Performance:
 * - usa só @supabase/auth-js em vez do @supabase/supabase-js completo — o
 *   frontend não usa banco, storage, realtime nem functions do Supabase;
 * - é carregado sob demanda (import dinâmico), fora do bundle principal,
 *   para não atrasar a primeira renderização.
 *
 * URL, headers e storageKey são os mesmos que o createClient usaria, então
 * sessões já salvas no navegador continuam válidas.
 */
export function getAuth(): Promise<GoTrueClient | null> {
  if (isLocalMode) return Promise.resolve(null)
  authPromise ??= import('@supabase/auth-js').then(({ AuthClient }) => {
    const baseUrl = new URL(supabaseUrl.endsWith('/') ? supabaseUrl : `${supabaseUrl}/`)
    return new AuthClient({
      url: new URL('auth/v1', baseUrl).href,
      headers: { Authorization: `Bearer ${supabaseAnonKey}`, apikey: supabaseAnonKey },
      storageKey: `sb-${baseUrl.hostname.split('.')[0]}-auth-token`,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
    })
  })
  return authPromise
}
