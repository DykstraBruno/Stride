/** Provedores OAuth habilitados no projeto. */
export type OAuthProvider = 'google' | 'apple' | 'github'

/** Linha da tabela pública `profiles` (espelha auth.users). */
export interface Profile {
  id: string
  email: string | null
  full_name: string | null
  avatar_url: string | null
  created_at: string
}
