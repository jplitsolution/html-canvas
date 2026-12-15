import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as usersApi from '../../services/api/users'
import * as adminApi from '../../services/api/admin'
import { queryKeys } from './queryKeys'
import useStore from '../../store/useStore'

export function useUsersQuery(options = {}) {
  return useQuery({
    queryKey: queryKeys.users.list(),
    queryFn: usersApi.listUsers,
    ...options,
  })
}

export function useCacheStatsQuery(options = {}) {
  return useQuery({
    queryKey: queryKeys.cache.stats(),
    queryFn: adminApi.getCacheStats,
    ...options,
  })
}

export function useCacheKeysQuery(params, options = {}) {
  return useQuery({
    queryKey: queryKeys.cache.keys(params),
    queryFn: () => adminApi.listCacheKeys(params),
    placeholderData: (prev) => prev,
    ...options,
  })
}

export function useClearCacheMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (opts) => adminApi.clearCache(opts),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.cache.all })
      useStore.getState().addToast('Cache cleared', 'success')
    },
    onError: (err) => {
      useStore.getState().addToast(err?.message || 'Failed to clear cache', 'error')
    },
  })
}

export function useDeleteCacheKeyMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (key) => adminApi.deleteCacheKey(key),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.cache.all })
      useStore.getState().addToast('Cache key deleted', 'success')
    },
    onError: (err) => {
      useStore.getState().addToast(err?.message || 'Failed to delete key', 'error')
    },
  })
}
