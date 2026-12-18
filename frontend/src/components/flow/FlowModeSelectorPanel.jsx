import { RefreshCw } from 'lucide-react'
import FlowLandingOptions from './FlowLandingOptions'
import { VERIFICATION_MODES, isNullIdentityMode } from './verificationModes'

export function FlowModeSelectorPanel({
  mode,
  isLocked,
  entryPage,
  afterIdentity,
  resettingPages,
  handleModeChange,
  handleEntryPageChange,
  handleAfterIdentityChange,
  handleResetFlow,
  handleResetPages,
}) {
  return (
    <div className="surface-card p-4 space-y-4">
      <div>
        <p className="text-xs font-medium text-fg mb-2">Verification mode</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {VERIFICATION_MODES.map((m) => {
            const selected = mode === m.id
            return (
              <button
                key={m.id}
                type="button"
                disabled={isLocked}
                onClick={() => handleModeChange(m.id)}
                className={`text-left rounded-lg border px-3.5 py-3 transition-colors ${
                  isLocked ? 'cursor-not-allowed opacity-80 ' : 'cursor-pointer '
                }${
                  selected
                    ? 'border-accent bg-accent-muted/40 ring-1 ring-accent/30'
                    : 'border-border bg-bg-elevated hover:border-fg-subtle/40'
                }`}
              >
                <p className="text-sm font-semibold text-fg">{m.label}</p>
                <p className="text-[11px] text-fg-muted mt-1 leading-snug">{m.hint}</p>
              </button>
            )
          })}
        </div>
      </div>

      <FlowLandingOptions
        mode={mode}
        entryPage={entryPage}
        afterIdentity={afterIdentity}
        onEntryPageChange={handleEntryPageChange}
        onAfterIdentityChange={handleAfterIdentityChange}
        disabled={isLocked}
      />

      {(mode === 'HEADER_INJECTION' || mode === 'BOTH') && (
        <p className="text-[11px] text-fg-muted leading-snug">
          {mode === 'HEADER_INJECTION'
            ? 'If HE finds no number → Error page (and fail/CG URL if set). OTP is not used in this mode.'
            : 'HE miss still opens OTP first, then this same HOME / Skip HOME choice.'}
        </p>
      )}

      {isNullIdentityMode(mode) && (
        <p className="text-[11px] text-fg-muted">
          {mode === 'CG_HOME' ? (
            <>
              Landing shows <strong>HOME</strong> (no HE). Subscribe sends the user to the CG URL with{' '}
              <code className="font-mono">click_id</code>. Set the CG URL below.
            </>
          ) : (
            <>
              Start page is locked to <strong>HOME</strong> for this mode. If a CG URL is set, landing redirects
              immediately. Change connections on the canvas or use Reset layout after switching modes.
            </>
          )}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="inline-flex items-center justify-center gap-1 px-3 py-1.5 border border-dashed border-border hover:border-fg-muted rounded-md text-xs font-medium text-fg-muted hover:text-fg transition-colors cursor-pointer"
          onClick={handleResetFlow}
        >
          Reset layout to default for this mode
        </button>
        <button
          type="button"
          disabled={resettingPages}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 border border-accent/40 bg-accent-muted/20 hover:bg-accent-muted/40 rounded-md text-xs font-medium text-accent hover:text-accent-hover transition-colors cursor-pointer disabled:opacity-50"
          onClick={handleResetPages}
          title="Reset all page HTML/CSS to default without deleting any clicks or logs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${resettingPages ? 'animate-spin' : ''}`} />
          {resettingPages ? 'Resetting pages…' : 'Reset pages to default'}
        </button>
      </div>
    </div>
  )
}
