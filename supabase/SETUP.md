# Configuração do Social Login (Supabase)

## 0. Supabase
- **Project Settings → API**: copie `Project URL` e `anon public key` para `frontend/.env`
  (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
- **SQL Editor**: rode `supabase/profiles.sql`.
- **Authentication → URL Configuration**:
  - **Site URL**: `http://localhost:5173` (dev) / URL de produção.
  - **Redirect URLs**: adicione `http://localhost:5173/auth/callback` e o equivalente em produção.

O **Callback URL** que os 3 provedores exigem é sempre o do Supabase:

```
https://SEU-PROJETO.supabase.co/auth/v1/callback
```

---

## 1. Google — [console.cloud.google.com](https://console.cloud.google.com)
APIs & Services → Credentials → **Create OAuth client ID** → Web application.

| Campo | Valor |
|-------|-------|
| Authorized redirect URI | `https://SEU-PROJETO.supabase.co/auth/v1/callback` |

Copie **Client ID** e **Client Secret** → Supabase → Authentication → Providers → **Google**.
(Configure também a OAuth consent screen.)

---

## 2. GitHub — [github.com/settings/developers](https://github.com/settings/developers)
**New OAuth App**.

| Campo | Valor |
|-------|-------|
| Homepage URL | `http://localhost:5173` (ou produção) |
| Authorization callback URL | `https://SEU-PROJETO.supabase.co/auth/v1/callback` |

Gere um **Client Secret**. Copie **Client ID** + **Secret** → Supabase → Providers → **GitHub**.

---

## 3. Apple — [developer.apple.com](https://developer.apple.com) (conta paga)
1. **Identifiers → App ID**: habilite *Sign in with Apple*.
2. **Identifiers → Services ID** (este é o `Client ID`):
   - Return URL: `https://SEU-PROJETO.supabase.co/auth/v1/callback`
   - Domain: `SEU-PROJETO.supabase.co`
3. **Keys → New Key**: habilite *Sign in with Apple*, baixe o `.p8`. Anote **Key ID** e **Team ID**.
4. Supabase → Providers → **Apple**: informe `Services ID`, `Team ID`, `Key ID` e o conteúdo do `.p8`
   (o Supabase gera o client secret a partir disso).

---

## Resumo — o que colar onde
| Provedor | Cola no console do provedor | Cola no Supabase |
|----------|-----------------------------|------------------|
| Google | Redirect URI do Supabase | Client ID + Secret |
| GitHub | Callback URL do Supabase | Client ID + Secret |
| Apple  | Return URL + Domain do Supabase | Services ID, Team ID, Key ID, `.p8` |
