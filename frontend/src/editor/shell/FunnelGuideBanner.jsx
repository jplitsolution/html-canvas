import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, Plus, ShieldAlert } from 'lucide-react'
import { useEditor } from '../context/EditorContext'
import { insertFunnelPart, validateFunnelPage } from '../utils/funnelGuide'

export function FunnelGuideBanner({ pageType }) {
  const { editor, verificationMode, step } = useEditor()
  const [expanded, setExpanded] = useState(false)
  const [status, setStatus] = useState(() => validateFunnelPage(editor, pageType, verificationMode, step))

  useEffect(() => {
    if (!editor || !pageType) return undefined

    let lastKey = ''

    const refresh = () => {
      const next = validateFunnelPage(editor, pageType, verificationMode, step)
      setStatus(next)

      const key = `${next.ok}:${next.missing.map((m) => m.id).join(',')}`
      if (key === lastKey) return
      lastKey = key

      if (next.ok) {
        console.log(
          `%c[Funnel Check] PASS — ${pageType}`,
          'color:#059669;font-weight:bold',
          next.guide?.required?.length
            ? { required: next.guide.required.map((r) => r.label), missing: [] }
            : { note: 'No required parts on this page' },
        )
      } else {
        console.warn(
          `%c[Funnel Check] FAIL — ${pageType}`,
          'color:#d97706;font-weight:bold',
          {
            missing: next.missing.map((m) => ({ id: m.id, label: m.label, why: m.why })),
            required: next.guide?.required?.map((r) => r.label) || [],
          },
        )
      }
    }

    const timer = setTimeout(refresh, 0)
    editor.on('component:add', refresh)
    editor.on('component:remove', refresh)
    editor.on('component:update', refresh)
    editor.on('change:changesCount', refresh)

    return () => {
      clearTimeout(timer)
      editor.off('component:add', refresh)
      editor.off('component:remove', refresh)
      editor.off('component:update', refresh)
      editor.off('change:changesCount', refresh)
    }
  }, [editor, pageType, verificationMode, step])

  const { guide, ok, missing } = status
  if (!pageType || !guide) return null

  const handleAddBack = (req) => {
    insertFunnelPart(editor, req.snippet)
    setStatus(validateFunnelPage(editor, pageType, verificationMode, step))
  }

  return (
    <div
      className={`shrink-0 border-b px-4 py-1.5 transition-colors ${
        ok
          ? 'bg-white/95 border-slate-200/80'
          : 'bg-amber-50/95 border-amber-200'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          {ok ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold shrink-0">
              <CheckCircle2 className="w-3 h-3" />
              Ready
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-800 text-[11px] font-semibold shrink-0">
              <ShieldAlert className="w-3 h-3" />
              Action needed
            </span>
          )}
          <span className="text-xs font-semibold text-slate-800 truncate">{guide.title}</span>
          {ok && (
            <span className="hidden md:inline text-[11px] text-slate-400 truncate">
              — {guide.required.length > 0 ? 'All required funnel parts present' : 'Fully customizable'}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-900 px-2 py-1 rounded-md hover:bg-slate-100 transition-colors shrink-0"
          aria-expanded={expanded}
        >
          <span>{expanded ? 'Hide guide' : 'Page guide'}</span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {!ok && (
        <div className="mt-1.5 pb-1 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-amber-800 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            Missing: {missing.map((m) => m.label).join(', ')}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {missing.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => handleAddBack(m)}
                title={`Add ${m.label} back to the page`}
                className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-amber-700 transition-colors"
              >
                <Plus className="w-3 h-3" />
                Add {m.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {expanded && (
        <div className="mt-2 mb-1 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 text-xs">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <p className="font-semibold text-slate-800 mb-1">Safe to change</p>
            <ul className="text-slate-600 space-y-0.5 list-disc pl-4">
              {guide.canChange.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          {guide.required.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
              <p className="font-semibold text-slate-800 mb-1">Required parts</p>
              <ul className="space-y-1">
                {guide.required.map((req) => {
                  const present = !missing.some((m) => m.id === req.id)
                  return (
                    <li key={req.id} className="flex gap-1.5">
                      {present ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      )}
                      <span className={present ? 'text-slate-600' : 'text-amber-800 font-medium'}>
                        <strong className="font-semibold text-slate-800">{req.label}</strong> — {req.why}
                        {!present && (
                          <button
                            type="button"
                            onClick={() => handleAddBack(req)}
                            className="ml-1.5 inline-flex items-center gap-0.5 rounded bg-amber-600 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-amber-700 align-middle"
                          >
                            <Plus className="w-2.5 h-2.5" />
                            Add
                          </button>
                        )}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
          {Array.isArray(guide.optional) && guide.optional.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
              <p className="font-semibold text-slate-800 mb-1">Optional helpers</p>
              <ul className="space-y-1">
                {guide.optional.map((opt) => (
                  <li key={opt.id} className="flex gap-1.5 text-slate-600">
                    <span>
                      <strong className="font-semibold text-slate-800">{opt.label}</strong> — {opt.why}
                      {opt.snippet && (
                        <button
                          type="button"
                          onClick={() => handleAddBack(opt)}
                          className="ml-1.5 inline-flex items-center gap-0.5 rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 hover:border-accent hover:text-accent align-middle"
                        >
                          <Plus className="w-2.5 h-2.5" />
                          Add
                        </button>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default FunnelGuideBanner
