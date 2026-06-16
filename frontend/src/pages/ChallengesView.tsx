import { useState } from 'react'
import { Plus, Target } from 'lucide-react'
import { useChallenges } from '../hooks/useChallenges'
import { ChallengeCard } from '../components/ChallengeCard'
import { ChallengeForm } from '../components/ChallengeForm'
import { Celebration } from '../components/Celebration'
import { Motivation } from '../lib/motivation'

export function ChallengesView() {
  const [showForm, setShowForm] = useState(false)
  const [celebration, setCelebration] = useState<Motivation | null>(null)
  const { data: challenges = [], isLoading } = useChallenges()

  const active = challenges.filter((c) => c.status === 'active')
  const completed = challenges.filter((c) => c.status === 'completed')
  const abandoned = challenges.filter((c) => c.status === 'abandoned')

  return (
    <div className="space-y-5 max-w-[928px]">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--c-text)' }}>
            Desafios
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--c-muted)' }}>
            Crie um hábito, marque cada dia e mantenha a sequência
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2].map((i) => <div key={i} className="h-28 rounded-lg skeleton" />)}
        </div>
      ) : challenges.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-16 rounded-xl"
             style={{ border: '1px dashed var(--c-border)' }}>
          <div className="w-12 h-12 rounded-xl bg-primary-500/15 flex items-center justify-center mb-3">
            <Target size={22} className="text-primary-500" />
          </div>
          <h2 className="font-semibold text-sm" style={{ color: 'var(--c-text)' }}>
            Nenhum desafio ainda
          </h2>
          <p className="text-xs mt-1 max-w-xs" style={{ color: 'var(--c-muted)' }}>
            Escolha algo pra adicionar à rotina por X dias e bata um checkpoint a cada dia cumprido.
          </p>
          <button onClick={() => setShowForm(true)} className="btn-primary text-xs mt-4">
            <Plus size={13} /> Criar primeiro desafio
          </button>
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary-500" />
                <h2 className="section-title">Em andamento ({active.length})</h2>
              </div>
              <div className="space-y-2">
                {active.map((c) => (
                  <ChallengeCard key={c.id} challenge={c} onCelebrate={setCelebration} />
                ))}
              </div>
            </section>
          )}

          {completed.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <h2 className="section-title text-emerald-500">Concluídos ({completed.length})</h2>
              </div>
              <div className="space-y-2">
                {completed.map((c) => (
                  <ChallengeCard key={c.id} challenge={c} onCelebrate={setCelebration} />
                ))}
              </div>
            </section>
          )}

          {abandoned.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-surface-400" />
                <h2 className="section-title" style={{ color: 'var(--c-muted)' }}>
                  Abandonados ({abandoned.length})
                </h2>
              </div>
              <div className="space-y-2">
                {abandoned.map((c) => (
                  <ChallengeCard key={c.id} challenge={c} onCelebrate={setCelebration} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* FAB */}
      <button onClick={() => setShowForm(true)}
        className="fixed bottom-6 right-6 w-14 h-14 rounded-xl
                   bg-primary-500 hover:bg-primary-600 active:scale-95
                   text-white shadow-lg shadow-primary-500/25
                   flex items-center justify-center transition-all duration-150
                   focus:outline-none focus:ring-2 focus:ring-primary-400">
        <Plus size={22} strokeWidth={2.5} />
      </button>

      {showForm && <ChallengeForm onClose={() => setShowForm(false)} />}
      {celebration && (
        <Celebration motivation={celebration} onClose={() => setCelebration(null)} />
      )}
    </div>
  )
}
