export const queryKeys = {
  campaigns: {
    all: ['campaigns'],
    list: () => [...queryKeys.campaigns.all, 'list'],
    detail: (id) => [...queryKeys.campaigns.all, 'detail', String(id)],
    page: (id, pageType) => [...queryKeys.campaigns.all, 'page', String(id), String(pageType)],
    apiConfig: (id) => [...queryKeys.campaigns.all, 'apiConfig', String(id)],
    flow: (id) => [...queryKeys.campaigns.all, 'flow', String(id)],
    vendorStats: (id, params) => [...queryKeys.campaigns.all, 'vendorStats', String(id), params],
    activityLogs: (id, params) => [...queryKeys.campaigns.all, 'activityLogs', String(id), params],
  },
  vendors: {
    all: ['vendors'],
    list: () => [...queryKeys.vendors.all, 'list'],
    detail: (id) => [...queryKeys.vendors.all, 'detail', String(id)],
  },
  markets: {
    all: ['markets'],
    list: () => [...queryKeys.markets.all, 'list'],
    detail: (countryCode, operatorCode) => [
      ...queryKeys.markets.all,
      'detail',
      String(countryCode),
      String(operatorCode),
    ],
    campaigns: (countryCode, operatorCode) => [
      ...queryKeys.markets.all,
      'campaigns',
      String(countryCode),
      String(operatorCode),
    ],
  },
  users: {
    all: ['users'],
    list: () => [...queryKeys.users.all, 'list'],
  },
  cache: {
    all: ['cache'],
    stats: () => [...queryKeys.cache.all, 'stats'],
    keys: (params) => [...queryKeys.cache.all, 'keys', params],
  },
  postbacks: {
    all: ['postbacks'],
    list: (params) => [...queryKeys.postbacks.all, 'list', params],
    summary: (params) => [...queryKeys.postbacks.all, 'summary', params],
    stats: (params) => [...queryKeys.postbacks.all, 'stats', params],
    dayReport: (params) => [...queryKeys.postbacks.all, 'dayReport', params],
    detail: (id) => [...queryKeys.postbacks.all, 'detail', String(id)],
    statuses: () => [...queryKeys.postbacks.all, 'statuses'],
  },
  logs: {
    all: ['logs'],
    status: () => [...queryKeys.logs.all, 'status'],
    search: (campaignId, params) => [...queryKeys.logs.all, 'search', campaignId || 'all', params],
    aggregations: (campaignId, params) => [
      ...queryKeys.logs.all,
      'aggregations',
      campaignId || 'all',
      params,
    ],
    visit: (visitId) => [...queryKeys.logs.all, 'visit', String(visitId)],
  },
}
