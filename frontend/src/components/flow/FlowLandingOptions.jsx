import { memo } from 'react'
import { isApiExposeEntry } from './verificationModes'

const LANDING_PAGE_MODES = new Set(['OTP_ONLY', 'UNIVERSE_DCB', 'ASIACELL_BEECELL', 'ORANGE_BF'])

const LANDING_OPTIONS_BY_MODE = {
  OTP_ONLY: [
    {
      id: 'HOME',
      title: 'Show HOME first',
      hint: 'Show HOME intro, then MSISDN/OTP, then HOME packs.',
    },
    {
      id: 'OTP',
      title: 'MSISDN / OTP first',
      hint: 'Skip HOME on landing — MSISDN/PIN first, then HOME packs.',
    },
    {
      id: 'API_EXPOSE',
      title: 'API expose',
      hint: 'No WAP pages — expose public OTP send/verify URLs.',
    },
  ],
  UNIVERSE_DCB: [
    {
      id: 'HOME',
      title: 'Show HOME first',
      hint: 'Show HOME first, then MSISDN / pack → PIN → activation poll.',
    },
    {
      id: 'OTP',
      title: 'MSISDN / OTP first',
      hint: 'Skip HOME on landing — MSISDN check first, then pack → PIN.',
    },
    {
      id: 'API_EXPOSE',
      title: 'API expose',
      hint: 'No pages — vendor calls billing PIN request / confirm / status APIs.',
    },
  ],
  ASIACELL_BEECELL: [
    {
      id: 'HOME',
      title: 'Show HOME first',
      hint: 'Show HOME first, then Get JS → MSISDN → Send/Verify PIN → /info.',
    },
    {
      id: 'OTP',
      title: 'MSISDN / OTP first',
      hint: 'Skip HOME on landing — Get JS → MSISDN → Send/Verify PIN → /info.',
    },
    {
      id: 'API_EXPOSE',
      title: 'API expose',
      hint: 'No pages — vendor calls js / send-pin / verify-pin / info APIs.',
    },
  ],
  ORANGE_BF: [
    {
      id: 'HOME',
      title: 'Show HOME first',
      hint: 'WAP pages: number → plan → OTP → thank you.',
    },
    {
      id: 'API_EXPOSE',
      title: 'API expose',
      hint: 'No pages — vendor calls check / send OTP / verify OTP / unsub APIs.',
    },
  ],
}

const API_EXPOSE_HINTS = {
  OTP_ONLY: 'Vendor send/verify APIs are in the Vendors tab. Configure Partner OTP in Campaign API.',
  UNIVERSE_DCB: 'Vendor billing PIN APIs are in the Vendors tab. Configure Universe DCB in Campaign API.',
  ASIACELL_BEECELL: 'Vendor Asiacell Beecell APIs are in the Vendors tab. Configure Beecell Gateway in Campaign API.',
  ORANGE_BF: 'Vendor Orange BF APIs are in the Vendors tab. Configure Orange BF operator URLs in Campaign API.',
}

function optionCardClass(selected, disabled) {
  return `text-left rounded-lg border px-3.5 py-3 transition-colors ${
    disabled ? 'cursor-not-allowed opacity-80 ' : ''
  }${
    selected
      ? 'border-accent bg-accent-muted/40 ring-1 ring-accent/30'
      : 'border-border bg-bg-elevated hover:border-fg-subtle/40'
  }`
}

/**
 * Shared Landing page (Show HOME / MSISDN first / API expose) & post-identity selector
 * used by both CampaignFlowBuilder and CampaignFlowSummary.
 */
function FlowLandingOptions({
  mode,
  entryPage,
  afterIdentity,
  onEntryPageChange,
  onAfterIdentityChange,
  disabled = false,
}) {
  const showLandingChoices = LANDING_PAGE_MODES.has(mode)
  const apiExpose = isApiExposeEntry(entryPage)
  const landingOptions = LANDING_OPTIONS_BY_MODE[mode] || []

  return (
    <>
      {showLandingChoices && (
        <>
          <div>
            <p className="text-xs font-medium text-fg mb-2">Landing page</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {landingOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onEntryPageChange(opt.id)}
                  className={optionCardClass(entryPage === opt.id, disabled)}
                >
                  <p className="text-sm font-semibold text-fg">{opt.title}</p>
                  <p className="text-[11px] text-fg-muted mt-1 leading-snug">{opt.hint}</p>
                </button>
              ))}
            </div>
          </div>

          {apiExpose && API_EXPOSE_HINTS[mode] && (
            <p className="text-[11px] text-fg-muted">{API_EXPOSE_HINTS[mode]}</p>
          )}

          {mode === 'OTP_ONLY' && !apiExpose && (
            <div>
              <p className="text-xs font-medium text-fg mb-2">After OTP verified</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onAfterIdentityChange('HOME')}
                  className={optionCardClass(
                    afterIdentity === 'HOME' || afterIdentity === 'CONFIRM',
                    disabled,
                  )}
                >
                  <p className="text-sm font-semibold text-fg">HOME page</p>
                  <p className="text-[11px] text-fg-muted mt-1 leading-snug">
                    Pack / subscribe CTAs on HOME after PIN.
                  </p>
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onAfterIdentityChange('THANKYOU')}
                  className={optionCardClass(afterIdentity === 'THANKYOU', disabled)}
                >
                  <p className="text-sm font-semibold text-fg">Skip HOME</p>
                  <p className="text-[11px] text-fg-muted mt-1 leading-snug">
                    PIN verify → Thank you / portal (no pack page).
                  </p>
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {(mode === 'HEADER_INJECTION' || mode === 'BOTH') && (
        <div>
          <p className="text-xs font-medium text-fg mb-2">
            {mode === 'BOTH' ? 'After number resolved (HE or OTP)' : 'After HE resolved'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onAfterIdentityChange('HOME')}
              className={optionCardClass(
                afterIdentity === 'HOME' || afterIdentity === 'CONFIRM',
                disabled,
              )}
            >
              <p className="text-sm font-semibold text-fg">HOME page</p>
              <p className="text-[11px] text-fg-muted mt-1 leading-snug">
                Show HOME with pack / subscribe CTAs.
              </p>
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onAfterIdentityChange('THANKYOU')}
              className={optionCardClass(afterIdentity === 'THANKYOU', disabled)}
            >
              <p className="text-sm font-semibold text-fg">Skip HOME</p>
              <p className="text-[11px] text-fg-muted mt-1 leading-snug">
                Jump straight to Thank you / portal.
              </p>
            </button>
          </div>
        </div>
      )}
    </>
  )
}

export default memo(FlowLandingOptions)
