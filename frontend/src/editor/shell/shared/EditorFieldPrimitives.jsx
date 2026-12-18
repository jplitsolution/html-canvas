import { useState } from 'react'
import { ChevronDown, ChevronRight, Pencil } from 'lucide-react'
import { PAGE_TYPE_LABELS } from '../../../services/api/campaigns'
import {
  editorInputClass,
  getCampaignPageOptions,
  usePageEditHref,
} from './editorFieldHelpers'

export function Field({ label, hint, children }) {
  return (
    <label className="block space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-slate-600">{label}</span>
        {hint && <span className="text-[10px] text-slate-400">{hint}</span>}
      </div>
      {children}
    </label>
  )
}

export function InspectorSection({ title, icon: Icon, defaultOpen = true, badge, children }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="rounded-xl border border-slate-200/90 bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-3 py-2 flex items-center justify-between gap-2 bg-slate-50/70 hover:bg-slate-100/70 transition-colors text-left"
        aria-expanded={open}
      >
        <span className="flex items-center gap-1.5 min-w-0">
          {Icon && <Icon className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 truncate">
            {title}
          </span>
          {badge && (
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-accent-muted text-accent">
              {badge}
            </span>
          )}
        </span>
        {open ? (
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        )}
      </button>
      {open && <div className="p-3 space-y-3 border-t border-slate-100">{children}</div>}
    </section>
  )
}

export function SegmentedControl({ options, value, onChange, size = 'sm' }) {
  return (
    <div className="flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 gap-0.5">
      {options.map((opt) => {
        const Icon = opt.icon
        const active = value === opt.value
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            title={opt.title || opt.label}
            className={`flex-1 flex items-center justify-center gap-1 rounded-md font-semibold transition-all ${
              size === 'xs' ? 'py-1 px-1.5 text-[11px]' : 'py-1.5 px-2 text-xs'
            } ${
              active
                ? 'bg-white text-accent shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
            {opt.label && <span>{opt.label}</span>}
          </button>
        )
      })}
    </div>
  )
}

const SWATCH_PRESETS = ['#2563eb', '#0f172a', '#059669', '#dc2626', '#d97706', '#ffffff']

export function ColorPickerField({
  label,
  value,
  hexValue,
  onChange,
  onClear,
  clearTitle = 'Reset to default',
  clearLabel = 'Reset',
}) {
  return (
    <Field label={label}>
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5">
          <label className="relative flex items-center gap-2 flex-1 px-2 py-1 rounded-lg border border-slate-200 bg-white hover:border-slate-300 cursor-pointer">
            <input
              type="color"
              className="w-5 h-5 rounded border border-slate-200 cursor-pointer shrink-0 bg-transparent p-0"
              value={hexValue}
              onChange={(e) => onChange(e.target.value)}
            />
            <span className="text-[11px] font-mono font-medium text-slate-700 truncate">
              {value || hexValue}
            </span>
          </label>
          <button
            type="button"
            onClick={onClear}
            className="px-2.5 h-8 text-[11px] font-semibold rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-900 transition-colors"
            title={clearTitle}
          >
            {clearLabel}
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          {SWATCH_PRESETS.map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => onChange(swatch)}
              title={swatch}
              className={`w-5 h-5 rounded-md border transition-transform hover:scale-110 ${
                String(value || '').toLowerCase() === swatch
                  ? 'border-accent ring-2 ring-accent/25'
                  : 'border-slate-200'
              }`}
              style={{ backgroundColor: swatch }}
            />
          ))}
        </div>
      </div>
    </Field>
  )
}

export function CampaignPageSelect({ value, href, onChange, label = 'Page name', editHref: explicitHref }) {
  const options = getCampaignPageOptions()
  const rawValue = value ?? href ?? ''
  const matched = options.find((o) => o.id.toLowerCase() === String(rawValue).toLowerCase())
  const selected = matched?.id || options[0]?.id || 'OTP'
  const autoEditHref = usePageEditHref(selected)
  const resolvedEditHref = explicitHref !== undefined ? explicitHref : autoEditHref

  return (
    <div className="space-y-1.5">
      <Field label={label}>
        <select
          className={editorInputClass}
          value={selected}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map((page) => (
            <option key={page.id} value={page.id}>
              {page.label}
            </option>
          ))}
        </select>
      </Field>
      {resolvedEditHref && (
        <a
          href={resolvedEditHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
        >
          <Pencil className="w-3 h-3" />
          Edit {PAGE_TYPE_LABELS[selected] || selected} page
        </a>
      )}
    </div>
  )
}

export function DestinationFields({
  go = 'page',
  page = 'OTP',
  url = '',
  onGoChange,
  onPageChange,
  onUrlChange,
  goLabel = 'Then go to',
}) {
  return (
    <div className="space-y-2">
      <Field label={goLabel}>
        <select
          className={editorInputClass}
          value={go === 'external' ? 'external' : 'page'}
          onChange={(e) => onGoChange(e.target.value)}
        >
          <option value="page">A page in this campaign</option>
          <option value="external">A website</option>
        </select>
      </Field>
      {go === 'external' ? (
        <Field label="Website URL">
          <input
            className={editorInputClass}
            placeholder="https://example.com/offer"
            value={url || ''}
            onChange={(e) => onUrlChange(e.target.value)}
          />
        </Field>
      ) : (
        <CampaignPageSelect label="Which page" value={page || 'OTP'} onChange={onPageChange} />
      )}
    </div>
  )
}
