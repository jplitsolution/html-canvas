import './editor.css'
import { useEffect, useRef, useCallback, useState } from 'react'
import grapesjs from 'grapesjs'
import 'grapesjs/dist/css/grapes.min.css'
import { createGrapesConfig } from './grapesConfig'
import { registerAllBlocks } from './blocks'
import { setupAssetUpload, restoreAssetsFromProjectData } from './plugins/assetUpload'
import { setupAssetCanvasDrop } from './plugins/assetDrag'
import { setupCanvasEnhancements, syncCanvasFrameHeight } from './plugins/canvasEnhancements'
import { setupDragUnstick } from './plugins/dragUnstick'
import { setupEditorExperience } from './plugins/editorExperience'
import { setupTextEditing } from './plugins/textEditing'
import { setupPagesManager } from './plugins/pagesManager'
import { setupDragAndDrop } from './plugins/dragAndDrop'
import { registerHotspotPlugin } from './plugins/hotspotPlugin'
import { attachSectionAnchorHandlers } from './plugins/sectionAnchorTracker'
import { attachDropPlacementHandlers } from './plugins/dropPlacementTracker'
import { attachEditorBootstrapHeal } from './plugins/editorBootstrapHeal'
import { ensureAllTextEditable } from './utils/textContent'
import { injectStylesheetsIntoCanvas } from './utils/styleUtils'
import {
  ensureComponentResizable,
  healFlowButtonsInEditor,
  isFlowLayoutButton,
  isButtonLikeComponent,
} from './utils/textSizeAlign'
import { promoteOverlayIfNeeded, healEditorHotspot } from './utils/overlayStacking'
import { loadIntoEditor } from './services/loadTemplate'
import {
  cloneLayout,
  layoutKeyForDevice,
  LAYOUT_MOBILE,
  parseDeviceLayouts,
  snapshotLayout,
} from './services/deviceLayouts'
import { getTemplatePayload } from './services/saveTemplate'
import { exportAllPagesFromEditor, exportCurrentPageFromEditor } from './services/exportSite'
import { EditorProvider } from './context/EditorContext'
import { EditorShell } from './shell/EditorShell'
import { trackEvent } from '../utils/analytics'
import { setDcbEditorPreview } from '../services/flow/dcbStageUi'
import useStore from '../store/useStore'

export default function TemplateEditor({
  projectId,
  projectTitle,
  breadcrumbLabel,
  breadcrumbHref,
  funnelPageType,
  verificationMode,
  campaignId,
  countryCode,
  operatorCode,
  projectCreatedAt,
  projectMetadata,
  initialData,
  onSave,
  onDirtyChange,
  onPreview,
  saveHandler,
  step,
}) {
  const containerRef = useRef(null)
  const editorRef = useRef(null)
  const initializedRef = useRef(false)
  const cleanupExperienceRef = useRef(null)
  const layoutsRef = useRef(parseDeviceLayouts(initialData?.projectData, initialData?.html, initialData?.css))
  const layoutSwitchRef = useRef(false)
  const deviceRef = useRef('Mobile')

  const [editor, setEditor] = useState(null)
  const [isEmpty, setIsEmpty] = useState(true)
  const [device, setDevice] = useState('Mobile')
  const [zoom, setZoom] = useState(100)
  const [advancedMode, setAdvancedMode] = useState(false)
  const [selectionVersion, setSelectionVersion] = useState(0)
  const [saving, setSaving] = useState(false)
  const [isDirty, setIsDirty] = useState(false)
  const [customWidth, setCustomWidth] = useState(() => initialData?.projectData?.customWidth?.toString() || '1200')
  const [customHeight, setCustomHeight] = useState(() => initialData?.projectData?.customHeight?.toString() || '800')
  const [dragDebug, setDragDebug] = useState({
    draggedItem: null,
    selectedItem: null,
    editorState: 'idle',
    componentCount: 0,
    lastEvent: '—',
    dropSuccess: false,
    isDragging: false,
    isOverCanvas: false,
  })

  const refreshSelection = useCallback(() => setSelectionVersion((v) => v + 1), [])

  const callbacksRef = useRef({
    onSave,
    onDirtyChange,
    onPreview,
    projectCreatedAt,
    projectMetadata,
    projectId,
    projectTitle,
    saveHandler,
    customWidth,
    customHeight,
  })
  useEffect(() => {
    callbacksRef.current = {
      onSave,
      onDirtyChange,
      onPreview,
      projectCreatedAt,
      projectMetadata,
      projectId,
      projectTitle,
      saveHandler,
      customWidth,
      customHeight,
    }
  }, [onSave, onDirtyChange, onPreview, projectCreatedAt, projectMetadata, projectId, projectTitle, saveHandler, customWidth, customHeight])

  useEffect(() => {
    const ed = editorRef.current
    if (!ed || !customWidth) return
    const customDevice = ed.Devices.get('Custom')
    if (customDevice) {
      const px = `${customWidth}px`
      if (customDevice.get('width') !== px) customDevice.set('width', px)
    }
    const selected = ed.Devices.getSelected()
    if (selected && String(selected.get('name')) === 'Custom') {
      const frameEl = ed.Canvas?.getFrameEl?.()
      if (frameEl) frameEl.style.width = `${customWidth}px`
    }
  }, [customWidth])

  const commitActiveRte = (ed) => {
    if (!ed) return
    try {
      if (ed.Commands?.isActive?.('core:rte')) {
        ed.Commands.stop('core:rte')
      }
    } catch (_) {
      /* noop */
    }
    try {
      if (ed.rte?.end) {
        ed.rte.end()
      }
    } catch (_) {
      /* noop */
    }
  }

  const handleSave = useCallback(async () => {
    const ed = editorRef.current
    if (!ed) return
    commitActiveRte(ed)
    setSaving(true)
    try {
      const {
        projectId: id,
        projectTitle: name,
        projectCreatedAt: createdAt,
        projectMetadata: metadata,
        onSave: saveCb,
        onDirtyChange: dirtyCb,
        saveHandler: customSave,
        customWidth: cw,
        customHeight: ch,
      } = callbacksRef.current
      const meta = { id, name, createdAt, metadata, customWidth: cw, customHeight: ch }
      if (!customSave) {
        useStore.getState().addToast('Save handler not configured', 'error')
        return
      }
      const saved = await customSave(ed, meta)
      dirtyCb?.(false)
      setIsDirty(false)
      saveCb?.(saved)
    } finally {
      setSaving(false)
    }
  }, [])

  const handlePreview = useCallback(async () => {
    const ed = editorRef.current
    if (!ed) return
    commitActiveRte(ed)
    const { projectTitle: name, onPreview: previewCb } = callbacksRef.current
    if (isDirty) {
      await handleSave()
    }
    if (previewCb) {
      previewCb(getTemplatePayload(ed, name))
    }
  }, [isDirty, handleSave])

  const handlePublish = useCallback(async () => {
    await handleSave()
    handlePreview()
  }, [handleSave, handlePreview])

  const handleExportCurrent = useCallback(() => {
    const ed = editorRef.current
    if (!ed) return
    commitActiveRte(ed)
    exportCurrentPageFromEditor(ed, callbacksRef.current.projectTitle)
    trackEvent('exports')
  }, [])

  const handleExportAll = useCallback(() => {
    const ed = editorRef.current
    if (!ed) return
    commitActiveRte(ed)
    exportAllPagesFromEditor(ed, callbacksRef.current.projectTitle)
    trackEvent('exports')
  }, [])

  const switchDevice = useCallback((nextName) => {
    const ed = editorRef.current
    if (!ed || !nextName) return
    commitActiveRte(ed)
    const prevName = deviceRef.current || 'Desktop'
    const fromKey = layoutKeyForDevice(prevName)
    const toKey = layoutKeyForDevice(nextName)

    if (!layoutsRef.current) {
      layoutsRef.current = { desktop: null, mobile: null }
    }
    const { customWidth: cw, customHeight: ch } = callbacksRef.current
    const currentSnapshot = snapshotLayout(ed, prevName, cw, ch)
    layoutsRef.current[fromKey] = currentSnapshot

    if (fromKey !== toKey) {
      let target = layoutsRef.current[toKey]
      if (!target || !target.html) {
        target = cloneLayout(currentSnapshot, {
          customWidth: toKey === LAYOUT_MOBILE ? '375' : cw,
        })
        if (target) {
          layoutsRef.current[toKey] = target
          setIsDirty(true)
          callbacksRef.current.onDirtyChange?.(true)
        }
      }
      ed.__tcLayouts = layoutsRef.current
      if (target?.html) {
        layoutSwitchRef.current = true
        try {
          loadIntoEditor(ed, target)
          healFlowButtonsInEditor(ed)
          const wrapper = ed.getWrapper()
          if (wrapper) {
            const walk = (cmp) => {
              if (cmp.getAttributes?.()?.['data-tc-type'] === 'hotspot') {
                try {
                  healEditorHotspot(cmp, ed, { geometry: 'pixels' })
                } catch (_) {
                  /* noop */
                }
              }
              cmp.components?.()?.forEach?.(walk)
            }
            walk(wrapper)
          }
          injectStylesheetsIntoCanvas(ed)
          ensureAllTextEditable(ed)
          if (String(funnelPageType || '').toUpperCase() === 'OTP') {
            setDcbEditorPreview(ed, step || 'number')
          }
        } finally {
          window.setTimeout(() => {
            layoutSwitchRef.current = false
            syncCanvasFrameHeight(ed, { allowShrink: true })
            if (String(funnelPageType || '').toUpperCase() === 'OTP') {
              setDcbEditorPreview(ed, step || 'number')
            }
          }, 80)
        }
      }
    } else {
      ed.__tcLayouts = layoutsRef.current
    }

    ed.setDevice(nextName)
    deviceRef.current = nextName
    setDevice(nextName)
  }, [funnelPageType, step])

  useEffect(() => {
    if (!containerRef.current || initializedRef.current) return
    initializedRef.current = true
    let mounted = true

    if (containerRef.current) containerRef.current.innerHTML = ''
    const blocksMount = document.getElementById('tc-blocks-mount')
    if (blocksMount) blocksMount.innerHTML = ''
    const layersMount = document.getElementById('tc-layers-panel')
    if (layersMount) layersMount.innerHTML = ''

    const config = createGrapesConfig(containerRef.current)
    const hostLinks = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
      .map((l) => l.href)
      .filter(Boolean)
    const defaultStyles = [
      'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Outfit:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap',
      'https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/tabler-icons.min.css',
      'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
    ]
    if (config.canvas) {
      config.canvas.styles = [...(config.canvas.styles || []), ...defaultStyles, ...hostLinks]
    }

    const ed = grapesjs.init(config)
    editorRef.current = ed
    layoutsRef.current = parseDeviceLayouts(
      initialData?.projectData,
      initialData?.html,
      initialData?.css,
    )
    ed.__tcLayouts = layoutsRef.current
    setEditor(ed)
    if (import.meta.env.DEV) window.editor = ed

    const isActive = () => mounted && editorRef.current === ed

    registerHotspotPlugin(ed)
    registerAllBlocks(ed, funnelPageType, verificationMode)
    setupAssetUpload(ed)
    setupAssetCanvasDrop(ed)

    const cleanupDragAndDrop = setupDragAndDrop(ed, setDragDebug)
    const cleanupCanvasEnhancements = setupCanvasEnhancements(ed, (empty) => mounted && setIsEmpty(empty))
    const cleanupDragUnstick = setupDragUnstick(ed)
    const cleanupTextEditing = setupTextEditing(ed, refreshSelection)
    const cleanupDropPlacement = attachDropPlacementHandlers(ed, { isActive })

    attachSectionAnchorHandlers(ed, { isActive, refreshSelection })
    attachEditorBootstrapHeal(ed, { isActive, funnelPageType, step })

    ed.on('change:changesCount', () => {
      if (!mounted || layoutSwitchRef.current) return
      setIsDirty(true)
      callbacksRef.current.onDirtyChange?.(true)
    })

    ed.on('component:selected', () => mounted && refreshSelection())
    ed.on('component:deselected', () => mounted && refreshSelection())
    ed.on('component:selected', (component) => {
      if (!mounted || !component) return
      if (isButtonLikeComponent(component) || isFlowLayoutButton(component)) {
        const style = component.getStyle?.() || {}
        if (String(style.position || '').toLowerCase() === 'absolute') {
          promoteOverlayIfNeeded(component)
        }
      }
      ensureComponentResizable(component)
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (!isActive()) return
          try {
            ed.Canvas?.refresh?.({ all: true })
          } catch (_) {
            /* noop */
          }
        })
      })
    })

    ed.on('page:select', () => injectStylesheetsIntoCanvas(ed))
    ed.on('canvas:ready', () => injectStylesheetsIntoCanvas(ed))
    ed.on('device:select', (dev) => {
      if (!mounted) return
      const name = dev?.get('name') || 'Desktop'
      deviceRef.current = name
      setDevice(name)
    })

    const hasExistingPages =
      initialData.projectData &&
      typeof initialData.projectData === 'object' &&
      Array.isArray(initialData.projectData.pages) &&
      initialData.projectData.pages.length > 0
    if (!hasExistingPages) setupPagesManager(ed)

    try {
      const mobileLayout = layoutsRef.current?.mobile
      const desktopLayout = layoutsRef.current?.desktop
      const layoutToLoad = mobileLayout?.html ? mobileLayout : desktopLayout?.html ? desktopLayout : null
      loadIntoEditor(
        ed,
        layoutToLoad?.html
          ? { html: layoutToLoad.html, css: layoutToLoad.css, projectData: initialData.projectData }
          : initialData,
      )
    } catch (err) {
      console.error('[TemplateEditor] Error loading template:', err)
      useStore.getState().addToast?.(err.message || 'Failed to load template', 'error')
    }

    const intervals = [0, 50, 150, 300, 600, 1200]
    intervals.forEach((delay) => {
      setTimeout(() => {
        if (!isActive()) return
        ensureAllTextEditable(ed)
        injectStylesheetsIntoCanvas(ed)
        syncCanvasFrameHeight(ed)
        if (String(funnelPageType || '').toUpperCase() === 'OTP') {
          setDcbEditorPreview(ed, step || 'number')
        }
      }, delay)
    })

    restoreAssetsFromProjectData(ed, initialData.projectData)
    cleanupExperienceRef.current = setupEditorExperience(ed, { onSave: handleSave })

    return () => {
      mounted = false
      initializedRef.current = false
      cleanupExperienceRef.current?.()
      cleanupDragAndDrop?.()
      cleanupCanvasEnhancements?.()
      cleanupDragUnstick?.()
      cleanupTextEditing?.()
      cleanupDropPlacement?.()
      ed.destroy()
      editorRef.current = null
      setEditor(null)

      const bMount = document.getElementById('tc-blocks-mount')
      if (bMount) bMount.innerHTML = ''
      const lMount = document.getElementById('tc-layers-panel')
      if (lMount) lMount.innerHTML = ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId])

  useEffect(() => {
    if (!editor || String(funnelPageType || '').toUpperCase() !== 'OTP') return undefined
    const currentStep = step || 'number'
    const apply = () => setDcbEditorPreview(editor, currentStep)
    apply()
    editor.on('canvas:frame:load', apply)
    editor.on('canvas:ready', apply)
    editor.on('component:mount', apply)
    editor.on('component:add', apply)
    editor.on('component:update', apply)
    return () => {
      editor.off('canvas:frame:load', apply)
      editor.off('canvas:ready', apply)
      editor.off('component:mount', apply)
      editor.off('component:add', apply)
      editor.off('component:update', apply)
    }
  }, [editor, funnelPageType, step])

  const contextValue = {
    editor,
    isEmpty,
    device,
    zoom,
    advancedMode,
    funnelPageType,
    verificationMode,
    step,
    campaignId,
    countryCode,
    operatorCode,
    customWidth,
    customHeight,
    setAdvancedMode,
    setZoom,
    setDevice,
    switchDevice,
    setCustomWidth,
    setCustomHeight,
    refreshSelection,
    selectionVersion,
    dragDebug,
  }

  return (
    <EditorProvider value={contextValue}>
      <EditorShell
        projectTitle={projectTitle}
        breadcrumbLabel={breadcrumbLabel}
        breadcrumbHref={breadcrumbHref}
        funnelPageType={funnelPageType}
        isDirty={isDirty}
        saving={saving}
        canvasRef={containerRef}
        onSave={handleSave}
        onPreview={handlePreview}
        onPublish={handlePublish}
        onExportCurrent={handleExportCurrent}
        onExportAll={handleExportAll}
      />
    </EditorProvider>
  )
}
