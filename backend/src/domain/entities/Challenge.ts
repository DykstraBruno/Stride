import { v4 as uuidv4 } from 'uuid'

export type ChallengeStatus = 'active' | 'completed' | 'abandoned'
export type ChallengeCategory =
  | 'work'
  | 'personal'
  | 'health'
  | 'leisure'
  | 'household'
  | 'food'
  | 'hygiene'
  | 'other'

export interface ChallengeProps {
  id?: string
  userId?: string | null
  title: string
  description?: string
  category?: ChallengeCategory
  targetDays: number
  startDate?: Date
  checkpoints?: string[] // "YYYY-MM-DD"
  status?: ChallengeStatus
  createdAt?: Date
  updatedAt?: Date
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/** Local date -> "YYYY-MM-DD" (no timezone shift). */
export function toDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function dayDiff(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number)
  const [by, bm, bd] = b.split('-').map(Number)
  const ta = Date.UTC(ay, am - 1, ad)
  const tb = Date.UTC(by, bm - 1, bd)
  return Math.round((ta - tb) / 86_400_000)
}

export class Challenge {
  readonly id: string
  userId: string | null
  title: string
  description: string | undefined
  category: ChallengeCategory
  targetDays: number
  startDate: Date
  checkpoints: string[]
  status: ChallengeStatus
  readonly createdAt: Date
  updatedAt: Date

  constructor(props: ChallengeProps) {
    this.validateTitle(props.title)
    this.validateTargetDays(props.targetDays)

    this.id = props.id ?? uuidv4()
    this.userId = props.userId ?? null
    this.title = props.title.trim()
    this.description = props.description
    this.category = props.category ?? 'personal'
    this.targetDays = props.targetDays
    this.startDate = props.startDate ?? new Date()
    this.checkpoints = this.normalizeCheckpoints(props.checkpoints ?? [])
    this.status = props.status ?? 'active'
    this.createdAt = props.createdAt ?? new Date()
    this.updatedAt = props.updatedAt ?? new Date()
  }

  private validateTitle(title: string): void {
    if (!title || title.trim().length === 0) {
      throw new Error('Challenge title cannot be empty')
    }
    if (title.trim().length > 200) {
      throw new Error('Challenge title cannot exceed 200 characters')
    }
  }

  private validateTargetDays(days: number): void {
    if (!Number.isInteger(days) || days <= 0) {
      throw new Error('Target days must be a positive integer')
    }
    if (days > 365) {
      throw new Error('Target days cannot exceed 365')
    }
  }

  private normalizeCheckpoints(dates: string[]): string[] {
    for (const d of dates) {
      if (!DATE_RE.test(d)) throw new Error(`Invalid checkpoint date: "${d}"`)
    }
    // unique + ascending
    return Array.from(new Set(dates)).sort()
  }

  /** Mark a checkpoint for the given day. Rejects duplicates and non-active challenges. */
  addCheckpoint(date: Date = new Date()): void {
    if (this.status !== 'active') {
      throw new Error(`Cannot add checkpoint to a ${this.status} challenge`)
    }
    const key = toDateKey(date)
    if (this.checkpoints.includes(key)) {
      throw new Error('Checkpoint already marked for this day')
    }
    this.checkpoints = [...this.checkpoints, key].sort()
    this.updatedAt = new Date()

    if (this.completedDays >= this.targetDays) {
      this.status = 'completed'
    }
  }

  /** Undo a checkpoint (defaults to today). */
  removeCheckpoint(date: Date = new Date()): void {
    const key = toDateKey(date)
    if (!this.checkpoints.includes(key)) {
      throw new Error('No checkpoint marked for this day')
    }
    this.checkpoints = this.checkpoints.filter((d) => d !== key)
    this.updatedAt = new Date()
    // Reopen a completed challenge if it drops below target
    if (this.status === 'completed' && this.completedDays < this.targetDays) {
      this.status = 'active'
    }
  }

  abandon(): void {
    if (this.status === 'completed') {
      throw new Error('Cannot abandon a completed challenge')
    }
    this.status = 'abandoned'
    this.updatedAt = new Date()
  }

  get completedDays(): number {
    return this.checkpoints.length
  }

  /** Consecutive-day run ending at the most recent checkpoint. Missing a day breaks it. */
  get currentStreak(): number {
    if (this.checkpoints.length === 0) return 0
    let streak = 1
    for (let i = this.checkpoints.length - 1; i > 0; i--) {
      if (dayDiff(this.checkpoints[i], this.checkpoints[i - 1]) === 1) {
        streak++
      } else {
        break
      }
    }
    return streak
  }

  /** Longest consecutive-day run across the whole history. */
  get bestStreak(): number {
    if (this.checkpoints.length === 0) return 0
    let best = 1
    let run = 1
    for (let i = 1; i < this.checkpoints.length; i++) {
      run = dayDiff(this.checkpoints[i], this.checkpoints[i - 1]) === 1 ? run + 1 : 1
      if (run > best) best = run
    }
    return best
  }

  /** True if the streak is still alive relative to `now` (checkpoint today or yesterday). */
  isStreakAlive(now: Date = new Date()): boolean {
    if (this.checkpoints.length === 0) return false
    const last = this.checkpoints[this.checkpoints.length - 1]
    return dayDiff(toDateKey(now), last) <= 1
  }

  get progressPercent(): number {
    return Math.min(100, Math.round((this.completedDays / this.targetDays) * 100))
  }

  isCheckedToday(now: Date = new Date()): boolean {
    return this.checkpoints.includes(toDateKey(now))
  }

  toPlainObject() {
    return {
      id: this.id,
      userId: this.userId,
      title: this.title,
      description: this.description,
      category: this.category,
      targetDays: this.targetDays,
      startDate: this.startDate,
      checkpoints: this.checkpoints,
      status: this.status,
      completedDays: this.completedDays,
      currentStreak: this.currentStreak,
      bestStreak: this.bestStreak,
      streakAlive: this.isStreakAlive(),
      checkedToday: this.isCheckedToday(),
      progressPercent: this.progressPercent,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    }
  }
}
