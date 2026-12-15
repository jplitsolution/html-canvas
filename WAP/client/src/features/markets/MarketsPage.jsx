import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, ChevronRight, Globe, Pencil, Bell } from 'lucide-react';
import AdminLayout from '../../shared/components/AdminLayout.jsx';
import Button from '../../shared/components/Button.jsx';
import Input from '../../shared/components/Input.jsx';
import Modal from '../../shared/components/Modal.jsx';
import { marketsApi } from '../../services/api/markets.api.js';
import { useStore } from '../../store/useStore.js';

export function MarketsPage() {
  const navigate = useNavigate();
  const { addToast } = useStore();
  const [markets, setMarkets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    countryName: '',
    countryCode: '',
    operatorName: '',
    operatorCode: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const data = await marketsApi.list();
      setMarkets(data || []);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return markets;
    return markets.filter(
      (m) =>
        m.countryName?.toLowerCase().includes(q) ||
        m.countryCode?.toLowerCase().includes(q) ||
        m.operatorName?.toLowerCase().includes(q) ||
        m.operatorCode?.toLowerCase().includes(q),
    );
  }, [markets, search]);

  const openCreate = () => {
    setEditing(null);
    setForm({ countryName: '', countryCode: '', operatorName: '', operatorCode: '' });
    setModalOpen(true);
  };

  const openEdit = (e, m) => {
    e.stopPropagation();
    setEditing(m);
    setForm({
      countryName: m.countryName,
      countryCode: m.countryCode,
      operatorName: m.operatorName,
      operatorCode: m.operatorCode,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await marketsApi.update(editing.countryCode, editing.operatorCode, form);
        addToast('Market updated', 'success');
      } else {
        await marketsApi.create(form);
        addToast('Market created', 'success');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAlert = async (e, m) => {
    e.stopPropagation();
    try {
      const res = await marketsApi.toggleAlert(
        m.countryCode,
        m.operatorCode,
        !m.zeroConvAlertEnabled,
      );
      setMarkets((prev) =>
        prev.map((item) =>
          item.id === m.id ? { ...item, zeroConvAlertEnabled: res.zeroConvAlertEnabled } : item,
        ),
      );
      addToast(
        `Zero-conversion alert ${res.zeroConvAlertEnabled ? 'enabled' : 'disabled'}`,
        'success',
      );
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <AdminLayout>
      {/* Top right action bar matching Screenshot 1 */}
      <div className="h-14 border-b border-border bg-bg-elevated px-6 lg:px-8 flex items-center justify-end gap-2.5">
        <Button
          variant="outline"
          size="sm"
          onClick={() => addToast('Alert Settings will be wired with Alert worker', 'info')}
        >
          <Bell className="w-3.5 h-3.5" />
          Alert Settings
        </Button>
        <Button variant="primary" size="sm" onClick={openCreate}>
          <Plus className="w-3.5 h-3.5" />
          New market
        </Button>
      </div>

      <div className="page-container">
        <div className="page-header">
          <h1 className="page-header-title">Markets</h1>
          <p className="page-header-description">
            Browse countries and operators, then manage campaigns under each market
          </p>
        </div>

        <div className="mb-5 max-w-sm relative">
          <Search className="w-4 h-4 text-fg-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by country or operator..."
            className="pl-9"
          />
        </div>

        {loading ? (
          <div className="surface-card p-6 h-48 animate-pulse bg-bg-muted" />
        ) : filtered.length === 0 ? (
          <div className="surface-card p-10 text-center">
            <Globe className="w-10 h-10 text-fg-subtle mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-fg">No markets yet</h3>
            <p className="text-sm text-fg-muted mt-1 mb-4">
              Click "+ New market" to create your first Country + Operator market.
            </p>
            <Button variant="primary" onClick={openCreate}>
              <Plus className="w-4 h-4" />
              New market
            </Button>
          </div>
        ) : (
          <div className="surface-card overflow-hidden">
            <table className="data-table">
              <thead>
                <tr>
                  <th>COUNTRY</th>
                  <th>OPERATOR</th>
                  <th>CODES</th>
                  <th className="text-right">CAMPAIGNS</th>
                  <th className="text-center">ALERTS</th>
                  <th className="text-right" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((m) => (
                  <tr
                    key={m.id}
                    onClick={() => navigate(`/markets/${m.countryCode}/${m.operatorCode}`)}
                    className="cursor-pointer"
                  >
                    <td className="font-medium text-fg">
                      <span className="inline-flex items-center gap-2">
                        <Globe className="w-4 h-4 text-fg-subtle shrink-0" />
                        {m.countryName}
                      </span>
                    </td>
                    <td className="text-fg">{m.operatorName}</td>
                    <td>
                      <span className="font-mono text-xs text-fg-muted">
                        {m.countryCode}-{m.operatorCode}
                      </span>
                    </td>
                    <td className="text-right tabular-nums font-medium">{m.campaignCount}</td>
                    <td className="text-center" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={(e) => handleToggleAlert(e, m)}
                        aria-label="Toggle zero-conversion alert"
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                          m.zeroConvAlertEnabled ? 'bg-accent' : 'bg-border-strong'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                            m.zeroConvAlertEnabled ? 'translate-x-4.5' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </td>
                    <td className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => openEdit(e, m)}
                          className="p-1.5 rounded-md text-fg-subtle hover:text-fg hover:bg-bg-muted cursor-pointer"
                          title="Edit market"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/markets/${m.countryCode}/${m.operatorCode}`)}
                          className="p-1.5 rounded-md text-fg-subtle hover:text-fg hover:bg-bg-muted cursor-pointer"
                          title="Open market"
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
        title={editing ? 'Edit market' : 'New market'}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-fg mb-1.5">Country name</label>
              <Input
                value={form.countryName}
                onChange={(e) => setForm({ ...form, countryName: e.target.value })}
                placeholder="Burkina Faso"
                required
                autoFocus
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-fg mb-1.5">Country code</label>
              <Input
                value={form.countryCode}
                onChange={(e) => setForm({ ...form, countryCode: e.target.value.toUpperCase() })}
                placeholder="BF"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-fg mb-1.5">Operator name</label>
              <Input
                value={form.operatorName}
                onChange={(e) => setForm({ ...form, operatorName: e.target.value })}
                placeholder="Moov"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-fg mb-1.5">Operator code</label>
              <Input
                value={form.operatorCode}
                onChange={(e) => setForm({ ...form, operatorCode: e.target.value.toUpperCase() })}
                placeholder="MO"
                required
              />
            </div>
          </div>
          <p className="text-xs text-fg-muted">
            Tracking IDs will look like{' '}
            <code className="font-mono">
              {(form.countryCode || 'BF').toUpperCase()}-
              {(form.operatorCode || 'MO').toUpperCase()}-12
            </code>
          </p>
          <div className="flex justify-end gap-3 pt-2 border-t border-border">
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save changes' : 'Create market'}
            </Button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}
