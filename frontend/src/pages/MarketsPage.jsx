import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Search, Plus, ChevronRight, Globe, Pencil, Bell, Send } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import AppShell from '../components/ui/AppShell'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import EmptyState from '../components/ui/EmptyState'
import Modal from '../components/common/Modal'
import useStore from '../store/useStore'
import * as marketsApi from '../services/api/markets'
import * as alertsApi from '../services/api/alerts'
import { useMarketsQuery } from '../hooks/queries/useMarketQueries'
import { queryKeys } from '../hooks/queries/queryKeys'

function MarketFormFields({
  countryName,
  setCountryName,
  countryCode,
  setCountryCode,
  operatorName,
  setOperatorName,
  operatorCode,
  setOperatorCode,
  autoFocus = false,
}) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-fg mb-1.5">Country name</label>
          <Input
            value={countryName}
            onChange={(e) => setCountryName(e.target.value)}
            placeholder="India"
            autoFocus={autoFocus}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-fg mb-1.5">Country code</label>
          <Input
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
            placeholder="IN"
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-fg mb-1.5">Operator name</label>
          <Input
            value={operatorName}
            onChange={(e) => setOperatorName(e.target.value)}
            placeholder="Airtel"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-fg mb-1.5">Operator code</label>
          <Input
            value={operatorCode}
            onChange={(e) => setOperatorCode(e.target.value.toUpperCase())}
            placeholder="AIRTEL"
          />
        </div>
      </div>
      <p className="text-xs text-fg-muted">
        Tracking IDs will look like{' '}
        <code className="font-mono">
          {(countryCode || 'IN').toUpperCase()}-{(operatorCode || 'AIRTEL').toUpperCase()}-12
        </code>
      </p>
    </>
  )
}

function CreateMarketModal({ isOpen, onClose, onCreated }) {
  const [countryName, setCountryName] = useState('')
  const [countryCode, setCountryCode] = useState('')
  const [operatorName, setOperatorName] = useState('')
  const [operatorCode, setOperatorCode] = useState('')
  const [creating, setCreating] = useState(false)
  const addToast = useStore((s) => s.addToast)

  const reset = () => {
    setCountryName('')
    setCountryCode('')
    setOperatorName('')
    setOperatorCode('')
  }

  const handleCreate = async () => {
    if (!countryName.trim() || !countryCode.trim() || !operatorName.trim() || !operatorCode.trim()) {
      return
    }
    setCreating(true)
    try {
      const market = await marketsApi.createMarket({
        countryName: countryName.trim(),
        countryCode: countryCode.trim().toUpperCase(),
        operatorName: operatorName.trim(),
        operatorCode: operatorCode.trim().toUpperCase(),
      })
      addToast('Market created', 'success')
      reset()
      onClose()
      onCreated?.(market)
    } catch (err) {
      addToast(err.message || 'Failed to create market', 'error')
    } finally {
      setCreating(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="New market" size="md">
      <div className="space-y-4">
        <MarketFormFields
          countryName={countryName}
          setCountryName={setCountryName}
          countryCode={countryCode}
          setCountryCode={setCountryCode}
          operatorName={operatorName}
          setOperatorName={setOperatorName}
          operatorCode={operatorCode}
          setOperatorCode={setOperatorCode}
          autoFocus
        />
        <div className="flex justify-end gap-3 pt-2 border-t border-border">
          <Button variant="outline" onClick={onClose} disabled={creating}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleCreate}
            disabled={
              creating ||
              !countryName.trim() ||
              !countryCode.trim() ||
              !operatorName.trim() ||
              !operatorCode.trim()
            }
          >
            {creating ? 'Creating...' : 'Create market'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

function EditMarketModal({ isOpen, market, onClose, onUpdated }) {
  const [countryName, setCountryName] = useState('')
  const [countryCode, setCountryCode] = useState('')
  const [operatorName, setOperatorName] = useState('')
  const [operatorCode, setOperatorCode] = useState('')
  const [saving, setSaving] = useState(false)
  const addToast = useStore((s) => s.addToast)

  useEffect(() => {
    if (!market || !isOpen) return undefined
    const timer = setTimeout(() => {
      setCountryName(market.countryName || '')
      setCountryCode(market.countryCode || '')
      setOperatorName(market.operatorName || '')
      setOperatorCode(market.operatorCode || '')
    }, 0)
    return () => clearTimeout(timer)
  }, [market, isOpen])

  const handleSave = async () => {
    if (!market) return
    if (!countryName.trim() || !countryCode.trim() || !operatorName.trim() || !operatorCode.trim()) {
      return
    }
    setSaving(true)
    try {
      const updated = await marketsApi.updateMarket(market.countryCode, market.operatorCode, {
        countryName: countryName.trim(),
        countryCode: countryCode.trim().toUpperCase(),
        operatorName: operatorName.trim(),
        operatorCode: operatorCode.trim().toUpperCase(),
      })
      addToast('Market updated', 'success')
      onClose()
      onUpdated?.(updated)
    } catch (err) {
      addToast(err.message || 'Failed to update market', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit market" size="md">
      <div className="space-y-4">
        <MarketFormFields
          countryName={countryName}
          setCountryName={setCountryName}
          countryCode={countryCode}
          setCountryCode={setCountryCode}
          operatorName={operatorName}
          setOperatorName={setOperatorName}
          operatorCode={operatorCode}
          setOperatorCode={setOperatorCode}
          autoFocus
        />
        <div className="flex justify-end gap-3 pt-2 border-t border-border">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSave}
            disabled={
              saving ||
              !countryName.trim() ||
              !countryCode.trim() ||
              !operatorName.trim() ||
              !operatorCode.trim()
            }
          >
            {saving ? 'Saving...' : 'Save changes'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

function AlertSettingsModal({ isOpen, onClose }) {
  const [channel, setChannel] = useState('both')
  const [emailTo, setEmailTo] = useState('')
  const [telegramBotToken, setTelegramBotToken] = useState('')
  const [telegramChatId, setTelegramChatId] = useState('')
  const [cooldownMinutes, setCooldownMinutes] = useState(60)
  const [fallbacks, setFallbacks] = useState({})
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const addToast = useStore((s) => s.addToast)

  useEffect(() => {
    if (!isOpen) return undefined
    let active = true
    Promise.resolve().then(async () => {
      if (!active) return
      setLoading(true)
      try {
        const data = await alertsApi.getAlertSettings()
        if (!active || !data) return
        setChannel(data.channel || 'both')
        setEmailTo(data.emailTo || '')
        setTelegramBotToken(data.telegramBotToken || '')
        setTelegramChatId(data.telegramChatId || '')
        setCooldownMinutes(data.cooldownMinutes ?? 60)
        setFallbacks(data.fallbacks || {})
      } catch (err) {
        if (active) addToast(err.message || 'Failed to load alert settings', 'error')
      } finally {
        if (active) setLoading(false)
      }
    })
    return () => {
      active = false
    }
  }, [isOpen, addToast])

  const handleSave = async () => {
    setSaving(true)
    try {
      const updated = await alertsApi.updateAlertSettings({
        channel,
        emailTo: emailTo.trim(),
        telegramBotToken: telegramBotToken.trim(),
        telegramChatId: telegramChatId.trim(),
        cooldownMinutes: Number(cooldownMinutes) || 60,
      })
      setFallbacks(updated.fallbacks || {})
      addToast('Alert settings saved', 'success')
      onClose()
    } catch (err) {
      addToast(err.message || 'Failed to save alert settings', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleTest = async () => {
    setTesting(true)
    try {
      await alertsApi.sendTestAlert()
      addToast('Test alert queued in Redis worker', 'success')
    } catch (err) {
      addToast(err.message || 'Failed to queue test alert', 'error')
    } finally {
      setTesting(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Global Zero-Conversion Alert Settings" size="md">
      {loading ? (
        <div className="py-8 text-center text-sm text-fg-muted">Loading settings...</div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-fg-muted">
            Configure one Email and one Telegram destination for all enabled markets. Blank fields fall back to server <code>.env</code> values.
          </p>

          <div>
            <label className="block text-sm font-medium text-fg mb-1.5">Delivery channel</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: 'both', label: 'Both' },
                { value: 'telegram', label: 'Telegram' },
                { value: 'email', label: 'Email' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setChannel(opt.value)}
                  className={`px-3 py-2 rounded-md text-xs font-medium border transition-colors ${
                    channel === opt.value
                      ? 'bg-accent text-white border-accent'
                      : 'bg-surface text-fg-muted border-border hover:text-fg'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-fg mb-1.5">
              Alert Email {fallbacks.emailToConfigured && !emailTo ? '(using .env fallback)' : ''}
            </label>
            <Input
              type="email"
              value={emailTo}
              onChange={(e) => setEmailTo(e.target.value)}
              placeholder="alerts@example.com"
            />
            {!fallbacks.smtpConfigured && (channel === 'email' || channel === 'both') && (
              <p className="text-xs text-amber-600 mt-1">
                Configure <code>SMTP_HOST</code> / <code>SMTP_USER</code> / <code>SMTP_PASS</code> in backend <code>.env</code> to send emails.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-fg mb-1.5">
                Telegram Bot Token {fallbacks.telegramConfigured && !telegramBotToken ? '(.env active)' : ''}
              </label>
              <Input
                type="password"
                value={telegramBotToken}
                onChange={(e) => setTelegramBotToken(e.target.value)}
                placeholder="123456:ABC..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-fg mb-1.5">Telegram Chat / Group ID</label>
              <Input
                value={telegramChatId}
                onChange={(e) => setTelegramChatId(e.target.value)}
                placeholder="-1001234567890"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-fg mb-1.5">Cooldown (minutes)</label>
            <Input
              type="number"
              min={1}
              max={1440}
              value={cooldownMinutes}
              onChange={(e) => setCooldownMinutes(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-border">
            <Button variant="outline" size="sm" onClick={handleTest} disabled={testing || saving}>
              <Send className="w-3.5 h-3.5" />
              {testing ? 'Queueing...' : 'Send Test Alert'}
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose} disabled={saving}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save settings'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}

function MarketsPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { isAuthenticated, loading: authLoading } = useAuth()
  const marketsQuery = useMarketsQuery({ enabled: isAuthenticated })
  const markets = useMemo(() => marketsQuery.data || [], [marketsQuery.data])
  const loading = marketsQuery.isLoading && !marketsQuery.data
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [showAlertSettings, setShowAlertSettings] = useState(false)
  const [editingMarket, setEditingMarket] = useState(null)
  const [togglingKey, setTogglingKey] = useState(null)
  const addToast = useStore((s) => s.addToast)

  const loadMarkets = useCallback(
    () => qc.invalidateQueries({ queryKey: queryKeys.markets.list() }),
    [qc],
  )

  const filtered = useMemo(() => {
    if (!search.trim()) return markets
    const q = search.toLowerCase()
    return markets.filter(
      (m) =>
        m.countryName.toLowerCase().includes(q) ||
        m.operatorName.toLowerCase().includes(q) ||
        m.countryCode.toLowerCase().includes(q) ||
        m.operatorCode.toLowerCase().includes(q),
    )
  }, [markets, search])

  const handleToggleAlert = async (e, market) => {
    e.stopPropagation()
    const key = `${market.countryCode}-${market.operatorCode}`
    const nextEnabled = !market.zeroConvAlertEnabled
    setTogglingKey(key)
    qc.setQueryData(queryKeys.markets.list(), (prev = []) =>
      prev.map((m) =>
        m.countryCode === market.countryCode && m.operatorCode === market.operatorCode
          ? { ...m, zeroConvAlertEnabled: nextEnabled }
          : m,
      ),
    )
    try {
      await marketsApi.toggleMarketAlert(market.countryCode, market.operatorCode, nextEnabled)
      addToast(
        `Zero-conversion alerts ${nextEnabled ? 'enabled' : 'disabled'} for ${market.countryCode}-${market.operatorCode}`,
        'success',
      )
    } catch (err) {
      qc.setQueryData(queryKeys.markets.list(), (prev = []) =>
        prev.map((m) =>
          m.countryCode === market.countryCode && m.operatorCode === market.operatorCode
            ? { ...m, zeroConvAlertEnabled: !nextEnabled }
            : m,
        ),
      )
      addToast(err.message || 'Failed to update alert toggle', 'error')
    } finally {
      setTogglingKey(null)
    }
  }

  const pageActions = isAuthenticated ? (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="sm" onClick={() => setShowAlertSettings(true)}>
        <Bell className="w-4 h-4" />
        Alert Settings
      </Button>
      <Button variant="primary" size="sm" onClick={() => setShowCreate(true)}>
        <Plus className="w-4 h-4" />
        New market
      </Button>
    </div>
  ) : null

  if (authLoading) {
    return (
      <AppShell>
        <div className="page-container flex items-center justify-center min-h-[50vh]">
          <p className="text-fg-muted text-sm">Loading...</p>
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell actions={pageActions}>
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-header-title">Markets</h1>
          <p className="page-header-description">
            Browse countries and operators, then manage campaigns under each market
          </p>
        </div>

        <div className="mb-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fg-subtle" />
            <Input
              type="text"
              placeholder="Search by country or operator..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {loading ? (
          <div className="surface-card p-12 text-center text-fg-muted text-sm">Loading markets...</div>
        ) : filtered.length === 0 ? (
          <div className="surface-card">
            <EmptyState
              title={search ? 'No markets found' : 'No markets yet'}
              description="Create a country + operator pair to start adding campaigns"
              action={
                !search && (
                  <Button variant="primary" onClick={() => setShowCreate(true)}>
                    <Plus className="w-4 h-4" />
                    Create market
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <div className="surface-card overflow-hidden">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="col-text">Country</th>
                  <th className="col-text">Operator</th>
                  <th className="col-text">Codes</th>
                  <th className="col-num">Campaigns</th>
                  <th className="col-num">Alerts</th>
                  <th className="col-num w-20" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((market) => (
                  <tr
                    key={`${market.countryCode}-${market.operatorCode}`}
                    className="cursor-pointer"
                    onClick={() =>
                      navigate(`/markets/${market.countryCode}/${market.operatorCode}`)
                    }
                  >
                    <td className="col-text font-medium">
                      <span className="inline-flex items-center gap-2">
                        <Globe className="w-3.5 h-3.5 text-fg-subtle" />
                        {market.countryName}
                      </span>
                    </td>
                    <td className="col-text">{market.operatorName}</td>
                    <td className="col-text">
                      <code className="text-xs font-mono text-fg-muted">
                        {market.countryCode}-{market.operatorCode}
                      </code>
                    </td>
                    <td className="col-num text-fg-muted">{market.campaignCount}</td>
                    <td className="col-num" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(market.zeroConvAlertEnabled)}
                        aria-label={`Toggle zero-conversion alerts for ${market.countryName} ${market.operatorName}`}
                        disabled={togglingKey === `${market.countryCode}-${market.operatorCode}`}
                        onClick={(e) => handleToggleAlert(e, market)}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus:outline-none disabled:opacity-50 ${
                          market.zeroConvAlertEnabled ? 'bg-accent' : 'bg-border'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                            market.zeroConvAlertEnabled ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </td>
                    <td className="col-num">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          className="p-1.5 text-fg-muted hover:text-accent rounded-md hover:bg-accent-muted transition-colors"
                          title="Edit market"
                          onClick={(e) => {
                            e.stopPropagation()
                            setEditingMarket(market)
                          }}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <ChevronRight className="w-4 h-4 text-fg-subtle" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CreateMarketModal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={(market) => {
          loadMarkets()
          if (market?.countryCode && market?.operatorCode) {
            navigate(`/markets/${market.countryCode}/${market.operatorCode}`)
          }
        }}
      />

      <EditMarketModal
        isOpen={!!editingMarket}
        market={editingMarket}
        onClose={() => setEditingMarket(null)}
        onUpdated={() => loadMarkets()}
      />

      <AlertSettingsModal
        isOpen={showAlertSettings}
        onClose={() => setShowAlertSettings(false)}
      />
    </AppShell>
  )
}

export default memo(MarketsPage)
