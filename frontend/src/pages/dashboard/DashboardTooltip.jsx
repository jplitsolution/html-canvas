import { formatChartLabel } from '../../utils/date'

export function DashboardTooltip({ active, payload, label, hourly }) {
  if (!active || !payload || !payload.length) return null
  const displayLabel =
    payload[0]?.payload?.label || (label != null ? formatChartLabel(label, { hourly }) : '')

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/95 p-3 text-white shadow-xl backdrop-blur-md">
      <p className="text-[11px] font-medium text-slate-400">{displayLabel}</p>
      <div className="mt-2 space-y-1">
        {payload.map((item, idx) => (
          <p key={idx} className="text-xs font-semibold flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5" style={{ color: item.color || item.fill }}>
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: item.color || item.fill }}
              />
              {item.name}:
            </span>
            <span className="font-mono text-slate-200">{item.value?.toLocaleString()}</span>
          </p>
        ))}
      </div>
    </div>
  )
}
