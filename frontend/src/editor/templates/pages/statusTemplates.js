import { wellnessJoOtpCss } from '../themes/wellnessStyles'
import {
  wellnessAsiacellInprogressHtml,
  wellnessAsiacellBlockedHtml,
  wellnessAsiacellErrorHtml,
} from '../themes/wellnessHtml'
const blockedTemplate1Css = `
* { box-sizing: border-box; margin: 0; }
body { font-family: Inter, system-ui, sans-serif; background-color: transparent; }
.blocked-container { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 16px; }
.blocked-card { width: 100%; max-width: 400px; background: #ffffff; border-radius: 24px; box-shadow: 0 10px 25px -5px rgba(15,23,42,0.05); border: 1px solid #e2e8f0; overflow: hidden; padding: 36px 28px; text-align: center; }
.blocked-icon { width: 64px; height: 64px; margin: 0 auto 20px; background: #fef2f2; color: #ef4444; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 28px; }
.blocked-title { font-size: 20px; font-weight: 855; color: #0f172a; margin-bottom: 8px; letter-spacing: -0.01em; }
.blocked-subtitle { font-size: 14px; color: #475569; margin-bottom: 20px; line-height: 1.5; font-weight: 500; }
.blocked-box { background: #fef2f2; border: 1px solid #fecaca; border-radius: 16px; padding: 16px; text-align: left; font-size: 13px; color: #991b1b; line-height: 1.6; }
`

const blockedTemplate1Html = `
<div class="blocked-container">
  <div class="blocked-card">
    <div class="blocked-icon">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:32px;height:32px;">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line>
      </svg>
    </div>
    <h1 class="blocked-title">Not Eligible</h1>
    <p class="blocked-subtitle">Sorry, <strong>{{phone}}</strong> is not eligible to subscribe to this service.</p>
    <div class="blocked-box">
      This may be due to active DND (Do Not Disturb) settings, carrier restriction profiles, or insufficient account balance.
    </div>
  </div>
</div>
`

const blockedTemplate2Css = `
* { box-sizing: border-box; margin: 0; }
body { font-family: Inter, system-ui, sans-serif; background-color: transparent; color: #111827; }
.blocked-container { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 16px; }
.blocked-card { width: 100%; max-width: 400px; background: #ffffff; border: 3px solid #111827; border-radius: 0px; padding: 40px 32px; text-align: center; box-shadow: 8px 8px 0px #111827; }
.blocked-icon { width: 64px; height: 64px; margin: 0 auto 20px; background: #fef08a; border: 3px solid #111827; border-radius: 0px; display: flex; align-items: center; justify-content: center; font-size: 32px; box-shadow: 4px 4px 0px #111827; }
.blocked-title { font-size: 26px; font-weight: 900; color: #111827; margin-bottom: 12px; text-transform: uppercase; letter-spacing: -0.01em; }
.blocked-subtitle { font-size: 13.5px; color: #374151; margin-bottom: 24px; line-height: 1.6; font-weight: 500; }
.blocked-box { background: #fef08a; border: 3px solid #111827; border-radius: 0px; padding: 16px; text-align: left; font-size: 13px; color: #111827; line-height: 1.6; font-weight: 600; box-shadow: 4px 4px 0px #111827; }
`

const blockedTemplate2Html = `
<div class="blocked-container">
  <div class="blocked-card">
    <div class="blocked-icon">&#x2717;</div>
    <h1 class="blocked-title">Not Eligible</h1>
    <p class="blocked-subtitle">Sorry, <strong>{{phone}}</strong> is not eligible to subscribe to this service.</p>
    <div class="blocked-box">
      This may be due to active DND (Do Not Disturb) settings, carrier restriction profiles, or insufficient account balance.
    </div>
  </div>
</div>
`

const blockedTemplate3Css = `
* { box-sizing: border-box; margin: 0; }
body { font-family: Inter, system-ui, sans-serif; background-color: transparent; color: #e4e4e7; }
.blocked-container { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 16px; }
.blocked-card { width: 100%; max-width: 400px; background: #18181b; border: 1px solid #d4af37; border-radius: 12px; padding: 40px 32px; text-align: center; box-shadow: 0 20px 40px rgba(0,0,0,0.5); }
.blocked-icon { width: 64px; height: 64px; margin: 0 auto 20px; border: 1px solid #d4af37; color: #d4af37; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 28px; background: rgba(212, 175, 55, 0.05); }
.blocked-title { font-size: 22px; font-weight: 700; color: #ffffff; margin-bottom: 12px; font-family: Georgia, serif; letter-spacing: 0.02em; }
.blocked-subtitle { font-size: 13.5px; color: #a1a1aa; margin-bottom: 24px; line-height: 1.6; }
.blocked-box { background: rgba(212, 175, 55, 0.05); border: 1px solid #d4af37; border-radius: 8px; padding: 16px; text-align: left; font-size: 13px; color: #d4af37; line-height: 1.6; }
`

const blockedTemplate3Html = `
<div class="blocked-container">
  <div class="blocked-card">
    <div class="blocked-icon">&#x269C;</div>
    <h1 class="blocked-title">Not Eligible</h1>
    <p class="blocked-subtitle">Sorry, <strong>{{phone}}</strong> is not eligible to subscribe to this service.</p>
    <div class="blocked-box">
      This may be due to active DND (Do Not Disturb) settings, carrier restriction profiles, or insufficient account balance.
    </div>
  </div>
</div>
`

export const BLOCKED_STARTER_TEMPLATES = [
  {
    id: 'blocked-wellness-asiacell',
    name: 'Wellness 360 Asiacell (Blocked)',
    description: 'Asiacell Iraq Wellness 360 Arabic not eligible / blocked screen.',
    thumb: 'contact',
    previewImage: '/templates/wellness-jo/logo.png',
    css: wellnessJoOtpCss,
    html: wellnessAsiacellBlockedHtml,
  },
  {
    id: 'blocked-classic',
    name: 'Classic Royal Blue',
    description: 'Polished restriction card screen layout with clear descriptions and warning indicators.',
    thumb: 'contact',
    previewImage: '',
    css: blockedTemplate1Css,
    html: blockedTemplate1Html,
  },
  {
    id: 'blocked-brutalist',
    name: 'Neo-Brutalist Yellow',
    description: 'High contrast yellow restriction layout with thick black borders and bold uppercase typography.',
    thumb: 'contact',
    previewImage: '',
    css: blockedTemplate2Css,
    html: blockedTemplate2Html,
  },
  {
    id: 'blocked-luxury',
    name: 'Elegant Charcoal Gold',
    description: 'Charcoal restriction layout with refined golden borders and clean serif typography.',
    thumb: 'contact',
    previewImage: '',
    css: blockedTemplate3Css,
    html: blockedTemplate3Html,
  },
]

// ----------------------------------------------------
// ERROR Page Templates
// ----------------------------------------------------
const errorTemplate1Css = `
* { box-sizing: border-box; margin: 0; }
body { font-family: Inter, system-ui, sans-serif; background-color: transparent; }
.error-container { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 16px; }
.error-card { width: 100%; max-width: 400px; background: #ffffff; border-radius: 24px; box-shadow: 0 10px 25px -5px rgba(15,23,42,0.05); border: 1px solid #e2e8f0; overflow: hidden; padding: 36px 28px; text-align: center; }
.error-icon { width: 64px; height: 64px; margin: 0 auto 20px; background: #fff7ed; color: #f97316; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 28px; }
.error-title { font-size: 20px; font-weight: 855; color: #0f172a; margin-bottom: 8px; letter-spacing: -0.01em; }
.error-subtitle { font-size: 14px; color: #475569; margin-bottom: 20px; line-height: 1.5; font-weight: 500; }
.error-box { background: #fff7ed; border: 1px solid #fed7aa; border-radius: 16px; padding: 16px; text-align: left; font-size: 13px; color: #9a3412; line-height: 1.6; }
`

const errorTemplate1Html = `
<div class="error-container">
  <div class="error-card">
    <div class="error-icon">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#f97316" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:32px;height:32px;">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
        <line x1="12" y1="9" x2="12" y2="13"></line>
        <line x1="12" y1="17" x2="12.01" y2="17"></line>
      </svg>
    </div>
    <h1 class="error-title">Transaction Failed</h1>
    <p class="error-subtitle">We encountered an issue during activation on {{phone}}.</p>
    <div class="error-box">
      No billing charges were applied. Please try again in a few minutes, or verify your network connection details.
    </div>
  </div>
</div>
`

const errorTemplate2Css = `
* { box-sizing: border-box; margin: 0; }
body { font-family: Inter, system-ui, sans-serif; background-color: transparent; color: #111827; }
.error-container { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 16px; }
.error-card { width: 100%; max-width: 400px; background: #ffffff; border: 3px solid #111827; border-radius: 0px; padding: 40px 32px; text-align: center; box-shadow: 8px 8px 0px #111827; }
.error-icon { width: 64px; height: 64px; margin: 0 auto 20px; background: #fef08a; border: 3px solid #111827; border-radius: 0px; display: flex; align-items: center; justify-content: center; font-size: 32px; box-shadow: 4px 4px 0px #111827; }
.error-title { font-size: 26px; font-weight: 900; color: #111827; margin-bottom: 12px; text-transform: uppercase; letter-spacing: -0.01em; }
.error-subtitle { font-size: 13.5px; color: #374151; margin-bottom: 24px; line-height: 1.6; font-weight: 500; }
.error-box { background: #fef08a; border: 3px solid #111827; border-radius: 0px; padding: 16px; text-align: left; font-size: 13px; color: #111827; line-height: 1.6; font-weight: 600; box-shadow: 4px 4px 0px #111827; }
`

const errorTemplate2Html = `
<div class="error-container">
  <div class="error-card">
    <div class="error-icon">&#x26A0;</div>
    <h1 class="error-title">Transaction Failed</h1>
    <p class="error-subtitle">We encountered an issue during activation on {{phone}}.</p>
    <div class="error-box">
      No billing charges were applied. Please try again in a few minutes, or verify your network connection details.
    </div>
  </div>
</div>
`

const errorTemplate3Css = `
* { box-sizing: border-box; margin: 0; }
body { font-family: Inter, system-ui, sans-serif; background-color: transparent; color: #e4e4e7; }
.error-container { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 16px; }
.error-card { width: 100%; max-width: 400px; background: #18181b; border: 1px solid #d4af37; border-radius: 12px; padding: 40px 32px; text-align: center; box-shadow: 0 20px 40px rgba(0,0,0,0.5); }
.error-icon { width: 64px; height: 64px; margin: 0 auto 20px; border: 1px solid #d4af37; color: #d4af37; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 28px; background: rgba(212, 175, 55, 0.05); }
.error-title { font-size: 22px; font-weight: 700; color: #ffffff; margin-bottom: 12px; font-family: Georgia, serif; letter-spacing: 0.02em; }
.error-subtitle { font-size: 13.5px; color: #a1a1aa; margin-bottom: 24px; line-height: 1.6; }
.error-box { background: rgba(212, 175, 55, 0.05); border: 1px solid #d4af37; border-radius: 8px; padding: 16px; text-align: left; font-size: 13px; color: #d4af37; line-height: 1.6; }
`

const errorTemplate3Html = `
<div class="error-container">
  <div class="error-card">
    <div class="error-icon">&#x269C;</div>
    <h1 class="error-title">Transaction Failed</h1>
    <p class="error-subtitle">We encountered an issue during activation on {{phone}}.</p>
    <div class="error-box">
      No billing charges were applied. Please try again in a few minutes, or verify your network connection details.
    </div>
  </div>
</div>
`

const statusPageCss = `
.flow-root { font-family: Inter, system-ui, sans-serif; min-height: 100vh; background: #f8fafc; padding: 24px 16px; }
.flow-card { max-width: 420px; margin: 0 auto; background: #fff; border-radius: 20px; box-shadow: 0 12px 40px rgba(15,23,42,0.08); overflow: hidden; }
.flow-accent { height: 6px; }
.flow-body { padding: 36px 28px 32px; text-align: center; }
.flow-icon { width: 72px; height: 72px; margin: 0 auto 20px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 36px; }
.flow-title { margin: 0 0 10px; font-size: 22px; font-weight: 800; color: #0f172a; }
.flow-text { margin: 0 0 8px; font-size: 15px; line-height: 1.6; color: #64748b; }
.flow-note { margin: 0 0 20px; font-size: 13px; color: #94a3b8; }
.flow-box { border-radius: 12px; padding: 14px; font-size: 13px; text-align: left; }
`

export const INPROGRESS_STARTER_TEMPLATES = [
  {
    id: 'inprogress-wellness-asiacell',
    name: 'Wellness 360 Asiacell (In Progress)',
    description: 'Asiacell Iraq Wellness 360 Arabic subscription confirmation loading screen.',
    thumb: 'hero',
    previewImage: '/templates/wellness-jo/logo.png',
    css: wellnessJoOtpCss,
    html: wellnessAsiacellInprogressHtml,
  },
  {
    id: 'inprogress-classic',
    name: 'In Progress (Safwap)',
    description: 'Subscription pending / in-progress status page.',
    thumb: 'hero',
    previewImage: '',
    css: statusPageCss,
    html: `
<div class="flow-root">
  <div class="flow-card">
    <div class="flow-accent" style="background:#3b82f6;"></div>
    <div class="flow-body">
      <div class="flow-icon" style="background:#eff6ff;">⏳</div>
      <h1 class="flow-title">Subscription In Progress</h1>
      <p class="flow-text">Your subscription request is currently being processed.</p>
      <p class="flow-note">Please wait a moment. You may receive an SMS on {{phone}} once it completes.</p>
      <div class="flow-box" style="background:#eff6ff;border:1px solid #bfdbfe;color:#1e40af;">
        No further action is needed right now. If this takes too long, try again later or contact {{operator}} support.
      </div>
    </div>
  </div>
</div>
`,
  },
]

export const LOW_BALANCE_STARTER_TEMPLATES = [
  {
    id: 'low-balance-classic',
    name: 'Low Balance (Safwap)',
    description: 'Parking / grace / insufficient balance status page.',
    thumb: 'hero',
    previewImage: '',
    css: statusPageCss,
    html: `
<div class="flow-root">
  <div class="flow-card">
    <div class="flow-accent" style="background:#f59e0b;"></div>
    <div class="flow-body">
      <div class="flow-icon" style="background:#fff7ed;">💳</div>
      <h1 class="flow-title">Low Balance</h1>
      <p class="flow-text">You currently have insufficient balance to complete your subscription.</p>
      <p class="flow-note">Top up {{phone}} on {{operator}} and try again.</p>
      <div class="flow-box" style="background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;">
        Your number may already be registered. After recharging, the service can activate automatically or on your next visit.
      </div>
    </div>
  </div>
</div>
`,
  },
]

export const ERROR_STARTER_TEMPLATES = [
  {
    id: 'error-wellness-asiacell',
    name: 'Wellness 360 Asiacell (Error)',
    description: 'Asiacell Iraq Wellness 360 Arabic error fallback screen.',
    thumb: 'hero',
    previewImage: '/templates/wellness-jo/logo.png',
    css: wellnessJoOtpCss,
    html: wellnessAsiacellErrorHtml,
  },
  {
    id: 'error-classic',
    name: 'Classic Royal Blue',
    description: 'Polished error page layout featuring clean alert boxes and warning illustrations.',
    thumb: 'hero',
    previewImage: '',
    css: errorTemplate1Css,
    html: errorTemplate1Html,
  },
  {
    id: 'error-brutalist',
    name: 'Neo-Brutalist Yellow',
    description: 'High contrast yellow error layout with thick black borders and bold uppercase typography.',
    thumb: 'hero',
    previewImage: '',
    css: errorTemplate2Css,
    html: errorTemplate2Html,
  },
  {
    id: 'error-luxury',
    name: 'Elegant Charcoal Gold',
    description: 'Charcoal error layout with refined golden borders and clean serif typography.',
    thumb: 'hero',
    previewImage: '',
    css: errorTemplate3Css,
    html: errorTemplate3Html,
  },
]

export const DEFAULT_PAGES = [
  { id: 'home', name: 'Home' },
  { id: 'about', name: 'About' },
  { id: 'services', name: 'Services' },
  { id: 'contact', name: 'Contact' },
  { id: 'blog', name: 'Blog' },
]

