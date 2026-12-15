import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Search, Plus, ChevronRight, ArrowLeft, Pencil } from 'lucide-react';
import AdminLayout from '../../shared/components/AdminLayout.jsx';
import Button from '../../shared/components/Button.jsx';
import Input from '../../shared/components/Input.jsx';
import Modal from '../../shared/components/Modal.jsx';
import { marketsApi } from '../../services/api/markets.api.js';
import { campaignsApi } from '../../services/api/campaigns.api.js';
import { useStore } from '../../store/useStore.js';

export function MarketCampaignsPage() {
  const { countryCode, operatorCode } = useParams();
  const navigate = useNavigate();
  const { addToast } = useStore();
  const [market, setMarket] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [allCampaigns, setAllCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', copyFromCampaignId: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [m, list, all] = await Promise.all([
        marketsApi.get(countryCode, operatorCode),
        marketsApi.listCampaigns(countryCode, operatorCode),
        campaignsApi.list(),
      ]);
      setMarket(m);
      setCampaigns(list || []);
      setAllCampaigns(all || []);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [countryCode, operatorCode]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return campaigns;
    return campaigns.filter(
      (c) =>
        c.name?.toLowerCase().includes(q) ||
        c.trackingId?.toLowerCase().includes(q),
    );
  }, [campaigns, search]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const created = await marketsApi.createCampaign(countryCode, operatorCode, {
        name: form.name.trim(),
        copyFromCampaignId: form.copyFromCampaignId ? Number(form.copyFromCampaignId) : undefined,
      });
      addToast('Campaign created', 'success');
      setModalOpen(false);
      navigate(`/markets/${countryCode}/${operatorCode}/campaigns/${created.id}`);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <AdminLayout>
      <div className="h-14 border-b border-border bg-bg-elevated px-6 lg:px-8 flex items-center justify-end">
        <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="w-3.5 h-3.5" />
          New campaign
        </Button>
      </div>

      <div className="page-container">
        <div className="page-header">
          <Link
            to="/markets"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-fg-muted hover:text-fg mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to markets
          </Link>
          <div className="text-xs text-fg-subtle mb-1">
            Markets / {countryCode} / {operatorCode}
          </div>
          <h1 className="page-header-title">
            {market ? `${market.countryName} / ${market.operatorName}` : `${countryCode} / ${operatorCode}`}
          </h1>
          <p className="page-header-description">Campaigns for this country and operator</p>
        </div>

        <div className="mb-5 max-w-sm relative">
          <Search className="w-4 h-4 text-fg-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search campaigns..."
            className="pl-9"
          />
        </div>

        {loading ? (
          <div className="surface-card p-6 h-40 animate-pulse bg-bg-muted" />
        ) : filtered.length === 0 ? (
          <div className="surface-card p-10 text-center">
            <h3 className="text-sm font-semibold text-fg">No campaigns yet</h3>
            <p className="text-sm text-fg-muted mt-1 mb-4">
              Click "+ New campaign" to create your first campaign under this market.
            </p>
            <Button variant="primary" onClick={() => setModalOpen(true)}>
              <Plus className="w-4 h-4" />
              New campaign
            </Button>
          </div>
        ) : (
          <div className="surface-card overflow-hidden">
            <table className="data-table">
              <thead>
                <tr>
                  <th>CAMPAIGN</th>
                  <th>TRACKING ID</th>
                  <th>STATUS</th>
                  <th>PAGES</th>
                  <th className="text-right" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() =>
                      navigate(`/markets/${countryCode}/${operatorCode}/campaigns/${c.id}`)
                    }
                    className="cursor-pointer"
                  >
                    <td className="font-medium text-fg">{c.name}</td>
                    <td className="font-mono text-xs text-fg-muted">{c.trackingId}</td>
                    <td>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          c.active
                            ? 'bg-success-muted text-success-fg'
                            : 'bg-bg-muted text-fg-muted'
                        }`}
                      >
                        {c.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-success-muted text-success-fg">
                        Complete
                      </span>
                    </td>
                    <td className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/markets/${countryCode}/${operatorCode}/campaigns/${c.id}`)
                          }
                          className="p-1.5 rounded-md text-fg-subtle hover:text-fg hover:bg-bg-muted cursor-pointer"
                          title="Open campaign"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/markets/${countryCode}/${operatorCode}/campaigns/${c.id}`)
                          }
                          className="p-1.5 rounded-md text-fg-subtle hover:text-fg hover:bg-bg-muted cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New campaign"
        size="md"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <p className="text-sm text-fg-muted">
            Creating under{' '}
            <span className="font-medium text-fg">
              {market?.countryName || countryCode} / {market?.operatorName || operatorCode}
            </span>
          </p>
          <div>
            <label className="block text-sm font-medium text-fg mb-1.5">Campaign name</label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Wellness Moov Burkina Faso"
              required
              autoFocus
            />
          </div>
          {allCampaigns.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-fg mb-1.5">Copy pages from</label>
              <select
                className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm text-fg"
                value={form.copyFromCampaignId}
                onChange={(e) => setForm({ ...form, copyFromCampaignId: e.target.value })}
              >
                <option value="">Start with mode defaults</option>
                {allCampaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.trackingId ? `(${c.trackingId})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2 border-t border-border">
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={creating}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={creating}>
              {creating ? 'Creating...' : 'Create campaign'}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}
