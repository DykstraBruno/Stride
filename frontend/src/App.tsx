import { lazy, Suspense, useState } from 'react'
import { Routes, Route, NavLink } from 'react-router-dom'
import { Calendar, CalendarDays, LayoutGrid, Target, Zap, Sparkles, Sun, Moon, LogOut } from 'lucide-react'
import { DailyView }   from './pages/DailyView'
import { ProtectedRoute } from './components/ProtectedRoute'
import { useTheme }    from './hooks/useTheme'
import { useAuth }     from './hooks/useAuth'

// Code splitting: só a tela inicial (Hoje) vai no bundle principal; as demais
// telas, o login e o assistente de IA viram chunks carregados sob demanda.
const WeeklyView     = lazy(() => import('./pages/WeeklyView').then((m) => ({ default: m.WeeklyView })))
const MonthlyView    = lazy(() => import('./pages/MonthlyView').then((m) => ({ default: m.MonthlyView })))
const ChallengesView = lazy(() => import('./pages/ChallengesView').then((m) => ({ default: m.ChallengesView })))
const Login          = lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })))
const AuthCallback   = lazy(() => import('./pages/AuthCallback').then((m) => ({ default: m.AuthCallback })))
const AIAssistant    = lazy(() => import('./components/AIAssistant').then((m) => ({ default: m.AIAssistant })))

function PageFallback() {
  return (
    <div className="flex h-full items-center justify-center py-16" role="status" aria-label="Carregando">
      <div className="w-8 h-8 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" />
    </div>
  )
}

const navItems = [
  { to: '/',           label: 'Hoje',     icon: Calendar,     exact: true  },
  { to: '/weekly',     label: 'Semana',   icon: CalendarDays, exact: false },
  { to: '/monthly',    label: 'Mês',      icon: LayoutGrid,   exact: false },
  { to: '/challenges', label: 'Desafios', icon: Target,       exact: false },
]

export default function App() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        {/* Públicas */}
        <Route path="/login" element={<Login />} />
        <Route path="/auth/callback" element={<AuthCallback />} />

        {/* Privadas — exigem sessão */}
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <Shell />
            </ProtectedRoute>
          }
        />
      </Routes>
    </Suspense>
  )
}

/** Layout autenticado: sidebar + conteúdo. */
function Shell() {
  const [showAI, setShowAI] = useState(false)
  const { isDark, toggle }  = useTheme()
  const { user, signOut, localMode } = useAuth()

  const displayName = (user?.user_metadata?.full_name as string | undefined)
    ?? user?.email
    ?? (localMode ? 'Modo local' : 'Conta')
  const avatarUrl = user?.user_metadata?.avatar_url as string | undefined

  return (
    <div className="flex h-full">

      {/* ── Sidebar — desktop ── */}
      <aside
        className="hidden md:flex w-[284px] flex-shrink-0 flex-col h-full"
        style={{ backgroundColor: 'var(--c-sidebar)', borderRight: '1px solid var(--c-border)' }}
      >
        {/* Logo */}
        <div className="px-4 py-4 flex items-center gap-2.5"
             style={{ borderBottom: '1px solid var(--c-border)' }}>
          <div className="w-8 h-8 rounded-lg bg-primary-500 flex items-center justify-center flex-shrink-0">
            <Zap size={15} className="text-white" strokeWidth={2.5} />
          </div>
          <span className="font-bold text-sm" style={{ color: 'var(--c-text)' }}>Stride</span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
          <p className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-widest"
             style={{ color: 'var(--c-muted)' }}>
            Visualizações
          </p>
          {navItems.map(({ to, label, icon: Icon, exact }) => (
            <NavLink key={to} to={to} end={exact}
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
              <Icon size={16} strokeWidth={2} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Bottom actions */}
        <div className="p-3 space-y-1.5"
             style={{ borderTop: '1px solid var(--c-border)' }}>
          {/* Usuário */}
          <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg">
            <Avatar url={avatarUrl} name={displayName} />
            <span className="text-xs font-medium truncate flex-1" style={{ color: 'var(--c-text)' }}>
              {displayName}
            </span>
          </div>

          <button onClick={() => setShowAI(true)}
            className="btn-primary w-full text-xs py-2">
            <Sparkles size={13} />
            Stride AI
          </button>
          <button onClick={toggle}
            className="btn-ghost w-full justify-start text-xs">
            {isDark
              ? <Sun  size={14} className="text-amber-400" />
              : <Moon size={14} />}
            {isDark ? 'Modo claro' : 'Modo escuro'}
          </button>
          {!localMode && (
            <button onClick={() => signOut()}
              className="btn-ghost w-full justify-start text-xs">
              <LogOut size={14} />
              Sair
            </button>
          )}
        </div>
      </aside>

      {/* ── Main area ── */}
      <div className="flex flex-col flex-1 min-w-0 h-full overflow-hidden">

        {/* Mobile header */}
        <header className="md:hidden flex items-center justify-between px-4 h-12 flex-shrink-0"
                style={{ backgroundColor: 'var(--c-sidebar)', borderBottom: '1px solid var(--c-border)' }}>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-primary-500 flex items-center justify-center">
              <Zap size={13} className="text-white" strokeWidth={2.5} />
            </div>
            <span className="font-bold text-sm" style={{ color: 'var(--c-text)' }}>Stride</span>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={toggle} className="btn-icon" aria-label={isDark ? "Ativar modo claro" : "Ativar modo escuro"}>
              {isDark ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} />}
            </button>
            {!localMode && (
              <button onClick={() => signOut()} className="btn-icon" title="Sair" aria-label="Sair">
                <LogOut size={16} />
              </button>
            )}
            <button onClick={() => setShowAI(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                         bg-primary-500 hover:bg-primary-600 text-white transition-colors">
              <Sparkles size={13} />
              IA
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto py-6 pr-6 pl-[120px]">
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/"           element={<DailyView  />} />
              <Route path="/weekly"     element={<WeeklyView />} />
              <Route path="/monthly"    element={<MonthlyView />} />
              <Route path="/challenges" element={<ChallengesView />} />
            </Routes>
          </Suspense>
        </main>

        {/* Mobile bottom nav */}
        <nav className="md:hidden flex flex-shrink-0"
             style={{ backgroundColor: 'var(--c-sidebar)', borderTop: '1px solid var(--c-border)' }}>
          {navItems.map(({ to, label, icon: Icon, exact }) => (
            <NavLink key={to} to={to} end={exact}
              className={({ isActive }) =>
                `flex-1 flex flex-col items-center gap-1 py-3 text-[11px] font-medium
                 transition-colors ${
                  isActive
                    ? 'text-primary-500'
                    : 'text-[color:var(--c-muted)] hover:text-[color:var(--c-soft)]'
                }`
              }>
              <Icon size={18} strokeWidth={2} />
              {label}
            </NavLink>
          ))}
        </nav>
      </div>

      {showAI && (
        <Suspense fallback={null}>
          <AIAssistant onClose={() => setShowAI(false)} />
        </Suspense>
      )}
    </div>
  )
}

function Avatar({ url, name }: { url?: string; name: string }) {
  if (url) {
    // Dimensões explícitas (sem layout shift), lazy loading e decodificação assíncrona
    return (
      <img src={url} alt={name} width={28} height={28} loading="lazy" decoding="async"
           referrerPolicy="no-referrer"
           className="w-7 h-7 rounded-full object-cover flex-shrink-0" />
    )
  }
  return (
    <div className="w-7 h-7 rounded-full bg-primary-500/20 flex items-center justify-center flex-shrink-0
                    text-[11px] font-semibold text-primary-500">
      {name.charAt(0).toUpperCase()}
    </div>
  )
}
