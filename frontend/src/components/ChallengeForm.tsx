import { useState } from 'react'
import { createPortal } from 'react-dom'
import { X, Target } from 'lucide-react'
import { CreateChallengePayload, ChallengeCategory } from '../types/challenge'
import { useCreateChallenge } from '../hooks/useChallenges'

interface ChallengeFormProps {
  onClose: () => void
}

const PRESETS = [7, 21, 30, 60, 90]

export function ChallengeForm({ onClose }: ChallengeFormProps) {
  const createChallenge = useCreateChallenge()

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'personal' as ChallengeCategory,
    targetDays: 30,
  })
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!form.title.trim()) { setError('Título é obrigatório'); return }
    if (form.targetDays < 1 || form.targetDays > 365) {
      setError('A meta deve ser entre 1 e 365 dias'); return
    }

    const payload: CreateChallengePayload = {
      title: form.title.trim(),
      description: form.description || undefined,
      category: form.category,
      targetDays: form.targetDays,
    }

    try {
      await createChallenge.mutateAsync(payload)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar')
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center
                    p-0 sm:p-4 backdrop-blur-sm animate-fade-in"
         style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="rounded-t-2xl sm:rounded-xl shadow-2xl
                      w-full sm:max-w-lg max-h-[92vh] overflow-y-auto animate-slide-up"
           style={{ backgroundColor: 'var(--c-card)', border: '1px solid var(--c-border)' }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4"
             style={{ borderBottom: '1px solid var(--c-border)' }}>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-primary-500/15 flex items-center justify-center">
              <Target size={13} className="text-primary-500" />
            </div>
            <h2 className="font-semibold text-sm" style={{ color: 'var(--c-text)' }}>
              Novo desafio
            </h2>
          </div>
          <button onClick={onClose} className="btn-icon">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4">
          {error && (
            <div className="flex items-center gap-2 text-sm text-rose-600 dark:text-rose-400
                            bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800/40
                            px-3.5 py-2.5 rounded-xl">
              <span>⚠</span> {error}
            </div>
          )}

          {/* Title */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-surface-500 dark:text-surface-400">
              O que você quer manter na rotina? <span className="text-rose-400">*</span>
            </label>
            <input className="input" autoFocus
              placeholder="Ex: Ler 20 min, Correr, Beber 2L de água..."
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-surface-500 dark:text-surface-400">
              Descrição
            </label>
            <textarea className="input resize-none" rows={2}
              placeholder="Por que esse desafio importa pra você? (opcional)"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-surface-500 dark:text-surface-400">Categoria</label>
            <select className="input"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as ChallengeCategory })}>
              <option value="personal">👤 Pessoal</option>
              <option value="health">🏃 Saúde</option>
              <option value="work">💼 Trabalho</option>
              <option value="leisure">🎮 Lazer</option>
              <option value="household">🏠 Casa</option>
              <option value="food">🍽️ Alimentação</option>
              <option value="hygiene">🚿 Higiene</option>
              <option value="other">📌 Outro</option>
            </select>
          </div>

          {/* Target days */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-surface-500 dark:text-surface-400">
              Meta em dias <span className="text-rose-400">*</span>
            </label>
            <div className="flex gap-1.5 flex-wrap">
              {PRESETS.map((days) => {
                const active = form.targetDays === days
                return (
                  <button key={days} type="button"
                    onClick={() => setForm({ ...form, targetDays: days })}
                    className={`px-3 h-10 rounded-xl text-xs font-semibold transition-all duration-150
                                ${active
                                  ? 'bg-primary-500 text-white shadow-glow-sm'
                                  : 'bg-surface-100 dark:bg-surface-800 text-surface-500 dark:text-surface-400 hover:bg-surface-200 dark:hover:bg-surface-700'
                                }`}>
                    {days} dias
                  </button>
                )
              })}
            </div>
            <div className="flex items-center gap-1.5 pt-1">
              <input className="input text-center w-24" type="number" min={1} max={365}
                value={form.targetDays || ''}
                onChange={(e) =>
                  setForm({ ...form, targetDays: Math.min(365, Math.max(1, parseInt(e.target.value) || 0)) })} />
              <span className="text-xs font-medium" style={{ color: 'var(--c-muted)' }}>dias personalizados</span>
            </div>
          </div>

          {/* Footer */}
          <div className="flex gap-2.5 pt-2" style={{ borderTop: '1px solid var(--c-border)' }}>
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancelar
            </button>
            <button type="submit" disabled={createChallenge.isPending} className="btn-primary flex-1">
              {createChallenge.isPending ? 'Criando…' : 'Criar desafio'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  )
}
