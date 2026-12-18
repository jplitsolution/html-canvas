import { EditorToolbar } from './EditorToolbar'
import { EditorSidebar } from './EditorSidebar'
import { PropertyPanelConnected } from './PropertyPanel'
import { FunnelGuideBanner } from './FunnelGuideBanner'
import { ContextualFormatBar } from './ContextualFormatBar'
import { useEditor } from '../context/EditorContext'
import { LayoutTemplate, Sparkles, PenTool, Monitor, Smartphone, Tablet } from 'lucide-react'
import {
  STARTER_TEMPLATES,
  HOME_STARTER_TEMPLATES,
  OTP_STARTER_TEMPLATES,
  CONFIRM_STARTER_TEMPLATES,
} from '../templates/starterTemplates'
import { applyStarterHtml, applyStarterTemplate } from '../utils/blockActions'
import useStore from '../../store/useStore'

export function EditorShell({
  projectTitle,
  breadcrumbLabel,
  breadcrumbHref,
  funnelPageType,
  isDirty,
  saving,
  canvasRef,
  onSave,
  onPreview,
  onPublish,
  onExportCurrent,
  onExportAll,
}) {
  const {
    isEmpty,
    dragDebug,
    device,
    zoom,
    editor,
    customWidth,
    customHeight,
    setCustomWidth,
    setCustomHeight,
    campaignId,
  } = useEditor()
  const updateCampaign = useStore((s) => s.updateCampaign)

  const isMobile = device === 'Mobile'
  const isTablet = device === 'Tablet'
  const isCustom = device === 'Custom'

  const handleDragStart = (e, type) => {
    e.preventDefault()
    e.stopPropagation()

    const startX = e.clientX
    const startY = e.clientY
    const startW = parseInt(customWidth || '500', 10)
    const startH = customHeight ? parseInt(customHeight, 10) : 800

    const onMouseMove = (moveEvent) => {
      if (type === 'width' || type === 'both') {
        const deltaX = moveEvent.clientX - startX
        const newW = Math.max(320, startW + deltaX * 2)
        setCustomWidth(newW.toString())
      }
      if (type === 'height' || type === 'both') {
        const deltaY = moveEvent.clientY - startY
        const newH = Math.max(200, startH + deltaY)
        setCustomHeight(newH.toString())
      }
    }

    const onMouseUp = () => {
      document.body.classList.remove('tc-is-dragging')
      document.removeEventListener('mousemove', onMouseMove)
      document.removeEventListener('mouseup', onMouseUp)
    }

    document.body.classList.add('tc-is-dragging')
    document.addEventListener('mousemove', onMouseMove)
    document.addEventListener('mouseup', onMouseUp)
  }

  const deviceFrameStyle = isMobile
    ? { width: '375px', maxWidth: '375px', height: '812px', minHeight: '812px' }
    : isTablet
      ? { width: '768px', maxWidth: '768px', height: '1024px', minHeight: '1024px' }
      : isCustom
        ? {
            width: customWidth ? `${customWidth}px` : '1000px',
            maxWidth: '100%',
            height: customHeight ? `${customHeight}px` : '750px',
            minHeight: customHeight ? `${customHeight}px` : '750px',
          }
        : { width: '1200px', maxWidth: '100%', height: '750px', minHeight: '750px' }

  const quickTemplates = STARTER_TEMPLATES.slice(0, 3)

  const deviceLabel = isMobile
    ? 'Mobile · 375 × 812'
    : isTablet
      ? 'Tablet · 768 × 1024'
      : isCustom
        ? `Custom · ${customWidth || 1000} × ${customHeight || 750}`
        : 'Desktop · 1200 × 750'
  const DeviceIcon = isMobile ? Smartphone : isTablet ? Tablet : Monitor

  return (
    <div className="tc-builder flex flex-col h-full min-h-0 bg-slate-50 text-slate-800">
      <EditorToolbar
        projectTitle={projectTitle}
        breadcrumbLabel={breadcrumbLabel}
        breadcrumbHref={breadcrumbHref}
        isDirty={isDirty}
        saving={saving}
        onSave={onSave}
        onPreview={onPreview}
        onPublish={onPublish}
        onExportCurrent={onExportCurrent}
        onExportAll={onExportAll}
      />

      <div className="flex flex-1 min-h-0 relative overflow-hidden">
        <EditorSidebar />

        <main className="tc-canvas-area flex-1 min-w-0 flex flex-col relative overflow-hidden bg-dot-grid">
          <FunnelGuideBanner pageType={funnelPageType} />

          <div
            className="flex-1 min-h-0 overflow-auto px-4 py-6 md:px-10 md:py-8 flex flex-col items-center justify-start relative"
            style={{ scrollBehavior: 'smooth' }}
          >
            {/* Floating Format Bar — h-0 overlay so Grapes tools stay aligned */}
            <div className="sticky top-1 z-40 w-full flex justify-center pointer-events-none mb-0 h-0 overflow-visible">
              <div className="pointer-events-auto">
                <ContextualFormatBar />
              </div>
            </div>

            {/* Viewport Artboard Pill */}
            <div className="mb-3 px-3 py-1 rounded-full bg-white/95 border border-slate-200/90 text-[11px] font-semibold text-slate-600 flex items-center gap-2 shadow-xs shrink-0">
              <DeviceIcon className="w-3.5 h-3.5 text-accent" />
              <span>{deviceLabel}</span>
              <span className="text-slate-300">·</span>
              <span className="font-mono text-[10px] text-slate-500">{zoom}%</span>
            </div>

            <div
              className="relative w-full max-w-full flex justify-center"
              style={
                isCustom
                  ? {
                      width: customWidth ? `${customWidth}px` : '1000px',
                      maxWidth: '100%',
                      height: customHeight ? `${customHeight}px` : '750px',
                    }
                  : {}
              }
            >
              <div
                className={`tc-page-frame tc-drop-zone rounded-2xl bg-white relative overflow-hidden ${
                  dragDebug.isOverCanvas ? 'tc-drop-zone--over' : ''
                } ${dragDebug.isDragging ? 'tc-drop-zone--dragging' : ''}`}
                style={{
                  ...deviceFrameStyle,
                  transition: 'none',
                }}
              >
                <div
                  ref={canvasRef}
                  className="gjs-editor-host absolute inset-0 w-full h-full"
                  style={{
                    pointerEvents: 'auto',
                    overflow: 'hidden',
                    borderRadius: 'inherit',
                  }}
                />

                {isEmpty && !dragDebug.isDragging && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 z-10 bg-slate-50/95 backdrop-blur-xs rounded-2xl">
                    <div className="p-3.5 rounded-2xl bg-accent-muted text-accent shadow-xs">
                      <LayoutTemplate className="w-7 h-7" />
                    </div>
                    <div className="text-center max-w-sm">
                      <p className="text-sm font-bold text-slate-900">
                        {funnelPageType
                          ? `Design your ${funnelPageType} screen`
                          : 'Start designing your page'}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Pick a ready-made layout below or start from a blank artboard.
                      </p>
                    </div>

                    <div className="flex flex-col gap-2.5 pointer-events-auto w-full max-w-sm mt-2">
                      <div className="grid grid-cols-1 gap-2">
                        {(() => {
                          let templatesToUse = quickTemplates
                          if (funnelPageType === 'HOME') {
                            templatesToUse = HOME_STARTER_TEMPLATES.slice(0, 2)
                          } else if (funnelPageType === 'OTP') {
                            templatesToUse = OTP_STARTER_TEMPLATES.slice(0, 2)
                          } else if (funnelPageType === 'CONFIRM') {
                            templatesToUse = CONFIRM_STARTER_TEMPLATES.slice(0, 2)
                          }

                          return templatesToUse.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() =>
                                editor &&
                                applyStarterTemplate(editor, t, {
                                  campaignId,
                                  updateCampaign,
                                })
                              }
                              className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:border-accent hover:bg-accent-muted/30 transition-all shadow-xs text-left group"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Sparkles className="w-3.5 h-3.5 text-accent shrink-0" />
                                <span className="font-semibold text-slate-800 text-xs truncate group-hover:text-accent">
                                  {t.name}
                                </span>
                              </div>
                              <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                                Apply →
                              </span>
                            </button>
                          ))
                        })()}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          editor &&
                          applyStarterHtml(
                            editor,
                            '<div style="padding:40px;text-align:center;">Empty Custom Page</div>',
                            '',
                          )
                        }
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-slate-300 bg-white hover:border-accent hover:text-accent transition-all text-xs font-semibold text-slate-600"
                      >
                        <PenTool className="w-3.5 h-3.5 shrink-0" />
                        Start from blank canvas
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {isCustom && (
                <>
                  <div
                    className="absolute top-1/2 -right-3 w-5 h-12 bg-white border border-slate-300 rounded-md shadow-xs cursor-ew-resize flex items-center justify-center -translate-y-1/2 z-50 hover:border-accent"
                    onMouseDown={(e) => handleDragStart(e, 'width')}
                  >
                    <div className="w-0.5 h-4 bg-slate-300 rounded-full" />
                  </div>
                  <div
                    className="absolute -bottom-3 left-1/2 w-12 h-5 bg-white border border-slate-300 rounded-md shadow-xs cursor-ns-resize flex items-center justify-center -translate-x-1/2 z-50 hover:border-accent"
                    onMouseDown={(e) => handleDragStart(e, 'height')}
                  >
                    <div className="w-4 h-0.5 bg-slate-300 rounded-full" />
                  </div>
                  <div
                    className="absolute -bottom-3 -right-3 w-5 h-5 bg-white border border-slate-300 rounded-md shadow-xs cursor-nwse-resize flex items-center justify-center z-50 hover:border-accent"
                    onMouseDown={(e) => handleDragStart(e, 'both')}
                  >
                    <div className="w-2 h-2 rounded-full border border-slate-400" />
                  </div>
                </>
              )}
            </div>
          </div>
        </main>

        <PropertyPanelConnected />
      </div>
    </div>
  )
}

export default EditorShell
