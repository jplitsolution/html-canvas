import { useEffect, useState } from 'react';
import Modal from '../../shared/components/Modal.jsx';
import Button from '../../shared/components/Button.jsx';
import Input from '../../shared/components/Input.jsx';
import { campaignsApi } from '../../services/api/campaigns.api.js';
import { useStore } from '../../store/useStore.js';

export function CampaignApiConfigModal({ isOpen, onClose, campaign }) {
  const { addToast } = useStore();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [blocklistApi, setBlocklistApi] = useState('');
  const [subscriptionApi, setSubscriptionApi] = useState('');
  const [subscribeApi, setSubscribeApi] = useState('');
  const [headersJson, setHeadersJson] = useState('');

  // OTP Config fields
  const [sendUrl, setSendUrl] = useState('');
  const [verifyUrl, setVerifyUrl] = useState('');
  const [method, setMethod] = useState('GET');
  const [successKey, setSuccessKey] = useState('responseCode');
  const [successValue, setSuccessValue] = useState('0');
  const [otpBlockedMessage, setOtpBlockedMessage] = useState('');
  const [otpCooldownMessage, setOtpCooldownMessage] = useState('');

  useEffect(() => {
    if (!isOpen || !campaign?.id) return;
    setLoading(true);
    campaignsApi
      .getApiConfig(campaign.id)
      .then((cfg) => {
        setBlocklistApi(cfg.blocklistApi || '');
        setSubscriptionApi(cfg.subscriptionApi || '');
        setSubscribeApi(cfg.subscribeApi || '');
        setHeadersJson(cfg.headersJson || '');
        let otp = {};
        try {
          otp = cfg.otpConfigJson ? JSON.parse(cfg.otpConfigJson) : {};
        } catch {
          otp = {};
        }
        setSendUrl(otp.sendUrl || '');
        setVerifyUrl(otp.verifyUrl || '');
        setMethod(otp.method || 'GET');
        setSuccessKey(otp.successKey || 'responseCode');
        setSuccessValue(otp.successValue ?? '0');
        setOtpBlockedMessage(otp.otpBlockedMessage || '');
        setOtpCooldownMessage(otp.otpCooldownMessage || '');
      })
      .catch((err) => addToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [isOpen, campaign?.id, addToast]);

  const fillMockUrls = () => {
    const base = 'http://localhost:3001/api/test';
    setSendUrl(`${base}/otp?msisdn={{msisdn}}`);
    setVerifyUrl(`${base}/otp/validate?msisdn={{msisdn}}&otp={{otp}}`);
    setSubscriptionApi(`${base}/checksub?msisdn={{msisdn}}`);
    setSubscribeApi(`${base}/subscribe?msisdn={{msisdn}}&pack={{pack}}`);
    setMethod('GET');
    setSuccessKey('responseCode');
    setSuccessValue('0');
    addToast('Filled local mock test URLs (Master OTP: 1234)', 'info');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const otpConfigJson = JSON.stringify({
        sendUrl: sendUrl.trim(),
        verifyUrl: verifyUrl.trim(),
        method,
        successKey: successKey.trim() || 'responseCode',
        successValue: successValue.trim() || '0',
        otpBlockedMessage: otpBlockedMessage.trim() || undefined,
        otpCooldownMessage: otpCooldownMessage.trim() || undefined,
      });

      await campaignsApi.saveApiConfig(campaign.id, {
        blocklistApi: blocklistApi.trim() || null,
        subscriptionApi: subscriptionApi.trim() || null,
        subscribeApi: subscribeApi.trim() || null,
        headersJson: headersJson.trim() || null,
        otpConfigJson,
      });
      addToast('API configuration saved', 'success');
      onClose();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5174';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Campaign API Configuration" size="xl">
      {loading ? (
        <div className="py-8 text-center text-sm text-fg-muted">Loading API config...</div>
      ) : (
        <form onSubmit={handleSave} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          <div className="flex items-center justify-between bg-bg-subtle border border-border rounded-lg p-3">
            <div className="text-xs text-fg-muted">
              Mode: <strong className="text-fg">{campaign?.verificationMode}</strong> · Placeholders:{' '}
              <code className="font-mono">{'{{msisdn}}'}</code>,{' '}
              <code className="font-mono">{'{{otp}}'}</code>,{' '}
              <code className="font-mono">{'{{pack}}'}</code>
            </div>
            <Button variant="outline" size="sm" onClick={fillMockUrls}>
              Fill Local Mock URLs
            </Button>
          </div>

          <div className="surface-card p-4 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
              Partner OTP Endpoints
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-fg mb-1">OTP Send URL</label>
                <Input
                  value={sendUrl}
                  onChange={(e) => setSendUrl(e.target.value)}
                  placeholder="http://localhost:3001/api/test/otp?msisdn={{msisdn}}"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-fg mb-1">HTTP Method</label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm text-fg"
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-fg mb-1">OTP Verify URL</label>
              <Input
                value={verifyUrl}
                onChange={(e) => setVerifyUrl(e.target.value)}
                placeholder="http://localhost:3001/api/test/otp/validate?msisdn={{msisdn}}&otp={{otp}}"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-fg mb-1">Success Key</label>
                <Input value={successKey} onChange={(e) => setSuccessKey(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-medium text-fg mb-1">Success Value</label>
                <Input value={successValue} onChange={(e) => setSuccessValue(e.target.value)} />
              </div>
            </div>
          </div>

          <div className="surface-card p-4 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
              CheckSub, Blocklist &amp; Subscribe APIs
            </div>
            <div>
              <label className="block text-xs font-medium text-fg mb-1">CheckSub API URL</label>
              <Input
                value={subscriptionApi}
                onChange={(e) => setSubscriptionApi(e.target.value)}
                placeholder="http://localhost:3001/api/test/checksub?msisdn={{msisdn}}"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-fg mb-1">Subscribe API URL</label>
              <Input
                value={subscribeApi}
                onChange={(e) => setSubscribeApi(e.target.value)}
                placeholder="http://localhost:3001/api/test/subscribe?msisdn={{msisdn}}&pack={{pack}}"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-fg mb-1">Blocklist API URL</label>
              <Input
                value={blocklistApi}
                onChange={(e) => setBlocklistApi(e.target.value)}
                placeholder="Optional blocklist endpoint"
              />
            </div>
          </div>

          <div className="surface-card p-4 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
              OTP API Expose Endpoints (when Entry Page = API_EXPOSE)
            </div>
            <div className="text-[11px] font-mono text-fg-muted space-y-1 bg-bg-subtle p-2.5 rounded border border-border">
              <div>GET/POST {origin}/api/otp/{campaign?.id}/{'<vendorId>'}/checksub?msisdn=...</div>
              <div>GET/POST {origin}/api/otp/{campaign?.id}/{'<vendorId>'}/send?msisdn=...</div>
              <div>GET/POST {origin}/api/otp/{campaign?.id}/{'<vendorId>'}/verify?msisdn=...&amp;otp=...</div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button variant="outline" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save API Config'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
