import { wellnessJoOtpCss } from '../themes/wellnessStyles'
import {
  wellnessJoOtpHtml,
  wellnessAsiacellOtpHtml,
  wellnessJoNumberHtml,
  wellnessJoVerifyHtml,
  wellnessAsiacellNumberHtml,
  wellnessAsiacellVerifyHtml,
} from '../themes/wellnessHtml'
import {
  moovSanteCss,
  moovNumberHtml,
  moovVerifyHtml,
  moovOtpHtml,
} from '../themes/moovSanteTheme'
const otpTemplate1Css = `
* { box-sizing: border-box; margin: 0; }
body { font-family: Inter, system-ui, sans-serif; background-color: transparent; }
.otp-container { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 16px; background: linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%); }
.otp-card { width: 100%; max-width: 400px; background: #ffffff; border-radius: 16px; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1); border: 1px solid #e5e7eb; overflow: hidden; }
.otp-bar { height: 6px; background: #2563eb; }
.otp-body { padding: 32px 24px; text-align: center; }
.otp-icon { width: 48px; height: 48px; margin: 0 auto 16px; background: #eff6ff; color: #2563eb; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: bold; }
.otp-title { font-size: 20px; font-weight: 700; color: #1f2937; margin-bottom: 8px; }
.otp-subtitle { font-size: 13px; color: #4b5563; margin-bottom: 24px; line-height: 1.5; }
.otp-input-group { text-align: left; margin-bottom: 16px; }
.otp-label { display: block; font-size: 12px; font-weight: 600; color: #4b5563; margin-bottom: 6px; }
.otp-input { width: 100%; border: 1px solid #d1d5db; border-radius: 8px; padding: 11px 14px; font-size: 14px; outline: none; transition: border-color 0.2s; }
.otp-input:focus { border-color: #2563eb; }
.flow-btn { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; line-height: 1.25; width: 100%; border: none; cursor: pointer; padding: 13px 20px; border-radius: 8px; font-size: 15px; font-weight: 600; color: #fff; background: #2563eb; transition: background 0.2s; margin-bottom: 12px; }
.flow-btn:hover { background: #1d4ed8; }
.flow-btn:active { transform: scale(0.99); }
.otp-status { min-height: 16px; color: #4b5563; font-size: 12px; margin-top: 4px; margin-bottom: 8px; text-align: left; }
.otp-error { min-height: 16px; color: #ef4444; font-size: 12px; margin-top: 4px; margin-bottom: 8px; text-align: left; }
.otp-footnote { font-size: 11px; color: #6b7280; margin-top: 16px; }
`

const otpTemplate1Html = `
<div class="otp-container">
  <div class="otp-card">
    <div class="otp-bar"></div>
    <div class="otp-body">
      <div class="otp-icon">&#x1F511;</div>
      <h1 class="otp-title">Verify Phone Number</h1>
      <p class="otp-subtitle">Enter your mobile number to receive a secure validation code via SMS.</p>
      
      <div class="otp-input-group">
        <label class="otp-label">Mobile Number</label>
        <input class="otp-input" data-otp-field="phone" inputmode="numeric" placeholder="e.g. 919876543210" />
      </div>
      
      <button type="button" data-otp-action="send" class="flow-btn">Get OTP</button>
      
      <div style="margin-top: 16px;" class="otp-input-group">
        <label class="otp-label">Verification Code</label>
        <input class="otp-input" data-otp-field="otp" inputmode="numeric" placeholder="Enter code" />
      </div>
      
      <div data-otp-slot="error" class="otp-error"></div>
      <div data-otp-slot="status" class="otp-status"></div>
      
      <button type="button" data-otp-action="verify" class="flow-btn" style="background: #10b981; margin-bottom: 0;">Verify & Continue</button>
      <p class="otp-footnote">Powered by TemplateCraft</p>
    </div>
  </div>
</div>
`

const otpTemplate2Css = `
* { box-sizing: border-box; margin: 0; }
body { font-family: Inter, system-ui, sans-serif; background-color: transparent; color: #111827; }
.otp-container { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 16px; }
.otp-card { width: 100%; max-width: 400px; background: #ffffff; border: 3px solid #111827; border-radius: 0px; padding: 40px 32px; text-align: center; box-shadow: 8px 8px 0px #111827; }
.otp-icon { width: 56px; height: 56px; margin: 0 auto 20px; background: #fef08a; border: 3px solid #111827; border-radius: 0px; display: flex; align-items: center; justify-content: center; font-size: 24px; box-shadow: 4px 4px 0px #111827; }
.otp-title { font-size: 24px; font-weight: 900; color: #111827; margin-bottom: 12px; text-transform: uppercase; letter-spacing: -0.01em; }
.otp-subtitle { font-size: 13.5px; color: #374151; margin-bottom: 24px; line-height: 1.6; font-weight: 500; }
.otp-label { display: block; font-size: 11px; font-weight: 800; color: #111827; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px; text-align: left; }
.otp-input { width: 100%; border: 3px solid #111827; background: #ffffff; color: #111827; border-radius: 0px; padding: 14px 16px; font-size: 15px; outline: none; margin-bottom: 16px; font-weight: 700; text-align: center; box-shadow: 4px 4px 0px rgba(0,0,0,0.05); }
.otp-input:focus { background: #fef08a; outline: none; box-shadow: 4px 4px 0px #111827; }
.flow-btn { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; line-height: 1.25; width: 100%; border: 3px solid #111827; cursor: pointer; padding: 16px 24px; border-radius: 0px; font-size: 15.5px; font-weight: 900; color: #111827; background: #fef08a; box-shadow: 4px 4px 0px #111827; transition: transform 0.1s; margin-bottom: 16px; text-transform: uppercase; }
.flow-btn:active { transform: translate(2px, 2px); box-shadow: 2px 2px 0px #111827; }
.otp-error { min-height: 18px; color: #dc2626; font-size: 12.5px; margin-bottom: 8px; font-weight: 800; text-align: left; text-transform: uppercase; }
.otp-status { min-height: 18px; color: #16a34a; font-size: 12px; margin-bottom: 10px; font-weight: 800; text-align: left; }
.otp-footnote { font-size: 11px; color: #4b5563; margin-top: 16px; font-weight: 600; text-transform: uppercase; }
`

const otpTemplate2Html = `
<div class="otp-container">
  <div class="otp-card">
    <div class="otp-icon">&#x26A1;</div>
    <h1 class="otp-title">Verify Phone</h1>
    <p class="otp-subtitle">Enter your mobile number to receive a secure validation code via SMS.</p>
    
    <div style="margin-bottom: 16px;">
      <label class="otp-label">Mobile Number</label>
      <input class="otp-input" data-otp-field="phone" inputmode="numeric" placeholder="e.g. 919876543210" />
    </div>
    
    <button type="button" data-otp-action="send" class="flow-btn">Get Verification</button>
    
    <div style="margin-bottom: 12px;">
      <label class="otp-label">Verification Code</label>
      <input class="otp-input" data-otp-field="otp" inputmode="numeric" placeholder="Enter code" style="text-align: center;" />
    </div>
    
    <div data-otp-slot="error" class="otp-error"></div>
    <div data-otp-slot="status" class="otp-status"></div>
    
    <button type="button" data-otp-action="verify" class="flow-btn" style="background: #ffffff;">Confirm Activation</button>
    <p class="otp-footnote">Secured by TemplateCraft</p>
  </div>
</div>
`

const otpTemplate3Css = `
* { box-sizing: border-box; margin: 0; }
body { font-family: Inter, system-ui, sans-serif; background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #3b0764 100%); color: #f8fafc; }
.otp-container { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 16px; }
.otp-card { width: 100%; max-width: 400px; background: rgba(255, 255, 255, 0.05); border-radius: 24px; border: 1px solid rgba(255, 255, 255, 0.1); padding: 40px 32px; text-align: center; backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); box-shadow: 0 25px 50px rgba(0,0,0,0.3); }
.otp-icon { width: 60px; height: 60px; margin: 0 auto 20px; background: rgba(255, 255, 255, 0.08); color: #c084fc; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 24px; }
.otp-title { font-size: 24px; font-weight: 800; color: #ffffff; margin-bottom: 12px; background: linear-gradient(135deg, #f472b6, #c084fc); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
.otp-subtitle { font-size: 13.5px; color: #cbd5e1; margin-bottom: 24px; line-height: 1.6; }
.otp-label { display: block; font-size: 11px; font-weight: 700; color: #a78bfa; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px; text-align: left; }
.otp-input { width: 100%; border: 1px solid rgba(255, 255, 255, 0.15); background: rgba(255, 255, 255, 0.03); color: #fff; border-radius: 16px; padding: 14px 16px; font-size: 15px; outline: none; margin-bottom: 16px; font-weight: 600; text-align: center; }
.otp-input:focus { border-color: #c084fc; }
.flow-btn { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; line-height: 1.25; width: 100%; border: none; cursor: pointer; padding: 16px 24px; border-radius: 16px; font-size: 15.5px; font-weight: 700; color: #fff; background: linear-gradient(135deg, #ec4899, #8b5cf6); box-shadow: 0 8px 20px rgba(236, 72, 153, 0.3); transition: all 0.2s; margin-bottom: 16px; }
.flow-btn:hover { opacity: 0.95; }
.otp-error { min-height: 18px; color: #f87171; font-size: 12.5px; margin-bottom: 8px; font-weight: 600; text-align: left; }
.otp-status { min-height: 18px; color: #38bdf8; font-size: 12px; margin-bottom: 10px; font-weight: 600; text-align: left; }
.otp-footnote { font-size: 11px; color: #94a3b8; margin-top: 16px; }
`

const otpTemplate3Html = `
<div class="otp-container">
  <div class="otp-card">
    <div class="otp-icon">&#x2728;</div>
    <h1 class="otp-title">Secure Login</h1>
    <p class="otp-subtitle">Enter your mobile number to receive a secure validation code via SMS.</p>
    
    <div style="margin-bottom: 16px;">
      <label class="otp-label">Mobile Number</label>
      <input class="otp-input" data-otp-field="phone" inputmode="numeric" placeholder="e.g. 919876543210" />
    </div>
    
    <button type="button" data-otp-action="send" class="flow-btn">Send OTP Code</button>
    
    <div style="margin-bottom: 12px;">
      <label class="otp-label">Verification Code</label>
      <input class="otp-input" data-otp-field="otp" inputmode="numeric" placeholder="Enter code" style="text-align: center;" />
    </div>
    
    <div data-otp-slot="error" class="otp-error"></div>
    <div data-otp-slot="status" class="otp-status"></div>
    
    <button type="button" data-otp-action="verify" class="flow-btn" style="background: linear-gradient(135deg, #8b5cf6, #3b82f6); box-shadow: 0 8px 20px rgba(139, 92, 246, 0.3);">Verify & Confirm</button>
    <p class="otp-footnote">Authentication secured by TemplateCraft</p>
  </div>
</div>
`

const otpTemplate4Css = `
* { box-sizing: border-box; margin: 0; }
body { font-family: Inter, system-ui, sans-serif; background-color: transparent; color: #e4e4e7; }
.otp-container { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 16px; }
.otp-card { width: 100%; max-width: 400px; background: #18181b; border: 1px solid #d4af37; border-radius: 12px; padding: 40px 32px; text-align: center; box-shadow: 0 20px 40px rgba(0,0,0,0.5); }
.otp-icon { width: 56px; height: 56px; margin: 0 auto 20px; border: 1px solid #d4af37; color: #d4af37; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 20px; background: rgba(212, 175, 55, 0.05); }
.otp-title { font-size: 22px; font-weight: 700; color: #ffffff; margin-bottom: 12px; font-family: Georgia, serif; letter-spacing: 0.02em; }
.otp-subtitle { font-size: 13.5px; color: #a1a1aa; margin-bottom: 24px; line-height: 1.6; }
.otp-label { display: block; font-size: 10px; font-weight: 700; color: #d4af37; text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 8px; text-align: left; }
.otp-input { width: 100%; border: 1px solid #3f3f46; background: #0f0f11; color: #ffffff; border-radius: 6px; padding: 14px 16px; font-size: 15px; outline: none; margin-bottom: 16px; font-weight: 600; text-align: center; }
.otp-input:focus { border-color: #d4af37; }
.flow-btn { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; line-height: 1.25; width: 100%; border: 1px solid #d4af37; cursor: pointer; padding: 16px 24px; border-radius: 6px; font-size: 15px; font-weight: 700; color: #0f0f11; background: #d4af37; transition: all 0.2s; margin-bottom: 16px; text-transform: uppercase; letter-spacing: 0.05em; }
.flow-btn:hover { background: transparent; color: #d4af37; }
.otp-error { min-height: 18px; color: #f87171; font-size: 12.5px; margin-bottom: 8px; font-weight: 600; text-align: left; }
.otp-status { min-height: 18px; color: #a1a1aa; font-size: 12px; margin-bottom: 10px; font-weight: 600; text-align: left; }
.otp-footnote { font-size: 11px; color: #71717a; margin-top: 16px; letter-spacing: 0.02em; }
`

const otpTemplate4Html = `
<div class="otp-container">
  <div class="otp-card">
    <div class="otp-icon">&#x269C;</div>
    <h1 class="otp-title">Secure Access</h1>
    <p class="otp-subtitle">Enter your mobile number to receive a secure validation code via SMS.</p>
    
    <div style="margin-bottom: 16px;">
      <label class="otp-label">Mobile Number</label>
      <input class="otp-input" data-otp-field="phone" inputmode="numeric" placeholder="e.g. 919876543210" />
    </div>
    
    <button type="button" data-otp-action="send" class="flow-btn">Request Key</button>
    
    <div style="margin-bottom: 12px;">
      <label class="otp-label">Verification Code</label>
      <input class="otp-input" data-otp-field="otp" inputmode="numeric" placeholder="Enter key" style="text-align: center;" />
    </div>
    
    <div data-otp-slot="error" class="otp-error"></div>
    <div data-otp-slot="status" class="otp-status"></div>
    
    <button type="button" data-otp-action="verify" class="flow-btn" style="background: transparent; color: #d4af37;">Confirm Entry</button>
    <p class="otp-footnote">Authentication secured by TemplateCraft</p>
  </div>
</div>
`
const wellnessOtpCss = `
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: Inter, system-ui, -apple-system, sans-serif; background-color: #ffffff; color: #1e1b4b; -webkit-font-smoothing: antialiased; }
.bf-wellness-container { width: 100%; max-width: 440px; margin: 0 auto; min-height: 100vh; padding: 24px 20px 40px; background: #ffffff; display: flex; flex-direction: column; }
.bf-brand-bar { display: flex; align-items: center; margin-bottom: 24px; }
.bf-orange-pill { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; color: #475569; }
.bf-orange-logo { background: #ff7900; color: #ffffff; font-weight: 800; font-size: 10.5px; padding: 2px 7px; border-radius: 4px; text-transform: lowercase; }
.bf-orange-sub strong { color: #1e293b; }
.bf-service-head { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.bf-dot-bullet { width: 10px; height: 10px; border-radius: 50%; background: #5b36d6; }
.bf-service-title { font-size: 15px; font-weight: 800; color: #281861; letter-spacing: 0.04em; }
.bf-stepper { display: flex; gap: 8px; margin-bottom: 28px; }
.bf-step-pill { height: 5px; flex: 1; border-radius: 99px; background: #e8e2fb; transition: background 0.3s; }
.bf-step-pill.active { background: #5b36d6; }
.bf-main-title { font-size: 28px; font-weight: 800; line-height: 1.2; color: #18113c; margin-bottom: 12px; letter-spacing: -0.02em; }
.bf-sub-title { font-size: 14.5px; color: #534d6f; line-height: 1.5; margin-bottom: 28px; }
.bf-field-group { margin-bottom: 20px; text-align: center; }
.bf-otp-input-wrap { display: flex; justify-content: center; margin-bottom: 14px; }
.bf-otp-code-input { width: 100%; max-width: 280px; height: 56px; border: 1.5px solid #dcd3f8; border-radius: 14px; background: #faf8ff; text-align: center; font-size: 24px; font-weight: 800; letter-spacing: 0.35em; color: #18113c; outline: none; }
.bf-otp-code-input:focus { border-color: #5b36d6; background: #ffffff; box-shadow: 0 0 0 3px rgba(91, 54, 214, 0.12); }
.bf-resend-row { margin: 10px 0 22px; text-align: center; font-size: 13.5px; }
.bf-resend-btn { background: none; border: none; padding: 0; color: #5b36d6; font-size: 13.5px; font-weight: 700; cursor: pointer; text-decoration: underline; }
.bf-resend-text { color: #7c7793; }
.bf-primary-btn { display: flex; align-items: center; justify-content: center; width: 100%; height: 52px; background: #5b36d6; color: #ffffff; border: none; border-radius: 16px; font-size: 16px; font-weight: 700; cursor: pointer; transition: background 0.15s, transform 0.1s; box-shadow: 0 4px 14px rgba(91, 54, 214, 0.25); margin-bottom: 12px; }
.bf-primary-btn:hover { background: #4e2ac9; }
.bf-primary-btn:active { transform: scale(0.985); }
.bf-error-slot { min-height: 18px; color: #dc2626; font-size: 12.5px; margin-bottom: 8px; text-align: center; font-weight: 600; }
.bf-status-slot { min-height: 18px; color: #16a34a; font-size: 12.5px; margin-bottom: 8px; text-align: center; font-weight: 600; }
`

const wellnessOtpHtml = `
<div class="bf-wellness-container">
  <div class="bf-brand-bar">
    <div class="bf-orange-pill">
      <span class="bf-orange-logo">orange</span>
      <span class="bf-orange-sub">Propulsé par <strong>Orange Burkina Faso</strong></span>
    </div>
  </div>
  <div class="bf-service-head">
    <div class="bf-dot-bullet"></div>
    <span class="bf-service-title">WELLNESS360</span>
  </div>
  <div class="bf-stepper">
    <div class="bf-step-pill active"></div>
    <div class="bf-step-pill active"></div>
    <div class="bf-step-pill active"></div>
    <div class="bf-step-pill"></div>
  </div>
  <h1 class="bf-main-title">Vérifiez votre<br />numéro</h1>
  <p class="bf-sub-title">Entrez le code de confirmation à 4 chiffres envoyé par SMS.</p>
  <div class="bf-field-group">
    <div class="bf-otp-input-wrap">
      <input class="bf-otp-code-input" data-otp-field="otp" inputmode="numeric" maxlength="4" placeholder="• • • •" />
    </div>
  </div>
  <div class="bf-resend-row">
    <button type="button" data-otp-action="send" class="bf-resend-btn">Renvoyer le code</button>
    <span class="bf-resend-text"> · vous n'avez rien reçu ?</span>
  </div>
  <div data-otp-slot="error" class="bf-error-slot"></div>
  <div data-otp-slot="status" class="bf-status-slot"></div>
  <button type="button" data-otp-action="verify" class="bf-primary-btn">Vérifier et continuer</button>
</div>
`

export const OTP_NUMBER_STARTER_TEMPLATES = [
  {
    id: 'otp-moov-sante-number',
    name: 'Moov Santé+ (Numéro only)',
    description: 'Number entry only. Prefer “Moov Santé+ (Numéro + code)” on the OTP page for the full live flow.',
    thumb: 'contact',
    previewImage: '/templates/moov-sante/hero-number.jpg',
    css: moovSanteCss,
    html: moovNumberHtml,
  },
  {
    id: 'otp-wellness-asiacell-number',
    name: 'Wellness 360 Asiacell (Mobile Number)',
    description: 'Asiacell Iraq (+964) Wellness 360 Arabic Step 1: Mobile number entry screen.',
    thumb: 'contact',
    previewImage: '/templates/wellness-jo/logo.png',
    css: wellnessJoOtpCss,
    html: wellnessAsiacellNumberHtml,
  },
  {
    id: 'otp-wellness-jo-number',
    name: 'Wellness 360 (Mobile Number)',
    description: 'Jordan Zain / Orange Wellness 360 Arabic Step 1: Mobile number entry screen.',
    thumb: 'contact',
    previewImage: '/templates/wellness-jo/logo.png',
    css: wellnessJoOtpCss,
    html: wellnessJoNumberHtml,
  },
  {
    id: 'otp-royal-number',
    name: 'Classic Royal Blue (Number)',
    description: 'Clean phone entry card with solid CTA.',
    thumb: 'contact',
    previewImage: '',
    css: otpTemplate1Css,
    html: otpTemplate1Html,
  },
]

export const OTP_VERIFY_STARTER_TEMPLATES = [
  {
    id: 'otp-moov-sante-verify',
    name: 'Moov Santé+ (Code SMS only)',
    description: 'PIN screen only — no number field. Do not use alone on OTP or Subscribe jumps straight here.',
    thumb: 'contact',
    previewImage: '/templates/moov-sante/hero-otp.jpg',
    css: moovSanteCss,
    html: moovVerifyHtml,
  },
  {
    id: 'otp-wellness-asiacell-verify',
    name: 'Wellness 360 Asiacell (Verify OTP)',
    description: 'Asiacell Iraq Wellness 360 Arabic Step 2: PIN / OTP verification screen.',
    thumb: 'contact',
    previewImage: '/templates/wellness-jo/logo.png',
    css: wellnessJoOtpCss,
    html: wellnessAsiacellVerifyHtml,
  },
  {
    id: 'otp-wellness-jo-verify',
    name: 'Wellness 360 (Verify OTP)',
    description: 'Jordan Zain / Orange Wellness 360 Arabic Step 2: 5-digit PIN / OTP verification screen.',
    thumb: 'contact',
    previewImage: '/templates/wellness-jo/logo.png',
    css: wellnessJoOtpCss,
    html: wellnessJoVerifyHtml,
  },
  {
    id: 'otp-royal-verify',
    name: 'Classic Royal Blue (Verify)',
    description: 'Clean OTP verification card with verify button.',
    thumb: 'contact',
    previewImage: '',
    css: otpTemplate1Css,
    html: otpTemplate1Html,
  },
]

export const OTP_STARTER_TEMPLATES = [
  {
    id: 'otp-wellness-asiacell',
    name: 'Wellness 360 Asiacell (2-Step)',
    description: 'Asiacell Iraq (+964) Wellness 360 Arabic 2-step mobile entry & PIN verification.',
    thumb: 'contact',
    previewImage: '/templates/wellness-jo/logo.png',
    css: wellnessJoOtpCss,
    html: wellnessAsiacellOtpHtml,
  },
  {
    id: 'otp-wellness-asiacell-number',
    name: 'Wellness 360 Asiacell (Mobile Number)',
    description: 'Asiacell Iraq (+964) Wellness 360 Arabic Step 1: Mobile number entry screen.',
    thumb: 'contact',
    previewImage: '/templates/wellness-jo/logo.png',
    css: wellnessJoOtpCss,
    html: wellnessAsiacellNumberHtml,
  },
  {
    id: 'otp-wellness-asiacell-verify',
    name: 'Wellness 360 Asiacell (Verify OTP)',
    description: 'Asiacell Iraq Wellness 360 Arabic Step 2: PIN / OTP verification screen.',
    thumb: 'contact',
    previewImage: '/templates/wellness-jo/logo.png',
    css: wellnessJoOtpCss,
    html: wellnessAsiacellVerifyHtml,
  },
  {
    id: 'otp-wellness-jo-number',
    name: 'Wellness 360 (Mobile Number)',
    description: 'Jordan Zain / Orange Wellness 360 Arabic Step 1: Mobile number entry screen.',
    thumb: 'contact',
    previewImage: '/templates/wellness-jo/logo.png',
    css: wellnessJoOtpCss,
    html: wellnessJoNumberHtml,
  },
  {
    id: 'otp-wellness-jo-verify',
    name: 'Wellness 360 (Verify OTP)',
    description: 'Jordan Zain / Orange Wellness 360 Arabic Step 2: 5-digit PIN / OTP verification screen.',
    thumb: 'contact',
    previewImage: '/templates/wellness-jo/logo.png',
    css: wellnessJoOtpCss,
    html: wellnessJoVerifyHtml,
  },
  {
    id: 'otp-wellness-jo',
    name: 'Wellness 360 (Jordan / Arabic 2-Step)',
    description: 'Orange Jordan Wellness 360 Arabic 2-step OTP verification with mobile entry and 5-digit PIN.',
    thumb: 'contact',
    previewImage: '/templates/wellness-jo/logo.png',
    css: wellnessJoOtpCss,
    html: wellnessJoOtpHtml,
  },
  {
    id: 'otp-wellness',
    name: 'Wellness 360 (Orange BF)',
    description: 'Orange Burkina Faso Wellness 360 native French mobile entry & 4-digit OTP screen.',
    thumb: 'contact',
    previewImage: '',
    css: wellnessOtpCss,
    html: wellnessOtpHtml,
  },
  {
    id: 'otp-moov-sante',
    name: 'Moov Santé+ (Numéro + code)',
    description: 'Moov Burkina Faso screens 2 and 3 on one OTP page. Live view splits number, then PIN.',
    thumb: 'contact',
    previewImage: '/templates/moov-sante/hero-home.jpg',
    css: moovSanteCss,
    html: moovOtpHtml,
  },
  {
    id: 'otp-moov-sante-number',
    name: 'Moov Santé+ (Numéro only)',
    description: 'Moov Burkina Faso Step 1: Mobile number entry screen.',
    thumb: 'contact',
    previewImage: '/templates/moov-sante/hero-number.jpg',
    css: moovSanteCss,
    html: moovNumberHtml,
  },
  {
    id: 'otp-moov-sante-verify',
    name: 'Moov Santé+ (Code SMS only)',
    description: 'Moov Burkina Faso Step 2: 4-digit SMS PIN verification screen.',
    thumb: 'contact',
    previewImage: '/templates/moov-sante/hero-otp.jpg',
    css: moovSanteCss,
    html: moovVerifyHtml,
  },
  {
    id: 'otp-royal',
    name: 'Classic Royal Blue',
    description: 'Clean and modern card layout with blue details and solid verify buttons.',
    thumb: 'contact',
    previewImage: '',
    css: otpTemplate1Css,
    html: otpTemplate1Html,
  },
  {
    id: 'otp-brutalist',
    name: 'Neo-Brutalist Yellow',
    description: 'High contrast yellow layout card with thick black solid borders and bold outline styles.',
    thumb: 'gallery',
    previewImage: '',
    css: otpTemplate2Css,
    html: otpTemplate2Html,
  },
  {
    id: 'otp-aurora',
    name: 'Aurora Liquid Mesh',
    description: 'Liquid mesh gradient background with transparent frosted glass content card.',
    thumb: 'hero',
    previewImage: '',
    css: otpTemplate3Css,
    html: otpTemplate3Html,
  },
  {
    id: 'otp-luxury',
    name: 'Elegant Charcoal Gold',
    description: 'Charcoal card layout with refined golden outline borders and clean serif typography.',
    thumb: 'card',
    previewImage: '',
    css: otpTemplate4Css,
    html: otpTemplate4Html,
  },
]
