import { formatChartLabel, DEFAULT_TIMEZONE } from '../../utils/date'
import { CardVectorAccent } from '../../components/ui/WorkspaceBackdrop'

export function SectionCard({ title, children, actions, className = '' }) {
  return (
    <div
      className={`bg-white/95 backdrop-blur-xs border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden hover:border-slate-300/90 transition-all duration-200 ${className}`}
    >
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50/80 via-white to-white">
        <div className="flex items-center gap-2.5">
          <span className="w-1.5 h-3.5 bg-blue-600 rounded-full" />
          <h2 className="text-sm font-bold text-slate-800">{title}</h2>
        </div>
        {actions}
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}

export function StatCard({
  label,
  value,
  hint,
  icon: IconComponent,
  colorClass = 'from-blue-600 to-sky-400',
  tone = 'blue',
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-xs p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className={`absolute top-0 left-0 h-[3px] w-full bg-gradient-to-r ${colorClass}`} />
      <CardVectorAccent tone={tone} />
      <div className="relative flex items-center justify-between">
        <div>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{label}</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">{value}</p>
          {hint ? <p className="text-[11px] text-slate-400 mt-1 font-medium">{hint}</p> : null}
        </div>
        {IconComponent && (
          <div className="rounded-xl p-3 bg-slate-50 border border-slate-200/70 text-slate-500 transition-transform duration-200 group-hover:scale-105">
            <IconComponent className="w-5 h-5 text-slate-600" />
          </div>
        )}
      </div>
    </div>
  )
}

export function CustomTooltip({ active, payload, label, hourly }) {
  if (!active || !payload || !payload.length) return null
  const displayLabel =
    payload[0]?.payload?.label ||
    (label != null ? formatChartLabel(label, { hourly, timezone: DEFAULT_TIMEZONE }) : '')

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/95 p-3 text-white shadow-xl backdrop-blur-md">
      <p className="text-[10px] font-semibold text-slate-300">{displayLabel}</p>
      <div className="mt-1.5 space-y-1">
        {payload.map((entry) => (
          <p key={entry.dataKey || entry.name} className="text-xs font-bold flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ background: entry.color }} />
            {entry.name || 'Events'}:{' '}
            <span className="font-mono text-blue-300">{entry.value ?? 0}</span>
          </p>
        ))}
      </div>
    </div>
  )
}
