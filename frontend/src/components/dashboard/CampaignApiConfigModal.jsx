import { memo, useEffect, useMemo, useState } from 'react'
import Modal from '../common/Modal'
import Button from '../ui/Button'
import Input from '../ui/Input'
import Tabs from '../ui/Tabs'
import useStore from '../../store/useStore'
import {
  testSendOtp,
  testVerifyOtp,
  checkOtpProviderHealth,
  PAGE_TYPES,
  PAGE_TYPE_LABELS,
} from '../../services/api/campaigns'
import {
  parseDcbConfig,
  serializeDcbConfig,
} from './dcbConfig'
import { normalizeModeId } from '../flow/verificationModes'
import { OrangeBfTab } from './api-config/flows/OrangeBfTab'
import { AsiacellBeecellTab } from './api-config/flows/AsiacellBeecellTab'
import { HeTab } from './api-config/flows/HeTab'
import { DcbTab } from './api-config/flows/DcbTab'
import {
  DEFAULT_ASIACELL_BEECELL_CONFIG,
  parseAsiacellBeecellConfig,
} from './api-config/flows/asiacellBeecellConfig'
import { OtpLimitMessages } from './api-config/common/OtpLimitMessages'

const DEFAULT_ORANGE_BF_CONFIG = {
  baseUrl: 'http://103.153.58.55',
  serviceId: 'Health Portal Livliness',
  subServiceId: 'Health Portal Livliness pass jour',
  cpId: '100',
  channel: 'ussd',
  country: 'BF',
  operator: 'ORG',
  language: '_E',
  successKey: 'responseCode',
  successValue: '0',
  sendUrl: '',
  sendMethod: 'GET',
  sendBodyJson: '',
  verifyUrl: '',
  verifyMethod: 'GET',
  verifyBodyJson: '',
  checksubUrl: '',
  checksubMethod: 'GET',
  checksubBodyJson: '',
  headersJson: '',
  syncEnabled: true,
  syncUrl: 'http://103.153.58.55/Subs_Engine/subscription/sync?msisdn={{msisdn}}&subServiceId={{subServiceId}}&serviceId={{serviceId}}&cpId={{cpId}}&channel={{channel}}&country={{country}}&operator={{operator}}&reqType=1',
  syncMethod: 'GET',
  syncServiceId: 'Health Portal Livliness NAR',
  syncSubServiceId: 'Health Portal Livliness acte jour',
  syncReqType: '1',
  syncBodyJson: '',
}

const DEFAULT_PARTNER = {
  sendUrl: '',
  verifyUrl: '',
  method: 'GET',
  verifyMethod: 'GET',
  headersJson: '',
  bodyJson: '',
  verifyBodyJson: '',
  successKey: 'responseCode',
  successValue: '0',
  payoutPercent: 100,
}

function clampPayoutPercent(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return 100
  return Math.min(100, Math.max(0, Math.round(n)))
}

const DEFAULT_CHECKSUB = {
  statusField: 'currentStatus',
  rules: [],
  missGo: 'continue',
  missPage: 'ERROR',
  missUrl: '',
}

const CHECKSUB_PAGE_OPTIONS = PAGE_TYPES.filter((id) =>
  ['THANKYOU', 'INPROGRESS', 'LOW_BALANCE', 'BLOCKED', 'ERROR', 'HOME', 'OTP', 'CONFIRM'].includes(id)
)

function parseChecksubConfig(raw) {
  if (!raw) return { ...DEFAULT_CHECKSUB, rules: [] }
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_CHECKSUB, rules: [] }
    }
    const rules = Array.isArray(parsed.rules)
      ? parsed.rules.map((r) => ({
          value: r?.value != null ? String(r.value) : '',
          go: r?.go === 'page' || r?.go === 'external' ? r.go : 'continue',
          page: r?.page || 'THANKYOU',
          url: r?.url || '',
        }))
      : []
    return {
      statusField: parsed.statusField || 'currentStatus',
      rules,
      missGo: parsed.missGo === 'page' || parsed.missGo === 'external' ? parsed.missGo : 'continue',
      missPage: parsed.missPage || 'ERROR',
      missUrl: parsed.missUrl || '',
    }
  } catch {
    return { ...DEFAULT_CHECKSUB, rules: [] }
  }
}

function serializeChecksubConfig(cfg) {
  if (!cfg) return null
  const rules = (cfg.rules || [])
    .map((r) => ({
      value: String(r.value || '').trim(),
      go: r.go === 'page' || r.go === 'external' ? r.go : 'continue',
      page: r.page || 'THANKYOU',
      url: String(r.url || '').trim(),
    }))
    .filter((r) => r.value)
  const statusField = String(cfg.statusField || 'currentStatus').trim() || 'currentStatus'
  const missGo = cfg.missGo === 'page' || cfg.missGo === 'external' ? cfg.missGo : 'continue'
  const isDefault = rules.length === 0 && statusField === 'currentStatus' && missGo === 'continue'
  if (isDefault) return null
  return JSON.stringify({
    statusField,
    rules,
    missGo,
    missPage: cfg.missPage || 'ERROR',
    missUrl: String(cfg.missUrl || '').trim(),
  })
}

const EMPTY_HE_FIELDS = {
  tokenUrl: '',
  maskedUrl: '',
  resolveUrl: '',
  failMessage: '',
  failRedirectUrl: '',
  successRedirectUrl: '',
}

function parseHeConfig(raw) {
  if (!raw) return { ...EMPTY_HE_FIELDS }
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (!parsed || typeof parsed !== 'object') return { ...EMPTY_HE_FIELDS }
    return {
      tokenUrl: parsed.tokenUrl || parsed.heTokenUrl || '',
      maskedUrl: parsed.maskedUrl || parsed.maskedMsisdnUrl || '',
      resolveUrl: parsed.url || parsed.resolveUrl || '',
      failMessage: parsed.failMessage || '',
      failRedirectUrl: parsed.failRedirectUrl || parsed.heFailRedirectUrl || '',
      successRedirectUrl: parsed.successRedirectUrl || parsed.heSuccessRedirectUrl || '',
    }
  } catch {
    return { ...EMPTY_HE_FIELDS }
  }
}

function buildHeConfigJson(provider, fields, resolveMsisdnUrl) {
  if (provider === 'header' || provider === 'none') return ''

  const out = {}
  if (provider === 'safaricom_masked') {
    if (fields.tokenUrl.trim()) out.tokenUrl = fields.tokenUrl.trim()
    if (fields.maskedUrl.trim()) out.maskedUrl = fields.maskedUrl.trim()
  }
  if (provider === 'custom_http') {
    const url = (fields.resolveUrl || resolveMsisdnUrl || '').trim()
    if (url) out.url = url
  }
  if (fields.failMessage.trim()) out.failMessage = fields.failMessage.trim()
  if (fields.failRedirectUrl.trim()) {
    out.failRedirectUrl = fields.failRedirectUrl.trim()
  }
  if (fields.successRedirectUrl.trim()) {
    out.successRedirectUrl = fields.successRedirectUrl.trim()
  }
  return Object.keys(out).length ? JSON.stringify(out, null, 2) : ''
}

function Field({ label, hint, children }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label className="text-sm font-medium text-fg">{label}</label>
        {hint ? <span className="text-[11px] text-fg-subtle">{hint}</span> : null}
      </div>
      {children}
    </div>
  )
}

function CampaignApiConfigModal({ isOpen, onClose, campaignId, campaign }) {
  const loadCampaignApiConfig = useStore((s) => s.loadCampaignApiConfig)
  const saveCampaignApiConfig = useStore((s) => s.saveCampaignApiConfig)
  const addToast = useStore((s) => s.addToast)

  const mode = useMemo(() => normalizeModeId(campaign?.verificationMode), [campaign?.verificationMode])

  const availableTabs = useMemo(() => {
    if (mode === 'ASIACELL_BEECELL') {
      return [
        { id: 'asiacell_beecell', label: 'Asiacell Beecell API' },
        { id: 'billing', label: 'Checksub Rules' },
      ]
    }
    if (mode === 'ORANGE_BF') {
      return [
        { id: 'orange_bf', label: 'Orange BF API' },
        { id: 'billing', label: 'Checksub Rules' },
      ]
    }
    if (mode === 'UNIVERSE_DCB') {
      return [
        { id: 'dcb', label: 'Universe DCB' },
        { id: 'billing', label: 'Status & Page Mapping' },
      ]
    }
    if (mode === 'OTP_ONLY') {
      return [
        { id: 'otp', label: 'Partner OTP' },
        { id: 'billing', label: 'Checksub' },
      ]
    }
    if (mode === 'HEADER_INJECTION') {
      return [
        { id: 'he', label: 'Detect phone (HE)' },
        { id: 'billing', label: 'Checksub' },
      ]
    }
    if (mode === 'NONE' || mode === 'CG_HOME') {
      return [
        { id: 'billing', label: 'Campaign Settings' },
      ]
    }
    // Default / BOTH
    return [
      { id: 'billing', label: 'Checksub' },
      { id: 'he', label: 'Detect phone' },
      { id: 'otp', label: 'Partner OTP' },
    ]
  }, [mode])

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState(() => availableTabs[0]?.id || 'billing')

  const [form, setForm] = useState({
    subscriptionApi: '',
    subscribeApi: '',
    blocklistApi: '',
    headersJson: '',
    resolveMsisdnUrl: '',
    heProvider: 'header',
  })
  const [heFields, setHeFields] = useState(EMPTY_HE_FIELDS)
  const [partnerConfig, setPartnerConfig] = useState(DEFAULT_PARTNER)
  const [orangeBfConfig, setOrangeBfConfig] = useState(DEFAULT_ORANGE_BF_CONFIG)
  const [asiacellConfig, setAsiacellConfig] = useState(DEFAULT_ASIACELL_BEECELL_CONFIG)
  const [dcbConfig, setDcbConfig] = useState(() => parseDcbConfig(null))
  const [checksubConfig, setChecksubConfig] = useState(() => ({
    ...DEFAULT_CHECKSUB,
    rules: [],
  }))

  const [testPhone, setTestPhone] = useState('')
  const [testOtp, setTestOtp] = useState('')
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState('')
  const [lastProviderRequestId, setLastProviderRequestId] = useState('')

  useEffect(() => {
    if (!isOpen || !campaignId) return
    setLoading(true)
    setTestResult('')
    setTestPhone('')
    setTestOtp('')

    const initialTab =
      mode === 'ORANGE_BF'
        ? 'orange_bf'
        : mode === 'ASIACELL_BEECELL'
          ? 'asiacell_beecell'
          : (availableTabs[0]?.id || 'billing')
    setActiveTab(initialTab)

    loadCampaignApiConfig(campaignId)
      .then((config = {}) => {
        const isOrangeBf = mode === 'ORANGE_BF'
        const provider = config?.heProvider || 'header'
        const parsedHe = parseHeConfig(config?.heConfigJson)

        const defaultSubscriptionApi = isOrangeBf
          ? 'http://103.153.58.55/subapi/checksub?msisdn={{msisdn}}&serviceId=Health Portal Livliness'
          : ''

        setForm({
          subscriptionApi: config?.subscriptionApi || defaultSubscriptionApi,
          subscribeApi: config?.subscribeApi || '',
          blocklistApi: config?.blocklistApi || '',
          headersJson: config?.headersJson || '',
          resolveMsisdnUrl: config?.resolveMsisdnUrl || parsedHe.resolveUrl || '',
          heProvider: provider,
        })
        setChecksubConfig(parseChecksubConfig(config?.checksubConfigJson))
        setDcbConfig(parseDcbConfig(config?.dcbConfigJson || config?.dcb_config_json))
        setAsiacellConfig(parseAsiacellBeecellConfig(config?.otpConfigJson))
        setHeFields({
          ...parsedHe,
          resolveUrl: config?.resolveMsisdnUrl || parsedHe.resolveUrl || '',
        })

        if (isOrangeBf) {
          try {
            const hParsed = config?.headersJson ? JSON.parse(config.headersJson) : {}
            const oParsed = config?.otpConfigJson ? JSON.parse(config.otpConfigJson) : {}
            const merged = { ...hParsed, ...oParsed }
            setOrangeBfConfig({
              ...DEFAULT_ORANGE_BF_CONFIG,
              ...merged,
              baseUrl: merged.baseUrl || (config?.sendUrl ? new URL(config.sendUrl).origin : DEFAULT_ORANGE_BF_CONFIG.baseUrl),
              sendUrl: merged.sendUrl || config?.sendUrl || '',
              sendMethod: merged.sendMethod || merged.method || 'GET',
              sendBodyJson: merged.sendBodyJson || merged.bodyJson || '',
              verifyUrl: merged.verifyUrl || config?.verifyUrl || '',
              verifyMethod: merged.verifyMethod || 'GET',
              verifyBodyJson: merged.verifyBodyJson || '',
              checksubUrl: merged.checksubUrl || config?.subscriptionApi || '',
              checksubMethod: merged.checksubMethod || 'GET',
              checksubBodyJson: merged.checksubBodyJson || '',
              headersJson: merged.headersJson || '',
              syncUrl: merged.syncUrl || DEFAULT_ORANGE_BF_CONFIG.syncUrl,
              syncServiceId: merged.syncServiceId || DEFAULT_ORANGE_BF_CONFIG.syncServiceId,
              syncSubServiceId: merged.syncSubServiceId || DEFAULT_ORANGE_BF_CONFIG.syncSubServiceId,
              syncReqType: merged.syncReqType != null ? merged.syncReqType : DEFAULT_ORANGE_BF_CONFIG.syncReqType,
              syncEnabled: merged.syncEnabled !== undefined ? Boolean(merged.syncEnabled) : true,
              successKey: config?.successKey || merged.successKey || 'responseCode',
              successValue: config?.successValue ?? merged.successValue ?? '0',
            })
          } catch {
            setOrangeBfConfig(DEFAULT_ORANGE_BF_CONFIG)
          }
        } else if (config?.headersJson) {
          try {
            const parsed = JSON.parse(config.headersJson)
            if (parsed && typeof parsed === 'object') {
              setOrangeBfConfig({
                ...DEFAULT_ORANGE_BF_CONFIG,
                ...parsed,
                baseUrl: config?.sendUrl ? new URL(config.sendUrl).origin : (parsed.baseUrl || DEFAULT_ORANGE_BF_CONFIG.baseUrl),
                successKey: config?.successKey || parsed.successKey || 'responseCode',
                successValue: config?.successValue ?? parsed.successValue ?? '0',
              })
            }
          } catch {
            setOrangeBfConfig(DEFAULT_ORANGE_BF_CONFIG)
          }
        } else {
          setOrangeBfConfig(DEFAULT_ORANGE_BF_CONFIG)
        }

        if (config?.otpConfigJson) {
          try {
            const parsed = JSON.parse(config.otpConfigJson)
            const source =
              parsed?.failover && parsed?.providers?.partner?.config ? parsed.providers.partner.config : parsed
            setPartnerConfig({
              ...DEFAULT_PARTNER,
              ...source,
              successKey: source.successKey || 'responseCode',
              successValue: source.successValue ?? '0',
              payoutPercent: clampPayoutPercent(source.payoutPercent ?? DEFAULT_PARTNER.payoutPercent),
            })
          } catch (e) {
            console.error('Failed to parse OTP config JSON', e)
            setPartnerConfig(DEFAULT_PARTNER)
          }
        } else if (isOrangeBf) {
          setPartnerConfig({
            ...DEFAULT_PARTNER,
            sendUrl: 'http://103.153.58.55/subapi/auth/otp/generate?msisdn={{msisdn}}&language=_E',
            verifyUrl: 'http://103.153.58.55/subapi/auth/otp/validate?msisdn={{msisdn}}&otp={{otp}}',
            successKey: 'responseCode',
            successValue: '0',
            payoutPercent: 100,
          })
        } else {
          setPartnerConfig(DEFAULT_PARTNER)
        }
      })
      .catch((err) => addToast(err.message || 'Failed to load API config', 'error'))
      .finally(() => setLoading(false))
  }, [isOpen, campaignId, mode, availableTabs, loadCampaignApiConfig, addToast])

  const heConfigPreview = useMemo(
    () => buildHeConfigJson(form.heProvider, heFields, form.resolveMsisdnUrl),
    [form.heProvider, heFields, form.resolveMsisdnUrl]
  )

  const handleSave = async () => {
    setSaving(true)
    try {
      const isOrangeBf = mode === 'ORANGE_BF'
      const isAsiacell = mode === 'ASIACELL_BEECELL'
      const baseClean = (orangeBfConfig.baseUrl || 'http://103.153.58.55').replace(/\/$/, '')
      const heConfigJson = buildHeConfigJson(form.heProvider, heFields, form.resolveMsisdnUrl)
      const resolveMsisdnUrl =
        form.heProvider === 'custom_http'
          ? (heFields.resolveUrl || form.resolveMsisdnUrl || '').trim()
          : form.resolveMsisdnUrl || null

      const finalSendUrl = isOrangeBf
        ? (orangeBfConfig.sendUrl?.trim() || `${baseClean}/subapi/auth/otp/generate`)
        : partnerConfig.sendUrl
      const finalVerifyUrl = isOrangeBf
        ? (orangeBfConfig.verifyUrl?.trim() || `${baseClean}/subapi/auth/otp/validate`)
        : partnerConfig.verifyUrl
      const finalChecksubUrl = isOrangeBf
        ? (orangeBfConfig.checksubUrl?.trim() || `${baseClean}/subapi/checksub`)
        : form.subscriptionApi

      await saveCampaignApiConfig(campaignId, {
        ...form,
        subscriptionApi: finalChecksubUrl,
        headersJson: isOrangeBf ? JSON.stringify(orangeBfConfig) : form.headersJson,
        resolveMsisdnUrl: resolveMsisdnUrl || null,
        heConfigJson: heConfigJson || null,
        subscribeApi: (form.subscribeApi || '').trim() || null,
        sendUrl: finalSendUrl,
        verifyUrl: finalVerifyUrl,
        successKey: isOrangeBf ? (orangeBfConfig.successKey || 'responseCode') : partnerConfig.successKey,
        successValue: isOrangeBf ? (orangeBfConfig.successValue || '0') : partnerConfig.successValue,
        otpConfigJson: JSON.stringify(
          isAsiacell
            ? parseAsiacellBeecellConfig(asiacellConfig)
            : isOrangeBf
            ? {
                ...orangeBfConfig,
                sendUrl: finalSendUrl,
                verifyUrl: finalVerifyUrl,
                checksubUrl: finalChecksubUrl,
                method: orangeBfConfig.sendMethod || 'GET',
                verifyMethod: orangeBfConfig.verifyMethod || 'GET',
                successKey: orangeBfConfig.successKey || 'responseCode',
                successValue: orangeBfConfig.successValue || '0',
                payoutPercent: 100,
              }
            : {
                ...partnerConfig,
                payoutPercent: clampPayoutPercent(partnerConfig.payoutPercent),
              }
        ),
        checksubConfigJson: serializeChecksubConfig(checksubConfig),
        dcbConfigJson: serializeDcbConfig(dcbConfig),
      })
      onClose()
    } catch {
      // toast in slice
    } finally {
      setSaving(false)
    }
  }

  const formatTestResult = (label, res) => {
    const rule = res.successRule || {}
    const ruleText = rule.key ? `Success rule: ${rule.key} = ${rule.value}` : ''
    const codeText = res.responseCode != null ? `${rule.key || 'code'}=${res.responseCode}` : 'no business code'
    return [
      res.ok || res.sent || res.verified ? `🟢 ${label} SUCCESS (${codeText})` : `🔴 ${label} FAILED (${codeText})`,
      ruleText,
      res.message || res.error || '',
      res.providerRequestId ? `transactionId: ${res.providerRequestId}` : '',
      res.httpStatus != null ? `HTTP: ${res.httpStatus}` : '',
      res.rawResponse ? `Response: ${JSON.stringify(res.rawResponse, null, 2)}` : '',
    ]
      .filter(Boolean)
      .join('\n')
  }

  const handleHealthCheck = async () => {
    setTesting(true)
    setTestResult('')
    try {
      const res = await checkOtpProviderHealth({
        provider: 'partner',
        config: JSON.stringify(partnerConfig),
      })
      if (res.ok) {
        const rule = res.successRule || {}
        setTestResult(`🟢 Health check OK\nSuccess when ${rule.key}=${rule.value}\n${res.message || ''}`)
      } else {
        setTestResult(`🔴 Health check failed: ${res.error || 'Unknown error'}`)
      }
    } catch (err) {
      setTestResult(`🔴 Connection error: ${err.message}`)
    } finally {
      setTesting(false)
    }
  }

  const handleTestSend = async () => {
    if (!testPhone) {
      alert('Please enter a phone number for testing')
      return
    }
    setTesting(true)
    setTestResult('')
    try {
      const res = await testSendOtp({
        phone: testPhone,
        provider: 'partner',
        config: JSON.stringify(partnerConfig),
        campaignId,
      })
      if (res.providerRequestId) setLastProviderRequestId(res.providerRequestId)
      setTestResult(formatTestResult('SEND', res))
    } catch (err) {
      setTestResult(`🔴 Dispatch error: ${err.message}`)
    } finally {
      setTesting(false)
    }
  }

  const handleTestVerify = async () => {
    if (!testPhone) {
      alert('Please enter a phone number for testing')
      return
    }
    if (!testOtp) {
      alert('Please enter the OTP received on the phone')
      return
    }
    setTesting(true)
    setTestResult('')
    try {
      const res = await testVerifyOtp({
        phone: testPhone,
        otp: testOtp,
        provider: 'partner',
        config: JSON.stringify(partnerConfig),
        providerRequestId: lastProviderRequestId || undefined,
        campaignId,
      })
      setTestResult(formatTestResult('VERIFY', res))
    } catch (err) {
      setTestResult(`🔴 Verify error: ${err.message}`)
    } finally {
      setTesting(false)
    }
  }

  const setHeField = (key, value) => {
    setHeFields((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Campaign Integration & Settings" size="lg">
      {loading ? (
        <p className="py-4 text-sm text-fg-muted">Loading configurations...</p>
      ) : (
        <div className="space-y-4">
          <Tabs
            tabs={availableTabs}
            activeTab={activeTab}
            onChange={setActiveTab}
          />

          {(activeTab === 'otp' || activeTab === 'orange_bf') && (
            <OtpLimitMessages
              config={activeTab === 'orange_bf' ? orangeBfConfig : partnerConfig}
              onChange={activeTab === 'orange_bf' ? setOrangeBfConfig : setPartnerConfig}
            />
          )}

          {activeTab === 'asiacell_beecell' ? (
            <AsiacellBeecellTab
              asiacellConfig={asiacellConfig}
              setAsiacellConfig={setAsiacellConfig}
            />
          ) : activeTab === 'orange_bf' ? (
            <OrangeBfTab
              orangeBfConfig={orangeBfConfig}
              setOrangeBfConfig={setOrangeBfConfig}
              campaignId={campaignId}
              testPhone={testPhone}
              setTestPhone={setTestPhone}
              testOtp={testOtp}
              setTestOtp={setTestOtp}
              testing={testing}
              setTesting={setTesting}
              testResult={testResult}
              setTestResult={setTestResult}
              lastProviderRequestId={lastProviderRequestId}
              setLastProviderRequestId={setLastProviderRequestId}
              formatTestResult={formatTestResult}
            />
          ) : activeTab === 'billing' ? (
            <div className="space-y-4">
              {mode === 'UNIVERSE_DCB' ? (
                <div className="rounded-xl border border-border bg-bg-subtle/60 px-4 py-3">
                  <p className="text-xs leading-relaxed text-fg-muted">
                    Universe DCB subscription status check is handled via <code className="font-mono text-[11px]">/api/dcb/subscriptions</code> (configured in Universe DCB tab).
                    Yahan aap customize kar sakte hain ki kis status pe kaunsa page dikhana hai (jaise <code className="font-mono text-[11px]">PENDING_PIN → OTP</code>, <code className="font-mono text-[11px]">ACTIVE → THANKYOU</code>). Agar rules empty chhodenge toh built-in DCB default mapping automatically use hogi.
                  </p>
                </div>
              ) : (
                <>
                  <div className="rounded-xl border border-border bg-bg-subtle/60 px-4 py-3">
                    <p className="text-xs leading-relaxed text-fg-muted">
                      Checksub / blocklist / optional Confirm subscribe live here. OTP send/verify is on the Partner OTP
                      tab. Placeholders: <code className="font-mono text-[11px]">{'{{msisdn}}'}</code>,{' '}
                      <code className="font-mono text-[11px]">{'{{serviceId}}'}</code>,{' '}
                      <code className="font-mono text-[11px]">{'{{country}}'}</code>,{' '}
                      <code className="font-mono text-[11px]">{'{{operator}}'}</code>.
                    </p>
                  </div>
                  <Field label="Subscription check URL (checksub)">
                    <Input
                      value={form.subscriptionApi}
                      onChange={(e) => setForm({ ...form, subscriptionApi: e.target.value })}
                      placeholder="https://…/checksub?msisdn={{msisdn}}&serviceId=WELLNESS"
                    />
                  </Field>
                </>
              )}

              <div className="rounded-xl border border-border bg-bg-elevated p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-fg">Checksub status mapping</p>
                    <p className="text-[11px] text-fg-muted mt-0.5 leading-relaxed">
                      When a number is found, map the partner response to continue the funnel, a campaign page, or an
                      external website. Works with plain-text body (e.g. <code className="font-mono">INACTIVE</code>) or
                      JSON fields. Leave empty to keep the built-in active/parking/pending mapping.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    {mode === 'UNIVERSE_DCB' ? (
                      <button
                        type="button"
                        className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-border text-fg-muted hover:bg-bg-subtle"
                        onClick={() =>
                          setChecksubConfig({
                            statusField: 'status',
                            rules: [
                              { value: 'PENDING_PIN', go: 'page', page: 'OTP', url: '' },
                              { value: 'ACTIVE', go: 'page', page: 'THANKYOU', url: '' },
                              { value: 'NEW', go: 'page', page: 'HOME', url: '' },
                              { value: 'PARKED_NO_BALANCE', go: 'page', page: 'LOW_BALANCE', url: '' },
                              { value: 'SUSPENDED', go: 'page', page: 'LOW_BALANCE', url: '' },
                              { value: 'PENDING_CONFIRMATION', go: 'page', page: 'INPROGRESS', url: '' },
                              { value: 'DEACTIVATED', go: 'page', page: 'ERROR', url: '' },
                              { value: 'EXPIRED', go: 'page', page: 'ERROR', url: '' },
                              { value: 'FAILED', go: 'page', page: 'ERROR', url: '' },
                            ],
                            missGo: 'page',
                            missPage: 'ERROR',
                            missUrl: '',
                          })
                        }
                      >
                        DCB preset
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-border text-fg-muted hover:bg-bg-subtle"
                      onClick={() =>
                        setChecksubConfig({
                          statusField: 'currentStatus',
                          rules: [
                            { value: 'active', go: 'page', page: 'THANKYOU', url: '' },
                            { value: 'parking', go: 'page', page: 'LOW_BALANCE', url: '' },
                            { value: 'grace', go: 'page', page: 'LOW_BALANCE', url: '' },
                            { value: 'pending', go: 'page', page: 'INPROGRESS', url: '' },
                            { value: 'new', go: 'continue', page: 'THANKYOU', url: '' },
                          ],
                          missGo: 'continue',
                          missPage: 'ERROR',
                          missUrl: '',
                        })
                      }
                    >
                      JSON preset
                    </button>
                    <button
                      type="button"
                      className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-border text-fg-muted hover:bg-bg-subtle"
                      onClick={() =>
                        setChecksubConfig({
                          statusField: 'body',
                          rules: [
                            { value: 'ACTIVE', go: 'page', page: 'THANKYOU', url: '' },
                            { value: 'INACTIVE', go: 'continue', page: 'THANKYOU', url: '' },
                          ],
                          missGo: 'continue',
                          missPage: 'ERROR',
                          missUrl: '',
                        })
                      }
                    >
                      Plain-text preset
                    </button>
                  </div>
                </div>

                <Field label="Status field" hint="body = whole response text; otherwise JSON key">
                  <Input
                    value={checksubConfig.statusField}
                    onChange={(e) =>
                      setChecksubConfig({
                        ...checksubConfig,
                        statusField: e.target.value,
                      })
                    }
                    placeholder="body | currentStatus | status"
                    list="checksub-status-fields"
                  />
                  <datalist id="checksub-status-fields">
                    <option value="body" />
                    <option value="currentStatus" />
                    <option value="subscriptionStatus" />
                    <option value="status" />
                  </datalist>
                </Field>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-fg">Rules (first match wins)</p>
                    <button
                      type="button"
                      className="px-2.5 py-1 text-[11px] font-semibold rounded-lg border border-indigo-300 text-indigo-700 bg-white hover:bg-indigo-50"
                      onClick={() =>
                        setChecksubConfig({
                          ...checksubConfig,
                          rules: [
                            ...checksubConfig.rules,
                            {
                              value: '',
                              go: 'continue',
                              page: 'THANKYOU',
                              url: '',
                            },
                          ],
                        })
                      }
                    >
                      + Add status
                    </button>
                  </div>

                  {checksubConfig.rules.length === 0 ? (
                    <p className="text-[11px] text-fg-muted rounded-lg border border-dashed border-border px-3 py-2">
                      No rules yet — built-in mapping is used (active → thank you, parking → low balance, …).
                    </p>
                  ) : null}

                  {checksubConfig.rules.map((rule, idx) => (
                    <div key={idx} className="rounded-lg border border-border bg-bg-subtle/40 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold text-indigo-600">Rule {idx + 1}</span>
                        <button
                          type="button"
                          className="px-2 py-1 text-xs font-semibold rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                          onClick={() =>
                            setChecksubConfig({
                              ...checksubConfig,
                              rules: checksubConfig.rules.filter((_, i) => i !== idx),
                            })
                          }
                        >
                          ✕
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <Field label="Equals">
                          <Input
                            value={rule.value}
                            onChange={(e) => {
                              const rules = [...checksubConfig.rules]
                              rules[idx] = { ...rules[idx], value: e.target.value }
                              setChecksubConfig({ ...checksubConfig, rules })
                            }}
                            placeholder="PENDING_PIN / ACTIVE / NEW"
                            list="checksub-status-values"
                          />
                          <datalist id="checksub-status-values">
                            <option value="PENDING_PIN" />
                            <option value="ACTIVE" />
                            <option value="TRIAL_ACTIVE" />
                            <option value="NEW" />
                            <option value="PARKED_NO_BALANCE" />
                            <option value="SUSPENDED" />
                            <option value="PENDING_CONFIRMATION" />
                            <option value="DEACTIVATED" />
                            <option value="EXPIRED" />
                            <option value="FAILED" />
                            <option value="CANCELLED" />
                          </datalist>
                        </Field>
                        <Field label="Then">
                          <select
                            className="w-full rounded-lg border border-border bg-bg-subtle px-3 py-1.5 text-sm text-fg"
                            value={rule.go || 'continue'}
                            onChange={(e) => {
                              const rules = [...checksubConfig.rules]
                              rules[idx] = { ...rules[idx], go: e.target.value }
                              setChecksubConfig({ ...checksubConfig, rules })
                            }}
                          >
                            <option value="continue">Continue funnel</option>
                            <option value="page">Campaign page</option>
                            <option value="external">External website</option>
                          </select>
                        </Field>
                      </div>
                      {rule.go === 'page' ? (
                        <Field label="Page">
                          <select
                            className="w-full rounded-lg border border-border bg-bg-subtle px-3 py-1.5 text-sm text-fg"
                            value={rule.page || 'THANKYOU'}
                            onChange={(e) => {
                              const rules = [...checksubConfig.rules]
                              rules[idx] = { ...rules[idx], page: e.target.value }
                              setChecksubConfig({ ...checksubConfig, rules })
                            }}
                          >
                            {CHECKSUB_PAGE_OPTIONS.map((id) => (
                              <option key={id} value={id}>
                                {PAGE_TYPE_LABELS[id] || id}
                              </option>
                            ))}
                          </select>
                        </Field>
                      ) : null}
                      {rule.go === 'external' ? (
                        <Field label="Website URL">
                          <Input
                            value={rule.url || ''}
                            onChange={(e) => {
                              const rules = [...checksubConfig.rules]
                              rules[idx] = { ...rules[idx], url: e.target.value }
                              setChecksubConfig({ ...checksubConfig, rules })
                            }}
                            placeholder="https://example.com"
                          />
                        </Field>
                      ) : null}
                    </div>
                  ))}
                </div>

                <div className="rounded-lg border border-border bg-bg-subtle/40 p-3 space-y-2">
                  <Field label="If nothing matches">
                    <select
                      className="w-full rounded-lg border border-border bg-bg-subtle px-3 py-1.5 text-sm text-fg"
                      value={checksubConfig.missGo || 'continue'}
                      onChange={(e) =>
                        setChecksubConfig({
                          ...checksubConfig,
                          missGo: e.target.value,
                        })
                      }
                    >
                      <option value="continue">Continue funnel</option>
                      <option value="page">Campaign page</option>
                      <option value="external">External website</option>
                    </select>
                  </Field>
                  {checksubConfig.missGo === 'page' ? (
                    <Field label="Page">
                      <select
                        className="w-full rounded-lg border border-border bg-bg-subtle px-3 py-1.5 text-sm text-fg"
                        value={checksubConfig.missPage || 'ERROR'}
                        onChange={(e) =>
                          setChecksubConfig({
                            ...checksubConfig,
                            missPage: e.target.value,
                          })
                        }
                      >
                        {CHECKSUB_PAGE_OPTIONS.map((id) => (
                          <option key={id} value={id}>
                            {PAGE_TYPE_LABELS[id] || id}
                          </option>
                        ))}
                      </select>
                    </Field>
                  ) : null}
                  {checksubConfig.missGo === 'external' ? (
                    <Field label="Website URL">
                      <Input
                        value={checksubConfig.missUrl || ''}
                        onChange={(e) =>
                          setChecksubConfig({
                            ...checksubConfig,
                            missUrl: e.target.value,
                          })
                        }
                        placeholder="https://example.com"
                      />
                    </Field>
                  ) : null}
                </div>
              </div>

              <Field
                label="Subscribe URL (Confirm / pack click)"
                hint="Template for every pack button. Use {{msisdn}}, {{pack}}, {{planId}}, {{serviceId}}, {{subServiceId}}. Buttons only override pack / service / sub-service — not the full URL."
              >
                <Input
                  value={form.subscribeApi}
                  onChange={(e) => setForm({ ...form, subscribeApi: e.target.value })}
                  placeholder="https://…/subscribe?msisdn={{msisdn}}"
                />
              </Field>
              <Field label="Blocklist / DND URL" hint="optional">
                <Input
                  value={form.blocklistApi}
                  onChange={(e) => setForm({ ...form, blocklistApi: e.target.value })}
                  placeholder="https://…"
                />
              </Field>
              <Field label="Headers (JSON)" hint="optional">
                <textarea
                  className="min-h-[80px] w-full rounded-lg border border-border bg-bg-elevated px-3 py-2 font-mono text-sm text-fg"
                  value={form.headersJson}
                  onChange={(e) => setForm({ ...form, headersJson: e.target.value })}
                  placeholder='{"Authorization":"Bearer ..."}'
                />
              </Field>
            </div>
          ) : activeTab === 'he' ? (
            <HeTab
              form={form}
              setForm={setForm}
              heFields={heFields}
              setHeField={setHeField}
              heConfigPreview={heConfigPreview}
            />
          ) : activeTab === 'dcb' ? (
            <DcbTab
              campaignId={campaignId}
              dcbConfig={dcbConfig}
              setDcbConfig={setDcbConfig}
            />
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-bg-subtle/60 px-4 py-3">
                <p className="text-xs leading-relaxed text-fg-muted">
                  Partner generates and verifies OTP. Success when the response key matches the value below (default{' '}
                  <code className="font-mono text-[11px]">responseCode = 0</code>
                  ).
                </p>
              </div>

              <div className="space-y-3 rounded-xl border border-border bg-bg-elevated p-4">
                <Field
                  label="Send URL"
                  hint="Vendor values: {{campid}}, {{rcid}}, {{click_id}}"
                >
                  <Input
                    value={partnerConfig.sendUrl}
                    onChange={(e) => setPartnerConfig({ ...partnerConfig, sendUrl: e.target.value })}
                    placeholder="https://…/otp/subscribe?msisdn={{msisdn}}&campid={{campid}}&rcid={{rcid}}"
                  />
                </Field>
                <Field label="Verify URL">
                  <Input
                    value={partnerConfig.verifyUrl}
                    onChange={(e) => setPartnerConfig({ ...partnerConfig, verifyUrl: e.target.value })}
                    placeholder="https://…/otp/validate_otp?msisdn={{msisdn}}&otp={{otp}}"
                  />
                </Field>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Send method">
                    <select
                      className="w-full rounded-lg border border-border bg-bg-subtle px-3 py-1.5 text-sm text-fg"
                      value={partnerConfig.method || 'GET'}
                      onChange={(e) => setPartnerConfig({ ...partnerConfig, method: e.target.value })}
                    >
                      <option value="GET">GET</option>
                      <option value="POST">POST</option>
                    </select>
                  </Field>
                  <Field label="Verify method">
                    <select
                      className="w-full rounded-lg border border-border bg-bg-subtle px-3 py-1.5 text-sm text-fg"
                      value={partnerConfig.verifyMethod || 'GET'}
                      onChange={(e) =>
                        setPartnerConfig({
                          ...partnerConfig,
                          verifyMethod: e.target.value,
                        })
                      }
                    >
                      <option value="GET">GET</option>
                      <option value="POST">POST</option>
                    </select>
                  </Field>
                </div>
                {(partnerConfig.method === 'POST' || partnerConfig.bodyJson) && (
                  <Field label="Send Body (JSON)" hint="Variables: {{msisdn}}, {{phone}}">
                    <textarea
                      className="min-h-[60px] w-full rounded-lg border border-border bg-bg-subtle px-3 py-1.5 font-mono text-xs text-fg"
                      value={partnerConfig.bodyJson || ''}
                      onChange={(e) =>
                        setPartnerConfig({
                          ...partnerConfig,
                          bodyJson: e.target.value,
                        })
                      }
                      placeholder='{"msisdn": "{{msisdn}}"}'
                    />
                  </Field>
                )}
                {(partnerConfig.verifyMethod === 'POST' || partnerConfig.verifyBodyJson) && (
                  <Field label="Verify Body (JSON)" hint="Variables: {{msisdn}}, {{otp}}, {{code}}">
                    <textarea
                      className="min-h-[60px] w-full rounded-lg border border-border bg-bg-subtle px-3 py-1.5 font-mono text-xs text-fg"
                      value={partnerConfig.verifyBodyJson || ''}
                      onChange={(e) =>
                        setPartnerConfig({
                          ...partnerConfig,
                          verifyBodyJson: e.target.value,
                        })
                      }
                      placeholder='{"msisdn": "{{msisdn}}", "code": "{{otp}}"}'
                    />
                  </Field>
                )}
                <div className="rounded-lg border border-border bg-bg-subtle/50 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-semibold text-fg">Success rule</p>
                    <span className="text-[11px] text-fg-muted">For Beecell: Key = success, Value = true</span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field label="Key" hint="e.g. responseCode or success">
                      <Input
                        value={partnerConfig.successKey || 'responseCode'}
                        onChange={(e) =>
                          setPartnerConfig({
                            ...partnerConfig,
                            successKey: e.target.value,
                          })
                        }
                      />
                    </Field>
                    <Field label="Value" hint="e.g. 0 or true">
                      <Input
                        value={partnerConfig.successValue ?? '0'}
                        onChange={(e) =>
                          setPartnerConfig({
                            ...partnerConfig,
                            successValue: e.target.value,
                          })
                        }
                      />
                    </Field>
                  </div>
                </div>
                <div className="rounded-lg border border-border bg-bg-subtle/50 p-3 space-y-2">
                  <Field label="Default payout %" hint="Fallback if vendor assignment has none · 100 = show all">
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={partnerConfig.payoutPercent ?? 100}
                      onChange={(e) =>
                        setPartnerConfig({
                          ...partnerConfig,
                          payoutPercent: e.target.value,
                        })
                      }
                      onBlur={() =>
                        setPartnerConfig({
                          ...partnerConfig,
                          payoutPercent: clampPayoutPercent(partnerConfig.payoutPercent),
                        })
                      }
                    />
                  </Field>
                  <p className="text-[11px] leading-relaxed text-fg-muted">
                    Prefer payout % on each vendor assignment. This campaign default is used only
                    when the assignment has no percent. After partner verify succeeds, that percent
                    is returned as success to the vendor; the rest get invalid OTP (HELD in logs).
                  </p>
                </div>
                <Field label="Headers (JSON)" hint="optional">
                  <textarea
                    className="min-h-[60px] w-full rounded-lg border border-border bg-bg-subtle px-3 py-1.5 font-mono text-xs text-fg"
                    value={partnerConfig.headersJson}
                    onChange={(e) =>
                      setPartnerConfig({
                        ...partnerConfig,
                        headersJson: e.target.value,
                      })
                    }
                    placeholder="{}"
                  />
                </Field>
              </div>

              <div className="space-y-3 rounded-xl border border-dashed border-border bg-bg-subtle/40 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">OTP API testing</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Field label="Test phone">
                    <Input
                      value={testPhone}
                      onChange={(e) => setTestPhone(e.target.value)}
                      placeholder="e.g. 211911961169"
                    />
                  </Field>
                  <Field label="OTP from SMS">
                    <Input value={testOtp} onChange={(e) => setTestOtp(e.target.value)} placeholder="e.g. 4827" />
                  </Field>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={handleHealthCheck} disabled={testing}>
                    Health Check
                  </Button>
                  <Button variant="primary" size="sm" onClick={handleTestSend} disabled={testing}>
                    {testing ? 'Processing...' : 'Send Test OTP'}
                  </Button>
                  <Button variant="primary" size="sm" onClick={handleTestVerify} disabled={testing}>
                    Verify Test OTP
                  </Button>
                </div>
                {testResult && (
                  <div className="mt-2 max-h-[180px] overflow-y-auto whitespace-pre-wrap rounded-lg border border-border bg-bg-base p-2 font-mono text-xs">
                    {testResult}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="mt-6 flex justify-end gap-3 border-t border-border pt-4">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSave} disabled={saving || testing}>
              {saving ? 'Saving...' : 'Save API Settings'}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}

export default memo(CampaignApiConfigModal)
