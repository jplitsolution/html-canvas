import { useEffect, useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import Modal from '../../shared/components/Modal.jsx';
import Button from '../../shared/components/Button.jsx';
import Input from '../../shared/components/Input.jsx';
import { vendorsApi } from '../../services/api/vendors.api.js';
import { useStore } from '../../store/useStore.js';

export function CampaignVendorsModal({ isOpen, onClose, campaignId }) {
  const { addToast } = useStore();
  const [assigned, setAssigned] = useState([]);
  const [allVendors, setAllVendors] = useState([]);
  const [selectedVendorId, setSelectedVendorId] = useState('');
  const [payoutPercent, setPayoutPercent] = useState('100');
  const [loading, setLoading] = useState(false);

  const load = () => {
    if (!campaignId) return;
    setLoading(true);
    Promise.all([vendorsApi.listForCampaign(campaignId), vendorsApi.list()])
      .then(([a, v]) => {
        setAssigned(a || []);
        setAllVendors(v || []);
      })
      .catch((err) => addToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (isOpen) load();
  }, [isOpen, campaignId]);

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!selectedVendorId) return;
    try {
      await vendorsApi.assignToCampaign(campaignId, {
        vendorId: Number(selectedVendorId),
        payoutPercent: Number(payoutPercent || 100),
      });
      addToast('Vendor assigned', 'success');
      setSelectedVendorId('');
      load();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleRemove = async (vendorId) => {
    try {
      await vendorsApi.removeFromCampaign(campaignId, vendorId);
      addToast('Vendor removed', 'success');
      load();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Campaign Vendors & Payout %" size="lg">
      <div className="space-y-4">
        <form onSubmit={handleAssign} className="flex flex-wrap gap-2 items-end">
          <div className="flex-1 min-w-[180px]">
            <label className="block text-xs font-medium text-fg mb-1">Vendor</label>
            <select
              value={selectedVendorId}
              onChange={(e) => setSelectedVendorId(e.target.value)}
              className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm text-fg"
            >
              <option value="">Select vendor...</option>
              {allVendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.code})
                </option>
              ))}
            </select>
          </div>
          <div className="w-28">
            <label className="block text-xs font-medium text-fg mb-1">Payout %</label>
            <Input
              type="number"
              min={0}
              max={100}
              value={payoutPercent}
              onChange={(e) => setPayoutPercent(e.target.value)}
            />
          </div>
          <Button variant="primary" type="submit" disabled={!selectedVendorId}>
            <Plus className="w-4 h-4" />
            Assign
          </Button>
        </form>

        {loading ? (
          <div className="text-xs text-fg-muted py-4">Loading...</div>
        ) : assigned.length === 0 ? (
          <div className="text-xs text-fg-muted py-6 text-center border border-dashed border-border rounded-lg">
            No vendors assigned to this campaign yet.
          </div>
        ) : (
          <div className="surface-card overflow-hidden">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Vendor</th>
                  <th>Code</th>
                  <th>Payout %</th>
                  <th className="text-right">Remove</th>
                </tr>
              </thead>
              <tbody>
                {assigned.map((item) => (
                  <tr key={item.id}>
                    <td className="font-medium">{item.vendor?.name}</td>
                    <td className="font-mono text-xs text-fg-muted">{item.vendor?.code}</td>
                    <td className="tabular-nums">{item.payoutPercent}%</td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => handleRemove(item.vendorId)}
                        className="p-1 text-danger hover:opacity-80 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Modal>
  );
}
