import { Challenge } from '../types/challenge'

export interface Motivation {
  emoji: string
  title: string
  message: string
}

/** Milestone messages keyed by streak length. */
const MILESTONES: Record<number, Motivation> = {
  1: { emoji: '🌱', title: 'Primeiro passo!', message: 'Todo desafio começa com um dia. Você começou — o mais difícil já passou.' },
  3: { emoji: '🔥', title: '3 dias seguidos!', message: 'Já virou rotina dos primeiros dias. Continue, você está construindo o hábito.' },
  7: { emoji: '⭐', title: 'Uma semana inteira!', message: '7 dias sem falhar. Isso é disciplina de verdade. Orgulhe-se.' },
  14: { emoji: '💪', title: 'Duas semanas!', message: 'Metade do caminho de um hábito formado. Você está imparável.' },
  21: { emoji: '🚀', title: '21 dias!', message: 'Dizem que é o tempo pra criar um hábito. Você acabou de fazer isso.' },
  30: { emoji: '🏆', title: 'Um mês completo!', message: 'Trinta dias de constância. Isso já faz parte de quem você é agora.' },
  60: { emoji: '👑', title: '60 dias!', message: 'Dois meses de pura consistência. Você é exemplo.' },
  100: { emoji: '💎', title: '100 dias!', message: 'Centena! Pouquíssimas pessoas chegam aqui. Você é uma delas.' },
}

/** Pick the highest milestone reached at this exact streak count, if any. */
export function milestoneFor(streak: number): Motivation | null {
  return MILESTONES[streak] ?? null
}

/** Encouragement to show after marking a checkpoint. */
export function checkpointMotivation(c: Challenge): Motivation {
  if (c.status === 'completed') {
    return {
      emoji: '🎉',
      title: 'Desafio concluído!',
      message: `Você completou "${c.title}" em ${c.completedDays} dias. Que tal o próximo nível?`,
    }
  }
  const milestone = milestoneFor(c.currentStreak)
  if (milestone) return milestone

  const remaining = c.targetDays - c.completedDays
  return {
    emoji: '✅',
    title: `Sequência de ${c.currentStreak} dia${c.currentStreak > 1 ? 's' : ''}!`,
    message: `Mais um dia conquistado. Faltam ${remaining} para a meta — não pare agora!`,
  }
}

/** Short status line shown on the card. */
export function streakLine(c: Challenge): string {
  if (c.status === 'completed') return 'Meta alcançada! 🏆'
  if (c.completedDays === 0) return 'Comece hoje seu primeiro checkpoint.'
  if (!c.streakAlive) return `Sequência interrompida. Recomece hoje — você consegue!`
  if (c.checkedToday) return `Sequência de ${c.currentStreak} dia${c.currentStreak > 1 ? 's' : ''} mantida hoje 🔥`
  return `Sequência de ${c.currentStreak} dia${c.currentStreak > 1 ? 's' : ''} — marque hoje pra não perder!`
}
