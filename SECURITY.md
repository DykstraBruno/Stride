# Segurança & LGPD — Stride

## Implementado

### Integridade do site (backend)
- **Autenticação obrigatória** em `/api/tasks`, `/api/challenges`, `/api/ai`.
  Middleware [auth.ts](backend/src/api/middleware/auth.ts) valida o JWT do
  Supabase (`Authorization: Bearer <token>`). **Fail-closed**: sem provedor
  configurado → 503 (nunca libera anônimo).
- **Helmet** — cabeçalhos de segurança (CSP, HSTS, no-sniff, frameguard).
- **CORS allowlist** via `ALLOWED_ORIGINS` (CSV). Origem fora da lista → 403.
- **Rate limiting** ([rateLimit.ts](backend/src/api/middleware/rateLimit.ts)):
  global 300 req / 15 min por IP; IA 15 req / min (protege custo Groq e DoS).
- **Limite de body** 100 kb (anti-payload-bomba).
- **Error handler** não vaza stack/detalhes ao cliente.
- Frontend anexa o token automaticamente em toda requisição
  ([api.ts](frontend/src/services/api.ts)).

### LGPD
- **Minimização (Art. 6º)**: RLS de `profiles` restrita a `auth.uid() = id`
  (cada usuário lê só o próprio perfil — não vaza email de terceiros).
- **Eliminação / esquecimento (Art. 18, VI)**: RPC `delete_my_account()`
  ([lgpd.sql](supabase/lgpd.sql)) — usuário apaga a própria conta; cascata
  remove `profiles`.
- **Acesso / portabilidade (Art. 18, II)**: RPC `export_my_data()` retorna os
  dados pessoais do titular em JSON.
- `.env` fora do git (confirmado no `.gitignore`); só anon key (pública) no
  frontend; `service_role` nunca exposta.

### Chamar as RPCs no frontend
```ts
await supabase.rpc('delete_my_account')      // exclusão de conta
const { data } = await supabase.rpc('export_my_data') // exportar dados
```

## Configuração necessária
`backend/.env`: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `ALLOWED_ORIGINS` (URL de
produção do frontend). Rodar `supabase/profiles.sql` e `supabase/lgpd.sql`.

## Isolamento por usuário (multi-tenancy) — IMPLEMENTADO
`Task` e `Challenge` têm `userId` (Supabase `auth.users.id`), índice em
`@@index([userId])`. Aplicado:
- `userId` preenchido do JWT (`req.user.id`) em todo create.
- **Todas** as queries de leitura/escrita filtram por `userId` (repos Prisma):
  `findById`, `findAll`, `findByPeriod` usam `where userId`; `delete`,
  `deleteByParentId`, `existsById` escopados. Gate de propriedade =
  `findById(id, userId)` retorna null → 404 se não for dono.
- Coluna nullable no DB: preserva linhas legadas sem dono (ficam invisíveis às
  queries, sem perda de dados).
- **Erasure cross-DB**: `DELETE /api/account/data` apaga tarefas+desafios do
  titular no Neon (`deleteAllByUser`); a conta Supabase via RPC `delete_my_account()`.
