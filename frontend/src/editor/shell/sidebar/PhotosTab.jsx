import { useState } from 'react'
import { ImageIcon, Search, Upload, X } from 'lucide-react'
import { startAssetDrag } from '../../plugins/assetDrag'

export function PhotosTab({
  editor,
  assets,
  uploading,
  uploadError,
  onFileUpload,
  onOpenPlacement,
  onDeleteAsset,
}) {
  const [assetSearch, setAssetSearch] = useState('')
  const [brokenAssets, setBrokenAssets] = useState([])

  const filteredAssets = assets.filter((a) =>
    assetSearch ? a.src.toLowerCase().includes(assetSearch.toLowerCase()) : true,
  )

  return (
    <div className="p-3 space-y-3 flex-1 min-h-0 overflow-y-auto">
      <label className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 text-xs font-semibold text-slate-600 hover:border-accent hover:text-accent hover:bg-accent-muted/30 cursor-pointer transition-all">
        <Upload className="w-4 h-4" />
        {uploading ? 'Uploading...' : 'Upload photo'}
        <input
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={onFileUpload}
          disabled={uploading}
        />
      </label>

      {uploadError && (
        <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
          {uploadError}
        </p>
      )}

      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
        <input
          type="search"
          placeholder="Search uploads..."
          value={assetSearch}
          onChange={(e) => setAssetSearch(e.target.value)}
          className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50/70 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-accent/15 focus:border-accent"
        />
      </div>

      <p className="text-[11px] text-slate-400">
        Drag onto the canvas or click to choose placement.
      </p>

      <div className="grid grid-cols-2 gap-2">
        {filteredAssets.map((a) => {
          const isBroken = brokenAssets.includes(a.src)
          return (
            <div
              key={a.src}
              className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 hover:border-accent hover:ring-2 hover:ring-accent/20 group flex flex-col items-center justify-center text-center bg-slate-50 transition-all"
            >
              {isBroken ? (
                <div className="flex flex-col items-center justify-center p-2 text-slate-400 select-none">
                  <ImageIcon className="w-7 h-7 mb-1 opacity-40" />
                  <span className="text-[10px] font-semibold uppercase tracking-wide">
                    Missing
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  title="Click or drag to add to page"
                  className="w-full h-full cursor-pointer block"
                  onMouseDown={(e) => {
                    if (editor) startAssetDrag(editor, a.src, e.nativeEvent)
                  }}
                  onClick={() => onOpenPlacement(a.src)}
                >
                  <img
                    src={a.src}
                    alt=""
                    className="w-full h-full object-cover pointer-events-none"
                    draggable={false}
                    onError={() => setBrokenAssets((prev) => [...prev, a.src])}
                  />
                </button>
              )}
              <button
                type="button"
                title="Remove image"
                onClick={(e) => onDeleteAsset(a.src, e)}
                className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-slate-900/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-600 z-10"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )
        })}
      </div>

      {filteredAssets.length === 0 && (
        <p className="text-xs text-slate-400 text-center py-8">
          No photos yet. Upload one to get started.
        </p>
      )}
    </div>
  )
}
