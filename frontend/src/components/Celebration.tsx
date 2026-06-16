import { createPortal } from 'react-dom'
import { Motivation } from '../lib/motivation'

interface CelebrationProps {
  motivation: Motivation
  onClose: () => void
}

/** Full-screen congratulatory overlay shown after a checkpoint. */
export function Celebration({ motivation, onClose }: CelebrationProps) {
  return createPortal(
    <div onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in"
      style={{ backgroundColor: 'rgba(0,0,0,0.55)' }}>
      <div onClick={(e) => e.stopPropagation()}
        className="rounded-2xl shadow-2xl w-full max-w-sm text-center px-6 py-8 animate-slide-up"
        style={{ backgroundColor: 'var(--c-card)', border: '1px solid var(--c-border)' }}>
        <div className="text-6xl mb-4 animate-pulse-soft">{motivation.emoji}</div>
        <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--c-text)' }}>
          {motivation.title}
        </h2>
        <p className="text-sm leading-relaxed mb-6" style={{ color: 'var(--c-muted)' }}>
          {motivation.message}
        </p>
        <button onClick={onClose} className="btn-primary w-full">
          Continuar 💪
        </button>
      </div>
    </div>,
    document.body
  )
}
