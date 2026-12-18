import { thumbnails } from '../blocks/thumbnails'

export function BlockCard({ label, thumb, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col gap-2 p-2 rounded-xl border border-slate-200 bg-white hover:border-accent hover:shadow-sm transition-all text-left w-full"
    >
      <div
        className="aspect-[5/3] rounded-lg bg-slate-50 border border-slate-100 overflow-hidden flex items-center justify-center p-2 group-hover:border-accent/30"
        dangerouslySetInnerHTML={{ __html: thumbnails[thumb] }}
      />
      <span className="text-xs font-semibold text-slate-700 truncate px-0.5">{label}</span>
    </button>
  )
}

export function TemplateCard({ name, description, thumb, previewImage, onApply }) {
  return (
    <button
      type="button"
      onClick={onApply}
      className="group flex flex-col gap-2 p-2 rounded-xl border border-slate-200 bg-white hover:border-accent hover:shadow-md transition-all text-left w-full relative overflow-hidden"
    >
      <div className="relative aspect-video rounded-lg bg-slate-50 border border-slate-100 overflow-hidden group-hover:border-accent/30">
        {previewImage ? (
          <img src={previewImage} alt="" className="w-full h-full object-cover" loading="lazy" />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center p-3"
            dangerouslySetInnerHTML={{ __html: thumbnails[thumb] }}
          />
        )}
        <span className="absolute inset-x-0 bottom-0 py-1 px-2 bg-slate-900/75 text-white text-[10px] font-semibold text-center opacity-0 group-hover:opacity-100 transition-opacity">
          Apply layout
        </span>
      </div>
      <div className="px-0.5">
        <div className="text-xs font-bold text-slate-800 group-hover:text-accent transition-colors">
          {name}
        </div>
        <div className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-snug">
          {description}
        </div>
      </div>
    </button>
  )
}
