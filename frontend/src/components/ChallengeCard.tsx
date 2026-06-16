import { useState } from 'react'
import { Check, Flame, Trophy, Trash2, Undo2, Flag } from 'lucide-react'
import { Challenge, CHALLENGE_STATUS_LABEL } from '../types/challenge'
import { CATEGORY_EMOJI } from '../types/task'
import { useCheckin, useUndoCheckin, useAbandonChallenge, useDeleteChallenge } from '../hooks/useChallenges'
import { streakLine, checkpointMotivation, Motivation } from '../lib/motivation'

interface ChallengeCardProps {
  challenge: Challenge
  onCelebrate: (m: Motivation) => void
}

const STATUS_BORDER: Record<string, string> = {
  active: '#5865f2',
  completed: '#10b981',
  abandoned: 'var(--c-border)',
}

export function ChallengeCard({ challenge: c, onCelebrate }: ChallengeCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const checkin = useCheckin()
  const undo = useUndoCheckin()
  const abandon = useAbandonChallenge()
  const del = useDeleteChallenge()

  const isActive = c.status === 'active'
  const isCompleted = c.status === 'completed'
  const isAbandoned = c.status === 'abandoned'

  const handleCheckin = async () => {
    const updated = await checkin.mutateAsync(c.id)
    onCelebrate(checkpointMotivation(updated))
  }

  return (
    <div
      className={`rounded-lg transition-all duration-150 animate-slide-in ${isAbandoned ? 'opacity-50' : ''}`}
      style={{
        backgroundColor: 'var(--c-card)',
        borderColor: 'var(--c-border)',
        borderLeftColor: STATUS_BORDER[c.status] ?? STATUS_BORDER.active,
        borderStyle: 'solid',
        borderWidth: '1px',
        borderLeftWidth: '4px',
      }}
    >
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start gap-3">
          <span className="text-lg leading-none mt-0.5">{CATEGORY_EMOJI[c.category]}</span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-sm leading-snug" style={{ color: 'var(--c-text)' }}>
                {c.title}
              </h3>
              {isCompleted && (
                <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-500">
                  <Trophy size={11} /> {CHALLENGE_STATUS_LABEL.completed}
                </span>
              )}
              {isAbandoned && (
                <span className="text-[11px]" style={{ color: 'var(--c-muted)' }}>
                  {CHALLENGE_STATUS_LABEL.abandoned}
                </span>
              )}
            </div>
            {c.description && (
              <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--c-muted)' }}>
                {c.description}
              </p>
            )}
          </div>

          {/* Delete / abandon */}
          <div className="flex items-center gap-0.5 flex-shrink-0">
            {isActive && (
              <button onClick={() => abandon.mutate(c.id)} disabled={abandon.isPending}
                title="Desistir do desafio" className="btn-icon w-7 h-7">
                <Flag size={13} strokeWidth={2} />
              </button>
            )}
            {confirmDelete ? (
              <div className="flex items-center gap-1 ml-1">
                <button onClick={() => del.mutate(c.id)}
                  className="text-[11px] text-rose-500 font-semibold px-2 py-1 bg-rose-500/10 rounded-lg
                             hover:bg-rose-500/20 transition-colors border border-rose-500/30">
                  Sim
                </button>
                <button onClick={() => setConfirmDelete(false)}
                  className="text-[11px] px-2 py-1 rounded-lg transition-colors"
                  style={{ backgroundColor: 'var(--c-hover)', color: 'var(--c-soft)' }}>
                  Não
                </button>
              </div>
            ) : (
              <button onClick={() => setConfirmDelete(true)} title="Excluir"
                className="btn-icon w-7 h-7 hover:!text-rose-500 hover:!bg-rose-500/10">
                <Trash2 size={13} strokeWidth={2} />
              </button>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4 mt-3">
          <div className="flex items-center gap-1.5">
            <Flame size={15} className={c.streakAlive && c.currentStreak > 0 ? 'text-orange-500' : 'text-surface-400'} />
            <span className="text-sm font-bold" style={{ color: 'var(--c-text)' }}>{c.currentStreak}</span>
            <span className="text-[11px]" style={{ color: 'var(--c-muted)' }}>seguidos</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-bold" style={{ color: 'var(--c-text)' }}>{c.completedDays}</span>
            <span className="text-[11px]" style={{ color: 'var(--c-muted)' }}>/ {c.targetDays} dias</span>
          </div>
          {c.bestStreak > c.currentStreak && (
            <span className="text-[11px]" style={{ color: 'var(--c-muted)' }}>
              recorde: {c.bestStreak}
            </span>
          )}
        </div>

        {/* Progress bar */}
        <div className="mt-2.5 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--c-hover)' }}>
          <div className={`h-full rounded-full transition-all duration-500
                           bg-gradient-to-r ${isCompleted ? 'from-emerald-500 to-emerald-400' : 'from-primary-600 to-primary-400'}`}
            style={{ width: `${c.progressPercent}%` }} />
        </div>

        {/* Motivation line + action */}
        <div className="flex items-center justify-between gap-3 mt-3">
          <p className="text-xs leading-snug flex-1" style={{ color: 'var(--c-soft)' }}>
            {streakLine(c)}
          </p>

          {isActive && !c.checkedToday && (
            <button onClick={handleCheckin} disabled={checkin.isPending}
              className="btn-primary text-xs py-1.5 px-3 flex-shrink-0">
              <Check size={13} strokeWidth={2.5} />
              {checkin.isPending ? 'Marcando…' : 'Marcar hoje'}
            </button>
          )}
          {isActive && c.checkedToday && (
            <button onClick={() => undo.mutate(c.id)} disabled={undo.isPending}
              title="Desfazer checkpoint de hoje"
              className="btn-secondary text-xs py-1.5 px-3 flex-shrink-0">
              <Undo2 size={13} strokeWidth={2} />
              Feito hoje
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
