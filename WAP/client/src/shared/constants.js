export const FUNNEL_PAGE_TYPES = [
  { id: 'HOME', label: 'HOME', desc: 'Landing & packs page' },
  { id: 'OTP', label: 'OTP', desc: 'MSISDN & PIN verification' },
  { id: 'CONFIRM', label: 'CONFIRM', desc: 'Final confirmation step' },
  { id: 'THANKYOU', label: 'THANKYOU', desc: 'Success & portal CTA' },
  { id: 'INPROGRESS', label: 'INPROGRESS', desc: 'Async billing polling' },
  { id: 'LOW_BALANCE', label: 'LOW_BALANCE', desc: 'Insufficient funds notice' },
  { id: 'BLOCKED', label: 'BLOCKED', desc: 'Blocklist / restricted' },
  { id: 'ERROR', label: 'ERROR', desc: 'Fallback error page' },
];

export const VERIFICATION_MODES = [
  {
    id: 'BOTH',
    label: 'Header Injection + OTP',
    hint: 'HE first. Hit → HOME/CONFIRM. Miss → OTP → HOME.',
  },
  {
    id: 'HEADER_INJECTION',
    label: 'Header Injection',
    hint: 'Resolve number from carrier header / ISP, then HOME. If missing → ERROR.',
  },
  {
    id: 'OTP_ONLY',
    label: 'OTP Only',
    hint: 'No HE. OTP first (or HOME first), then pack CTAs or API Expose.',
  },
  {
    id: 'UNIVERSE_DCB',
    label: 'Universe Telecom DCB',
    hint: 'WAP funnel with PIN + pack + polling, or DCB API Expose.',
  },
  {
    id: 'ORANGE_BF',
    label: 'Orange Burkina Faso',
    hint: 'Multi-step French VAS flow (+226) with CheckSub & Auth OTP.',
    isLocked: true,
  },
  {
    id: 'ASIACELL_BEECELL',
    label: 'Asiacell Iraq (Beecell)',
    hint: 'Anti-Fraud JS + Send PIN + Verify PIN with /info confirmation.',
  },
  {
    id: 'NONE',
    label: 'None (CG Redirect)',
    hint: 'No HE/OTP. Redirect straight to Carrier Gateway URL on landing.',
  },
  {
    id: 'CG_HOME',
    label: 'CG via HOME',
    hint: 'Show HOME first, then Subscribe CTA redirects to CG URL.',
  },
];

export const CONDITION_LABELS = {
  DEFAULT: 'Default (next step)',
  HEADER_RESOLVED: 'Header injection OK',
  HEADER_UNRESOLVED: 'Header injection missing',
  OTP_VERIFIED: 'OTP verified',
  OTP_SENT: 'OTP sent',
  ACTIVE_SUBSCRIBER: 'Already subscribed',
  SUBSCRIBE: 'Subscribe',
  MSISDN_CHECKED: 'MSISDN checked',
  PIN_REQUESTED: 'PIN requested',
  PIN_CONFIRMED: 'PIN confirmed',
  ENTITLED: 'Already entitled',
  ACTIVATED: 'Activated',
  SUBSCRIBED: 'Subscribed',
  PENDING: 'Pending',
  LOW_BALANCE: 'Low balance',
  BLOCKED: 'Blocked',
  ERROR: 'Error',
};
