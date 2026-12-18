import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  Copy,
  PanelRightClose,
  PanelRightOpen,
  SlidersHorizontal,
  Trash2,
  MousePointer2,
} from 'lucide-react'
import { useEditor } from '../context/EditorContext'
import { getComponentKind } from '../utils/blockActions'
import { getFlowElementInfo } from '../utils/funnelGuide'
import { mountAdvancedPanels, ensureComponentStylable } from '../utils/mountAdvancedPanels'
import { KIND_LABELS } from './property-panel/constants'
import { usePropsCollapsed, usePropsWidth } from './property-panel/usePanelLayout'
import { ComponentCodeEditor } from './property-panel/ComponentCodeEditor'
import { InputFieldControls } from './property-panel/InputFieldControls'
import {
  TextInspector,
  ButtonInspector,
  ImageInspector,
  HotspotInspector,
  SectionInspector,
} from './property-panel/InspectorSections'

export function PropertyPanel() {
  const { editor, selectionVersion, advancedMode, setAdvancedMode, refreshSelection } = useEditor()
  const styleHostRef = useRef(null)
  const traitHostRef = useRef(null)
  const [anchorError, setAnchorError] = useState(null)
  const { collapsed, toggleCollapsed } = usePropsCollapsed()
  const { width: propsWidth, startResize } = usePropsWidth(advancedMode)

  const selected = editor?.getSelected()
  const kind = editor && selected ? getComponentKind(selected) : 'none'
  const flowInfo = selected ? getFlowElementInfo(selected.getAttributes?.() || {}) : null
  const panelStyle = { width: propsWidth }

  const resizeHandle = (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize properties panel"
      title="Drag edge to resize"
      onMouseDown={startResize}
      className="absolute left-0 top-0 bottom-0 w-1.5 -ml-0.5 cursor-ew-resize z-20 group hover:bg-accent/25 active:bg-accent/40 transition-colors"
    >
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-8 rounded-full bg-slate-300 group-hover:bg-accent opacity-70" />
    </div>
  )

  useEffect(() => {
    const timer = setTimeout(() => setAnchorError(null), 0)
    return () => clearTimeout(timer)
  }, [selectionVersion])

  useLayoutEffect(() => {
    if (!editor || !advancedMode || collapsed) return
    const cmp = editor.getSelected()
    if (!cmp || getComponentKind(cmp) === 'none') return

    ensureComponentStylable(cmp)
    if (styleHostRef.current) styleHostRef.current.id = 'tc-advanced-styles'
    if (traitHostRef.current) traitHostRef.current.id = 'tc-advanced-traits'
    mountAdvancedPanels(editor, cmp)
  }, [editor, advancedMode, selectionVersion, collapsed])

  if (collapsed) {
    const label = !editor
      ? 'Inspector'
      : selected && kind !== 'none'
        ? KIND_LABELS[kind] || 'Element'
        : 'Inspector'
    return (
      <aside className="tc-properties w-11 shrink-0 border-l border-slate-800 bg-[#0f172a] flex flex-col items-center py-3 gap-3 z-20 select-none">
        <button
          type="button"
          onClick={toggleCollapsed}
          title="Expand Inspector"
          className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
        >
          <PanelRightOpen className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={toggleCollapsed}
          title="Expand Inspector"
          className="flex-1 w-full flex items-start justify-center pt-2 group cursor-pointer"
        >
          <span
            className="text-[10px] font-bold uppercase tracking-widest text-slate-400 group-hover:text-white whitespace-nowrap select-none transition-colors"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          >
            {label}
          </span>
        </button>
      </aside>
    )
  }

  if (!editor) {
    return (
      <aside
        className="tc-properties shrink-0 border-l border-slate-200 bg-white p-4 relative z-20 select-none"
        style={panelStyle}
      >
        {resizeHandle}
        <div className="animate-pulse space-y-3">
          <div className="h-4 w-24 bg-slate-200 rounded" />
          <div className="h-24 bg-slate-100 rounded-xl" />
          <div className="h-24 bg-slate-100 rounded-xl" />
        </div>
      </aside>
    )
  }

  const update = () => {
    refreshSelection()
  }

  if (!selected || kind === 'none') {
    return (
      <aside
        className="tc-properties shrink-0 border-l border-slate-200 bg-white flex flex-col relative z-20 select-none"
        style={panelStyle}
      >
        {resizeHandle}
        <div className="px-3.5 py-2.5 border-b border-slate-200/80 flex items-center justify-between gap-2 bg-slate-50/70">
          <h2 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
            Inspector
          </h2>
          <button
            type="button"
            onClick={toggleCollapsed}
            title="Collapse Inspector"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition-colors"
          >
            <PanelRightClose className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-11 h-11 rounded-2xl bg-accent-muted text-accent flex items-center justify-center mb-3">
            <MousePointer2 className="w-5 h-5" />
          </div>
          <p className="text-xs font-bold text-slate-800">Select an element</p>
          <p className="text-[11px] text-slate-500 mt-1 max-w-[210px] leading-relaxed">
            Click any section, text, image, input, or button on the canvas to edit its properties.
          </p>
        </div>
      </aside>
    )
  }

  const tagName = String(selected.get?.('tagName') || '').toLowerCase()

  return (
    <aside
      className="tc-properties shrink-0 border-l border-slate-200 bg-slate-50/50 flex flex-col overflow-hidden relative z-20"
      style={panelStyle}
    >
      {resizeHandle}

      {/* Inspector Header */}
      <div className="px-3 py-2.5 border-b border-slate-200 bg-white flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0 flex items-center gap-2">
          <span className="px-2 py-0.5 rounded-md bg-accent-muted text-accent text-[10px] font-bold uppercase tracking-wide shrink-0">
            {KIND_LABELS[kind] || 'Element'}
          </span>
          {tagName && (
            <span className="text-[11px] font-mono text-slate-400 truncate">&lt;{tagName}&gt;</span>
          )}
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            title="Duplicate element"
            onClick={() => editor.runCommand('tc-duplicate')}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Delete element"
            onClick={() => editor.runCommand('tc-delete')}
            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleCollapsed}
            title="Collapse Inspector"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <PanelRightClose className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Inspector Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {flowInfo && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-2.5 space-y-1">
            <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
              <span className="inline-block w-2 h-2 rounded-full bg-amber-500 shrink-0" />
              {flowInfo.label}
            </p>
            <p className="text-[11px] text-amber-800/80 leading-relaxed">{flowInfo.description}</p>
          </div>
        )}

        {kind === 'input' && <InputFieldControls selected={selected} editor={editor} update={update} />}
        {kind === 'text' && <TextInspector selected={selected} editor={editor} update={update} />}
        {kind === 'button' && <ButtonInspector selected={selected} editor={editor} update={update} />}
        {kind === 'image' && <ImageInspector selected={selected} editor={editor} update={update} />}
        {kind === 'hotspot' && <HotspotInspector selected={selected} editor={editor} update={update} />}
        {(kind === 'section' || kind === 'generic') && (
          <SectionInspector
            selected={selected}
            editor={editor}
            update={update}
            anchorError={anchorError}
            setAnchorError={setAnchorError}
          />
        )}

        {/* Advanced Toggle Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
          <label className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
            <span className="flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
              Advanced CSS &amp; HTML
            </span>
            <input
              type="checkbox"
              checked={advancedMode}
              onChange={(e) => setAdvancedMode(e.target.checked)}
              className="rounded border-slate-300 text-accent h-3.5 w-3.5"
            />
          </label>
          {advancedMode && (
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <p className="text-[11px] text-slate-400 leading-snug">
                Drag the left edge of the panel wider for extra room.
              </p>
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2">
                  Component settings
                </h3>
                <div ref={traitHostRef} className="tc-advanced-traits-host" />
              </div>
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2">
                  CSS styles
                </h3>
                <div ref={styleHostRef} className="tc-advanced-styles-host" />
              </div>
              <ComponentCodeEditor selected={selected} editor={editor} update={update} />
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}

export function PropertyPanelConnected() {
  return <PropertyPanel />
}

export default PropertyPanel
