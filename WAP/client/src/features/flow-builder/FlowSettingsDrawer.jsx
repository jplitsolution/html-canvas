import { VERIFICATION_MODES } from '../../shared/constants.js';
import Input from '../../shared/components/Input.jsx';

export function FlowSettingsDrawer({
  settings,
  onChange,
  startConfig,
  onStartConfigChange,
  entryPage,
  onEntryPageChange,
  availablePages,
}) {
  return (
    <div className="w-80 bg-bg-elevated border-l border-border p-5 overflow-y-auto space-y-6 shrink-0">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-muted mb-2">
          Verification Mode
        </h3>
        <select
          value={settings.verificationMode}
          onChange={(e) => onChange({ ...settings, verificationMode: e.target.value })}
          className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm text-fg"
        >
          {VERIFICATION_MODES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
        <p className="text-xs text-fg-muted mt-1.5">
          {VERIFICATION_MODES.find((m) => m.id === settings.verificationMode)?.hint}
        </p>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-muted mb-2">
          Entry Page
        </h3>
        <select
          value={entryPage}
          onChange={(e) => onEntryPageChange(e.target.value)}
          className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm text-fg"
        >
          {availablePages.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
          <option value="API_EXPOSE">API_EXPOSE (No WAP Pages)</option>
        </select>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-muted mb-2">
          START Pre-Funnel Checks
        </h3>
        <div className="space-y-2.5 text-sm">
          {[
            { key: 'runHe', label: 'Header enrichment (HE)' },
            { key: 'runBlocklist', label: 'Blocklist check' },
            { key: 'runChecksub', label: 'Check subscription' },
          ].map((item) => (
            <label key={item.key} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(startConfig[item.key])}
                onChange={(e) =>
                  onStartConfigChange({ ...startConfig, [item.key]: e.target.checked })
                }
                className="rounded border-border text-accent"
              />
              <span className="text-sm text-fg">{item.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-3 pt-4 border-t border-border">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
          Funnel &amp; Redirects
        </h3>
        <div>
          <label className="block text-xs font-medium text-fg-muted mb-1">Funnel layout</label>
          <select
            value={settings.funnelLayout || 'classic'}
            onChange={(e) => onChange({ ...settings, funnelLayout: e.target.value })}
            className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm text-fg"
          >
            <option value="classic">Classic</option>
            <option value="packs_on_home">Packs on HOME</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-fg-muted mb-1">CG redirect URL</label>
          <Input
            value={settings.cgRedirectUrl || ''}
            onChange={(e) => onChange({ ...settings, cgRedirectUrl: e.target.value })}
            placeholder="https://carrier.example/cg?click={click_id}"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-fg-muted mb-1">
            Success redirect URL
          </label>
          <Input
            value={settings.successRedirectUrl || ''}
            onChange={(e) => onChange({ ...settings, successRedirectUrl: e.target.value })}
            placeholder="https://portal.example/welcome"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-fg-muted mb-1">
            Success redirect mode
          </label>
          <select
            value={settings.successRedirectMode || 'thankyou'}
            onChange={(e) => onChange({ ...settings, successRedirectMode: e.target.value })}
            className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm text-fg"
          >
            <option value="thankyou">Show THANKYOU (2s delay)</option>
            <option value="immediate">Immediate Redirect</option>
          </select>
        </div>
      </div>
    </div>
  );
}
