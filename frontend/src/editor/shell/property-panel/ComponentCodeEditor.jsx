import { useState, useMemo } from 'react'
import { formatHtml } from './constants'

export function ComponentCodeEditor({ selected, editor, update }) {
  const initialCode = useMemo(() => {
    const el = selected?.getEl?.()
    return el ? formatHtml(el.outerHTML) : formatHtml(selected?.toHTML?.() || '')
  }, [selected])

  const [draft, setDraft] = useState(null)
  const code = draft ?? initialCode
  const isDirty = draft !== null && draft !== initialCode

  const applyCode = () => {
    try {
      const newComp = selected.replaceWith(code)
      if (Array.isArray(newComp)) {
        editor.select(newComp[0])
      } else {
        editor.select(newComp)
      }
      setDraft(null)
      update()
    } catch (err) {
      console.error('Failed to apply component code', err)
    }
  }

  return (
    <div className="pt-3 border-t border-slate-200 space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
          Component HTML
        </h3>
      </div>
      <textarea
        value={code}
        onChange={(e) => setDraft(e.target.value)}
        spellCheck={false}
        className="w-full h-32 text-[11px] font-mono p-2.5 bg-slate-50 text-slate-800 border border-slate-200 rounded-lg resize-y focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent"
      />
      {isDirty && (
        <button
          type="button"
          onClick={applyCode}
          className="w-full py-1.5 text-xs font-semibold bg-accent text-white rounded-lg hover:bg-accent-hover transition-colors"
        >
          Apply Code
        </button>
      )}
    </div>
  )
}
