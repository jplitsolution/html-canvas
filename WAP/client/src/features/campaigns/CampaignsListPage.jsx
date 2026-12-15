import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GitBranch, Layout, ExternalLink } from 'lucide-react';
import AdminLayout from '../../shared/components/AdminLayout.jsx';
import Button from '../../shared/components/Button.jsx';
import { campaignsApi } from '../../services/api/campaigns.api.js';

export function CampaignsListPage() {
  const navigate = useNavigate();
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    campaignsApi
      .list()
      .then((res) => setCampaigns(res || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminLayout>
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-header-title">Campaigns</h1>
          <p className="page-header-description">
            All campaigns across markets with quick access to Flow Graph &amp; GrapesJS Pages
          </p>
        </div>

        {loading ? (
          <div className="surface-card p-6 h-40 animate-pulse bg-bg-muted" />
        ) : campaigns.length === 0 ? (
          <div className="surface-card p-10 text-center text-sm text-fg-muted">
            No campaigns found. Go to{' '}
            <Link to="/markets" className="text-accent font-medium hover:underline">
              Markets
            </Link>{' '}
            to create one.
          </div>
        ) : (
          <div className="surface-card overflow-hidden">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tracking ID</th>
                  <th>Campaign</th>
                  <th>Market</th>
                  <th>Mode</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => navigate(`/campaigns/${c.id}`)}
                    className="cursor-pointer"
                  >
                    <td className="font-mono text-xs font-medium text-accent">{c.trackingId}</td>
                    <td className="font-medium text-fg">{c.name}</td>
                    <td className="text-fg-muted">
                      {c.country} / {c.operator}
                    </td>
                    <td>
                      <span className="inline-flex px-2 py-0.5 rounded text-xs font-medium bg-accent-muted text-accent">
                        {c.verificationMode}
                      </span>
                    </td>
                    <td className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-2">
                        <Link to={`/campaigns/${c.id}`}>
                          <Button variant="outline" size="sm">
                            <Layout className="w-3.5 h-3.5" />
                            Pages
                          </Button>
                        </Link>
                        <Link to={`/campaigns/${c.id}/flow`}>
                          <Button variant="outline" size="sm">
                            <GitBranch className="w-3.5 h-3.5" />
                            Flow
                          </Button>
                        </Link>
                        <a href={`/flow/${c.trackingId}`} target="_blank" rel="noreferrer">
                          <Button variant="ghost" size="sm">
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Button>
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
