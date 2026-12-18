import { useEffect, useMemo, useState } from 'react'
import { useEditor } from '../../context/EditorContext'
import { setStyleProp } from '../../utils/blockActions'
import { hasMixedConversionTriggers } from '../../utils/funnelGuide'
import { listSectionAnchorsOnPage } from '../../utils/sectionAnchor'
import { DEFAULT_SUBSCRIBE_ROUTES } from '../../utils/subscribeRoutes'
import {
  defaultSubServiceId,
  previewSubscribeUrl,
  sanitizeSubscribeParam,
  templateHasSubscribeSlots,
} from '../../utils/subscribeUrlPreview'
import { getCampaignApiConfig } from '../../../services/api/campaigns'
import { campaignEditPath } from '../../../utils/routes'
import { CLASSIC_PACK_OPTIONS, editorPackOptions } from '../../../components/dashboard/dcbConfig'
import useStore from '../../../store/useStore'
import { PriorityChainTrigger } from '../PriorityChainModal'
import { SubscribeRouteTrigger } from '../SubscribeRouteModal'
import {
  Field,
  CampaignPageSelect,
} from '../shared/EditorFieldPrimitives'
import {
  editorInputClass,
  getCampaignPageOptions,
  getClickActionType,
} from '../shared/editorFieldHelpers'

function SectionAnchorSelect({ editor, value, onChange }) {
  const sections = []
  const wrapper = editor?.getWrapper?.()
  if (wrapper) {
    const SECTION_TAGS = new Set(['section', 'header', 'footer', 'nav', 'main', 'article'])
    const walk = (cmp) => {
      const tag = (cmp.get('tagName') || '').toLowerCase()
      const isSection =
        SECTION_TAGS.has(tag) || cmp.getAttributes()?.['data-tc-type'] === 'section'
      if (isSection && tag !== 'header' && tag !== 'footer') {
        const id = cmp.getAttributes()?.id || cmp.getId()
        const label = cmp.get('sectionLabel') || id || 'Untitled Section'
        sections.push({ id, label })
      }
      cmp.components().forEach(walk)
    }
    walk(wrapper)
  }
  const seen = new Set()
  const uniqueSections = sections.filter((s) => {
    if (seen.has(s.id)) return false
    seen.add(s.id)
    return true
  })

  return (
    <Field label="Scroll to section">
      <select
        className={editorInputClass}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Select a section...</option>
        {uniqueSections.map((sec) => (
          <option key={sec.id} value={sec.id}>
            {sec.label} (#{sec.id})
          </option>
        ))}
      </select>
    </Field>
  )
}

export function ClickActionEditor({ selected, editor, update }) {
  const [chainOpenSignal, setChainOpenSignal] = useState(0)
  const [subscribeOpenSignal, setSubscribeOpenSignal] = useState(0)
  const { campaignId, countryCode, operatorCode, funnelPageType } = useEditor()
  const campaign = useStore((s) => s.campaign)
  const attrs = selected.getAttributes() || {}
  const href = attrs.href || ''
  const type = getClickActionType(attrs)
  const [subscribeApiTemplate, setSubscribeApiTemplate] = useState('')
  const [packOptions, setPackOptions] = useState(CLASSIC_PACK_OPTIONS)

  useEffect(() => {
    if (!campaignId) return undefined
    let cancelled = false
    getCampaignApiConfig(campaignId)
      .then((cfg) => {
        if (cancelled) return
        setSubscribeApiTemplate(String(cfg?.subscribeApi || ''))
        setPackOptions(
          editorPackOptions(cfg?.dcbConfigJson || cfg?.dcb_config_json, {
            universeDcb: String(campaign?.verificationMode || '').toUpperCase() === 'UNIVERSE_DCB',
          }),
        )
      })
      .catch(() => {
        if (cancelled) return
        setSubscribeApiTemplate('')
        setPackOptions(CLASSIC_PACK_OPTIONS)
      })
    return () => {
      cancelled = true
    }
  }, [campaignId, campaign?.verificationMode])

  const packId = String(attrs['data-pack'] || '').toLowerCase()
  const serviceIdAttr = String(attrs['data-service-id'] || '')
  const subServiceIdAttr = String(attrs['data-sub-service-id'] || '')
  const finalSubscribeUrl = useMemo(() => {
    if (!packId) return ''
    return previewSubscribeUrl(subscribeApiTemplate, {
      pack: packId,
      serviceId: sanitizeSubscribeParam(serviceIdAttr) || campaign?.serviceId || '',
      subServiceId: sanitizeSubscribeParam(subServiceIdAttr),
    })
  }, [packId, serviceIdAttr, subServiceIdAttr, subscribeApiTemplate, campaign?.serviceId])

  const pageEditHref = (() => {
    if (type !== 'page' || !campaignId) return null
    const options = getCampaignPageOptions()
    const matched = options.find((o) => o.id.toLowerCase() === (href || '').toLowerCase())
    const pageId = matched?.id || options[0]?.id || 'OTP'
    if (String(pageId).toUpperCase() === String(funnelPageType || '').toUpperCase()) {
      return null
    }
    return campaignEditPath(countryCode, operatorCode, campaignId, pageId)
  })()

  const setClickType = (next) => {
    if (next === 'none') {
      selected.removeAttributes('data-action')
      selected.removeAttributes('data-actions')
      selected.removeAttributes('data-subscribe-routes')
      selected.removeAttributes('href')
      selected.removeAttributes('target')
      const currentStyle = selected.getStyle() || {}
      if (currentStyle.cursor === 'pointer') {
        const nextStyle = { ...currentStyle }
        delete nextStyle.cursor
        selected.setStyle(nextStyle)
      }
    } else if (next === 'chain') {
      selected.removeAttributes('data-subscribe-routes')
      selected.addAttributes({
        'data-action': 'CHAIN',
        'data-actions': JSON.stringify([
          {
            type: 'api',
            url: '',
            rules: [
              { key: 'currentStatus', value: 'active', go: 'page', page: 'THANKYOU', url: '' },
              { key: 'currentStatus', value: 'parking', go: 'page', page: 'LOW_BALANCE', url: '' },
              { key: 'currentStatus', value: 'pending', go: 'page', page: 'INPROGRESS', url: '' },
            ],
            missAction: 'page',
            missPage: 'CONFIRM',
            missUrl: '',
            failAction: 'page',
            failPage: 'ERROR',
            failUrl: '',
          },
        ]),
        href: '#',
      })
      setStyleProp(selected, 'cursor', 'pointer')
      setChainOpenSignal((n) => n + 1)
    } else if (next === 'subscribeRoute') {
      selected.removeAttributes('data-actions')
      selected.addAttributes({
        'data-action': 'SUBSCRIBE_ROUTE',
        'data-subscribe-routes': JSON.stringify(DEFAULT_SUBSCRIBE_ROUTES),
        href: '#',
      })
      selected.removeAttributes('target')
      setStyleProp(selected, 'cursor', 'pointer')
      setSubscribeOpenSignal((n) => n + 1)
    } else if (next === 'flow') {
      selected.removeAttributes('data-actions')
      selected.removeAttributes('data-subscribe-routes')
      const prev = String(attrs['data-action'] || '').toUpperCase()
      const page = String(funnelPageType || '').toUpperCase()
      const flowAction = prev === 'CONFIRM' || page === 'CONFIRM' ? 'CONFIRM' : 'SUBSCRIBE'
      selected.addAttributes({ 'data-action': flowAction, href: '#' })
      selected.removeAttributes('target')
      setStyleProp(selected, 'cursor', 'pointer')
    } else if (next === 'anchor') {
      selected.removeAttributes('data-action')
      selected.removeAttributes('data-actions')
      selected.removeAttributes('data-subscribe-routes')
      const anchors = listSectionAnchorsOnPage(editor, selected)
      selected.addAttributes({ href: anchors.length > 0 ? `#${anchors[0]}` : '#' })
      setStyleProp(selected, 'cursor', 'pointer')
    } else if (next === 'page') {
      selected.removeAttributes('data-action')
      selected.removeAttributes('data-actions')
      selected.removeAttributes('data-subscribe-routes')
      selected.addAttributes({ href: 'OTP' })
      setStyleProp(selected, 'cursor', 'pointer')
    } else {
      selected.removeAttributes('data-action')
      selected.removeAttributes('data-actions')
      selected.removeAttributes('data-subscribe-routes')
      selected.addAttributes({ href: 'https://' })
      setStyleProp(selected, 'cursor', 'pointer')
    }
    update()
  }

  return (
    <div className="space-y-2.5">
      <Field label="When clicked">
        <select
          className={editorInputClass}
          value={type}
          onChange={(e) => setClickType(e.target.value)}
        >
          <option value="none">None (No link / action)</option>
          <option value="flow">
            {String(funnelPageType || '').toUpperCase() === 'CONFIRM' ||
            attrs['data-action'] === 'CONFIRM'
              ? 'Continue signup flow (Confirm API)'
              : 'Continue signup flow (OTP / Confirm path)'}
          </option>
          <option value="subscribeRoute">Hit Subscribe API + choose pages</option>
          <option value="anchor">Scroll to a section</option>
          <option value="page">Go to another page</option>
          <option value="external">Open a website</option>
          <option value="chain">Try checks in order</option>
        </select>
      </Field>

      {type === 'chain' && (
        <PriorityChainTrigger
          selected={selected}
          editor={editor}
          update={update}
          openSignal={chainOpenSignal}
        />
      )}

      {type === 'subscribeRoute' && (
        <SubscribeRouteTrigger
          selected={selected}
          update={update}
          openSignal={subscribeOpenSignal}
        />
      )}

      {type === 'flow' && (
        <p className="text-[11px] text-slate-500 leading-relaxed">
          {attrs['data-action'] === 'CONFIRM' ||
          String(funnelPageType || '').toUpperCase() === 'CONFIRM' ? (
            <>
              Hits this campaign&apos;s Confirm / billing API, then opens Thank you or the outcome
              page from Flow Builder.
            </>
          ) : (
            <>
              Follows Subscription flow (OTP / Confirm path from campaign settings). Add a pack below
              to subscribe immediately from this button.
            </>
          )}
        </p>
      )}

      {(type === 'flow' || type === 'subscribeRoute') && (
        <Field label="Pack (optional)">
          <select
            className={editorInputClass}
            value={String(attrs['data-pack'] || '').toLowerCase()}
            onChange={(e) => {
              const pack = e.target.value
              if (!pack) {
                selected.removeAttributes('data-pack')
                selected.removeAttributes('data-purchase-type-id')
              } else {
                const mapping = packOptions.find(
                  (item) => String(item.packKey || '').toLowerCase() === pack,
                )
                const nextAttrs = { 'data-pack': pack }
                if (mapping?.purchaseTypeId) {
                  nextAttrs['data-purchase-type-id'] = String(mapping.purchaseTypeId)
                } else {
                  selected.removeAttributes('data-purchase-type-id')
                }
                selected.addAttributes(nextAttrs)
              }
              update()
            }}
          >
            <option value="">None — continue flow / picker</option>
            {(() => {
              const currentPack = String(attrs['data-pack'] || '').toLowerCase()
              const options = [...packOptions]
              if (
                currentPack &&
                !options.some((item) => String(item.packKey || '').toLowerCase() === currentPack)
              ) {
                options.push({
                  packKey: currentPack,
                  label: currentPack,
                  purchaseTypeId: attrs['data-purchase-type-id'] || '',
                })
              }
              return options.map((item) => (
                <option key={item.packKey} value={String(item.packKey).toLowerCase()}>
                  {item.label || item.packKey}
                  {item.purchaseTypeId ? ` (${item.purchaseTypeId})` : ''}
                </option>
              ))
            })()}
          </select>
          <p className="text-[11px] text-slate-400 mt-1 leading-snug">
            Packs come from Universe DCB mappings in API settings.
          </p>
        </Field>
      )}

      {(type === 'flow' || type === 'subscribeRoute') &&
        hasMixedConversionTriggers({
          html:
            (attrs['data-pack'] && 'data-pack=') ||
            (typeof editor?.getHtml === 'function' ? editor.getHtml() : ''),
          postbackRegisterAt: campaign?.postbackRegisterAt,
        }) && (
          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2 leading-snug">
            This campaign also queues a vendor postback on OTP verify. Pack buttons and OTP verify
            are two conversion kinds — both can upsert the same MSISDN row.
          </p>
        )}

      {(type === 'flow' || type === 'subscribeRoute') && attrs['data-pack'] && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Service ID">
              <input
                className={editorInputClass}
                placeholder={campaign?.serviceId || 'e.g. 100'}
                value={sanitizeSubscribeParam(attrs['data-service-id'] || '')}
                onChange={(e) => {
                  const v = sanitizeSubscribeParam(e.target.value)
                  if (!v) selected.removeAttributes('data-service-id')
                  else selected.addAttributes({ 'data-service-id': v })
                  selected.removeAttributes('data-subscribe-url')
                  update()
                }}
              />
            </Field>
            <Field label="Sub-service ID">
              <input
                className={editorInputClass}
                placeholder={packId ? defaultSubServiceId(packId) : 'HMonthly'}
                value={sanitizeSubscribeParam(attrs['data-sub-service-id'] || '')}
                onChange={(e) => {
                  const v = sanitizeSubscribeParam(e.target.value)
                  if (!v) selected.removeAttributes('data-sub-service-id')
                  else selected.addAttributes({ 'data-sub-service-id': v })
                  selected.removeAttributes('data-subscribe-url')
                  update()
                }}
              />
            </Field>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Final subscribe URL
            </p>
            {subscribeApiTemplate ? (
              <>
                <p className="text-[11px] font-mono text-slate-700 break-all leading-snug">
                  {finalSubscribeUrl}
                </p>
                {!templateHasSubscribeSlots(subscribeApiTemplate) && (
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Add <code className="font-mono">{'{{pack}}'}</code>,{' '}
                    <code className="font-mono">{'{{serviceId}}'}</code>, or{' '}
                    <code className="font-mono">{'{{subServiceId}}'}</code> in Campaign API to
                    interpolate values.
                  </p>
                )}
              </>
            ) : (
              <p className="text-[11px] text-amber-800 leading-snug">
                Set the campaign Subscribe URL in API config first to preview the resolved URL.
              </p>
            )}
          </div>
          <label className="flex items-start gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              className="mt-0.5 rounded border-slate-300 text-accent"
              checked={attrs['data-postback'] !== '0'}
              onChange={(e) => {
                if (e.target.checked) selected.removeAttributes('data-postback')
                else selected.addAttributes({ 'data-postback': '0' })
                update()
              }}
            />
            <span>
              Queue vendor postback on click
              <span className="block text-[11px] text-slate-400 mt-0.5 leading-snug">
                Default on for pack buttons. Fires when the operator hits callback.
              </span>
            </span>
          </label>
        </>
      )}

      {type === 'anchor' && (
        <SectionAnchorSelect
          editor={editor}
          value={href.replace(/^#/, '')}
          onChange={(id) => {
            selected.addAttributes({ href: `#${id}` })
            update()
          }}
        />
      )}

      {type === 'page' && (
        <CampaignPageSelect
          href={href}
          editHref={pageEditHref}
          onChange={(pageId) => {
            selected.addAttributes({ href: pageId })
            update()
          }}
        />
      )}

      {type === 'external' && (
        <Field label="Website address (URL)">
          <input
            className={editorInputClass}
            placeholder="e.g. https://google.com"
            value={href}
            onChange={(e) => {
              selected.addAttributes({ href: e.target.value })
              update()
            }}
          />
        </Field>
      )}
    </div>
  )
}
