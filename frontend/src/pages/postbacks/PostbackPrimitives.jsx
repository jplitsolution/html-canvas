import { CardVectorAccent } from '../../components/ui/WorkspaceBackdrop'

function ynClass(ok, fail) {
  if (fail) return 'bg-rose-50 text-rose-700 border-rose-200'
  if (ok) return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  return 'bg-amber-50 text-amber-800 border-amber-200'
}

export function PostbackStatusFlag({ label, yes, fail, extra }) {
  const text = fail ? 'FAIL' : yes ? 'YES' : 'NO'
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${ynClass(yes, fail)}`}
      title={extra || label}
    >
      <span className="uppercase tracking-wide text-[10px] opacity-70">{label}</span>
      {text}
    </span>
  )
}

export function PostbackKpiCard({ label, value, hint, icon: IconComponent, fallback = '—' }) {
  return (
    <div className="group relative overflow-hidden bg-white/95 backdrop-blur-xs border border-slate-200/90 rounded-2xl px-4 py-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-blue-600 to-sky-400 opacity-80" />
      <CardVectorAccent tone="blue" />
      <div className="relative flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
            {value ?? fallback}
          </p>
          {hint ? <p className="mt-1 text-[11px] text-slate-400">{hint}</p> : null}
        </div>
        {IconComponent ? (
          <div className="rounded-lg bg-blue-50 p-2 text-blue-600 ring-1 ring-blue-500/15">
            <IconComponent className="w-4 h-4" />
          </div>
        ) : null}
      </div>
    </div>
  )
}
