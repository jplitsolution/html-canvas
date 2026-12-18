import { useEffect, useState, useCallback } from 'react'
import { useEditor } from '../context/EditorContext'
import {
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Copy,
  Trash2,
  Palette,
  Type,
  Layers,
  ArrowUp,
  ArrowDown,
} from 'lucide-react'

const EMPTY_FORMAT_STATE = {
  selectedComponent: null,
  componentType: '',
  tagName: '',
  fontSize: '16',
  color: '#000000',
  bgColor: '#ffffff',
  textAlign: 'left',
  isBold: false,
  isItalic: false,
}

function readFormatState(cmp) {
  if (!cmp) return EMPTY_FORMAT_STATE
  const tag = (cmp.get('tagName') || '').toLowerCase()
  const style = cmp.getStyle() || {}
  return {
    selectedComponent: cmp,
    tagName: tag,
    componentType: cmp.get('type') || 'default',
    fontSize: style['font-size'] ? String(parseInt(style['font-size'], 10) || 16) : '16',
    color: style.color || '#000000',
    bgColor: style['background-color'] || '#ffffff',
    textAlign: style['text-align'] || 'left',
    isBold: style['font-weight'] === 'bold' || parseInt(style['font-weight'], 10) >= 700,
    isItalic: style['font-style'] === 'italic',
  }
}

export function ContextualFormatBar() {
  const { editor } = useEditor()
  const [format, setFormat] = useState(EMPTY_FORMAT_STATE)

  const syncFromComponent = useCallback((cmp) => {
    setFormat(readFormatState(cmp))
  }, [])

  useEffect(() => {
    if (!editor) return undefined

    const onSelect = () => syncFromComponent(editor.getSelected())
    const onDeselect = () => setFormat(EMPTY_FORMAT_STATE)
    const onUpdate = () => {
      const cmp = editor.getSelected()
      if (cmp) syncFromComponent(cmp)
    }

    editor.on('component:selected', onSelect)
    editor.on('component:deselected', onDeselect)
    editor.on('component:update', onUpdate)

    const raf = requestAnimationFrame(() => {
      const current = editor.getSelected()
      if (current) syncFromComponent(current)
    })

    return () => {
      cancelAnimationFrame(raf)
      editor.off('component:selected', onSelect)
      editor.off('component:deselected', onDeselect)
      editor.off('component:update', onUpdate)
    }
  }, [editor, syncFromComponent])

  const { selectedComponent, componentType, tagName, fontSize, color, bgColor, textAlign, isBold, isItalic } =
    format

  if (!selectedComponent) return null

  const setStyleProperty = (prop, val) => {
    if (!selectedComponent) return
    const currentStyle = selectedComponent.getStyle() || {}
    selectedComponent.setStyle({ ...currentStyle, [prop]: val })
    syncFromComponent(selectedComponent)
  }

  const handleFontSizeChange = (delta) => {
    const next = Math.max(8, Math.min(120, (parseInt(fontSize, 10) || 16) + delta))
    setStyleProperty('font-size', `${next}px`)
  }

  const moveWithinParent = (delta) => {
    if (!editor || !selectedComponent) return
    const parent = selectedComponent.parent?.()
    if (!parent?.components) return
    const coll = parent.components()
    const idx = selectedComponent.index()
    const nextIdx = idx + delta
    if (nextIdx < 0 || nextIdx >= coll.length) return
    coll.remove(selectedComponent, { temporary: true })
    coll.add(selectedComponent, { at: nextIdx })
    editor.select(selectedComponent)
  }

  const handleDuplicate = () => {
    if (!editor || !selectedComponent) return
    const parent = selectedComponent.parent()
    if (parent) {
      const clone = selectedComponent.clone()
      parent.append(clone, { at: selectedComponent.index() + 1 })
      editor.select(clone)
    }
  }

  const handleDelete = () => {
    if (!editor || !selectedComponent) return
    selectedComponent.remove()
    setFormat(EMPTY_FORMAT_STATE)
  }

  const isTextElement =
    ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'span', 'a', 'button', 'label', 'b', 'strong', 'i', 'em'].includes(
      tagName,
    ) || componentType === 'text'

  return (
    <div className="tc-format-bar z-40 flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200 shadow-lg shadow-slate-900/10 text-slate-800">
      <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-bold text-slate-600 uppercase tracking-wider shrink-0">
        <Layers className="w-3 h-3 text-accent" />
        <span>{tagName || componentType}</span>
      </div>

      <div className="h-4 w-px bg-slate-200 shrink-0 mx-0.5" />

      {isTextElement && (
        <>
          <div className="flex items-center gap-0.5 bg-slate-100/80 rounded-md p-0.5">
            <button
              type="button"
              onClick={() => handleFontSizeChange(-1)}
              className="w-5 h-5 flex items-center justify-center rounded text-xs font-bold text-slate-600 hover:bg-white hover:text-slate-900 transition-colors"
              title="Decrease font size"
            >
              -
            </button>
            <span className="w-7 text-center text-[11px] font-semibold font-mono text-slate-700">
              {fontSize}
            </span>
            <button
              type="button"
              onClick={() => handleFontSizeChange(1)}
              className="w-5 h-5 flex items-center justify-center rounded text-xs font-bold text-slate-600 hover:bg-white hover:text-slate-900 transition-colors"
              title="Increase font size"
            >
              +
            </button>
          </div>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => setStyleProperty('font-weight', isBold ? '400' : '700')}
              className={`w-6 h-6 flex items-center justify-center rounded-md transition-colors ${
                isBold ? 'bg-accent-muted text-accent' : 'text-slate-600 hover:bg-slate-100'
              }`}
              title="Bold"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setStyleProperty('font-style', isItalic ? 'normal' : 'italic')}
              className={`w-6 h-6 flex items-center justify-center rounded-md transition-colors ${
                isItalic ? 'bg-accent-muted text-accent' : 'text-slate-600 hover:bg-slate-100'
              }`}
              title="Italic"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-4 w-px bg-slate-200 shrink-0 mx-0.5" />

          <div className="flex items-center gap-0.5">
            {[
              { id: 'left', icon: AlignLeft },
              { id: 'center', icon: AlignCenter },
              { id: 'right', icon: AlignRight },
              { id: 'justify', icon: AlignJustify },
            ].map(({ id, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setStyleProperty('text-align', id)}
                className={`w-6 h-6 flex items-center justify-center rounded-md transition-colors ${
                  textAlign === id ? 'bg-accent-muted text-accent' : 'text-slate-600 hover:bg-slate-100'
                }`}
                title={`Align ${id}`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>

          <div className="h-4 w-px bg-slate-200 shrink-0 mx-0.5" />
        </>
      )}

      <div className="flex items-center gap-1">
        <label className="flex items-center gap-1 cursor-pointer p-1 rounded-md hover:bg-slate-100 transition-colors" title="Text Color">
          <Type className="w-3.5 h-3.5 text-slate-600" />
          <input
            type="color"
            value={color.length === 7 ? color : '#000000'}
            onChange={(e) => setStyleProperty('color', e.target.value)}
            className="w-4 h-4 rounded border border-slate-300 cursor-pointer p-0"
          />
        </label>

        <label className="flex items-center gap-1 cursor-pointer p-1 rounded-md hover:bg-slate-100 transition-colors" title="Fill Color">
          <Palette className="w-3.5 h-3.5 text-slate-600" />
          <input
            type="color"
            value={bgColor.length === 7 ? bgColor : '#ffffff'}
            onChange={(e) => setStyleProperty('background-color', e.target.value)}
            className="w-4 h-4 rounded border border-slate-300 cursor-pointer p-0"
          />
        </label>
      </div>

      <div className="h-4 w-px bg-slate-200 shrink-0 mx-0.5" />

      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          onClick={() => moveWithinParent(-1)}
          className="p-1 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          title="Move up"
        >
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => moveWithinParent(1)}
          className="p-1 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          title="Move down"
        >
          <ArrowDown className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleDuplicate}
          className="p-1 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          title="Duplicate"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleDelete}
          className="p-1 rounded-md text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition-colors"
          title="Delete"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}

export default ContextualFormatBar
