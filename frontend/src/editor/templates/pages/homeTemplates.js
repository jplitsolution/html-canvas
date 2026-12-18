import { wellnessJoOtpCss } from '../themes/wellnessStyles'
import { wellnessAsiacellNumberHtml } from '../themes/wellnessHtml'
import { moovSanteCss, moovHomeHtml } from '../themes/moovSanteTheme'
const homeTemplate1Css = `
* { box-sizing: border-box; margin: 0; }
body { font-family: Inter, system-ui, sans-serif; background-color: transparent; }
.home-page { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 16px; background: linear-gradient(160deg, #f8fafc 0%, #eef2ff 100%); }
.home-card { width: 100%; max-width: 400px; background: #ffffff; border-radius: 20px; box-shadow: 0 20px 50px -12px rgba(15,23,42,0.1); border: 1px solid #e2e8f0; padding: 32px 28px; text-align: center; }
.home-logo { width: 64px; height: 64px; margin: 0 auto 16px; display: block; border-radius: 16px; object-fit: cover; }
.home-badge { display: inline-block; margin: 0 0 12px; padding: 5px 12px; font-size: 11px; font-weight: 700; color: #4f46e5; background: #e0e7ff; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.04em; }
.home-title { margin: 0 0 10px; font-size: 24px; font-weight: 800; line-height: 1.25; color: #0f172a; letter-spacing: -0.02em; }
.home-subtitle { margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #64748b; }
.home-feature { margin: 0 0 10px; padding: 10px 12px; font-size: 13px; line-height: 1.4; color: #334155; text-align: left; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; }
.home-feature:last-of-type { margin-bottom: 20px; }
.flow-btn { box-sizing: border-box; display: flex; align-items: center; justify-content: center; width: 100%; min-height: 48px; border: none; cursor: pointer; padding: 14px 20px; border-radius: 12px; font-size: 16px; font-weight: 700; color: #fff; background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%); box-shadow: 0 10px 25px -5px rgba(79, 70, 229, 0.35); }
.flow-btn:active { transform: scale(0.98); }
.home-footnote { margin-top: 14px; font-size: 11px; color: #94a3b8; line-height: 1.5; }
`

const homeTemplate1Html = `
<div class="home-page">
  <div class="home-card">
    <img data-tc-type="image" class="home-logo" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%236366f1'/%3E%3Crect x='22' y='14' width='20' height='36' rx='3' fill='none' stroke='%23ffffff' stroke-width='2.5'/%3E%3Ccircle cx='32' cy='42' r='1.5' fill='%23ffffff'/%3E%3C/svg%3E" alt="Service logo" />
    <p class="home-badge">{{operator}} &#xB7; {{country}}</p>
    <h1 class="home-title">Premium Mobile Service</h1>
    <p class="home-subtitle">Get unlimited access to exclusive content and premium features &#x2014; billed directly on your {{operator}} number.</p>
    <p class="home-feature">&#x2713; Instant activation on {{operator}}</p>
    <p class="home-feature">&#x2713; Cancel anytime from your phone</p>
    <p class="home-feature">&#x2713; Secure operator billing</p>
    <button type="button" data-action="SUBSCRIBE" class="flow-btn">Subscribe Now</button>
    <p class="home-footnote">By subscribing you agree to the terms. Data charges may apply.</p>
  </div>
</div>
`

const homePacksHtml = `
<div class="home-page">
  <div class="home-card">
    <p class="home-badge">{{operator}} &#xB7; {{country}}</p>
    <h1 class="home-title">Choose your pack</h1>
    <p class="home-subtitle">Daily, weekly, or monthly &#x2014; billed on your {{operator}} number. Optional pattern; Home can be anything.</p>
    <button type="button" data-action="CONFIRM" data-pack="daily" class="flow-btn" style="margin-bottom:8px;">Daily Pack</button>
    <button type="button" data-action="CONFIRM" data-pack="weekly" class="flow-btn" style="margin-bottom:8px;">Weekly Pack</button>
    <button type="button" data-action="CONFIRM" data-pack="monthly" class="flow-btn">Monthly Pack</button>
    <p class="home-footnote">By subscribing you agree to the terms. Data charges may apply.</p>
  </div>
</div>
`

const homeTemplate2Css = `
* { box-sizing: border-box; margin: 0; }
body { font-family: Inter, system-ui, sans-serif; background-color: transparent; color: #111827; }
.home-page { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 16px; background: #fefce8; }
.home-card { width: 100%; max-width: 400px; background: #ffffff; border: 3px solid #111827; border-radius: 0; padding: 36px 28px; text-align: center; box-shadow: 8px 8px 0 #111827; }
.home-logo { width: 56px; height: 56px; margin: 0 auto 16px; display: block; border: 3px solid #111827; box-shadow: 3px 3px 0 #111827; object-fit: cover; }
.home-badge { display: inline-block; margin: 0 0 12px; padding: 4px 10px; font-size: 11px; font-weight: 900; color: #111827; background: #fef08a; border: 2px solid #111827; text-transform: uppercase; letter-spacing: 0.04em; }
.home-title { margin: 0 0 10px; font-size: 24px; font-weight: 900; color: #111827; text-transform: uppercase; letter-spacing: -0.01em; line-height: 1.2; }
.home-subtitle { margin: 0 0 20px; font-size: 13.5px; color: #374151; line-height: 1.6; font-weight: 500; }
.home-feature { margin: 0 0 10px; padding: 10px 12px; font-size: 13px; color: #111827; text-align: left; font-weight: 700; background: #fff; border: 2px solid #111827; box-shadow: 2px 2px 0 #111827; }
.home-feature:last-of-type { margin-bottom: 20px; }
.flow-btn { box-sizing: border-box; display: flex; align-items: center; justify-content: center; width: 100%; min-height: 48px; border: 3px solid #111827; cursor: pointer; padding: 14px 20px; border-radius: 0; font-size: 15px; font-weight: 900; color: #111827; background: #fef08a; box-shadow: 4px 4px 0 #111827; text-transform: uppercase; }
.flow-btn:active { transform: translate(2px, 2px); box-shadow: 2px 2px 0 #111827; }
.home-footnote { margin-top: 14px; font-size: 11px; color: #4b5563; font-weight: 600; text-transform: uppercase; }
`

const homeTemplate2Html = `
<div class="home-page">
  <div class="home-card">
    <img data-tc-type="image" class="home-logo" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='56' viewBox='0 0 56 56'%3E%3Crect width='56' height='56' fill='%23fef08a'/%3E%3Ctext x='28' y='36' text-anchor='middle' font-size='28'%3E%F0%9F%93%B1%3C/text%3E%3C/svg%3E" alt="Service logo" />
    <p class="home-badge">{{operator}} &#xB7; {{country}}</p>
    <h1 class="home-title">Premium Mobile Service</h1>
    <p class="home-subtitle">Get unlimited access to exclusive content and premium features &#x2014; billed directly on your {{operator}} number.</p>
    <p class="home-feature">&#x2713; Instant activation on {{operator}}</p>
    <p class="home-feature">&#x2713; Cancel anytime from your phone</p>
    <p class="home-feature">&#x2713; Secure operator billing</p>
    <button type="button" data-action="SUBSCRIBE" class="flow-btn">Subscribe Now</button>
    <p class="home-footnote">By subscribing you agree to the terms. Data charges may apply.</p>
  </div>
</div>
`

const homeTemplate3Css = `
* { box-sizing: border-box; margin: 0; }
body { font-family: Inter, system-ui, sans-serif; background-color: transparent; color: #e4e4e7; }
.home-page { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 16px; background: #0a0a0b; }
.home-card { width: 100%; max-width: 400px; background: #18181b; border: 1px solid #d4af37; border-radius: 12px; padding: 36px 28px; text-align: center; box-shadow: 0 20px 40px rgba(0,0,0,0.5); }
.home-logo { width: 56px; height: 56px; margin: 0 auto 16px; display: block; border: 1px solid #d4af37; border-radius: 50%; object-fit: cover; background: rgba(212,175,55,0.08); }
.home-badge { display: inline-block; margin: 0 0 12px; padding: 4px 12px; font-size: 11px; font-weight: 700; color: #d4af37; background: rgba(212,175,55,0.1); border-radius: 999px; text-transform: uppercase; letter-spacing: 0.05em; border: 1px solid #d4af37; }
.home-title { margin: 0 0 10px; font-size: 24px; font-weight: 700; color: #ffffff; font-family: Georgia, serif; letter-spacing: 0.02em; line-height: 1.25; }
.home-subtitle { margin: 0 0 20px; font-size: 13.5px; color: #a1a1aa; line-height: 1.6; }
.home-feature { margin: 0 0 10px; padding: 10px 12px; font-size: 13px; color: #e4e4e7; text-align: left; background: #0f0f11; border: 1px solid #3f3f46; border-radius: 8px; }
.home-feature:last-of-type { margin-bottom: 20px; }
.flow-btn { box-sizing: border-box; display: flex; align-items: center; justify-content: center; width: 100%; min-height: 48px; border: 1px solid #d4af37; cursor: pointer; padding: 14px 20px; border-radius: 6px; font-size: 15px; font-weight: 700; color: #0f0f11; background: #d4af37; text-transform: uppercase; letter-spacing: 0.04em; }
.flow-btn:hover { background: transparent; color: #d4af37; }
.home-footnote { margin-top: 14px; font-size: 11px; color: #71717a; line-height: 1.5; letter-spacing: 0.02em; }
`

const homeTemplate3Html = `
<div class="home-page">
  <div class="home-card">
    <img data-tc-type="image" class="home-logo" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='56' viewBox='0 0 56 56'%3E%3Ccircle cx='28' cy='28' r='27' fill='%2318181b' stroke='%23d4af37'/%3E%3Ctext x='28' y='34' text-anchor='middle' font-size='22' fill='%23d4af37'%3E%E2%99%9C%3C/text%3E%3C/svg%3E" alt="Service logo" />
    <p class="home-badge">{{operator}} &#xB7; {{country}}</p>
    <h1 class="home-title">Premium Mobile Service</h1>
    <p class="home-subtitle">Get unlimited access to exclusive content and premium features &#x2014; billed directly on your {{operator}} number.</p>
    <p class="home-feature">&#x2713; Instant activation on {{operator}}</p>
    <p class="home-feature">&#x2713; Cancel anytime from your phone</p>
    <p class="home-feature">&#x2713; Secure operator billing</p>
    <button type="button" data-action="SUBSCRIBE" class="flow-btn">Subscribe Now</button>
    <p class="home-footnote">By subscribing you agree to the terms. Data charges may apply.</p>
  </div>
</div>
`
const wellnessHomeCss = `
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
.bf-main-title { font-size: 30px; font-weight: 800; line-height: 1.2; color: #18113c; margin-bottom: 12px; letter-spacing: -0.02em; }
.bf-sub-title { font-size: 15px; color: #534d6f; line-height: 1.5; margin-bottom: 28px; }
.bf-field-group { margin-bottom: 20px; text-align: left; }
.bf-input-label { display: block; font-size: 11.5px; font-weight: 800; color: #534d6f; letter-spacing: 0.06em; margin-bottom: 10px; }
.bf-phone-input-wrap { display: flex; align-items: center; border: 1.5px solid #dcd3f8; border-radius: 14px; background: #faf8ff; padding: 4px 14px; height: 56px; transition: border-color 0.2s; }
.bf-phone-input-wrap:focus-within { border-color: #5b36d6; background: #ffffff; box-shadow: 0 0 0 3px rgba(91, 54, 214, 0.12); }
.bf-country-prefix { font-size: 17px; font-weight: 800; color: #18113c; padding-right: 10px; }
.bf-input-divider { width: 1.5px; height: 24px; background: #dcd3f8; margin-right: 12px; }
.bf-phone-input { flex: 1; border: none; background: transparent; font-size: 17px; font-weight: 600; color: #18113c; outline: none; letter-spacing: 0.05em; }
.bf-primary-btn { display: flex; align-items: center; justify-content: center; width: 100%; height: 52px; background: #5b36d6; color: #ffffff; border: none; border-radius: 16px; font-size: 16px; font-weight: 700; cursor: pointer; transition: background 0.15s, transform 0.1s; box-shadow: 0 4px 14px rgba(91, 54, 214, 0.25); text-decoration: none; }
.bf-primary-btn:hover { background: #4e2ac9; }
.bf-primary-btn:active { transform: scale(0.985); }
.bf-error-slot { min-height: 18px; color: #dc2626; font-size: 12.5px; margin-top: 8px; text-align: center; font-weight: 600; }
`

const wellnessHomeHtml = `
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
    <div class="bf-step-pill"></div>
    <div class="bf-step-pill"></div>
    <div class="bf-step-pill"></div>
  </div>
  <h1 class="bf-main-title">Bienvenue sur<br />Wellness360</h1>
  <p class="bf-sub-title">Votre compagnon quotidien pour une vie plus saine.</p>
  <div class="bf-field-group">
    <label class="bf-input-label">ENTREZ VOTRE NUMÉRO DE MOBILE</label>
    <div class="bf-phone-input-wrap">
      <div class="bf-country-prefix">+226</div>
      <div class="bf-input-divider"></div>
      <input class="bf-phone-input" data-otp-field="phone" inputmode="numeric" maxlength="8" data-min-length="8" data-max-length="8" placeholder="XX XX XX XX" />
    </div>
  </div>
  <button type="button" data-action="SUBSCRIBE" class="bf-primary-btn">Continuer</button>
  <div data-otp-slot="error" class="bf-error-slot"></div>
</div>
`

export const HOME_STARTER_TEMPLATES = [
  {
    id: 'home-wellness-asiacell',
    name: 'Wellness 360 Asiacell (Home)',
    description: 'Asiacell Iraq (+964) Wellness 360 Arabic mobile number entry screen.',
    thumb: 'hero',
    previewImage: '/templates/wellness-jo/logo.png',
    css: wellnessJoOtpCss,
    html: wellnessAsiacellNumberHtml,
  },
  {
    id: 'home-wellness',
    name: 'Wellness 360 (Orange BF)',
    description: 'Orange Burkina Faso Wellness 360 native French plan & offer landing page.',
    thumb: 'hero',
    previewImage: '',
    css: wellnessHomeCss,
    html: wellnessHomeHtml,
  },
  {
    id: 'home-moov-sante',
    name: 'Moov Santé+ (Burkina Faso)',
    description: 'Moov Africa Burkina Faso. Screen 1: daily pack 53 FCFA and S’abonner.',
    thumb: 'hero',
    previewImage: '/templates/moov-sante/hero-home.jpg',
    css: moovSanteCss,
    html: moovHomeHtml,
  },
  {
    id: 'home-brutalist',
    name: 'Neo-Brutalist Yellow',
    description: 'Bold yellow card with thick borders — every line editable.',
    thumb: 'gallery',
    previewImage: '',
    css: homeTemplate2Css,
    html: homeTemplate2Html,
  },
  {
    id: 'home-luxury',
    name: 'Elegant Charcoal Gold',
    description: 'Dark charcoal + gold — logo and copy fully editable.',
    thumb: 'card',
    previewImage: '',
    css: homeTemplate3Css,
    html: homeTemplate3Html,
  },
]
