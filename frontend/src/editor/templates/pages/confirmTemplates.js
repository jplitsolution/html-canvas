import { moovSanteCss, moovNumberHtml } from '../themes/moovSanteTheme'
const confirmTemplate1Css = `
* { box-sizing: border-box; margin: 0; }
body { font-family: Inter, system-ui, sans-serif; background-color: transparent; }
.confirm-container { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 16px; background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%); }
.confirm-card { width: 100%; max-width: 400px; background: #ffffff; border-radius: 16px; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1); border: 1px solid #e2e8f0; overflow: hidden; }
.confirm-bar { height: 6px; background: #4f46e5; }
.confirm-body { padding: 32px 24px; text-align: center; }
.confirm-icon { width: 56px; height: 56px; margin: 0 auto 16px; background: #eef2ff; color: #4f46e5; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 24px; }
.confirm-title { font-size: 20px; font-weight: 700; color: #0f172a; margin-bottom: 8px; }
.confirm-subtitle { font-size: 13px; color: #64748b; margin-bottom: 20px; line-height: 1.5; }
.flow-info-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; text-align: left; margin-bottom: 20px; }
.flow-info-label { font-size: 11px; font-weight: 600; text-transform: uppercase; color: #94a3b8; margin-bottom: 4px; letter-spacing: 0.05em; }
.flow-info-value { font-size: 16px; font-weight: 700; color: #0f172a; word-break: break-all; }
.flow-pack-picker { margin-bottom: 24px; text-align: left; }
.flow-pack-title { font-size: 11px; font-weight: 600; text-transform: uppercase; color: #94a3b8; margin-bottom: 10px; letter-spacing: 0.05em; }
.flow-pack-list { display: flex; flex-direction: column; gap: 8px; }
.flow-pack-option { width: 100%; text-align: left; border: 2px solid #e2e8f0; border-radius: 12px; padding: 12px 14px; background: #fff; cursor: pointer; transition: all 0.15s; }
.flow-pack-option:hover { border-color: #cbd5e1; }
.flow-pack-option.flow-pack-selected { border-color: #4f46e5 !important; background: #f5f3ff !important; }
.flow-pack-name { display: block; font-size: 14px; font-weight: 700; color: #0f172a; }
.flow-pack-desc { display: block; font-size: 11px; color: #64748b; margin-top: 1px; }
.flow-btn { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; line-height: 1.25; width: 100%; border: none; cursor: pointer; padding: 14px 20px; border-radius: 8px; font-size: 15px; font-weight: 600; color: #fff; background: #4f46e5; transition: background 0.2s; }
.flow-btn:hover { background: #4338ca; }
.flow-footnote { font-size: 11px; color: #94a3b8; margin-top: 14px; line-height: 1.5; }
`

const confirmTemplate1Html = `
<div class="confirm-container">
  <div class="confirm-card">
    <div class="confirm-bar"></div>
    <div class="confirm-body">
      <div class="confirm-icon">&#x1F48E;</div>
      <h1 class="confirm-title">Confirm Pack Plan</h1>
      <p class="confirm-subtitle">Select your subscription pack below to enable service delivery.</p>
      
      <div class="flow-info-card">
        <div class="flow-info-label">Active Account</div>
        <div class="flow-info-value">{{phone}}</div>
      </div>
      
      <div data-flow-pack-picker class="flow-pack-picker">
        <p class="flow-pack-title">Choose your pack</p>
        <div class="flow-pack-list">
          <button type="button" data-pack="daily" class="flow-pack-option flow-pack-selected">
            <span class="flow-pack-name">Daily Plan</span>
            <span class="flow-pack-desc">Standard daily pack</span>
          </button>
          <button type="button" data-pack="weekly" class="flow-pack-option">
            <span class="flow-pack-name">Weekly Plan</span>
            <span class="flow-pack-desc">Billed weekly</span>
          </button>
          <button type="button" data-pack="monthly" class="flow-pack-option">
            <span class="flow-pack-name">Monthly Plan</span>
            <span class="flow-pack-desc">Save up to 30% monthly</span>
          </button>
        </div>
      </div>
      
      <button type="button" data-action="CONFIRM" class="flow-btn">Confirm Subscription</button>
      <p class="flow-footnote">Charges will be billed to your mobile operator account. Cancel anytime.</p>
    </div>
  </div>
</div>
`

const confirmTemplate2Css = `
* { box-sizing: border-box; margin: 0; }
body { font-family: Inter, system-ui, sans-serif; background-color: transparent; color: #111827; }
.confirm-container { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 16px; }
.confirm-card { width: 100%; max-width: 400px; background: #ffffff; border: 3px solid #111827; border-radius: 0px; padding: 40px 32px; text-align: center; box-shadow: 8px 8px 0px #111827; }
.confirm-icon { width: 56px; height: 56px; margin: 0 auto 20px; background: #fef08a; border: 3px solid #111827; border-radius: 0px; display: flex; align-items: center; justify-content: center; font-size: 24px; box-shadow: 4px 4px 0px #111827; }
.confirm-title { font-size: 24px; font-weight: 900; color: #111827; margin-bottom: 12px; text-transform: uppercase; letter-spacing: -0.01em; }
.confirm-subtitle { font-size: 13.5px; color: #374151; margin-bottom: 24px; line-height: 1.6; font-weight: 500; }
.flow-info-card { background: #fef08a; border: 3px solid #111827; border-radius: 0px; padding: 14px; text-align: left; margin-bottom: 20px; box-shadow: 4px 4px 0px #111827; }
.flow-info-label { font-size: 11px; font-weight: 800; text-transform: uppercase; color: #111827; margin-bottom: 4px; letter-spacing: 0.08em; }
.flow-info-value { font-size: 16px; font-weight: 900; color: #111827; word-break: break-all; }
.flow-pack-picker { margin-bottom: 24px; text-align: left; }
.flow-pack-title { font-size: 11px; font-weight: 800; text-transform: uppercase; color: #111827; margin-bottom: 10px; letter-spacing: 0.05em; }
.flow-pack-list { display: flex; flex-direction: column; gap: 8px; }
.flow-pack-option { width: 100%; text-align: left; border: 3px solid #111827; border-radius: 0px; padding: 12px 14px; background: #fff; cursor: pointer; transition: all 0.1s; box-shadow: 3px 3px 0px #111827; }
.flow-pack-option:hover { background: #fef9c3; }
.flow-pack-option.flow-pack-selected { background: #fef08a !important; }
.flow-pack-name { display: block; font-size: 14px; font-weight: 800; color: #111827; text-transform: uppercase; }
.flow-pack-desc { display: block; font-size: 11px; color: #374151; margin-top: 1px; font-weight: 600; }
.flow-btn { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; line-height: 1.25; width: 100%; border: 3px solid #111827; cursor: pointer; padding: 16px 24px; border-radius: 0px; font-size: 15.5px; font-weight: 900; color: #111827; background: #fef08a; box-shadow: 4px 4px 0px #111827; transition: transform 0.1s; text-transform: uppercase; margin-bottom: 0; }
.flow-btn:active { transform: translate(2px, 2px); box-shadow: 2px 2px 0px #111827; }
.flow-footnote { font-size: 11px; color: #4b5563; margin-top: 16px; font-weight: 600; text-transform: uppercase; }
`

const confirmTemplate2Html = `
<div class="confirm-container">
  <div class="confirm-card">
    <div class="confirm-icon">&#x26A1;</div>
    <h1 class="confirm-title">Confirm Pack Plan</h1>
    <p class="confirm-subtitle">Select your subscription pack below to enable service delivery.</p>
    
    <div class="flow-info-card">
      <div class="flow-info-label">Active Account</div>
      <div class="flow-info-value">{{phone}}</div>
    </div>
    
    <div data-flow-pack-picker class="flow-pack-picker">
      <p class="flow-pack-title">Choose your pack</p>
      <div class="flow-pack-list">
        <button type="button" data-pack="daily" class="flow-pack-option flow-pack-selected">
          <span class="flow-pack-name">Daily Plan</span>
          <span class="flow-pack-desc">Standard daily pack</span>
        </button>
        <button type="button" data-pack="weekly" class="flow-pack-option">
          <span class="flow-pack-name">Weekly Plan</span>
          <span class="flow-pack-desc">Billed weekly</span>
        </button>
        <button type="button" data-pack="monthly" class="flow-pack-option">
          <span class="flow-pack-name">Monthly Plan</span>
          <span class="flow-pack-desc">Save up to 30% monthly</span>
        </button>
      </div>
    </div>
    
    <button type="button" data-action="CONFIRM" class="flow-btn">Confirm Subscription</button>
    <p class="flow-footnote">Charges billed to mobile operator account. Cancel anytime.</p>
  </div>
</div>
`

const confirmTemplate3Css = `
* { box-sizing: border-box; margin: 0; }
body { font-family: Inter, system-ui, sans-serif; background-color: transparent; color: #e4e4e7; }
.confirm-container { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 16px; }
.confirm-card { width: 100%; max-width: 400px; background: #18181b; border: 1px solid #d4af37; border-radius: 12px; padding: 40px 32px; text-align: center; box-shadow: 0 20px 40px rgba(0,0,0,0.5); }
.confirm-icon { width: 56px; height: 56px; margin: 0 auto 20px; border: 1px solid #d4af37; color: #d4af37; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 24px; background: rgba(212, 175, 55, 0.05); }
.confirm-title { font-size: 22px; font-weight: 700; color: #ffffff; margin-bottom: 12px; font-family: Georgia, serif; letter-spacing: 0.02em; }
.confirm-subtitle { font-size: 13.5px; color: #a1a1aa; margin-bottom: 24px; line-height: 1.6; }
.flow-info-card { background: rgba(212, 175, 55, 0.05); border: 1px solid #d4af37; border-radius: 8px; padding: 14px; text-align: left; margin-bottom: 20px; }
.flow-info-label { font-size: 10px; font-weight: 700; color: #d4af37; text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 4px; }
.flow-info-value { font-size: 16px; font-weight: 700; color: #ffffff; word-break: break-all; }
.flow-pack-picker { margin-bottom: 24px; text-align: left; }
.flow-pack-title { font-size: 10px; font-weight: 700; color: #d4af37; text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 10px; }
.flow-pack-list { display: flex; flex-direction: column; gap: 8px; }
.flow-pack-option { width: 100%; text-align: left; border: 1px solid #3f3f46; border-radius: 6px; padding: 12px 14px; background: #0f0f11; cursor: pointer; transition: all 0.15s; color: #e4e4e7; }
.flow-pack-option:hover { border-color: #d4af37; }
.flow-pack-option.flow-pack-selected { border-color: #d4af37 !important; background: rgba(212, 175, 55, 0.08) !important; }
.flow-pack-name { display: block; font-size: 14px; font-weight: 700; color: #ffffff; }
.flow-pack-desc { display: block; font-size: 11px; color: #71717a; margin-top: 1px; }
.flow-btn { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; line-height: 1.25; width: 100%; border: 1px solid #d4af37; cursor: pointer; padding: 16px 24px; border-radius: 6px; font-size: 15px; font-weight: 700; color: #0f0f11; background: #d4af37; transition: all 0.2s; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0; }
.flow-btn:hover { background: transparent; color: #d4af37; }
.flow-footnote { font-size: 11px; color: #71717a; margin-top: 16px; letter-spacing: 0.02em; }
`

const confirmTemplate3Html = `
<div class="confirm-container">
  <div class="confirm-card">
    <div class="confirm-icon">&#x269C;</div>
    <h1 class="confirm-title">Confirm Pack Plan</h1>
    <p class="confirm-subtitle">Select your subscription pack below to enable service delivery.</p>
    
    <div class="flow-info-card">
      <div class="flow-info-label">Active Account</div>
      <div class="flow-info-value">{{phone}}</div>
    </div>
    
    <div data-flow-pack-picker class="flow-pack-picker">
      <p class="flow-pack-title">Choose your pack</p>
      <div class="flow-pack-list">
        <button type="button" data-pack="daily" class="flow-pack-option flow-pack-selected">
          <span class="flow-pack-name">Daily Plan</span>
          <span class="flow-pack-desc">Standard daily pack</span>
        </button>
        <button type="button" data-pack="weekly" class="flow-pack-option">
          <span class="flow-pack-name">Weekly Plan</span>
          <span class="flow-pack-desc">Billed weekly</span>
        </button>
        <button type="button" data-pack="monthly" class="flow-pack-option">
          <span class="flow-pack-name">Monthly Plan</span>
          <span class="flow-pack-desc">Save up to 30% monthly</span>
        </button>
      </div>
    </div>
    
    <button type="button" data-action="CONFIRM" class="flow-btn">Confirm Subscription</button>
    <p class="flow-footnote">Charges billed to mobile operator account. Cancel anytime.</p>
  </div>
</div>
`
const wellnessConfirmCss = `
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
.bf-main-title { font-size: 30px; font-weight: 800; line-height: 1.2; color: #18113c; margin-bottom: 20px; letter-spacing: -0.02em; }
.bf-category-grid { display: flex; gap: 8px; justify-content: space-between; margin-bottom: 24px; }
.bf-cat-card { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; text-align: center; }
.bf-cat-icon { width: 52px; height: 52px; border-radius: 14px; background: #f3f0fc; color: #5b36d6; display: flex; align-items: center; justify-content: center; margin-bottom: 6px; }
.bf-cat-label { font-size: 11px; font-weight: 600; color: #281861; white-space: nowrap; }
.bf-plan-card { background: #f8f6fe; border: 1.5px solid #e7dffc; border-radius: 20px; padding: 22px 20px; margin-bottom: 24px; }
.bf-plan-badge { display: inline-block; background: #5b36d6; color: #ffffff; font-size: 11px; font-weight: 800; padding: 5px 12px; border-radius: 8px; letter-spacing: 0.05em; margin-bottom: 12px; }
.bf-plan-price-row { display: flex; align-items: baseline; gap: 6px; margin-bottom: 10px; }
.bf-plan-amount { font-size: 34px; font-weight: 900; color: #18113c; letter-spacing: -0.02em; }
.bf-plan-unit { font-size: 15px; font-weight: 500; color: #64748b; }
.bf-plan-desc { font-size: 14px; color: #453e66; line-height: 1.45; }
.bf-primary-btn { display: flex; align-items: center; justify-content: center; width: 100%; height: 52px; background: #5b36d6; color: #ffffff; border: none; border-radius: 16px; font-size: 16px; font-weight: 700; cursor: pointer; transition: background 0.15s, transform 0.1s; box-shadow: 0 4px 14px rgba(91, 54, 214, 0.25); text-decoration: none; }
.bf-primary-btn:hover { background: #4e2ac9; }
.bf-primary-btn:active { transform: scale(0.985); }
.bf-legal-note { font-size: 12px; color: #7c7793; line-height: 1.5; margin-top: 18px; text-align: left; }
.bf-error-slot { min-height: 18px; color: #dc2626; font-size: 12.5px; margin-top: 8px; text-align: center; font-weight: 600; }
.bf-status-slot { min-height: 18px; color: #16a34a; font-size: 12.5px; margin-top: 8px; text-align: center; font-weight: 600; }
`

const wellnessConfirmHtml = `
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
    <div class="bf-step-pill"></div>
    <div class="bf-step-pill"></div>
  </div>
  <h1 class="bf-main-title">Votre bien-être.<br />Chaque jour.</h1>
  <div class="bf-category-grid">
    <div class="bf-cat-card">
      <div class="bf-cat-icon">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M20.57 14.86L22 13.43L20.57 12L17 15.57L8.43 7L12 3.43L10.57 2L9.14 3.43L7.71 2L5.57 4.14L4.14 2.71L2.71 4.14L4.14 5.57L2 7.71L3.43 9.14L2 10.57L3.43 12L7 8.43L15.57 17L12 20.57L13.43 22L14.86 20.57L16.29 22L18.43 19.86L19.86 21.29L21.29 19.86L19.86 18.43L22 16.29L20.57 14.86Z"/></svg>
      </div>
      <span class="bf-cat-label">Exercice</span>
    </div>
    <div class="bf-cat-card">
      <div class="bf-cat-icon">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4" r="2"></circle><path d="M12 7v7l-4 3"></path><path d="M12 14l4 3"></path><path d="M7 11h10"></path></svg>
      </div>
      <span class="bf-cat-label">Yoga</span>
    </div>
    <div class="bf-cat-card">
      <div class="bf-cat-icon">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="6" r="2"></circle><path d="M6 18c0-3 3-5 6-5s6 2 6 5"></path><path d="M4 21c0-2 4-3 8-3s8 1 8 3"></path></svg>
      </div>
      <span class="bf-cat-label">Méditation</span>
    </div>
    <div class="bf-cat-card">
      <div class="bf-cat-icon">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="14" cy="5" r="2"></circle><path d="M14 8l-3 4-4-1"></path><path d="M11 12l2 4 4 4"></path><path d="M13 16l-4 5"></path></svg>
      </div>
      <span class="bf-cat-label">Zumba</span>
    </div>
    <div class="bf-cat-card">
      <div class="bf-cat-icon">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path><path d="M12 7v2"></path><path d="M11 8h2"></path></svg>
      </div>
      <span class="bf-cat-label">Expert IA</span>
    </div>
  </div>
  <div class="bf-plan-card">
    <div class="bf-plan-badge">FORFAIT JOUR</div>
    <div class="bf-plan-price-row">
      <span class="bf-plan-amount">50 FCFA</span>
      <span class="bf-plan-unit">/ jour</span>
    </div>
    <p class="bf-plan-desc">Accédez aux contenus et services bien-être de Wellness360.</p>
  </div>
  <button type="button" data-otp-action="send" class="bf-primary-btn">S'abonner</button>
  <div data-otp-slot="error" class="bf-error-slot"></div>
  <div data-otp-slot="status" class="bf-status-slot"></div>
  <p class="bf-legal-note">
    En appuyant sur « S'abonner », vous acceptez de vous abonner au Forfait Jour Wellness360 à 50 FCFA/jour. Les frais d'abonnement seront déduits de votre solde mobile.
  </p>
</div>
`

export const CONFIRM_STARTER_TEMPLATES = [
  {
    id: 'confirm-wellness',
    name: 'Wellness 360 (Orange BF)',
    description: 'Orange Burkina Faso Wellness 360 Plan Selection and Subscription screen.',
    thumb: 'pricing',
    previewImage: '',
    css: wellnessConfirmCss,
    html: wellnessConfirmHtml,
  },
  {
    id: 'confirm-classic',
    name: 'Classic Royal Blue',
    description: 'Clean white container card with pack option selectors and Indigo buttons.',
    thumb: 'pricing',
    previewImage: '',
    css: confirmTemplate1Css,
    html: confirmTemplate1Html,
  },
  {
    id: 'confirm-brutalist',
    name: 'Neo-Brutalist Yellow',
    description: 'High contrast yellow layout with thick black borders and bold uppercase typography.',
    thumb: 'card',
    previewImage: '',
    css: confirmTemplate2Css,
    html: confirmTemplate2Html,
  },
  {
    id: 'confirm-luxury',
    name: 'Elegant Charcoal Gold',
    description: 'Charcoal card layout with refined golden outline borders and clean serif typography.',
    thumb: 'card',
    previewImage: '',
    css: confirmTemplate3Css,
    html: confirmTemplate3Html,
  },
  {
    id: 'confirm-moov-sante-number',
    name: 'Moov Santé+ (Numéro Step 1)',
    description: 'Moov Burkina Faso Step 1: Mobile number entry screen before OTP verify.',
    thumb: 'contact',
    previewImage: '/templates/moov-sante/hero-number.jpg',
    css: moovSanteCss,
    html: moovNumberHtml,
  },
]
