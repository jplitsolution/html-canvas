import { apiClient } from './client.js';

export const flowApi = {
  entry({ campid, tracking_campid, rcid, vid } = {}) {
    const q = new URLSearchParams();
    if (campid) q.set('campid', campid);
    if (tracking_campid) q.set('tracking_campid', tracking_campid);
    if (rcid) q.set('rcid', rcid);
    if (vid) q.set('vid', vid);
    return apiClient(`/flow/entry?${q.toString()}`);
  },
  page({ campid, tracking_campid, pageType, visitId } = {}) {
    const q = new URLSearchParams();
    if (campid) q.set('campid', campid);
    if (tracking_campid) q.set('tracking_campid', tracking_campid);
    if (pageType) q.set('pageType', pageType);
    if (visitId) q.set('visitId', String(visitId));
    return apiClient(`/flow/page?${q.toString()}`);
  },
  detect({ campid, tracking_campid, rcid } = {}) {
    const q = new URLSearchParams();
    if (campid) q.set('campid', campid);
    if (tracking_campid) q.set('tracking_campid', tracking_campid);
    if (rcid) q.set('rcid', rcid);
    return apiClient(`/flow/detect-msisdn?${q.toString()}`);
  },
  transition(payload) {
    return apiClient('/flow/transition', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
