import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as partnersApi from '../../services/api/partners'
import { queryKeys } from './queryKeys'
import useStore from '../../store/useStore'

export function useVendorsQuery(options = {}) {
  return useQuery({
    queryKey: queryKeys.vendors.list(),
    queryFn: async () => (await partnersApi.listVendors()) || [],
    ...options,
  })
}

export function useCreateVendorMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload) => partnersApi.createVendor(payload),
    onSuccess: (vendor) => {
      qc.setQueryData(queryKeys.vendors.list(), (old = []) => [vendor, ...old])
      useStore.setState((s) => ({
        vendors: [vendor, ...s.vendors],
        vendorsFetched: true,
        vendorsRevision: s.vendorsRevision + 1,
      }))
      useStore.getState().addToast('Vendor created', 'success')
    },
    onError: (err) => {
      useStore.getState().addToast(err?.message || 'Failed to create vendor', 'error')
    },
  })
}

export function useUpdateVendorMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }) => partnersApi.updateVendor(id, payload),
    onSuccess: (vendor, { id, payload }) => {
      qc.setQueryData(queryKeys.vendors.list(), (old = []) =>
        old.map((v) => (v.id === id ? { ...v, ...vendor } : v)),
      )
      useStore.setState((s) => ({
        vendors: s.vendors.map((v) => (v.id === id ? { ...v, ...vendor } : v)),
        vendorsRevision: s.vendorsRevision + 1,
      }))
      useStore.getState().addToast(
        payload.active === false
          ? 'Vendor deactivated'
          : payload.active === true
            ? 'Vendor activated'
            : 'Vendor updated',
        'success',
      )
    },
    onError: (err) => {
      useStore.getState().addToast(err?.message || 'Failed to update vendor', 'error')
    },
  })
}

export function useDeleteVendorMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id) => partnersApi.deleteVendor(id),
    onSuccess: (_, id) => {
      qc.setQueryData(queryKeys.vendors.list(), (old = []) =>
        old.filter((v) => v.id !== id),
      )
      useStore.setState((s) => ({
        vendors: s.vendors.filter((v) => v.id !== id),
        vendorsRevision: s.vendorsRevision + 1,
      }))
      useStore.getState().addToast('Vendor deleted', 'success')
    },
    onError: (err) => {
      useStore.getState().addToast(err?.message || 'Failed to delete vendor', 'error')
    },
  })
}
