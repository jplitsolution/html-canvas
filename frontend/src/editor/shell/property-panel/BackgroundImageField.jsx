import { useState, useCallback } from 'react'
import { Image as ImageIcon, Link2, Plus, Trash2 } from 'lucide-react'
import { getStyleProp, setStyleProp } from '../../utils/blockActions'
import { editorInputClass } from '../shared/editorFieldHelpers'

function extractUrlFromBgImage(bgImage) {
  if (!bgImage || typeof bgImage !== 'string' || bgImage === 'none') return ''
  const match = bgImage.match(/url\(["']?(.+?)["']?\)/)
  return match ? match[1] : ''
}

export function BackgroundImageField({ selected, editor, update }) {
  const currentBgImage = getStyleProp(selected, 'background-image') || ''
  const currentUrl = extractUrlFromBgImage(currentBgImage)
  const hasImage = Boolean(currentBgImage && typeof currentBgImage === 'string' && currentBgImage !== 'none')

  const [showUrlInput, setShowUrlInput] = useState(false)
  const [urlValue, setUrlValue] = useState('')

  const applyUrl = useCallback((url) => {
    if (!url.trim()) return
    const trimmed = url.trim()
    const existingStyle = selected.getStyle() || {}
    selected.setStyle({
      ...existingStyle,
      'background-image': `url('${trimmed}')`,
      'background-size': existingStyle['background-size'] || 'cover',
      'background-position': existingStyle['background-position'] || 'center',
      'background-repeat': existingStyle['background-repeat'] || 'no-repeat',
      position: existingStyle.position || 'relative',
      overflow: 'visible',
    })
    setShowUrlInput(false)
    setUrlValue('')
    update()
  }, [selected, update])

  const openAssetPicker = () => {
    if (!editor) return
    editor.runCommand('open-assets', { target: selected })

    setTimeout(() => {
      const modalEl = document.querySelector('.gjs-mdl-content')
      if (!modalEl) return

      const old = modalEl._tcBgClickHandler
      if (old) modalEl.removeEventListener('click', old, true)

      const handler = (e) => {
        const target = e.target
        const isConfirmBtn =
          target.closest('[data-key="add"]') ||
          target.closest('.gjs-am-add-asset') ||
          (target.tagName === 'BUTTON' &&
            (target.textContent?.trim().toLowerCase() === 'select' ||
              target.textContent?.trim().toLowerCase() === 'add'))

        if (!isConfirmBtn) return

        const highlighted = modalEl.querySelector(
          '.gjs-am-asset.gjs-two-color, .gjs-am-asset--selected, .gjs-am-asset:focus-within'
        )
        const img = highlighted?.querySelector('img')
        const bgStyle = highlighted?.style?.backgroundImage || ''
        const srcMatch = bgStyle.match(/url\(["']?(.+?)["']?\)/)
        const rawUrl = img?.getAttribute('src') || (srcMatch ? srcMatch[1] : '') ||
          editor._tc_highlighted_asset_url || ''
        const url = rawUrl.replace(/https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|0\.0\.0\.0)(:\d+)?/g, '')

        if (!url) return
        const bgTarget = editor._tc_asset_target
        if (!bgTarget) return

        e.preventDefault()
        e.stopPropagation()

        const existingStyle = bgTarget.getStyle() || {}
        bgTarget.setStyle({
          ...existingStyle,
          'background-image': `url("${url}")`,
          'background-size': existingStyle['background-size'] || 'cover',
          'background-position': existingStyle['background-position'] || 'center',
          'background-repeat': existingStyle['background-repeat'] || 'no-repeat',
          position: existingStyle.position || 'relative',
          overflow: 'visible',
        })

        editor._tc_asset_target = null
        editor.Modal.close()
        update()
      }

      modalEl._tcBgClickHandler = handler
      modalEl.addEventListener('click', handler, true)
    }, 400)
  }

  return (
    <div className="space-y-2">
      <span className="text-[11px] font-semibold text-slate-600 block">Background image</span>

      {hasImage && currentUrl && (
        <div
          className="w-full h-16 rounded-lg border border-slate-200 bg-slate-100 overflow-hidden relative"
          style={{ backgroundImage: `url("${currentUrl}")`, backgroundSize: 'cover', backgroundPosition: 'center' }}
        >
          <div className="absolute inset-0 bg-slate-900/25 flex items-center justify-center">
            <span className="text-[10px] text-white font-semibold bg-slate-900/60 px-2 py-0.5 rounded-full">
              Active background
            </span>
          </div>
        </div>
      )}

      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={openAssetPicker}
          className="flex-1 py-1.5 px-2.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:border-accent hover:text-accent text-slate-700 transition-colors flex items-center justify-center gap-1.5"
        >
          <ImageIcon className="w-3.5 h-3.5" />
          {hasImage ? 'Change' : 'Browse'}
        </button>
        <button
          type="button"
          onClick={() => {
            setUrlValue(currentUrl)
            setShowUrlInput(!showUrlInput)
          }}
          className="flex-1 py-1.5 px-2.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:border-accent hover:text-accent text-slate-700 transition-colors flex items-center justify-center gap-1.5"
          title="Enter image URL directly"
        >
          <Link2 className="w-3.5 h-3.5" />
          URL
        </button>
      </div>

      {showUrlInput && (
        <div className="space-y-1.5 p-2 rounded-lg bg-slate-50 border border-slate-200">
          <input
            type="text"
            className={editorInputClass}
            placeholder="https://example.com/image.jpg"
            value={urlValue}
            onChange={(e) => setUrlValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') applyUrl(urlValue)
              if (e.key === 'Escape') setShowUrlInput(false)
            }}
            autoFocus
          />
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => applyUrl(urlValue)}
              className="flex-1 py-1 text-xs font-semibold rounded-md bg-accent text-white hover:bg-accent-hover transition-colors"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={() => setShowUrlInput(false)}
              className="flex-1 py-1 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {hasImage && (
        <button
          type="button"
          onClick={() => {
            setStyleProp(selected, 'background-image', 'none')
            setShowUrlInput(false)
            update()
          }}
          className="w-full py-1.5 text-xs font-semibold rounded-lg border border-rose-200 text-rose-600 bg-rose-50/70 hover:bg-rose-100/70 transition-colors flex items-center justify-center gap-1.5"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Remove image
        </button>
      )}
    </div>
  )
}

export function AddHotspotButton({ selected, editor }) {
  return (
    <button
      type="button"
      onClick={() => {
        if (!editor || !selected) return
        editor.runCommand('tc-add-hotspot', { target: selected })
      }}
      className="w-full py-2 text-xs font-semibold rounded-lg border border-accent/30 bg-accent-muted/70 text-accent hover:bg-accent-muted transition-colors flex items-center justify-center gap-1.5"
    >
      <Plus className="w-3.5 h-3.5" />
      Add Clickable Area
    </button>
  )
}
