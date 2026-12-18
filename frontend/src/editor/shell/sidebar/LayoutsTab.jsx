import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { TemplateCard } from '../BlockCard'
import {
  STARTER_TEMPLATES,
  OTP_STARTER_TEMPLATES,
  OTP_NUMBER_STARTER_TEMPLATES,
  OTP_VERIFY_STARTER_TEMPLATES,
  CONFIRM_STARTER_TEMPLATES,
  HOME_STARTER_TEMPLATES,
  THANKYOU_STARTER_TEMPLATES,
  INPROGRESS_STARTER_TEMPLATES,
  LOW_BALANCE_STARTER_TEMPLATES,
  BLOCKED_STARTER_TEMPLATES,
  ERROR_STARTER_TEMPLATES,
} from '../../templates/starterTemplates'
import { applyStarterTemplate } from '../../utils/blockActions'

export function LayoutsTab({
  editor,
  funnelPageType,
  step,
  campaignId,
  updateCampaign,
}) {
  const [query, setQuery] = useState('')

  const templates = useMemo(() => {
    let list = STARTER_TEMPLATES
    if (funnelPageType === 'HOME') {
      list = HOME_STARTER_TEMPLATES
    } else if (funnelPageType === 'OTP') {
      const twoStep = OTP_STARTER_TEMPLATES.filter(
        (t) => !t.id.endsWith('-number') && !t.id.endsWith('-verify'),
      )
      const seen = new Set(twoStep.map((t) => t.id))
      if (step === 'number') {
        list = [...twoStep, ...OTP_NUMBER_STARTER_TEMPLATES.filter((t) => !seen.has(t.id))]
      } else if (step === 'otp' || step === 'pin') {
        list = [...twoStep, ...OTP_VERIFY_STARTER_TEMPLATES.filter((t) => !seen.has(t.id))]
      } else {
        list = OTP_STARTER_TEMPLATES
      }
    } else if (funnelPageType === 'CONFIRM') {
      list = CONFIRM_STARTER_TEMPLATES
    } else if (funnelPageType === 'THANKYOU') {
      list = THANKYOU_STARTER_TEMPLATES
    } else if (funnelPageType === 'INPROGRESS') {
      list = INPROGRESS_STARTER_TEMPLATES
    } else if (funnelPageType === 'LOW_BALANCE') {
      list = LOW_BALANCE_STARTER_TEMPLATES
    } else if (funnelPageType === 'BLOCKED') {
      list = BLOCKED_STARTER_TEMPLATES
    } else if (funnelPageType === 'ERROR') {
      list = ERROR_STARTER_TEMPLATES
    }

    const q = query.trim().toLowerCase()
    if (!q) return list
    return list.filter(
      (t) =>
        t.name?.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q),
    )
  }, [funnelPageType, step, query])

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="px-3 py-2.5 border-b border-slate-100 shrink-0 space-y-1.5">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input
            type="search"
            placeholder="Search templates..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50/70 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-accent/15 focus:border-accent transition-all"
          />
        </div>
        <div className="flex items-center justify-between text-[10px] font-medium text-slate-400 px-0.5">
          <span>{funnelPageType ? `${funnelPageType} layouts` : 'Starter layouts'}</span>
          <span>{templates.length} available</span>
        </div>
      </div>

      <div className="p-3 grid grid-cols-1 gap-2.5 overflow-y-auto flex-1 min-h-0">
        {templates.map((t) => (
          <TemplateCard
            key={t.id}
            name={t.name}
            description={t.description}
            thumb={t.thumb}
            previewImage={t.previewImage}
            onApply={() =>
              editor &&
              applyStarterTemplate(editor, t, {
                campaignId,
                updateCampaign,
                step,
              })
            }
          />
        ))}
        {templates.length === 0 && (
          <p className="text-xs text-slate-400 text-center py-8">
            No templates match &ldquo;{query}&rdquo;.
          </p>
        )}
      </div>
    </div>
  )
}
