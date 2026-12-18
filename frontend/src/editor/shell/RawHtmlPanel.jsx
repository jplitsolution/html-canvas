import { useCallback, useEffect, useState } from 'react'
import { Code2, RefreshCw, Check } from 'lucide-react'
import { getActivePageSnapshot } from '../services/exportSite'
import { transformReactComponentsInHtml } from '../utils/styleUtils'
import { ensureAllTextEditable } from '../utils/textContent'

function formatHtml(html) {
  if (!html?.trim()) return ''
  return html
    .replace(/></g, '>\n<')
    .replace(/\n{2,}/g, '\n')
    .trim()
}

export function RawHtmlPanel({ editor, active }) {
  const [code, setCode] = useState('')
  const [isDirty, setIsDirty] = useState(false)
  const [applyError, setApplyError] = useState(null)
  const [applying, setApplying] = useState(false)

  const syncFromEditor = useCallback(() => {
    if (!editor) return
    const snapshot = getActivePageSnapshot(editor)
    const formattedHtml = formatHtml(snapshot.html)
    const currentCss = snapshot.css || ''
    const combinedCode = `<style>\n${currentCss}\n</style>\n\n${formattedHtml}`
    setCode(combinedCode)
    setIsDirty(false)
    setApplyError(null)
  }, [editor])

  useEffect(() => {
    if (!editor || !active) return undefined
    const initTimer = setTimeout(syncFromEditor, 0)

    const onChange = () => {
      if (!isDirty) syncFromEditor()
    }

    editor.on('component:update', onChange)
    editor.on('component:add', onChange)
    editor.on('component:remove', onChange)
    editor.on('page:select', onChange)

    return () => {
      clearTimeout(initTimer)
      editor.off('component:update', onChange)
      editor.off('component:add', onChange)
      editor.off('component:remove', onChange)
      editor.off('page:select', onChange)
    }
  }, [editor, active, isDirty, syncFromEditor])

  const handleApply = async () => {
    if (!editor) return
    setApplying(true)
    setApplyError(null)

    try {
      let parsedCss = ''
      let parsedHtml = code

      const styleMatch = code.match(/<style>([\s\S]*?)<\/style>([\s\S]*)/i)
      if (styleMatch) {
        parsedCss = styleMatch[1].trim()
        parsedHtml = styleMatch[2].trim()
      } else {
        const tempDiv = document.createElement('div')
        tempDiv.innerHTML = code
        const styles = tempDiv.querySelectorAll('style')
        styles.forEach((s) => {
          parsedCss += s.innerHTML + '\n'
          s.remove()
        })
        parsedHtml = tempDiv.innerHTML
      }

      editor.setStyle(parsedCss)
      const compiled = transformReactComponentsInHtml(parsedHtml)
      editor.setComponents(compiled)
      ensureAllTextEditable(editor)

      setIsDirty(false)
    } catch (err) {
      setApplyError(err instanceof Error ? err.message : 'Failed to apply changes')
    } finally {
      setApplying(false)
    }
  }

  const lineCount = code ? code.split('\n').length : 1

  return (
    <div className="flex flex-col h-full min-h-0 gap-2">
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
          <Code2 className="w-3.5 h-3.5 text-accent" />
          <span>HTML &amp; CSS</span>
          {isDirty && (
            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold uppercase">
              Modified
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={syncFromEditor}
          title="Refresh from canvas"
          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="relative flex-1 min-h-0">
        <textarea
          value={code}
          onChange={(e) => {
            setCode(e.target.value)
            setIsDirty(true)
            setApplyError(null)
          }}
          spellCheck={false}
          className="absolute inset-0 w-full h-full resize-none rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-mono text-[11px] leading-relaxed p-3 focus:outline-none focus:bg-white focus:ring-2 focus:ring-accent/20 focus:border-accent"
          placeholder={'<style>\n/* CSS */\n</style>\n<!-- HTML -->'}
        />
      </div>

      <div className="flex items-center justify-between gap-2 shrink-0 text-[10px] text-slate-400 font-mono">
        <span>{lineCount} line{lineCount === 1 ? '' : 's'}</span>
        <span>{code.length.toLocaleString()} chars</span>
      </div>

      {applyError && (
        <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 shrink-0">
          {applyError}
        </p>
      )}

      <button
        type="button"
        onClick={handleApply}
        disabled={!isDirty || applying || !editor}
        className="flex items-center justify-center gap-1.5 w-full py-2 rounded-lg text-xs font-semibold bg-accent text-white hover:bg-accent-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
      >
        <Check className="w-3.5 h-3.5" />
        {applying ? 'Applying…' : 'Apply to Canvas'}
      </button>
    </div>
  )
}

export default RawHtmlPanel
