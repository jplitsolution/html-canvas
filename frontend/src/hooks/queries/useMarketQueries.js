import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as marketsApi from '../../services/api/markets'
import { queryKeys } from './queryKeys'
import useStore from '../../store/useStore'

export function useMarketsQuery(options = {}) {
  return useQuery({
    queryKey: queryKeys.markets.list(),
    queryFn: marketsApi.listMarkets,
    ...options,
  })
}

export function useMarketQuery(countryCode, operatorCode, options = {}) {
  return useQuery({
    queryKey: queryKeys.markets.detail(countryCode, operatorCode),
    queryFn: () => marketsApi.getMarket(countryCode, operatorCode),
    enabled: Boolean(countryCode && operatorCode),
    ...options,
  })
}

export function useMarketCampaignsQuery(countryCode, operatorCode, options = {}) {
  return useQuery({
    queryKey: queryKeys.markets.campaigns(countryCode, operatorCode),
    queryFn: () => marketsApi.listMarketCampaigns(countryCode, operatorCode),
    enabled: Boolean(countryCode && operatorCode),
    ...options,
  })
}

export function useCreateMarketMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload) => marketsApi.createMarket(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.markets.list() })
      useStore.getState().addToast('Market created', 'success')
    },
    onError: (err) => {
      useStore.getState().addToast(err?.message || 'Failed to create market', 'error')
    },
  })
}

export function useToggleMarketAlertMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ countryCode, operatorCode, enabled }) =>
      marketsApi.toggleMarketAlert(countryCode, operatorCode, enabled),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.markets.list() })
    },
    onError: (err) => {
      useStore.getState().addToast(err?.message || 'Failed to toggle alert', 'error')
    },
  })
}
