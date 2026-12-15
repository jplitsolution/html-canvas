import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  LayoutDashboard,
  RefreshCw,
  Filter,
  Globe,
  Layers,
  Store,
  CheckCircle2,
  TrendingUp,
  ArrowUpRight,
  ChevronRight,
} from 'lucide-react';
import AdminLayout from '../../shared/components/AdminLayout.jsx';
import Button from '../../shared/components/Button.jsx';
import { marketsApi } from '../../services/api/markets.api.js';
import { campaignsApi } from '../../services/api/campaigns.api.js';

export function DashboardPage() {
  const [markets, setMarkets] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [range, setRange] = useState('Today');
  const [countryFilter, setCountryFilter] = useState('');
  const [operatorFilter, setOperatorFilter] = useState('');
  const [campaignFilter, setCampaignFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    Promise.all([marketsApi.list(), campaignsApi.list()])
      .then(([m, c]) => {
        setMarkets(m || []);
        setCampaigns(c || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const activeCampaigns = campaigns.filter((c) => c.active);
  const todayStr = new Date().toISOString().slice(0, 10);
  const chartData = [{ date: todayStr, visits: 0 }];

  const countries = [...new Set(markets.map((m) => m.countryName).filter(Boolean))];
  const operators = [...new Set(markets.map((m) => m.operatorName).filter(Boolean))];

  return (
    <AdminLayout>
      <div className="page-container space-y-5">
        {/* Executive Dashboard Header Card (Screenshot 2) */}
        <div className="surface-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <LayoutDashboard className="w-5 h-5 text-accent" />
                <h1 className="text-lg font-semibold text-fg">Executive Dashboard</h1>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-success-muted text-success-fg">
                  <span className="w-1.5 h-1.5 rounded-full bg-success" />
                  Live System
                </span>
              </div>
              <p className="text-xs text-fg-muted mt-1">
                Today is live from visits/postbacks. Older days are rolled into daily_stats.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {['Today', 'Yesterday', 'Last 7 Days', 'Last 30 Days', 'Custom'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    range === r
                      ? 'bg-accent text-accent-fg'
                      : 'bg-bg-subtle text-fg-muted hover:text-fg border border-border'
                  }`}
                >
                  {r}
                </button>
              ))}
              <Button variant="outline" size="sm" onClick={load}>
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-border text-xs">
            <span className="inline-flex items-center gap-1 text-fg-muted font-medium">
              <Filter className="w-3.5 h-3.5" />
              Filters:
            </span>
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="rounded-md border border-border bg-bg-elevated px-2.5 py-1.5 text-xs text-fg"
            >
              <option value="">All Countries</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={operatorFilter}
              onChange={(e) => setOperatorFilter(e.target.value)}
              className="rounded-md border border-border bg-bg-elevated px-2.5 py-1.5 text-xs text-fg"
            >
              <option value="">All Operators</option>
              {operators.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
            <select
              value={campaignFilter}
              onChange={(e) => setCampaignFilter(e.target.value)}
              className="rounded-md border border-border bg-bg-elevated px-2.5 py-1.5 text-xs text-fg"
            >
              <option value="">All Campaigns</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.trackingId} — {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 6 KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {[
            { label: 'VISITS', value: '0', sub: 'Today live', icon: TrendingUp },
            { label: 'CONVERSIONS', value: '0', sub: 'Per-flow total', icon: CheckCircle2 },
            { label: 'CONV. RATE', value: '0.0%', sub: 'Success / visits', icon: TrendingUp },
            { label: 'ACTIVE MARKETS', value: String(markets.length), sub: 'Countries / Operators', icon: Globe },
            {
              label: 'CAMPAIGNS',
              value: `${activeCampaigns.length} / ${campaigns.length}`,
              sub: 'Active / Total',
              icon: Layers,
            },
            { label: 'VENDORS', value: '0 Vendors', sub: 'Partners', icon: Store },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div key={kpi.label} className="surface-card p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-fg-muted">
                    {kpi.label}
                  </span>
                  <Icon className="w-4 h-4 text-accent" />
                </div>
                <div className="text-xl font-semibold text-fg mt-2 tabular-nums">{kpi.value}</div>
                <div className="text-[11px] text-fg-subtle mt-1">{kpi.sub}</div>
              </div>
            );
          })}
        </div>

        {/* Operator HTTP Callbacks + Vendor Fire Queue */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="surface-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-fg">Operator HTTP callbacks</h2>
                <p className="text-xs text-fg-muted">
                  Telco webhook hits in this date range
                </p>
              </div>
              <Link to="/postbacks" className="text-xs font-medium text-accent hover:underline">
                Open postbacks ›
              </Link>
            </div>
            <div className="text-2xl font-semibold text-fg tabular-nums">0</div>
            <p className="text-xs text-fg-subtle">
              No operator callbacks recorded yet.
            </p>
          </div>

          <div className="surface-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-fg">Vendor fire queue</h2>
                <p className="text-xs text-fg-muted">
                  Each conversion row has one status
                </p>
              </div>
              <Link to="/postbacks" className="text-xs font-medium text-accent hover:underline">
                View queue ›
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { label: 'CREATED', val: 0, sub: 'All queue rows' },
                { label: 'PENDING', val: 0, sub: 'Waiting on operator' },
                { label: 'MATCHED', val: 0, sub: 'Callback matched' },
                { label: 'SENT TO VENDOR', val: 0, sub: 'CPA URL fired' },
                { label: 'FAILED', val: 0, sub: 'Vendor fire error' },
                { label: 'SKIPPED', val: 0, sub: 'Not fired' },
              ].map((q) => (
                <div key={q.label} className="p-3 rounded-lg border border-border bg-bg-subtle">
                  <div className="text-[10px] font-semibold uppercase text-fg-muted">{q.label}</div>
                  <div className="text-lg font-semibold text-fg mt-0.5 tabular-nums">{q.val}</div>
                  <div className="text-[10px] text-fg-subtle">{q.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Visits by day + Funnel from stats (Screenshot 1) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 surface-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-fg">Visits by day</h2>
                <p className="text-xs text-fg-muted">
                  Same Visits KPI — today from raw tables, past days from dump
                </p>
              </div>
              <Link to="/analytics" className="text-xs font-medium text-accent hover:underline">
                View Full Logs ›
              </Link>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6b7280' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="visits" stroke="#2563eb" fill="#eff6ff" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-4 surface-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-fg">Funnel from stats</h2>
                <p className="text-xs text-fg-muted">Today live</p>
              </div>
            </div>
            <div className="space-y-4 pt-2">
              {[
                { label: 'Visits', count: '0', color: 'bg-accent' },
                { label: 'OTP sent', count: '0 (0.0%)', color: 'bg-warning' },
                { label: 'OTP verified', count: '0 (0.0%)', color: 'bg-purple-500' },
              ].map((step) => (
                <div key={step.label} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-fg">{step.label}</span>
                    <span className="text-fg-muted tabular-nums">{step.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-bg-muted overflow-hidden">
                    <div className={`h-full w-0 ${step.color}`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Active Markets (Live from DB, Screenshot 1) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-fg flex items-center gap-2">
              <Globe className="w-4 h-4 text-accent" />
              Active Markets
            </h2>
            <Link to="/markets" className="text-xs font-medium text-accent hover:underline">
              View All Markets ›
            </Link>
          </div>
          {markets.length === 0 ? (
            <div className="surface-card p-6 text-sm text-fg-muted">
              No markets created yet.{' '}
              <Link to="/markets" className="text-accent font-medium hover:underline">
                Create a market
              </Link>{' '}
              to see it here.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {markets.map((m) => (
                <Link
                  key={m.id}
                  to={`/markets/${m.countryCode}/${m.operatorCode}`}
                  className="surface-card-interactive p-4 block"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-fg">
                      {m.countryName} ({m.countryCode})
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-fg-subtle" />
                  </div>
                  <div className="text-xs text-fg-muted mt-1">Operator: {m.operatorName}</div>
                  <div className="text-xs text-fg-muted mt-3 flex justify-between">
                    <span>Campaigns</span>
                    <strong className="text-fg">
                      {m.activeCampaignCount} Active / {m.campaignCount} Total
                    </strong>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Top Campaigns + Active Vendors & Postbacks (Screenshot 4) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="surface-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-fg">Top Campaigns</h2>
              <Link to="/campaigns" className="text-xs font-medium text-accent hover:underline">
                Manage Campaigns ›
              </Link>
            </div>
            {campaigns.length === 0 ? (
              <p className="text-xs text-fg-muted">No campaigns created yet.</p>
            ) : (
              <div className="divide-y divide-border">
                {campaigns.slice(0, 5).map((c) => (
                  <Link
                    key={c.id}
                    to={`/campaigns/${c.id}`}
                    className="py-2.5 flex items-center justify-between hover:bg-bg-subtle px-2 rounded-md"
                  >
                    <div>
                      <div className="text-xs font-semibold text-fg">{c.name}</div>
                      <div className="text-[11px] text-fg-muted">
                        {c.country} / {c.operator} · ID: {c.trackingId}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                          c.active
                            ? 'bg-success-muted text-success-fg'
                            : 'bg-bg-muted text-fg-muted'
                        }`}
                      >
                        {c.active ? 'ACTIVE' : 'PAUSED'}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-fg-subtle" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="surface-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-fg">Active Vendors &amp; Postbacks</h2>
              <Link to="/vendors" className="text-xs font-medium text-accent hover:underline">
                View Vendors ›
              </Link>
            </div>
            <p className="text-xs text-fg-muted">
              No vendors configured yet. Add vendors on the Vendors page once backend wiring is
              ready.
            </p>
          </div>
        </div>

        {/* Live Sessions Stream */}
        <div className="surface-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h2 className="text-sm font-semibold text-fg">Live Sessions Stream</h2>
            <Link to="/analytics" className="text-xs font-medium text-accent hover:underline">
              View All Logs ›
            </Link>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>VISIT ID</th>
                <th>COUNTRY / OP</th>
                <th>LATEST EVENT</th>
                <th>STATUS</th>
                <th>TIMESTAMP</th>
                <th className="text-right">ACTION</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={6} className="text-center text-xs text-fg-muted py-6">
                  No live sessions recorded yet.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
