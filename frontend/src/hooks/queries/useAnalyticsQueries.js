import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as partnersApi from '../../services/api/partners'
import * as logsApi from '../../services/api/logs'
import { queryKeys } from './queryKeys'
import useStore from '../../store/useStore'

export function usePostbackSummaryQuery(params, options = {}) {
  return useQuery({
    queryKey: queryKeys.postbacks.summary(params),
    queryFn: () => partnersApi.getPostbackSummary(params),
    placeholderData: (prev) => prev,
    ...options,
  })
}

export function usePostbacksListQuery(params, options = {}) {
  return useQuery({
    queryKey: queryKeys.postbacks.list(params),
    queryFn: () => partnersApi.listPostbacks(params),
    placeholderData: (prev) => prev,
    ...options,
  })
}

export function usePostbackStatsQuery(params, options = {}) {
  return useQuery({
    queryKey: queryKeys.postbacks.stats(params),
    queryFn: () => partnersApi.getPostbackStats(params),
    placeholderData: (prev) => prev,
    ...options,
  })
}

export function usePostbackDetailQuery(id, options = {}) {
  return useQuery({
    queryKey: queryKeys.postbacks.detail(id),
    queryFn: () => partnersApi.getPostback(id),
    enabled: Boolean(id),
    ...options,
  })
}

export function usePostbackStatusesQuery(options = {}) {
  return useQuery({
    queryKey: queryKeys.postbacks.statuses(),
    queryFn: partnersApi.listPostbackStatusOptions,
    staleTime: 5 * 60 * 1000,
    ...options,
  })
}

export function usePostbackDayReportQuery(params, options = {}) {
  return useQuery({
    queryKey: queryKeys.postbacks.dayReport(params),
    queryFn: () => partnersApi.getPostbackDayReport(params),
    placeholderData: (prev) => prev,
    ...options,
  })
}

export function useFirePostbackMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, force }) => partnersApi.firePostback(id, { force }),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: queryKeys.postbacks.detail(id) })
      qc.invalidateQueries({ queryKey: queryKeys.postbacks.all })
      useStore.getState().addToast('Postback fired', 'success')
    },
    onError: (err) => {
      useStore.getState().addToast(err?.message || 'Failed to fire postback', 'error')
    },
  })
}

export function useLogsStatusQuery(options = {}) {
  return useQuery({
    queryKey: queryKeys.logs.status(),
    queryFn: logsApi.getLogsStatus,
    staleTime: 60 * 1000,
    ...options,
  })
}

export function useLogsAggregationsQuery(campaignId, params, options = {}) {
  return useQuery({
    queryKey: queryKeys.logs.aggregations(campaignId, params),
    queryFn: () =>
      campaignId
        ? logsApi.getCampaignLogAggregations(campaignId, params)
        : logsApi.getAllCampaignLogAggregations(params),
    placeholderData: (prev) => prev,
    ...options,
  })
}

export function useVisitDetailQuery(visitId, options = {}) {
  return useQuery({
    queryKey: queryKeys.logs.visit(visitId),
    queryFn: () => logsApi.getVisitDetail(visitId),
    enabled: Boolean(visitId),
    ...options,
  })
}
