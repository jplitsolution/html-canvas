import { useEffect, useState } from 'react';
import { Plus, Search, Store, Trash2 } from 'lucide-react';
import AdminLayout from '../../shared/components/AdminLayout.jsx';
import Button from '../../shared/components/Button.jsx';
import Input from '../../shared/components/Input.jsx';
import { vendorsApi } from '../../services/api/vendors.api.js';
import { useStore } from '../../store/useStore.js';

const DEFAULT_STATUSES = ['active', 'grace', 'parking', 'unsub', 'success', 'ok', 'subscribed'];

export function VendorsPage() {
  const { addToast } = useStore();
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [postbackUrl, setPostbackUrl] = useState('');
  const [statuses, setStatuses] = useState(DEFAULT_STATUSES);
  const [customStatus, setCustomStatus] = useState('');
  const [search, setSearch] = useState('');

  const load = () => {
    setLoading(true);
    vendorsApi
      .list()
      .then((res) => setVendors(res || []))
      .catch((err) => addToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleAddStatus = () => {
    const s = customStatus.trim().toLowerCase();
    if (!s || statuses.includes(s)) return;
    setStatuses([...statuses, s]);
    setCustomStatus('');
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;
    try {
      await vendorsApi.create({
        name: name.trim(),
        code: code.trim(),
        postbackUrl: postbackUrl.trim() || null,
        allowedCallbackStatuses: statuses.join(','),
      });
      addToast('Vendor created', 'success');
      setName('');
      setCode('');
      setPostbackUrl('');
      load();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleToggle = async (v) => {
    try {
      const updated = await vendorsApi.update(v.id, { active: !v.active });
      setVendors((prev) => prev.map((x) => (x.id === v.id ? updated : x)));
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDelete = async (v) => {
    if (!window.confirm(`Delete vendor ${v.name}?`)) return;
    try {
      await vendorsApi.remove(v.id);
      addToast('Vendor deleted', 'success');
      load();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const filtered = vendors.filter((v) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return v.name.toLowerCase().includes(q) || v.code.toLowerCase().includes(q);
  });

  return (
    <AdminLayout>
      <div className="page-container space-y-5">
        <div className="page-header">
          <h1 className="page-header-title">Vendors</h1>
          <p className="page-header-description">
            Manage traffic partners and CPA postback URLs, then assign them on campaign detail
            pages. Placeholders: {'{click_id}'} / {'{rcid}'}, {'{msisdn}'}, {'{campid}'},{' '}
            {'{tracking_campid}'}.
          </p>
        </div>

        <form onSubmit={handleCreate} className="surface-card p-5 space-y-4">
          <div className="text-sm font-semibold text-fg flex items-center gap-1.5">
            <Plus className="w-4 h-4" />
            Add vendor
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-7">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Vendor name"
                required
              />
            </div>
            <div className="md:col-span-3">
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Code"
                required
              />
            </div>
            <div className="md:col-span-2">
              <Button variant="primary" type="submit" className="w-full">
                Create
              </Button>
            </div>
          </div>

          <Input
            value={postbackUrl}
            onChange={(e) => setPostbackUrl(e.target.value)}
            placeholder="Postback URL (optional) — https://partner.com/pb?click={click_id}&msisdn={msisdn}"
          />

          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-fg-muted">
              Default for new assignments
            </div>
            <div className="flex flex-wrap gap-1.5">
              {statuses.map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-border bg-bg-subtle text-xs text-fg"
                >
                  {s}
                  <button
                    type="button"
                    onClick={() => setStatuses(statuses.filter((item) => item !== s))}
                    className="text-fg-subtle hover:text-danger ml-0.5 cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                value={customStatus}
                onChange={(e) => setCustomStatus(e.target.value)}
                placeholder="custom status (e.g. billing_ok)"
              />
              <Button variant="outline" onClick={handleAddStatus}>
                + Add
              </Button>
            </div>
          </div>
        </form>

        <div className="max-w-sm relative">
          <Search className="w-4 h-4 text-fg-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search vendors..."
            className="pl-9"
          />
        </div>

        {loading ? (
          <div className="surface-card p-6 h-32 animate-pulse bg-bg-muted" />
        ) : filtered.length === 0 ? (
          <div className="surface-card p-10 text-center">
            <Store className="w-10 h-10 text-fg-subtle mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-fg">No vendors yet</h3>
            <p className="text-xs text-fg-muted mt-1">
              Create a vendor above to assign it to campaigns.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((v) => (
              <div key={v.id} className="surface-card p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="font-semibold text-sm text-fg">{v.name}</span>
                    <span className="font-mono text-xs text-fg-muted">({v.code})</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                        v.active ? 'bg-success-muted text-success-fg' : 'bg-bg-muted text-fg-muted'
                      }`}
                    >
                      {v.active ? 'Active' : 'Paused'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggle(v)}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                        v.active ? 'bg-success' : 'bg-border-strong'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                          v.active ? 'translate-x-4.5' : 'translate-x-1'
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(v)}
                      className="p-1.5 text-danger hover:bg-danger-muted rounded cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="text-xs font-mono text-fg-muted truncate">
                  {v.postbackUrl || 'No postback URL configured'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
