import { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Search, Download, Filter } from 'lucide-react';
import AdminLayout from '../../shared/components/AdminLayout.jsx';
import Button from '../../shared/components/Button.jsx';
import Input from '../../shared/components/Input.jsx';

export function CampaignLogsPage() {
  const [dateRange, setDateRange] = useState('Today');
  const [search, setSearch] = useState('');

  const emptyHourly = [{ hour: '00:00', count: 0 }, { hour: '06:00', count: 0 }, { hour: '12:00', count: 0 }];

  return (
    <AdminLayout>
      <div className="page-container space-y-5">
        {/* Query Filters Card (Screenshot 5) */}
        <div className="surface-card p-5 space-y-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-fg-muted flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5" />
            Query Filters
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {['Today', 'Week', 'Month', 'All', 'Custom'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDateRange(d)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  dateRange === d
                    ? 'bg-accent text-accent-fg'
                    : 'bg-bg-subtle text-fg-muted border border-border hover:text-fg'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <select className="rounded-md border border-border bg-bg-elevated px-3 py-2 text-xs text-fg">
              <option>— All Campaigns —</option>
            </select>
            <select className="rounded-md border border-border bg-bg-elevated px-3 py-2 text-xs text-fg">
              <option>— All Event Types —</option>
            </select>
            <select className="rounded-md border border-border bg-bg-elevated px-3 py-2 text-xs text-fg">
              <option>— All Statuses —</option>
            </select>
            <select className="rounded-md border border-border bg-bg-elevated px-3 py-2 text-xs text-fg">
              <option>— All Vendors —</option>
            </select>
          </div>
          <div className="max-w-xs relative">
            <Search className="w-4 h-4 text-fg-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Click ID, RCID, phone..."
              className="pl-9"
            />
          </div>
        </div>

        {/* Compare events (Screenshot 5) */}
        <div className="surface-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold text-fg">Compare events</div>
            <span className="text-xs text-fg-subtle">Pick 2–4 events · selected dates</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'AD VISIT (LANDING)', val: '0' },
              { label: 'CONFIRM SHOWN', val: '0' },
              { label: 'OTP VERIFY', val: '0' },
              { label: 'SUBSCRIBE SUCCESS', val: '0' },
              { label: 'CONV %', val: '0.0%' },
            ].map((c) => (
              <div key={c.label} className="p-3.5 rounded-lg border border-border bg-bg-subtle">
                <div className="text-[10px] font-semibold uppercase text-fg-muted">{c.label}</div>
                <div className="text-xl font-semibold text-fg mt-1 tabular-nums">{c.val}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Charts Row (Screenshot 6) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="surface-card p-5 space-y-3">
            <div className="text-sm font-semibold text-fg">Events over time (by hour)</div>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={emptyHourly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#6b7280' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="count" stroke="#2563eb" fill="#eff6ff" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="surface-card p-5 space-y-3">
            <div className="text-sm font-semibold text-fg">Totals (selected range)</div>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={emptyHourly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#6b7280' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Clicks Table (Screenshot 9) */}
        <div className="surface-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
            <div className="text-sm font-semibold text-fg">Clicks (one row per click ID)</div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm">
                <Download className="w-3.5 h-3.5" />
                Export (Full)
              </Button>
              <Button variant="outline" size="sm">
                XLSX
              </Button>
            </div>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>TIME</th>
                <th>CLICK ID</th>
                <th>RCID</th>
                <th>CAMPAIGN</th>
                <th>VENDOR</th>
                <th>CAMPID</th>
                <th>MSISDN</th>
                <th>LAST EVENT</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={8} className="text-center text-xs text-fg-muted py-8">
                  No session logs recorded yet.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
