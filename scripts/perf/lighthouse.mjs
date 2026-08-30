#!/usr/bin/env node
/**
 * Mede a performance do frontend com Lighthouse (perfil mobile padrão).
 *
 * Uso (na raiz do repo, com o backend rodando em :3001):
 *   node scripts/perf/lighthouse.mjs antes
 *   node scripts/perf/lighthouse.mjs depois
 *
 * Para cada cenário: gera o build de produção, sobe `vite preview` em :4173,
 * roda o Lighthouse RUNS vezes e grava em docs/performance/<rótulo>/:
 *   - <cenário>-<n>.report.html / .report.json  (relatório da execução mediana)
 *   - <cenário>.pdf / <cenário>.webp            (PDF e print desse relatório)
 *   - summary.json / summary.md                 (todas as execuções e medianas)
 *
 * Cenários:
 *   producao  → build com Supabase configurado, página /login (primeira visita)
 *   local     → build sem Supabase (modo local), dashboard /
 *
 * No cenário "producao" a URL do Supabase é fictícia (localhost:54321): só
 * serve para incluir o cliente Supabase no bundle, como no deploy real.
 */
import { spawn, execSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const FRONTEND = join(ROOT, 'frontend')
const LABEL = process.argv[2]
const RUNS = Number(process.env.RUNS ?? 3)
const PORT = 4173
const LIGHTHOUSE = 'lighthouse@12.8.2'

if (!LABEL) {
  console.error('Uso: node scripts/perf/lighthouse.mjs <rotulo>   (ex.: antes | depois)')
  process.exit(1)
}

const OUT = join(ROOT, 'docs', 'performance', LABEL)
rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })

const SCENARIOS = [
  {
    id: 'producao',
    title: 'Produção (Supabase configurado) — /login',
    path: '/login',
    env: {
      VITE_SUPABASE_URL: 'http://localhost:54321',
      VITE_SUPABASE_ANON_KEY: 'placeholder-anon-key-for-build-only',
    },
  },
  {
    id: 'local',
    title: 'Modo local (sem Supabase) — dashboard /',
    path: '/',
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '' },
  },
]

const METRICS = [
  ['first-contentful-paint', 'FCP', 'ms'],
  ['largest-contentful-paint', 'LCP', 'ms'],
  ['total-blocking-time', 'TBT', 'ms'],
  ['cumulative-layout-shift', 'CLS', ''],
  ['speed-index', 'Speed Index', 'ms'],
  ['interactive', 'TTI', 'ms'],
  ['total-byte-weight', 'Peso total', 'bytes'],
]
const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo']

const sh = (cmd, env = {}) =>
  execSync(cmd, { cwd: FRONTEND, stdio: 'inherit', env: { ...process.env, ...env } })

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ]
  return candidates.find((p) => p && existsSync(p))
}

async function waitFor(url, timeoutMs = 30000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {}
    await new Promise((r) => setTimeout(r, 300))
  }
  throw new Error(`Timeout esperando ${url}`)
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.floor(s.length / 2)]
}

const fmt = (v, unit) =>
  unit === 'ms' ? `${(v / 1000).toFixed(2)} s`
  : unit === 'bytes' ? `${(v / 1024).toFixed(0)} KiB`
  : v.toFixed(3)

const chrome = findChrome()
const summary = { label: LABEL, runs: RUNS, date: new Date().toISOString(), scenarios: {} }

for (const sc of SCENARIOS) {
  console.log(`\n=== ${sc.title} ===`)
  sh('npx vite build', sc.env)

  const preview = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
    cwd: FRONTEND, shell: true, stdio: 'ignore',
  })
  try {
    await waitFor(`http://localhost:${PORT}/`)
    const runs = []
    for (let i = 1; i <= RUNS; i++) {
      const base = join(OUT, `${sc.id}-${i}`)
      execSync(
        `npx --yes ${LIGHTHOUSE} http://localhost:${PORT}${sc.path} ` +
          `--quiet --output=json --output=html --output-path="${base}" ` +
          `--chrome-flags="--headless=new --no-first-run"`,
        { cwd: ROOT, stdio: 'inherit', env: { ...process.env, ...(chrome && { CHROME_PATH: chrome }) } },
      )
      const lhr = JSON.parse(readFileSync(`${base}.report.json`, 'utf8'))
      const run = { file: `${sc.id}-${i}.report.html` }
      for (const c of CATEGORIES) run[c] = Math.round(lhr.categories[c].score * 100)
      for (const [id] of METRICS) run[id] = lhr.audits[id].numericValue
      runs.push(run)
      console.log(`  run ${i}: performance ${run.performance}, LCP ${fmt(run['largest-contentful-paint'], 'ms')}`)
    }

    // Execução mediana = a de pontuação de performance mediana
    const medScore = median(runs.map((r) => r.performance))
    const medRun = runs.find((r) => r.performance === medScore)
    const med = { medianRun: medRun.file }
    for (const c of CATEGORIES) med[c] = median(runs.map((r) => r[c]))
    for (const [id] of METRICS) med[id] = median(runs.map((r) => r[id]))
    summary.scenarios[sc.id] = { title: sc.title, path: sc.path, median: med, runs }

    // Guarda só a execução mediana (as demais ficam resumidas em summary.json)
    for (const r of runs) {
      if (r === medRun) continue
      const base = join(OUT, r.file.replace('.report.html', ''))
      rmSync(`${base}.report.html`, { force: true })
      rmSync(`${base}.report.json`, { force: true })
    }

    // PDF e print (WebP) do relatório da execução mediana
    if (chrome) {
      const html = `file:///${join(OUT, medRun.file).replace(/\\/g, '/')}`
      const png = join(OUT, `${sc.id}.png`)
      execSync(
        `"${chrome}" --headless=new --disable-gpu --no-pdf-header-footer ` +
          `--virtual-time-budget=5000 --print-to-pdf="${join(OUT, `${sc.id}.pdf`)}" "${html}"`,
        { stdio: 'ignore' },
      )
      execSync(
        `"${chrome}" --headless=new --disable-gpu --hide-scrollbars --window-size=1280,1700 ` +
          `--virtual-time-budget=5000 --screenshot="${png}" "${html}"`,
        { stdio: 'ignore' },
      )
      try {
        execSync(`ffmpeg -y -loglevel error -i "${png}" -c:v libwebp -quality 82 "${join(OUT, `${sc.id}.webp`)}"`)
        rmSync(png)
        summary.scenarios[sc.id].image = `${sc.id}.webp`
      } catch {
        summary.scenarios[sc.id].image = `${sc.id}.png` // sem ffmpeg: mantém o PNG
      }
    }
  } finally {
    if (process.platform === 'win32') {
      try { execSync(`taskkill /pid ${preview.pid} /T /F`, { stdio: 'ignore' }) } catch {}
    } else {
      preview.kill('SIGTERM')
    }
  }
}

writeFileSync(join(OUT, 'summary.json'), JSON.stringify(summary, null, 2))

let md = `# Lighthouse — ${LABEL}\n\nPerfil mobile padrão do Lighthouse 12.8.2, ${RUNS} execuções por cenário, valores = mediana.\n`
for (const [id, sc] of Object.entries(summary.scenarios)) {
  md += `\n## ${sc.title}\n\n| Métrica | Valor |\n|---|---|\n`
  for (const c of CATEGORIES) md += `| ${c} | ${sc.median[c]} |\n`
  for (const [mid, name, unit] of METRICS) md += `| ${name} | ${fmt(sc.median[mid], unit)} |\n`
  md += `\nExecução mediana: [relatório HTML](${sc.median.medianRun}) · [PDF](${id}.pdf) · [print](${sc.image})\n`
}
writeFileSync(join(OUT, 'summary.md'), md)
console.log(`\nResultados em ${OUT}`)
