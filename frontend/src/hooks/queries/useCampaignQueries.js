import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as campaignsApi from '../../services/api/campaigns'
import { queryKeys } from './queryKeys'
import useStore from '../../store/useStore'

export function useCampaignsQuery(options = {}) {
  return useQuery({
    queryKey: queryKeys.campaigns.list(),
    queryFn: campaignsApi.listCampaigns,
    ...options,
  })
}

export function useCampaignQuery(id, options = {}) {
  return useQuery({
    queryKey: queryKeys.campaigns.detail(id),
    queryFn: () => campaignsApi.getCampaign(id),
    enabled: Boolean(id),
    ...options,
  })
}

export function useCampaignApiConfigQuery(campaignId, options = {}) {
  return useQuery({
    queryKey: queryKeys.campaigns.apiConfig(campaignId),
    queryFn: () => campaignsApi.getCampaignApiConfig(campaignId),
    enabled: Boolean(campaignId),
    ...options,
  })
}

export function useCampaignVendorStatsQuery(campaignId, params, options = {}) {
  return useQuery({
    queryKey: queryKeys.campaigns.vendorStats(campaignId, params),
    queryFn: () => campaignsApi.getCampaignVendorStats(campaignId, params),
    enabled: Boolean(campaignId),
    placeholderData: (prev) => prev,
    ...options,
  })
}

export function useUpdateCampaignMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }) => campaignsApi.updateCampaign(id, payload),
    onSuccess: (updated, { id }) => {
      qc.setQueryData(queryKeys.campaigns.detail(id), updated)
      qc.invalidateQueries({ queryKey: queryKeys.campaigns.list() })
      qc.invalidateQueries({ queryKey: queryKeys.markets.all })
      // Keep Zustand store in sync for legacy consumers (e.g. CampaignFlowBuilder / Editor)
      useStore.setState((s) => ({
        campaign: !s.campaign || String(s.campaign.id) === String(id) ? updated : s.campaign,
        campaigns: s.campaigns.map((c) => (String(c.id) === String(id) ? updated : c)),
        campaignRevision: s.campaignRevision + 1,
      }))
    },
    onError: (err) => {
      useStore.getState().addToast(err?.message || 'Failed to update campaign', 'error')
    },
  })
}

export function useDeleteCampaignMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id) => campaignsApi.deleteCampaign(id),
    onSuccess: (_, id) => {
      qc.removeQueries({ queryKey: queryKeys.campaigns.detail(id) })
      qc.invalidateQueries({ queryKey: queryKeys.campaigns.list() })
      qc.invalidateQueries({ queryKey: queryKeys.markets.all })
      useStore.setState((s) => ({
        campaigns: s.campaigns.filter((c) => String(c.id) !== String(id)),
        campaign: String(s.campaign?.id) === String(id) ? null : s.campaign,
      }))
      useStore.getState().addToast('Campaign deleted', 'success')
    },
    onError: (err) => {
      useStore.getState().addToast(err?.message || 'Failed to delete campaign', 'error')
    },
  })
}
