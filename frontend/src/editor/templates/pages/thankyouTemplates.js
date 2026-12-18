import { wellnessJoOtpCss } from '../themes/wellnessStyles'
import { wellnessAsiacellThankyouHtml } from '../themes/wellnessHtml'
import { moovSanteCss, moovThankyouHtml } from '../themes/moovSanteTheme'
const thankyouTemplate1Css = `
* { box-sizing: border-box; margin: 0; }
body { font-family: Inter, system-ui, sans-serif; background-color: transparent; }
.thankyou-container { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 16px; background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%); }
.thankyou-card { width: 100%; max-width: 400px; background: #ffffff; border-radius: 24px; box-shadow: 0 10px 25px -5px rgba(15,23,42,0.05); border: 1px solid #e2e8f0; overflow: hidden; padding: 36px 28px; text-align: center; }
.thankyou-icon { width: 64px; height: 64px; margin: 0 auto 20px; background: #ecfdf5; color: #10b981; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 28px; }
.thankyou-title { font-size: 22px; font-weight: 850; color: #0f172a; margin-bottom: 8px; letter-spacing: -0.02em; }
.thankyou-subtitle { font-size: 14px; color: #475569; margin-bottom: 24px; line-height: 1.5; font-weight: 500; }
.thankyou-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 16px; padding: 16px; text-align: left; font-size: 13px; color: #166534; line-height: 1.6; }
.thankyou-footnote { font-size: 11px; color: #94a3b8; margin-top: 20px; }
`

const thankyouTemplate1Html = `
<div class="thankyou-container">
  <div class="thankyou-card">
    <div class="thankyou-icon">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:32px;height:32px;">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
        <polyline points="22 4 12 14.01 9 11.01"></polyline>
      </svg>
    </div>
    <h1 class="thankyou-title">You're Subscribed!</h1>
    <p class="thankyou-subtitle">Your subscription plan is now active on <strong>{{operator}}</strong>.</p>
    <div class="thankyou-box">
      <strong>What's next?</strong><br />
      A confirmation SMS has been sent to {{phone}}. Start using your premium service by opening it from your mobile browser.
    </div>
    <p class="thankyou-footnote">Authentication powered by TemplateCraft</p>
  </div>
</div>
`

const thankyouTemplate2Css = `
* { box-sizing: border-box; margin: 0; }
body { font-family: Inter, system-ui, sans-serif; background-color: transparent; color: #111827; }
.thankyou-container { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 16px; }
.thankyou-card { width: 100%; max-width: 400px; background: #ffffff; border: 3px solid #111827; border-radius: 0px; padding: 40px 32px; text-align: center; box-shadow: 8px 8px 0px #111827; }
.thankyou-icon { width: 64px; height: 64px; margin: 0 auto 20px; background: #fef08a; border: 3px solid #111827; border-radius: 0px; display: flex; align-items: center; justify-content: center; font-size: 32px; box-shadow: 4px 4px 0px #111827; }
.thankyou-title { font-size: 26px; font-weight: 900; color: #111827; margin-bottom: 12px; text-transform: uppercase; letter-spacing: -0.01em; }
.thankyou-subtitle { font-size: 13.5px; color: #374151; margin-bottom: 24px; line-height: 1.6; font-weight: 500; }
.thankyou-box { background: #fef08a; border: 3px solid #111827; border-radius: 0px; padding: 16px; text-align: left; font-size: 13px; color: #111827; line-height: 1.6; font-weight: 600; box-shadow: 4px 4px 0px #111827; }
.thankyou-footnote { font-size: 11px; color: #4b5563; margin-top: 20px; font-weight: 600; text-transform: uppercase; }
`

const thankyouTemplate2Html = `
<div class="thankyou-container">
  <div class="thankyou-card">
    <div class="thankyou-icon">&#x2713;</div>
    <h1 class="thankyou-title">Subscribed!</h1>
    <p class="thankyou-subtitle">Your subscription plan is now active on <strong>{{operator}}</strong>.</p>
    <div class="thankyou-box">
      <strong>What's next?</strong><br />
      A confirmation SMS has been sent to {{phone}}. Start using your premium service by opening it from your mobile browser.
    </div>
    <p class="thankyou-footnote">Powered by TemplateCraft</p>
  </div>
</div>
`

const thankyouTemplate3Css = `
* { box-sizing: border-box; margin: 0; }
body { font-family: Inter, system-ui, sans-serif; background-color: transparent; color: #e4e4e7; }
.thankyou-container { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 16px; }
.thankyou-card { width: 100%; max-width: 400px; background: #18181b; border: 1px solid #d4af37; border-radius: 12px; padding: 40px 32px; text-align: center; box-shadow: 0 20px 40px rgba(0,0,0,0.5); }
.thankyou-icon { width: 64px; height: 64px; margin: 0 auto 20px; border: 1px solid #d4af37; color: #d4af37; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 28px; background: rgba(212, 175, 55, 0.05); }
.thankyou-title { font-size: 22px; font-weight: 700; color: #ffffff; margin-bottom: 12px; font-family: Georgia, serif; letter-spacing: 0.02em; }
.thankyou-subtitle { font-size: 13.5px; color: #a1a1aa; margin-bottom: 24px; line-height: 1.6; }
.thankyou-box { background: rgba(212, 175, 55, 0.05); border: 1px solid #d4af37; border-radius: 8px; padding: 16px; text-align: left; font-size: 13px; color: #d4af37; line-height: 1.6; }
.thankyou-footnote { font-size: 11px; color: #71717a; margin-top: 20px; letter-spacing: 0.02em; }
`

const thankyouTemplate3Html = `
<div class="thankyou-container">
  <div class="thankyou-card">
    <div class="thankyou-icon">&#x269C;</div>
    <h1 class="thankyou-title">You're Subscribed!</h1>
    <p class="thankyou-subtitle">Your subscription plan is now active on <strong>{{operator}}</strong>.</p>
    <div class="thankyou-box">
      <strong>What's next?</strong><br />
      A confirmation SMS has been sent to {{phone}}. Start using your premium service by opening it from your mobile browser.
    </div>
    <p class="thankyou-footnote">Authentication powered by TemplateCraft</p>
  </div>
</div>
`
const wellnessThankyouCss = `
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
.bf-stepper { display: flex; gap: 8px; margin-bottom: 32px; }
.bf-step-pill { height: 5px; flex: 1; border-radius: 99px; background: #e8e2fb; transition: background 0.3s; }
.bf-step-pill.active { background: #5b36d6; }
.bf-thankyou-body { padding-top: 24px; display: flex; flex-direction: column; align-items: center; text-align: center; }
.bf-success-badge { width: 72px; height: 72px; border-radius: 50%; background: #e8faec; display: flex; align-items: center; justify-content: center; margin-bottom: 24px; }
.bf-thankyou-title { font-size: 28px; font-weight: 800; color: #18113c; margin-bottom: 14px; }
.bf-thankyou-message { font-size: 15px; color: #534d6f; line-height: 1.6; margin-bottom: 36px; max-width: 320px; }
.bf-separator { width: 100%; height: 1px; background: #e8e2fb; margin-bottom: 24px; }
.bf-footer-brand { text-align: center; }
.bf-footer-logo { font-size: 15px; font-weight: 800; color: #281861; letter-spacing: 0.04em; margin-bottom: 4px; }
.bf-footer-tagline { font-size: 13px; color: #7c7793; }
`

const wellnessThankyouHtml = `
<div class="bf-wellness-container">
  <!-- Brand Top Bar -->
  <div class="bf-brand-bar">
    <div class="bf-orange-pill">
      <span class="bf-orange-logo">orange</span>
      <span class="bf-orange-sub">Propulsé par <strong>Orange Burkina Faso</strong></span>
    </div>
  </div>

  <!-- Service Sub-brand -->
  <div class="bf-service-head">
    <div class="bf-dot-bullet"></div>
    <span class="bf-service-title">WELLNESS360</span>
  </div>

  <!-- Progress Bar (Step 4 of 4) -->
  <div class="bf-stepper">
    <div class="bf-step-pill active"></div>
    <div class="bf-step-pill active"></div>
    <div class="bf-step-pill active"></div>
    <div class="bf-step-pill active"></div>
  </div>

  <!-- Thank You Body -->
  <div class="bf-thankyou-body">
    <div class="bf-success-badge">
      <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="#16a34a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>
    </div>

    <h1 class="bf-thankyou-title">Merci !</h1>
    <p class="bf-thankyou-message">
      Votre demande a été traitée.<br />
      Vous recevrez un message de confirmation sous peu.
    </p>

    <div class="bf-separator"></div>

    <div class="bf-footer-brand">
      <div class="bf-footer-logo">WELLNESS360</div>
      <div class="bf-footer-tagline">Vous connecter à une vie saine</div>
    </div>
  </div>
</div>
`

export const THANKYOU_STARTER_TEMPLATES = [
  {
    id: 'thankyou-wellness-asiacell',
    name: 'Wellness 360 Asiacell (Thank You)',
    description: 'Asiacell Iraq Wellness 360 Arabic subscription active confirmation screen.',
    thumb: 'cta',
    previewImage: '/templates/wellness-jo/logo.png',
    css: wellnessJoOtpCss,
    html: wellnessAsiacellThankyouHtml,
  },
  {
    id: 'thankyou-wellness',
    name: 'Wellness 360 (Orange BF)',
    description: 'Orange Burkina Faso Wellness 360 native French confirmation & success page.',
    thumb: 'cta',
    previewImage: '',
    css: wellnessThankyouCss,
    html: wellnessThankyouHtml,
  },
  {
    id: 'thankyou-moov-sante',
    name: 'Moov Santé+ (Merci)',
    description: 'Moov Burkina Faso screen 4: subscription active and portal link.',
    thumb: 'cta',
    previewImage: '/templates/moov-sante/hero-thankyou.jpg',
    css: moovSanteCss,
    html: moovThankyouHtml,
  },
  {
    id: 'thankyou-classic',
    name: 'Classic Royal Blue',
    description: 'Clean success card featuring verification tick mark SVGs and helper boxes.',
    thumb: 'cta',
    previewImage: '',
    css: thankyouTemplate1Css,
    html: thankyouTemplate1Html,
  },
  {
    id: 'thankyou-brutalist',
    name: 'Neo-Brutalist Yellow',
    description: 'High contrast yellow success layout with thick black borders and bold uppercase typography.',
    thumb: 'cta',
    previewImage: '',
    css: thankyouTemplate2Css,
    html: thankyouTemplate2Html,
  },
  {
    id: 'thankyou-luxury',
    name: 'Elegant Charcoal Gold',
    description: 'Charcoal success layout with refined golden borders and clean serif typography.',
    thumb: 'cta',
    previewImage: '',
    css: thankyouTemplate3Css,
    html: thankyouTemplate3Html,
  },
]
