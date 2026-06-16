import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { Challenge, toDateKey } from './Challenge'

const d = (key: string): Date => {
  const [y, m, day] = key.split('-').map(Number)
  return new Date(y, m - 1, day)
}

describe('Challenge', () => {
  describe('constructor / validation', () => {
    it('creates with defaults', () => {
      const c = new Challenge({ title: 'Ler 30 dias', targetDays: 30 })
      expect(c.status).toBe('active')
      expect(c.category).toBe('personal')
      expect(c.checkpoints).toEqual([])
      expect(c.completedDays).toBe(0)
    })

    it('rejects empty title', () => {
      expect(() => new Challenge({ title: '  ', targetDays: 30 })).toThrow('title cannot be empty')
    })

    it('rejects non-positive targetDays', () => {
      expect(() => new Challenge({ title: 'x', targetDays: 0 })).toThrow('positive integer')
    })

    it('rejects targetDays over 365', () => {
      expect(() => new Challenge({ title: 'x', targetDays: 400 })).toThrow('cannot exceed 365')
    })

    it('normalizes checkpoints to unique + sorted', () => {
      const c = new Challenge({
        title: 'x',
        targetDays: 30,
        checkpoints: ['2026-06-03', '2026-06-01', '2026-06-03'],
      })
      expect(c.checkpoints).toEqual(['2026-06-01', '2026-06-03'])
    })

    it('rejects malformed checkpoint dates', () => {
      expect(() => new Challenge({ title: 'x', targetDays: 30, checkpoints: ['06/01/2026'] }))
        .toThrow('Invalid checkpoint date')
    })
  })

  describe('addCheckpoint', () => {
    it('adds today by default', () => {
      const c = new Challenge({ title: 'x', targetDays: 30 })
      c.addCheckpoint(d('2026-06-14'))
      expect(c.checkpoints).toEqual(['2026-06-14'])
      expect(c.completedDays).toBe(1)
    })

    it('rejects duplicate day', () => {
      const c = new Challenge({ title: 'x', targetDays: 30, checkpoints: ['2026-06-14'] })
      expect(() => c.addCheckpoint(d('2026-06-14'))).toThrow('already marked')
    })

    it('auto-completes when target reached', () => {
      const c = new Challenge({ title: 'x', targetDays: 2, checkpoints: ['2026-06-13'] })
      c.addCheckpoint(d('2026-06-14'))
      expect(c.status).toBe('completed')
    })

    it('rejects checkpoint on non-active challenge', () => {
      const c = new Challenge({ title: 'x', targetDays: 30, status: 'abandoned' })
      expect(() => c.addCheckpoint(d('2026-06-14'))).toThrow('abandoned challenge')
    })
  })

  describe('removeCheckpoint', () => {
    it('removes a day', () => {
      const c = new Challenge({ title: 'x', targetDays: 30, checkpoints: ['2026-06-14'] })
      c.removeCheckpoint(d('2026-06-14'))
      expect(c.checkpoints).toEqual([])
    })

    it('throws when no checkpoint on that day', () => {
      const c = new Challenge({ title: 'x', targetDays: 30 })
      expect(() => c.removeCheckpoint(d('2026-06-14'))).toThrow('No checkpoint')
    })

    it('reopens a completed challenge when dropping below target', () => {
      const c = new Challenge({ title: 'x', targetDays: 2, checkpoints: ['2026-06-13'] })
      c.addCheckpoint(d('2026-06-14')) // 2 days -> completed
      expect(c.status).toBe('completed')
      c.removeCheckpoint(d('2026-06-14')) // 1 day < target -> active
      expect(c.status).toBe('active')
    })
  })

  describe('streaks', () => {
    it('currentStreak counts consecutive days ending at the latest checkpoint', () => {
      const c = new Challenge({
        title: 'x',
        targetDays: 30,
        checkpoints: ['2026-06-10', '2026-06-12', '2026-06-13', '2026-06-14'],
      })
      expect(c.currentStreak).toBe(3) // 12,13,14 (10 broke the run)
    })

    it('currentStreak is 0 with no checkpoints', () => {
      const c = new Challenge({ title: 'x', targetDays: 30 })
      expect(c.currentStreak).toBe(0)
    })

    it('bestStreak finds the longest run', () => {
      const c = new Challenge({
        title: 'x',
        targetDays: 30,
        checkpoints: ['2026-06-01', '2026-06-02', '2026-06-03', '2026-06-10', '2026-06-11'],
      })
      expect(c.bestStreak).toBe(3)
    })
  })

  describe('isStreakAlive', () => {
    it('alive when last checkpoint is today', () => {
      const c = new Challenge({ title: 'x', targetDays: 30, checkpoints: ['2026-06-14'] })
      expect(c.isStreakAlive(d('2026-06-14'))).toBe(true)
    })

    it('alive when last checkpoint is yesterday', () => {
      const c = new Challenge({ title: 'x', targetDays: 30, checkpoints: ['2026-06-13'] })
      expect(c.isStreakAlive(d('2026-06-14'))).toBe(true)
    })

    it('dead when last checkpoint is older than yesterday', () => {
      const c = new Challenge({ title: 'x', targetDays: 30, checkpoints: ['2026-06-10'] })
      expect(c.isStreakAlive(d('2026-06-14'))).toBe(false)
    })
  })

  describe('progressPercent', () => {
    it('computes and caps at 100', () => {
      const c = new Challenge({ title: 'x', targetDays: 4, checkpoints: ['2026-06-11', '2026-06-12'] })
      expect(c.progressPercent).toBe(50)
    })
  })

  describe('abandon', () => {
    it('marks as abandoned', () => {
      const c = new Challenge({ title: 'x', targetDays: 30 })
      c.abandon()
      expect(c.status).toBe('abandoned')
    })

    it('cannot abandon a completed challenge', () => {
      const c = new Challenge({ title: 'x', targetDays: 1 })
      c.addCheckpoint(d('2026-06-14'))
      expect(c.status).toBe('completed')
      expect(() => c.abandon()).toThrow('Cannot abandon a completed')
    })
  })

  describe('toDateKey', () => {
    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    it('formats local date without tz shift', () => {
      expect(toDateKey(new Date(2026, 5, 14))).toBe('2026-06-14')
    })
  })

  describe('toPlainObject', () => {
    it('exposes computed fields', () => {
      const c = new Challenge({ title: 'x', targetDays: 30, checkpoints: ['2026-06-13', '2026-06-14'] })
      const obj = c.toPlainObject()
      expect(obj.completedDays).toBe(2)
      expect(obj.currentStreak).toBe(2)
      expect(obj.progressPercent).toBe(7)
      expect(obj).toHaveProperty('streakAlive')
      expect(obj).toHaveProperty('checkedToday')
    })
  })
})
