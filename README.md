# Stride

Gerenciador de agenda pessoal com visualizações diária, semanal e mensal, suporte a tarefas recorrentes e assistente de IA integrado.

![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178c6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)
![Tests](https://img.shields.io/badge/testes-52%20passing-brightgreen)
![Coverage](https://img.shields.io/badge/coverage%20(domain%2Fuse--cases)-97%25-brightgreen)

> **Desafio de performance:** o diagnóstico com Lighthouse, as otimizações e o comparativo antes × depois estão na seção [Performance — análise e otimização](#performance--análise-e-otimização).

---

## Screenshots

> Visão diária com gráfico de distribuição de horas por categoria

![Daily View](docs/screenshots/daily.png)

> Visão mensal com dots de prioridade por dia

![Monthly View](docs/screenshots/monthly.png)

> Assistente de IA com streaming de resposta

![AI Assistant](docs/screenshots/ai.png)

---

## Performance — análise e otimização

O frontend passou por uma rodada de diagnóstico e otimização com o **Lighthouse 12.8.2** (perfil mobile padrão: CPU 4× mais lenta e rede 4G simulada). Os relatórios completos estão em [docs/performance/](docs/performance/).

### Metodologia

- **Build de produção** servido com `vite preview`, com o backend rodando para as chamadas à API.
- **Dois cenários**:
  - **Produção**: Supabase configurado, página `/login`, que é a primeira tela de um visitante.
  - **Modo local**: sem Supabase, dashboard `/`.
- **3 execuções por cenário**; a tabela usa a mediana. Guardei o relatório da execução mediana em HTML, JSON, PDF e print.
- Tudo é reproduzível com um comando (backend rodando em `:3001`):

  ```bash
  node scripts/perf/lighthouse.mjs antes    # ou: depois
  ```

### Como os gargalos foram identificados

1. **Relatório inicial do Lighthouse.** Rodei o script no código original e li, no relatório HTML, as seções *Insights* e *Diagnostics*. Cada uma lista o recurso responsável e a economia estimada.
2. **Cadeia de requisições.** O audit *Render blocking requests* mostrou que o primeiro desenho da página esperava dois CSS. Um deles vinha de outro domínio: `fonts.googleapis.com` (962 ms no `/login`, 947 ms no dashboard). Esse CSS ainda dispara o download do `.woff2` em `fonts.gstatic.com`, ou seja, HTML → CSS → CSS externo → fonte, tudo antes do FCP.
3. **JavaScript sem uso.** O audit *Reduce unused JavaScript* apontou o único bundle (`index-*.js`, 151 KB gzip) com **102 KiB nunca executados** no `/login`. Na saída do `vite build`, esse bundle tinha 541 KB. Ao conferir os imports, vi que vinha quase todo do `@supabase/supabase-js` completo (banco, storage, realtime, functions), embora o frontend só use a autenticação.
4. **Trabalho na thread principal.** O audit *Minimize main-thread work* marcou 2,9 s no dashboard (estilo/layout 0,96 s, avaliação de script 0,56 s). Todas as telas e o assistente de IA eram avaliados na abertura, mesmo sem serem visitados.
5. **Requisições e SEO.** Na aba de rede, `/stride-icon.svg` e `/robots.txt` voltavam como `index.html` (fallback da SPA). O Lighthouse leu esse HTML como um `robots.txt` com 14 erros, e o SEO ficou em 82 também pela falta de `meta description`.
6. **Código morto.** Rodei o [knip](https://knip.dev) no frontend para listar exports, arquivos e dependências sem uso, e conferi cada item manualmente antes de remover.

### Gargalos encontrados (relatório inicial)

| # | Gargalo | Evidência no Lighthouse |
|---|---------|-------------------------|
| 1 | Fonte Inter carregada por `@import` do Google Fonts no CSS. A cadeia HTML → CSS → CSS do Google → `.woff2` de outro domínio bloqueava a renderização | *Render blocking requests*: economia estimada de **1,18 a 1,54 s** |
| 2 | Bundle JS único de **541 KB** (151 KB gzip) com o `@supabase/supabase-js` completo, embora o frontend só use a autenticação | *Reduce unused JavaScript*: **102 KiB** sem uso no `/login` e 44 KiB no dashboard |
| 3 | Todas as telas (semana, mês, desafios, login, assistente de IA) no bundle inicial | *Main-thread work* de 2,9 s no dashboard |
| 4 | `/stride-icon.svg` e `/robots.txt` não existiam, então o servidor devolvia o `index.html` no lugar (requisição desperdiçada) | *robots.txt is not valid* (14 erros) |
| 5 | HTML sem minificação e sem `meta description` | SEO 82 |
| 6 | Botões só com ícone, sem nome acessível | *Buttons do not have an accessible name* |

### Melhorias aplicadas

| Técnica | O que foi feito | Onde |
|---------|-----------------|------|
| **Fonte self-hosted + preload** | `@import` do Google Fonts trocado por `@font-face` local (Inter variável, só o subset *latin*, que cobre o português, 48 KB). O build injeta `<link rel="preload">` da fonte no HTML | [index.css](frontend/src/index.css), [vite.config.ts](frontend/vite.config.ts) |
| **Biblioteca mais enxuta** | `@supabase/supabase-js` (cliente completo) trocado por `@supabase/auth-js` (só autenticação), com a mesma URL, headers e `storageKey`, para manter as sessões existentes | [lib/supabase.ts](frontend/src/lib/supabase.ts) |
| **Carregamento sob demanda** | Cliente de auth carregado por `import()` dinâmico, fora do caminho crítico | [lib/supabase.ts](frontend/src/lib/supabase.ts), [useAuth.tsx](frontend/src/hooks/useAuth.tsx) |
| **Code splitting** | `React.lazy` + `Suspense` para Semana, Mês, Desafios, Login, Callback e Assistente de IA. Só a tela "Hoje" fica no bundle inicial. `manualChunks` separa React e React Query (cache melhor entre deploys) | [App.tsx](frontend/src/App.tsx), [vite.config.ts](frontend/vite.config.ts) |
| **Minificação** | JS e CSS já eram minificados pelo Vite (esbuild). Um plugin novo minifica o `index.html` com `html-minifier-terser` | [vite.config.ts](frontend/vite.config.ts) |
| **Código morto** | Removidos, após análise com [knip](https://knip.dev): constantes sem uso (`PRIORITY_COLOR`, `STATUS_LABEL`, `PERIOD_LABEL`), o hook `useTask`, o tipo `Profile`, um `PRIORITY_LABEL` duplicado e a dependência `@testing-library/user-event`. Exports usados só no próprio arquivo viraram privados | `frontend/src/types`, `hooks`, `lib` |
| **Imagens** | O app não tem imagens raster próprias. A única `<img>` (avatar do usuário) ganhou `loading="lazy"`, `decoding="async"` e `width`/`height` explícitos. O favicon virou um SVG de 253 bytes, e os prints deste relatório estão em **WebP** | [App.tsx](frontend/src/App.tsx), [public/](frontend/public/) |
| **SEO / acessibilidade** | `meta description`, `theme-color`, `robots.txt` e `aria-label` nos botões só com ícone | [index.html](frontend/index.html), [DailyView.tsx](frontend/src/pages/DailyView.tsx) |

### Do gargalo à solução: como cada melhoria foi feita e verificada

**1. Fonte bloqueando a renderização**
- *Problema:* `@import url('https://fonts.googleapis.com/...')` no topo do `index.css`, pedindo 6 pesos da Inter.
- *Como resolvi:* instalei `@fontsource-variable/inter` e declarei um `@font-face` local com a versão variável (um arquivo cobre os pesos 100–900), só no subset *latin*, com `font-display: swap`. Um plugin no `vite.config.ts` injeta `<link rel="preload" as="font">` no HTML do build, para o navegador baixar a fonte em paralelo com o CSS em vez de descobri-la depois.
- *Como verifiquei:* no relatório final, *Render blocking requests* lista só o CSS do próprio app (171 ms), e nenhuma requisição sai para domínios do Google. O FCP caiu de 2,82 s para 1,74 s no `/login` e de 2,85 s para 1,58 s no dashboard.

**2. JavaScript não usado no bundle inicial**
- *Problema:* `@supabase/supabase-js` importado de forma estática em `lib/supabase.ts`, levando o cliente completo para todas as páginas.
- *Como resolvi:* troquei pelo `@supabase/auth-js` (só o módulo de autenticação), com a mesma URL, headers e `storageKey`, para não derrubar sessões existentes. O cliente passou a ser criado por `import()` dinâmico dentro de `getAuth()`, então vira um chunk separado baixado depois da primeira pintura.
- *Como verifiquei:* o audit *Reduce unused JavaScript* passou a não apontar nada nos dois cenários, e o JS do caminho crítico caiu de 151,1 KB para 89,1 KB gzip.

**3. Todas as telas carregadas na abertura**
- *Problema:* `App.tsx` importava estaticamente Semana, Mês, Desafios, Login, Callback e o Assistente de IA.
- *Como resolvi:* `React.lazy` + `Suspense` nessas telas, com um spinner acessível como fallback. A tela "Hoje", rota inicial, continua estática para não atrasar o LCP. `manualChunks` separa React e React Query em arquivos próprios, que mudam pouco entre deploys e ficam em cache.
- *Como verifiquei:* o *Minimize main-thread work* caiu de 1,9 s para 0,7 s no `/login` e de 2,9 s para 0,6 s no dashboard. O `vite build` gera 6 chunks sob demanda.

**4. Requisições desperdiçadas e SEO**
- *Como resolvi:* criei `public/stride-icon.svg` (253 bytes) e `public/robots.txt`, adicionei `meta description` e `theme-color`, e minifiquei o `index.html` com `html-minifier-terser`.
- *Como verifiquei:* o erro de `robots.txt` sumiu e o SEO foi de 82 para 100 nos dois cenários.

**5. Código morto, imagem e acessibilidade**
- Removi os itens apontados pelo knip, depois de conferir cada um com busca no código e rodar `tsc` e os testes. A `<img>` do avatar ganhou `loading="lazy"`, `decoding="async"` e dimensões fixas (evita *layout shift*). Os botões só com ícone ganharam `aria-label`.
- *Como verifiquei:* o build e os testes continuaram passando, o CLS ficou em 0 e a acessibilidade do dashboard subiu de 86 para 94.

Cada etapa virou um commit separado (`git log --oneline`), e os relatórios "antes" e "depois" foram gerados com o mesmo script, na mesma máquina.

### Comparativo antes × depois

Mediana de 3 execuções, Lighthouse mobile.

**Produção: `/login`**

| Métrica | Antes | Depois | Variação |
|---------|------:|-------:|---------:|
| Performance | 90 | **98** | +8 |
| First Contentful Paint | 2,82 s | **1,74 s** | −38% |
| Largest Contentful Paint | 2,82 s | **2,07 s** | −27% |
| Speed Index | 2,82 s | **1,74 s** | −38% |
| Total Blocking Time | 80 ms | **0 ms** | −80 ms |
| Time to Interactive | 3,04 s | **2,07 s** | −32% |
| Peso total transferido | 205 KiB | **170 KiB** | −17% |
| SEO | 82 | **100** | +18 |

**Modo local: dashboard `/`**

| Métrica | Antes | Depois | Variação |
|---------|------:|-------:|---------:|
| Performance | 91 | **99** | +8 |
| First Contentful Paint | 2,85 s | **1,58 s** | −45% |
| Largest Contentful Paint | 2,85 s | **1,88 s** | −34% |
| Speed Index | 2,85 s | **1,58 s** | −45% |
| Total Blocking Time | 0 ms | 60 ms | +60 ms ¹ |
| Time to Interactive | 2,85 s | **2,00 s** | −30% |
| Peso total transferido | 153 KiB | **145 KiB** | −5% |
| Acessibilidade | 86 | **94** | +8 |
| SEO | 82 | **100** | +18 |

¹ Como o conteúdo agora aparece ~1,3 s antes, a execução do JS passa a cair dentro da janela que o TBT mede (entre FCP e TTI). 60 ms continua bem abaixo do limite "bom" de 200 ms.

**Bundle JavaScript de produção**

| | Antes | Depois |
|---|---:|---:|
| JS no caminho crítico | 541,6 KB (151,1 KB gzip), 1 arquivo | **287,9 KB (89,1 KB gzip)**, 3 arquivos |
| Autenticação | dentro do bundle | chunk assíncrono de 100 KB (23,6 KB gzip) |
| Telas secundárias + IA | dentro do bundle | 6 chunks sob demanda (0,4 a 17 KB cada) |

<table>
  <tr><th>Antes: /login</th><th>Depois: /login</th></tr>
  <tr>
    <td><img src="docs/performance/antes/producao.webp" alt="Lighthouse antes, cenário produção" width="400" loading="lazy"></td>
    <td><img src="docs/performance/depois/producao.webp" alt="Lighthouse depois, cenário produção" width="400" loading="lazy"></td>
  </tr>
  <tr><th>Antes: dashboard</th><th>Depois: dashboard</th></tr>
  <tr>
    <td><img src="docs/performance/antes/local.webp" alt="Lighthouse antes, modo local" width="400" loading="lazy"></td>
    <td><img src="docs/performance/depois/local.webp" alt="Lighthouse depois, modo local" width="400" loading="lazy"></td>
  </tr>
</table>

Relatórios completos: antes ([produção, PDF](docs/performance/antes/producao.pdf) · [local, PDF](docs/performance/antes/local.pdf)) e depois ([produção, PDF](docs/performance/depois/producao.pdf) · [local, PDF](docs/performance/depois/local.pdf)). Os HTML interativos e os JSON ficam nas mesmas pastas.

### O que trouxe mais impacto

1. **Fonte self-hosted com preload (maior ganho).** O Lighthouse estimava de 1,2 a 1,5 s de economia ao eliminar o bloqueio do Google Fonts, e o FCP caiu de ~2,8 s para ~1,6 a 1,7 s. Depois da mudança, o único CSS bloqueante é o próprio bundle de 7 KB gzip.
2. **auth-js + carregamento sob demanda + code splitting.** O JS do caminho crítico caiu 41% em gzip (151 → 89 KB), o aviso de *unused JavaScript* sumiu e o TBT no `/login` foi de 80 ms para 0.
3. **HTML, favicon, robots.txt e meta tags.** Impacto pequeno na nota de performance, mas eliminaram requisições desperdiçadas e levaram o SEO de 82 a 100.

### Limitações e próximos passos

- **Ambiente da medição**: as medições foram feitas em localhost, numa máquina que o próprio Lighthouse sinalizou como mais lenta que o esperado. Os valores absolutos variam entre máquinas; a comparação vale porque antes e depois usam o mesmo ambiente e o mesmo script.
- **Contraste e tamanho de fonte**: as cores `--c-muted` (contraste 3,4:1) e os textos de 11 px seguem abaixo do recomendado. Corrigir exige revisar a paleta do design.
- **react-dom (51 KB gzip)**: é o maior item restante. Trocar por Preact (`preact/compat`) reduziria mais, mas muda o motor de renderização e exigiria testes de regressão.

---

## Funcionalidades

- **Visualizações** — Diária, Semanal e Mensal com navegação entre períodos
- **Tarefas** — Criação com título, descrição, categoria, prioridade, duração (horas + minutos) e horário agendado
- **Tarefas recorrentes** — Selecione os dias da semana; instâncias são geradas automaticamente para os próximos 28 dias
- **Timeline do dia** — Gráfico de rosca SVG mostrando como as horas estão distribuídas por categoria
- **Progresso** — Barra de checklist indicando tarefas concluídas no período
- **Stride AI** — Assistente integrado via Groq que analisa sua agenda, sugere reordenação de tarefas e responde perguntas em chat com streaming
- **Tema claro/escuro**

---

## Requisitos

- [Node.js](https://nodejs.org/) v18 ou superior
- npm v9 ou superior (incluído com o Node)
- Conta no [Groq Console](https://console.groq.com) para obter uma API Key gratuita

---

## Instalação e execução

### 1. Clone o repositório

```bash
git clone https://github.com/seu-usuario/stride.git
cd stride
```

### 2. Instale as dependências

```bash
npm install
```

Isso instala as dependências de todos os workspaces (`backend` e `frontend`) de uma vez.

### 3. Configure as variáveis de ambiente do backend

```bash
cp backend/.env.example backend/.env
```

Edite `backend/.env` e preencha:

```env
DATABASE_URL="file:./prisma/dev.db"
GROQ_API_KEY="gsk_sua_chave_aqui"
GROQ_MODEL="llama-3.1-8b-instant"
PORT=3001
```

> A chave Groq é gratuita em [console.groq.com](https://console.groq.com). O modelo padrão `llama-3.1-8b-instant` é rápido e suficiente para as funcionalidades de IA.

### 4. Crie o banco de dados

```bash
cd backend
npx prisma db push
cd ..
```

Isso cria o arquivo SQLite `backend/prisma/dev.db` com o schema completo.

### 5. Inicie a aplicação

```bash
npm run dev
```

Sobe o backend e o frontend simultaneamente:

| Serviço  | URL                       |
|----------|---------------------------|
| Frontend | http://localhost:5173     |
| Backend  | http://localhost:3001     |
| Health   | http://localhost:3001/health |

---

## Scripts disponíveis

Na raiz do projeto:

| Comando           | Descrição                                      |
|-------------------|------------------------------------------------|
| `npm run dev`     | Inicia backend e frontend em modo desenvolvimento |
| `npm run build`   | Build de produção dos dois workspaces          |
| `npm run test`    | Roda os testes do backend                      |
| `npm run test:all`| Roda os testes de todos os workspaces          |

Dentro de `backend/`:

| Comando                  | Descrição                              |
|--------------------------|----------------------------------------|
| `npm run db:studio`      | Abre o Prisma Studio (GUI do banco)    |
| `npm run db:push --force-reset` | Reseta o banco (apaga todos os dados) |

---

## Deploy

### Frontend — Vercel (recomendado)

1. Importe o repositório no [vercel.com](https://vercel.com)
2. Configure o **Root Directory** como `frontend`
3. Adicione a variável de ambiente:
   ```
   VITE_API_URL=https://sua-api.railway.app
   ```
4. Deploy automático a cada push na `main`

### Backend — Railway

1. Crie um novo projeto no [railway.app](https://railway.app) e conecte o repositório
2. Configure o **Root Directory** como `backend`
3. Adicione as variáveis de ambiente:
   ```
   DATABASE_URL=file:./prisma/dev.db
   GROQ_API_KEY=gsk_...
   GROQ_MODEL=llama-3.1-8b-instant
   PORT=3001
   ```
4. Adicione o comando de start: `npm run db:push && npm start`

> **Nota sobre SQLite em produção:** o SQLite é persistido no disco do container. Para ambientes com redeploys frequentes, considere migrar para PostgreSQL alterando o `provider` no `schema.prisma` e ajustando o `DATABASE_URL`.

---

## Arquitetura

O projeto é um **monorepo npm workspaces** com dois pacotes independentes.

```
stride/
├── backend/          # API REST — Node.js + Express + TypeScript
└── frontend/         # SPA — React + Vite + TypeScript
```

### Backend — Clean Architecture

O backend é organizado em quatro camadas com dependências de dentro para fora:

```
backend/src/
├── domain/
│   ├── entities/       # Task — regras de negócio puras, sem dependências externas
│   └── repositories/   # ITaskRepository — interface (contrato), não implementação
│
├── application/
│   ├── use-cases/      # Um arquivo por caso de uso:
│   │                   #   CreateTask, UpdateTask, DeleteTask, CompleteTask,
│   │                   #   GetTasksByPeriod, GenerateRecurringInstances
│   └── services/       # IAIAssistantService — interface do serviço de IA
│
├── infrastructure/
│   ├── database/       # PrismaTaskRepository — implementa ITaskRepository via SQLite
│   └── ai/             # GroqAIService — implementa IAIAssistantService via API Groq
│
└── api/
    ├── routes/         # tasks.ts, ai.ts — Express Router, sem lógica de negócio
    ├── schemas/        # taskSchemas.ts — validação de entrada com Zod
    └── server.ts       # ponto de entrada; monta Express + injeta dependências
```

**Princípio central:** a camada `domain` não conhece nada além de si mesma. Os casos de uso dependem apenas de interfaces (`ITaskRepository`), nunca de Prisma diretamente — a implementação concreta é injetada no `server.ts`. Isso torna o código testável sem banco de dados real.

**Tarefas recorrentes:** ao criar uma tarefa com `isRecurring: true`, o caso de uso `GenerateRecurringInstances` gera automaticamente instâncias individuais para os próximos 28 dias com base nos dias da semana selecionados. Cada instância é uma tarefa normal (`isRecurring: false`) com `recurringParentId` apontando para o template. Ao editar ou excluir o template, as instâncias pendentes são regeneradas ou removidas em cascata.

**Tratamento de fuso horário:** as consultas por período usam limites UTC calculados no frontend (com `date-fns`), não no servidor. Isso evita que tarefas noturnas (ex: dormir às 22h) apareçam no dia errado por diferença de fuso.

### Frontend — React SPA

```
frontend/src/
├── pages/
│   ├── DailyView.tsx    # Visualização do dia com timeline de horas
│   ├── WeeklyView.tsx   # Visualização semanal com agrupamento por dia ou categoria
│   └── MonthlyView.tsx  # Grade mensal com dots de prioridade por dia
│
├── components/
│   ├── TaskForm.tsx         # Modal de criação/edição (renderizado via React Portal)
│   ├── TaskCard.tsx         # Card de tarefa com ações (completar, iniciar, pular, editar)
│   ├── DayTimeline.tsx      # Gráfico de rosca SVG — distribuição de horas por categoria
│   ├── ChecklistProgress.tsx# Barra de progresso do período
│   └── AIAssistant.tsx      # Painel lateral de chat com a IA (streaming SSE)
│
├── hooks/
│   └── useTasks.ts      # React Query — busca, criação, edição, exclusão de tarefas
│
├── services/
│   └── api.ts           # Wrapper de fetch para a API REST
│
└── types/
    └── task.ts          # Tipos TypeScript compartilhados (Task, enums, payloads)
```

**Gerenciamento de estado:** não há store global (Redux, Zustand etc.). Todo estado de servidor vive no React Query (`useQuery` / `useMutation`). Estado local de UI (modal aberto, dia selecionado) vive em `useState` no componente que o usa.

**Modais:** o `TaskForm` usa `ReactDOM.createPortal` para renderizar no `document.body`, evitando problemas de clipping com contêineres `overflow: hidden`.

### Banco de dados

SQLite gerenciado pelo Prisma. Um único modelo `Task` armazena tanto templates recorrentes quanto instâncias regulares, diferenciados pelo campo `isRecurring` e `recurringParentId`.

```
Task {
  id, title, description
  period          // daily | weekly | monthly
  priority        // low | medium | high | urgent
  category        // work | personal | health | leisure | household | food | hygiene | other
  status          // pending | in_progress | completed | overdue | skipped
  timeLimitMinutes
  scheduledAt     // horário de início (opcional)
  dueDate         // calculado: scheduledAt + timeLimitMinutes
  isRecurring     // true = template; false = instância ou tarefa avulsa
  recurringConfig // JSON: { frequency, daysOfWeek }
  recurringParentId
  tags            // JSON array
}
```

### Stack resumida

| Camada      | Tecnologia                                              |
|-------------|---------------------------------------------------------|
| Frontend    | React 18, TypeScript, Vite, TailwindCSS, React Query, date-fns, React Router 6 |
| Backend     | Node.js, Express, TypeScript, Zod                       |
| Banco       | SQLite via Prisma 5                                     |
| IA          | Groq API — modelo `llama-3.1-8b-instant`               |
| Testes      | Vitest, Testing Library                                 |
| Monorepo    | npm workspaces + concurrently                           |
