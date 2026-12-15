import { useEffect, useState } from 'react';
import { RefreshCw, Send } from 'lucide-react';
import AdminLayout from '../../shared/components/AdminLayout.jsx';
import Button from '../../shared/components/Button.jsx';
import { postbacksApi } from '../../services/api/postbacks.api.js';
import { useStore } from '../../store/useStore.js';

export function PostbacksPage() {
  const { addToast } = useStore();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    postbacksApi
      .list(100)
      .then((res) => setRows(res || []))
      .catch((err) => addToast(err.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleFire = async (id) => {
    try {
      await postbacksApi.fire(id, true);
      addToast('Postback fired', 'success');
      load();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const pendingCount = rows.filter((r) => r.status === 'pending').length;
  const receivedCount = rows.filter((r) => r.status === 'received').length;
  const sentCount = rows.filter((r) => r.status === 'sent').length;
  const failedCount = rows.filter((r) => r.status === 'failed').length;

  return (
    <AdminLayout>
      <div className="page-container space-y-5">
        <div className="page-header flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="page-header-title">Postbacks</h1>
            <p className="page-header-description">
              MSISDN resolve → postback queue → billing callback (or manual fire) → vendor CPA.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
          {[
            { label: 'POSTBACKS CREATED', val: rows.length },
            { label: 'PENDING', val: pendingCount },
            { label: 'RECEIVED', val: receivedCount },
            { label: 'SENT TO VENDOR', val: sentCount },
            { label: 'FAILED', val: failedCount },
          ].map((k) => (
            <div key={k.label} className="surface-card p-4">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-fg-muted">
                {k.label}
              </div>
              <div className="text-xl font-semibold text-fg mt-1.5 tabular-nums">{k.val}</div>
            </div>
          ))}
        </div>

        <div className="surface-card overflow-hidden">
          <table className="data-table">
            <thead>
              <tr>
                <th>Created</th>
                <th>Campaign</th>
                <th>MSISDN</th>
                <th>Callback</th>
                <th>Postback</th>
                <th>Click ID</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center text-xs text-fg-muted py-8">
                    No postback records yet.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id}>
                    <td className="text-xs text-fg-muted">
                      {new Date(r.createdAt).toLocaleString()}
                    </td>
                    <td className="font-mono text-xs">{r.trackingCampid || r.campaignId}</td>
                    <td className="font-mono text-xs">{r.msisdn || '—'}</td>
                    <td className="text-xs">{r.operatorStatus || '—'}</td>
                    <td>
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-medium ${
                          r.status === 'sent'
                            ? 'bg-success-muted text-success-fg'
                            : r.status === 'failed'
                              ? 'bg-danger-muted text-danger'
                              : 'bg-bg-muted text-fg-muted'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="font-mono text-xs text-fg-muted">{r.clickId || '—'}</td>
                    <td className="text-right">
                      <Button variant="outline" size="sm" onClick={() => handleFire(r.id)}>
                        <Send className="w-3 h-3" />
                        Fire
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
