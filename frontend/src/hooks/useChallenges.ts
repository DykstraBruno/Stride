import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { challengesApi } from '../services/api'
import { CreateChallengePayload, ChallengeStatus } from '../types/challenge'
import { format } from 'date-fns'

/** Local day key "YYYY-MM-DD" for the user's timezone. */
export function todayKey(): string {
  return format(new Date(), 'yyyy-MM-dd')
}

export function useChallenges(status?: ChallengeStatus) {
  return useQuery({
    queryKey: ['challenges', status],
    queryFn: () => challengesApi.getAll(status ? { status } : undefined),
  })
}

export function useCreateChallenge() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateChallengePayload) => challengesApi.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['challenges'] }),
  })
}

export function useCheckin() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => challengesApi.checkin(id, todayKey()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['challenges'] }),
  })
}

export function useUndoCheckin() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => challengesApi.undoCheckin(id, todayKey()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['challenges'] }),
  })
}

export function useAbandonChallenge() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => challengesApi.abandon(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['challenges'] }),
  })
}

export function useDeleteChallenge() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => challengesApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['challenges'] }),
  })
}
