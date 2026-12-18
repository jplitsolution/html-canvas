import { useState, useEffect, useCallback } from 'react'
import { Search, ChevronLeft, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { RawHtmlPanel } from './RawHtmlPanel'
import { useEditor } from '../context/EditorContext'
import { ensureLayerManagerMounted, filterBlockElements } from '../plugins/dragAndDrop'
import { insertImageComponent } from '../utils/insertImage'
import { insertBackgroundWithText } from '../utils/insertBackground'
import { unlockInsertion } from '../utils/insertionLock'
import { uploadImage } from '../../services/api/upload'
import { PlacementModal } from '../components/PlacementModal'
import { getFunnelPageGuide } from '../utils/funnelGuide'
import useStore from '../../store/useStore'
import { SIDEBAR_TABS, SIDEBAR_COLLAPSED_KEY, updateBackgroundText } from './sidebar/sidebarTabs'
import { LayoutsTab } from './sidebar/LayoutsTab'
import { PhotosTab } from './sidebar/PhotosTab'

export function EditorSidebar() {
  const { editor, funnelPageType, verificationMode, campaignId, step } = useEditor()
  const updateCampaign = useStore((s) => s.updateCampaign)
  const flowGuide = funnelPageType ? getFunnelPageGuide(funnelPageType, verificationMode, step) : undefined
  const hasFlowParts = Boolean(
    flowGuide && (flowGuide.required?.length || 0) + (flowGuide.optional?.length || 0) > 0,
  )

  const [tab, setTab] = useState(hasFlowParts ? 'flow' : 'layouts')
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1'
    } catch {
      return false
    }
  })
  const [search, setSearch] = useState('')
  const [assets, setAssets] = useState([])
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState(null)
  const [placementModal, setPlacementModal] = useState(null)

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? '1' : '0')
      } catch {
        /* ignore */
      }
      return next
    })
  }, [])

  const selectTab = useCallback(
    (id) => {
      if (tab === id && !collapsed) {
        toggleCollapsed()
        return
      }
      setTab(id)
      setCollapsed(false)
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, '0')
      } catch {
        /* ignore */
      }
    },
    [tab, collapsed, toggleCollapsed],
  )

  const refreshAssets = useCallback(() => {
    if (!editor) return
    const all = editor.AssetManager.getAll()
    setAssets(
      all
        .map((asset) => ({ src: asset.get('src') || '' }))
        .filter((asset) => asset.src.trim().length > 0),
    )
  }, [editor])

  const insertAsset = useCallback(
    (src, placement, overlayText) => {
      if (!editor) return
      if (placement === 'background') {
        insertBackgroundWithText(editor, src)
        if (overlayText?.trim()) updateBackgroundText(editor, overlayText.trim())
      } else {
        insertImageComponent(editor, src)
      }
    },
    [editor],
  )

  const openPlacementForAsset = useCallback((src) => {
    if (document.body.classList.contains('tc-is-dragging')) return
    setPlacementModal({ src })
  }, [])

  const deleteAsset = useCallback(
    (src, e) => {
      e.stopPropagation()
      e.preventDefault()
      if (!editor) return
      const all = editor.AssetManager.getAll()
      const asset = all.find((a) => a.get('src') === src)
      if (asset) editor.AssetManager.remove(asset)
      refreshAssets()
    },
    [editor, refreshAssets],
  )

  const handlePlacementConfirm = useCallback(
    (placement, overlayText) => {
      if (!editor || !placementModal) return
      unlockInsertion()

      if (placement === 'set-background') {
        const selectedCmp = editor.getSelected() || editor.getWrapper()
        if (selectedCmp) {
          const existingStyle = selectedCmp.getStyle() || {}
          selectedCmp.setStyle({
            ...existingStyle,
            'background-image': `url("${placementModal.src}")`,
            'background-size': 'cover',
            'background-position': 'center',
            'background-repeat': 'no-repeat',
            position: existingStyle.position || 'relative',
            overflow: 'visible',
          })
        }
      } else {
        insertAsset(placementModal.src, placement, overlayText)
        if (placement === 'background' && overlayText?.trim()) {
          updateBackgroundText(editor, overlayText.trim())
        }
      }

      setPlacementModal(null)
      refreshAssets()

      setTimeout(() => {
        if (editor) {
          editor.Canvas.refresh()
          try {
            const body = editor.Canvas.getBody()
            if (body && typeof body.focus === 'function') body.focus()
          } catch (err) {
            console.warn('Failed to focus editor canvas:', err)
          }
        }
      }, 50)
    },
    [editor, placementModal, insertAsset, refreshAssets],
  )

  useEffect(() => {
    if (!editor) return
    if (tab === 'flow') filterBlockElements(editor, 'flow', search)
    if (tab === 'sections') filterBlockElements(editor, 'sections', search)
    if (tab === 'parts') filterBlockElements(editor, 'components', search)
    if (tab === 'structure') ensureLayerManagerMounted(editor)
  }, [editor, tab, search])

  useEffect(() => {
    if (!editor) return undefined
    editor.on('asset:add', refreshAssets)
    editor.on('asset:remove', refreshAssets)
    let timer
    if (tab === 'photos') {
      timer = setTimeout(refreshAssets, 0)
    }
    return () => {
      if (timer) clearTimeout(timer)
      editor.off('asset:add', refreshAssets)
      editor.off('asset:remove', refreshAssets)
    }
  }, [editor, tab, refreshAssets])

  const handleFileUpload = async (e) => {
    if (!editor || !e.target.files?.length) return
    const files = Array.from(e.target.files)
    e.target.value = ''
    setUploading(true)
    setUploadError(null)
    try {
      const uploadPromises = files.map(async (file) => {
        if (!file.type.startsWith('image/')) return null
        const result = await uploadImage(file)
        editor.AssetManager.add({ src: result.url, type: 'image', name: file.name })
        return result.url
      })
      const urls = (await Promise.all(uploadPromises)).filter(Boolean)
      refreshAssets()
      if (urls.length === 1) setPlacementModal({ src: urls[0] })
      setTab('photos')
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const showBlocks = tab === 'flow' || tab === 'sections' || tab === 'parts'
  const activeTab = SIDEBAR_TABS.find((t) => t.id === tab)

  const selectedKind = (() => {
    if (!editor) return 'none'
    const sel = editor.getSelected()
    if (!sel) return 'none'
    const tag = (sel.get('tagName') || '').toLowerCase()
    const type = sel.get('type') || ''
    const tcType = sel.getAttributes?.()?.['data-tc-type'] || ''
    if (
      tcType === 'section' ||
      ['section', 'main', 'article', 'header', 'footer', 'div'].includes(tag) ||
      type === 'wrapper'
    ) {
      return 'section'
    }
    return 'other'
  })()

  return (
    <>
      <aside className="tc-sidebar shrink-0 flex min-h-0 relative z-20 select-none">
        {/* Primary Vertical Studio Rail — matching Obsidian dark chrome */}
        <nav
          aria-label="Editor tools"
          className="w-16 shrink-0 flex flex-col items-center py-2.5 gap-1.5 bg-[#0f172a] text-slate-400 border-r border-slate-800 z-10"
        >
          {SIDEBAR_TABS.filter((t) => !(t.id === 'flow' && !hasFlowParts)).map(
            ({ id, label, shortLabel, icon: Icon }) => {
              const isActive = tab === id && !collapsed
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => selectTab(id)}
                  title={label}
                  aria-pressed={isActive}
                  className={`relative w-12 py-2 flex flex-col items-center justify-center gap-1 rounded-xl transition-all duration-150 group cursor-pointer ${
                    isActive
                      ? 'bg-[#2563eb] text-white font-semibold shadow-md shadow-blue-950/50'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.08]'
                  }`}
                >
                  {isActive && (
                    <span className="absolute -left-2 top-2 bottom-2 w-[3px] rounded-r-full bg-blue-400" />
                  )}
                  <Icon className="w-[18px] h-[18px] shrink-0 transition-transform group-hover:scale-105" />
                  <span className="text-[10px] font-semibold tracking-tight leading-none">
                    {shortLabel}
                  </span>
                </button>
              )
            },
          )}
          <div className="flex-1" />
          <button
            type="button"
            onClick={toggleCollapsed}
            title={collapsed ? 'Expand Drawer' : 'Collapse Drawer'}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </nav>

        {/* Secondary Expandable Tool Drawer */}
        <div
          className={`flex flex-col min-h-0 min-w-0 bg-white border-r border-slate-200 shadow-sm overflow-hidden transition-[width] duration-200 ease-out ${
            collapsed ? 'w-0 border-0 opacity-0' : 'w-72 opacity-100'
          }`}
          aria-hidden={collapsed}
        >
          <div className="px-3.5 py-2.5 border-b border-slate-200/80 shrink-0 flex items-start justify-between gap-2 bg-slate-50/70">
            <div className="min-w-0">
              <h2 className="text-[11px] font-bold text-slate-800 uppercase tracking-wider truncate">
                {activeTab?.label}
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug line-clamp-2">
                {activeTab?.hint}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleCollapsed}
              title="Close drawer"
              className="shrink-0 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {showBlocks && (
            <div className="px-3 py-2.5 border-b border-slate-100 shrink-0 space-y-1.5">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="search"
                  placeholder="Search blocks..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50/70 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-accent/15 focus:border-accent transition-all"
                />
              </div>
              <p className="text-[10px] font-medium text-slate-400">
                Drag any block onto the canvas →
              </p>
            </div>
          )}

          <div
            id="tc-blocks-mount"
            className={`tc-blocks-mount flex-1 min-h-0 overflow-y-auto px-3 py-2.5 ${showBlocks ? '' : 'hidden'}`}
          />

          <div className={`flex-1 min-h-0 overflow-hidden ${showBlocks ? 'hidden' : 'flex flex-col'}`}>
            {tab === 'layouts' && (
              <LayoutsTab
                editor={editor}
                funnelPageType={funnelPageType}
                step={step}
                campaignId={campaignId}
                updateCampaign={updateCampaign}
              />
            )}

            {tab === 'photos' && (
              <PhotosTab
                editor={editor}
                assets={assets}
                uploading={uploading}
                uploadError={uploadError}
                onFileUpload={handleFileUpload}
                onOpenPlacement={openPlacementForAsset}
                onDeleteAsset={deleteAsset}
              />
            )}

            {tab === 'structure' && (
              <div className="flex-1 min-h-0 flex flex-col p-3">
                <p className="text-[11px] text-slate-500 mb-2 shrink-0">
                  Click any layer below to select it on the canvas.
                </p>
                <div id="tc-layers-panel" className="tc-layers-host flex-1 min-h-0 overflow-y-auto" />
              </div>
            )}

            {tab === 'code' && (
              <div className="flex-1 min-h-0 flex flex-col p-3">
                <RawHtmlPanel editor={editor} active={tab === 'code'} />
              </div>
            )}
          </div>
        </div>
      </aside>

      <div id="tc-traits-hidden" className="hidden" />
      <div id="tc-styles-hidden" className="hidden" />

      <PlacementModal
        key={placementModal?.src || 'closed'}
        isOpen={!!placementModal}
        imageUrl={placementModal?.src ?? null}
        uploading={uploading}
        onClose={() => setPlacementModal(null)}
        onConfirm={handlePlacementConfirm}
        hasSelectedSection={selectedKind === 'section'}
      />
    </>
  )
}

export default EditorSidebar
