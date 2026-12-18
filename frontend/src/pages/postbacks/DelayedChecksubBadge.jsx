export function DelayedChecksubBadge({ status, outcome }) {
  const base = 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold'
  const out = String(outcome || '').toUpperCase()
  if (
    out === 'ACTIVE' ||
    out === 'ACTIVE_SUBSCRIBER' ||
    out === 'ACTIVESUBSCRIBER' ||
    (status === 'completed' && (out === 'ACTIVE' || out === 'ACTIVE_SUBSCRIBER'))
  ) {
    return <span className={`${base} bg-emerald-50 text-emerald-700`}>✓ ACTIVE</span>
  }
  if (out === 'GRACE') {
    return <span className={`${base} bg-amber-50 text-amber-800`}>⚡ GRACE</span>
  }
  if (out === 'PARKING') {
    return <span className={`${base} bg-orange-50 text-orange-800`}>⊘ PARKING</span>
  }
  if (out === 'PENDING' && status !== 'pending') {
    return <span className={`${base} bg-amber-50 text-amber-800`}>⏱ PENDING</span>
  }
  if (out === 'SUSPENDED') {
    return <span className={`${base} bg-rose-50 text-rose-800`}>✕ SUSPENDED</span>
  }
  if (status === 'pending') {
    return <span className={`${base} bg-amber-50 text-amber-700`}>⏱ Pending</span>
  }
  if (status === 'failed' || out) {
    return <span className={`${base} bg-rose-50 text-rose-700`}>✕ {outcome || 'Failed'}</span>
  }
  return <span className="text-xs text-slate-400">—</span>
}
