import {
  Save,
  Eye,
  Undo2,
  Redo2,
  Monitor,
  Tablet,
  Smartphone,
  ZoomIn,
  ZoomOut,
  ArrowLeft,
  Download,
  ChevronDown,
  Maximize,
  Sparkles,
  CheckCircle2,
  Clock,
  Layers,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useEditor } from '../context/EditorContext'
import { setCanvasZoom, getCanvasZoom, syncCanvasFrameHeight } from '../plugins/canvasEnhancements'
import { funnelPageLabel, getEditorPageNavItems } from '../../services/api/campaigns'
import { campaignEditPath } from '../../utils/routes'
import useStore from '../../store/useStore'

const ZOOM_PRESETS = [50, 75, 100, 125, 150]

export function EditorToolbar({
  projectTitle,
  breadcrumbLabel,
  breadcrumbHref,
  isDirty,
  saving,
  onSave,
  onPreview,
  onPublish,
  onExportCurrent,
  onExportAll,
}) {
  const {
    editor,
    device,
    setDevice,
    switchDevice,
    zoom,
    setZoom,
    customWidth,
    customHeight,
    setCustomWidth,
    setCustomHeight,
    funnelPageType,
    verificationMode,
    step,
    campaignId,
    countryCode,
    operatorCode,
  } = useEditor()
  const navigate = useNavigate()
  const campaign = useStore((s) => s.campaign)
  const campaignPages = campaign?.pages
  const [menu, setMenu] = useState(null)
  const exportRef = useRef(null)
  const pagesRef = useRef(null)
  const zoomRef = useRef(null)

  useEffect(() => {
    if (!menu) return undefined
    const close = (e) => {
      const inExport = exportRef.current && exportRef.current.contains(e.target)
      const inPages = pagesRef.current && pagesRef.current.contains(e.target)
      const inZoom = zoomRef.current && zoomRef.current.contains(e.target)
      if (!inExport && !inPages && !inZoom) setMenu(null)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menu])

  const currentPage = String(funnelPageType || '').toUpperCase()
  const currentStep = String(step || '').toLowerCase()
  const pageNavItems = getEditorPageNavItems(campaign, verificationMode)
  const currentPageLabel = currentPage
    ? funnelPageLabel(currentPage, verificationMode, currentStep)
    : 'Pages'
  const pagesWithContent = new Set(
    (campaignPages || [])
      .filter((page) => page.hasContent)
      .map((page) => String(page.pageType || '').toUpperCase()),
  )

  const openPage = async (item) => {
    setMenu(null)
    const next = String(item?.pageType || '').toUpperCase()
    if (!next || !campaignId) return
    const nextStep = item?.step ? String(item.step).toLowerCase() : ''
    const samePage = next === currentPage
    const sameStep = (nextStep || '') === (currentStep || '')
    if (samePage && sameStep) return
    if (isDirty && onSave) await onSave()
    navigate(
      campaignEditPath(
        countryCode,
        operatorCode,
        campaignId,
        next,
        nextStep ? { step: nextStep } : null,
      ),
    )
  }

  const applyZoomLevel = (nextZoom) => {
    if (!editor) return
    const clamped = Math.min(150, Math.max(50, nextZoom))
    setCanvasZoom(editor, clamped)
    setZoom(clamped)
    syncCanvasFrameHeight(editor)
  }

  const handleZoom = (delta) => {
    if (!editor) return
    applyZoomLevel(getCanvasZoom(editor) + delta)
  }

  const devices = [
    { id: 'Desktop', icon: Monitor, label: 'Desktop' },
    { id: 'Mobile', icon: Smartphone, label: 'Phone' },
    { id: 'Tablet', icon: Tablet, label: 'Tablet' },
    { id: 'Custom', icon: Maximize, label: 'Custom' },
  ]

  return (
    <header className="tc-toolbar shrink-0 h-13 flex items-center justify-between gap-3 px-3.5 bg-[#0f172a] text-slate-100 border-b border-slate-800 relative z-30 select-none">
      {/* Left: Navigation, Brand Mark & Document Status */}
      <div className="flex items-center gap-2.5 min-w-0">
        <Link
          to={breadcrumbHref || '/markets'}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors text-xs font-semibold shrink-0"
          title="Back to campaign"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden md:inline">Back</span>
        </Link>

        <div className="h-5 w-px bg-slate-800 shrink-0" />

        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center shadow-sm shadow-blue-950/50 shrink-0">
            <Layers className="w-4 h-4 text-white" />
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-xs sm:text-sm font-bold text-white truncate tracking-tight">
                {projectTitle || 'Untitled Page'}
              </h1>
              <span
                className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 border ${
                  saving
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30 animate-pulse'
                    : isDirty
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                      : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                }`}
              >
                {saving ? (
                  <>
                    <Clock className="w-2.5 h-2.5" /> Saving…
                  </>
                ) : isDirty ? (
                  'Unsaved'
                ) : (
                  <>
                    <CheckCircle2 className="w-2.5 h-2.5" /> Saved
                  </>
                )}
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium truncate">
              {breadcrumbLabel ? `${breadcrumbLabel} · Page Studio` : 'Page Studio'}
            </span>
          </div>
        </div>
      </div>

      {/* Center: Device Viewport & Zoom */}
      <div className="hidden lg:flex items-center gap-2.5">
        {funnelPageType ? (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700/80 text-slate-200 text-xs font-semibold">
            <Smartphone className="w-3.5 h-3.5 text-blue-400" />
            <span>Mobile 375px</span>
          </div>
        ) : (
          <div className="flex items-center gap-1 bg-slate-800/90 p-0.5 rounded-lg border border-slate-700/80">
            {devices.map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (switchDevice) switchDevice(id)
                  else {
                    editor?.setDevice(id)
                    setDevice(id)
                  }
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  device === id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}

            {device === 'Custom' && (
              <div className="flex items-center gap-1 ml-1 bg-slate-900 px-2 py-0.5 rounded-md border border-slate-700">
                <input
                  type="number"
                  value={customWidth}
                  onChange={(e) => setCustomWidth(e.target.value)}
                  className="w-11 text-[11px] text-white bg-transparent text-center focus:outline-none font-mono"
                  placeholder="W"
                  title="Width (px)"
                />
                <span className="text-slate-500 text-[11px]">×</span>
                <input
                  type="number"
                  value={customHeight}
                  onChange={(e) => setCustomHeight(e.target.value)}
                  className="w-11 text-[11px] text-white bg-transparent text-center focus:outline-none font-mono"
                  placeholder="H"
                  title="Height (px)"
                />
              </div>
            )}
          </div>
        )}

        {/* Zoom Bar with Quick Presets */}
        <div className="relative" ref={zoomRef}>
          <div className="flex items-center gap-0.5 px-1 py-0.5 rounded-lg bg-slate-800/90 border border-slate-700/80">
            <button
              type="button"
              onClick={() => handleZoom(-10)}
              className="p-1 rounded-md text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMenu((m) => (m === 'zoom' ? null : 'zoom'))}
              className="px-1.5 py-0.5 text-[11px] font-semibold text-slate-200 hover:text-white font-mono rounded hover:bg-white/[0.08] transition-colors flex items-center gap-0.5 cursor-pointer"
              title="Zoom presets"
            >
              {zoom}%
              <ChevronDown className="w-2.5 h-2.5 opacity-60" />
            </button>
            <button
              type="button"
              onClick={() => handleZoom(10)}
              className="p-1 rounded-md text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
          {menu === 'zoom' && (
            <div className="absolute left-1/2 -translate-x-1/2 top-full mt-1.5 z-50 w-24 py-1 rounded-xl border border-slate-200 bg-white shadow-xl text-slate-800">
              {ZOOM_PRESETS.map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => {
                    applyZoomLevel(z)
                    setMenu(null)
                  }}
                  className={`w-full text-left px-3 py-1.5 text-xs font-mono flex items-center justify-between hover:bg-slate-50 cursor-pointer ${
                    zoom === z ? 'text-accent font-bold bg-accent-muted/40' : 'text-slate-700'
                  }`}
                >
                  <span>{z}%</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: History, Page Switcher, Preview, Export & Primary Save */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="flex items-center gap-0.5 bg-slate-800/90 p-0.5 rounded-lg border border-slate-700/80">
          <button
            type="button"
            onClick={() => editor?.UndoManager.undo()}
            className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor?.UndoManager.redo()}
            className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {campaignId && (
          <div className="relative" ref={pagesRef}>
            <button
              type="button"
              onClick={() => setMenu((open) => (open === 'pages' ? null : 'pages'))}
              disabled={saving}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 bg-slate-800/90 border border-slate-700/80 hover:bg-slate-700/80 hover:text-white transition-colors max-w-[11rem] disabled:opacity-50 cursor-pointer"
              title={currentPageLabel}
            >
              <span className="truncate">{currentPageLabel}</span>
              <ChevronDown className="w-3 h-3 opacity-60 shrink-0" />
            </button>
            {menu === 'pages' && (
              <div className="absolute right-0 top-full mt-1.5 z-50 min-w-[220px] py-1.5 rounded-xl border border-slate-200 bg-white text-slate-800 shadow-xl overflow-hidden">
                <p className="px-3.5 pt-1 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Switch funnel page
                </p>
                {pageNavItems.map((item) => {
                  const itemStep = String(item.step || '').toLowerCase()
                  const effectiveStep =
                    currentPage === 'OTP' ? currentStep || 'number' : currentStep
                  const active =
                    item.pageType === currentPage &&
                    (itemStep ? itemStep === effectiveStep : !itemStep)
                  return (
                    <button
                      key={item.key}
                      type="button"
                      className={`w-full text-left px-3.5 py-2 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-accent-muted text-accent'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                      onClick={() => openPage(item)}
                    >
                      <span className="flex-1 truncate">{item.label}</span>
                      {pagesWithContent.has(item.pageType) && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"
                          title="Has saved content"
                        />
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onPreview}
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 bg-slate-800/90 border border-slate-700/80 hover:bg-slate-700/80 hover:text-white transition-colors cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 text-slate-400" />
          <span>Preview</span>
        </button>

        <div className="relative hidden sm:block" ref={exportRef}>
          <button
            type="button"
            onClick={() => setMenu((open) => (open === 'export' ? null : 'export'))}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 bg-slate-800/90 border border-slate-700/80 hover:bg-slate-700/80 hover:text-white transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            <span>Export</span>
            <ChevronDown className="w-3 h-3 opacity-60" />
          </button>
          {menu === 'export' && (
            <div className="absolute right-0 top-full mt-1.5 z-50 min-w-[190px] py-1.5 rounded-xl border border-slate-200 bg-white text-slate-800 shadow-xl overflow-hidden">
              <button
                type="button"
                className="w-full text-left px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                onClick={() => {
                  setMenu(null)
                  onExportCurrent()
                }}
              >
                Current page (.html)
              </button>
              <button
                type="button"
                className="w-full text-left px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                onClick={() => {
                  setMenu(null)
                  onExportAll()
                }}
              >
                All pages (.zip)
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 bg-slate-800/90 border border-slate-700/80 hover:bg-slate-700/80 hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5 text-slate-400" />
          <span className="hidden sm:inline">Save</span>
        </button>

        <button
          type="button"
          onClick={onPublish}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-sm shadow-blue-950/50 transition-all active:scale-[0.98] cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Save &amp; preview</span>
        </button>
      </div>
    </header>
  )
}

export default EditorToolbar
