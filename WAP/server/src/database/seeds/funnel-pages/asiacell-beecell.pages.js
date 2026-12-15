import { CampaignPageType } from '../../entities/campaign-page.entity.js';

export const asiacellBeecellPages = {
  // Step 1 (HOME) - Mobile number entry (Asiacell Iraq +964)
  [CampaignPageType.HOME]: {
    css: `
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: Inter, system-ui, -apple-system, sans-serif; background-color: #ffffff; color: #111827; -webkit-font-smoothing: antialiased; }
.iq-container { width: 100%; max-width: 440px; margin: 0 auto; min-height: 100vh; padding: 24px 20px 40px; background: #ffffff; display: flex; flex-direction: column; }
.iq-brand-bar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; }
.iq-badge { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; color: #4b5563; }
.iq-logo { background: #dc2626; color: #ffffff; font-weight: 800; font-size: 11px; padding: 3px 8px; border-radius: 6px; letter-spacing: 0.03em; }
.iq-service-title { font-size: 15px; font-weight: 800; color: #1f2937; letter-spacing: 0.04em; margin-bottom: 12px; }
.iq-stepper { display: flex; gap: 8px; margin-bottom: 28px; }
.iq-step { height: 5px; flex: 1; border-radius: 99px; background: #fee2e2; }
.iq-step.active { background: #dc2626; }
.iq-title { font-size: 28px; font-weight: 800; line-height: 1.2; color: #111827; margin-bottom: 10px; }
.iq-subtitle { font-size: 14.5px; color: #4b5563; line-height: 1.5; margin-bottom: 24px; }
.iq-plan-box { background: #fef2f2; border: 1.5px solid #fecaca; border-radius: 14px; padding: 14px 16px; margin-bottom: 22px; }
.iq-plan-price { font-size: 20px; font-weight: 800; color: #991b1b; }
.iq-plan-meta { font-size: 12.5px; color: #7f1d1d; margin-top: 4px; }
.iq-field-group { margin-bottom: 20px; text-align: left; }
.iq-label { display: block; font-size: 11.5px; font-weight: 800; color: #4b5563; letter-spacing: 0.06em; margin-bottom: 8px; }
.iq-phone-wrap { display: flex; align-items: center; border: 1.5px solid #e5e7eb; border-radius: 14px; background: #f9fafb; padding: 4px 14px; height: 54px; }
.iq-phone-wrap:focus-within { border-color: #dc2626; background: #ffffff; box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.12); }
.iq-prefix { font-size: 16px; font-weight: 800; color: #111827; padding-right: 10px; }
.iq-divider { width: 1.5px; height: 22px; background: #d1d5db; margin-right: 12px; }
.iq-input { flex: 1; border: none; background: transparent; font-size: 16px; font-weight: 600; color: #111827; outline: none; }
.iq-btn { display: flex; align-items: center; justify-content: center; width: 100%; height: 52px; background: #dc2626; color: #ffffff; border: none; border-radius: 14px; font-size: 16px; font-weight: 700; cursor: pointer; }
.iq-btn:hover { background: #b91c1c; }
.iq-error { min-height: 18px; color: #dc2626; font-size: 12.5px; margin-top: 10px; text-align: center; font-weight: 600; }
.iq-legal { font-size: 12px; color: #6b7280; line-height: 1.5; margin-top: 16px; }
`,
    html: `
<div class="iq-container">
  <div class="iq-brand-bar">
    <div class="iq-badge">
      <span class="iq-logo">ASIACELL</span>
      <span>Iraq • <strong>Wellness360</strong></span>
    </div>
  </div>
  <div class="iq-service-title">WELLNESS360</div>
  <div class="iq-stepper">
    <div class="iq-step active"></div>
    <div class="iq-step"></div>
    <div class="iq-step"></div>
  </div>
  <h1 class="iq-title">Subscribe to Wellness360</h1>
  <p class="iq-subtitle">Daily health, fitness, and wellness content on your Asiacell mobile.</p>
  <div class="iq-plan-box">
    <div class="iq-plan-price">300 IQD / Daily</div>
    <div class="iq-plan-meta">Shortcode 2362 • Send 0 to 2362 to unsubscribe anytime</div>
  </div>
  <div class="iq-field-group">
    <label class="iq-label">ENTER YOUR ASIACELL NUMBER</label>
    <div class="iq-phone-wrap">
      <div class="iq-prefix">+964</div>
      <div class="iq-divider"></div>
      <input class="iq-input" data-otp-field="phone" inputmode="numeric" maxlength="13" placeholder="770 000 0000" />
    </div>
  </div>
  <button type="button" data-otp-action="send" class="iq-btn">Send Verification PIN</button>
  <div data-otp-slot="error" class="iq-error"></div>
  <p class="iq-legal">By continuing, you agree to subscribe to Wellness360 at 300 IQD/day deducted from your Asiacell balance.</p>
</div>
`,
  },

  // Step 2 (OTP) - PIN verification
  [CampaignPageType.OTP]: {
    css: `
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: Inter, system-ui, -apple-system, sans-serif; background-color: #ffffff; color: #111827; -webkit-font-smoothing: antialiased; }
.iq-container { width: 100%; max-width: 440px; margin: 0 auto; min-height: 100vh; padding: 24px 20px 40px; background: #ffffff; display: flex; flex-direction: column; }
.iq-brand-bar { display: flex; align-items: center; margin-bottom: 24px; }
.iq-badge { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; color: #4b5563; }
.iq-logo { background: #dc2626; color: #ffffff; font-weight: 800; font-size: 11px; padding: 3px 8px; border-radius: 6px; }
.iq-service-title { font-size: 15px; font-weight: 800; color: #1f2937; letter-spacing: 0.04em; margin-bottom: 12px; }
.iq-stepper { display: flex; gap: 8px; margin-bottom: 28px; }
.iq-step { height: 5px; flex: 1; border-radius: 99px; background: #fee2e2; }
.iq-step.active { background: #dc2626; }
.iq-title { font-size: 26px; font-weight: 800; line-height: 1.2; color: #111827; margin-bottom: 10px; }
.iq-subtitle { font-size: 14.5px; color: #4b5563; line-height: 1.5; margin-bottom: 24px; }
.iq-otp-wrap { display: flex; justify-content: center; margin-bottom: 16px; }
.iq-otp-input { width: 100%; max-width: 280px; height: 56px; border: 1.5px solid #e5e7eb; border-radius: 14px; background: #f9fafb; text-align: center; font-size: 24px; font-weight: 800; letter-spacing: 0.3em; color: #111827; outline: none; }
.iq-otp-input:focus { border-color: #dc2626; background: #ffffff; box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.12); }
.iq-btn { display: flex; align-items: center; justify-content: center; width: 100%; height: 52px; background: #dc2626; color: #ffffff; border: none; border-radius: 14px; font-size: 16px; font-weight: 700; cursor: pointer; margin-top: 8px; }
.iq-btn:hover { background: #b91c1c; }
.iq-error { min-height: 18px; color: #dc2626; font-size: 12.5px; margin-bottom: 8px; text-align: center; font-weight: 600; }
.iq-status { min-height: 18px; color: #16a34a; font-size: 12.5px; margin-bottom: 8px; text-align: center; font-weight: 600; }
`,
    html: `
<div class="iq-container">
  <div class="iq-brand-bar">
    <div class="iq-badge">
      <span class="iq-logo">ASIACELL</span>
      <span>Iraq • <strong>Wellness360</strong></span>
    </div>
  </div>
  <div class="iq-service-title">WELLNESS360</div>
  <div class="iq-stepper">
    <div class="iq-step active"></div>
    <div class="iq-step active"></div>
    <div class="iq-step"></div>
  </div>
  <h1 class="iq-title">Enter Verification PIN</h1>
  <p class="iq-subtitle">We sent a verification PIN to your Asiacell number via SMS.</p>
  <div class="iq-otp-wrap">
    <input class="iq-otp-input" data-otp-field="otp" inputmode="numeric" maxlength="12" placeholder="• • • •" />
  </div>
  <div data-otp-slot="error" class="iq-error"></div>
  <div data-otp-slot="status" class="iq-status"></div>
  <button type="button" data-otp-action="verify" class="iq-btn">Verify PIN & Subscribe</button>
</div>
`,
  },

  // Step 3 (INPROGRESS) - Confirming active subscription via /info
  [CampaignPageType.INPROGRESS]: {
    css: `
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: Inter, system-ui, -apple-system, sans-serif; background-color: #ffffff; color: #111827; }
.iq-container { width: 100%; max-width: 440px; margin: 0 auto; min-height: 100vh; padding: 48px 20px; display: flex; flex-direction: column; align-items: center; text-align: center; justify-content: center; }
.iq-spinner { width: 48px; height: 48px; border: 4px solid #fee2e2; border-top-color: #dc2626; border-radius: 50%; margin-bottom: 20px; }
.iq-title { font-size: 22px; font-weight: 800; margin-bottom: 10px; }
.iq-subtitle { font-size: 14.5px; color: #4b5563; line-height: 1.5; max-width: 300px; }
`,
    html: `
<div class="iq-container">
  <div class="iq-spinner"></div>
  <h1 class="iq-title">Confirming Subscription...</h1>
  <p class="iq-subtitle">Please wait while we confirm your Asiacell Wellness360 activation.</p>
</div>
`,
  },

  // Step 4 (THANKYOU) - Active confirmation
  [CampaignPageType.THANKYOU]: {
    css: `
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: Inter, system-ui, -apple-system, sans-serif; background-color: #ffffff; color: #111827; }
.iq-container { width: 100%; max-width: 440px; margin: 0 auto; min-height: 100vh; padding: 48px 20px; display: flex; flex-direction: column; align-items: center; text-align: center; justify-content: center; }
.iq-badge { width: 72px; height: 72px; border-radius: 50%; background: #dcfce7; display: flex; align-items: center; justify-content: center; margin-bottom: 20px; }
.iq-title { font-size: 26px; font-weight: 800; margin-bottom: 10px; }
.iq-subtitle { font-size: 15px; color: #4b5563; line-height: 1.6; max-width: 320px; }
`,
    html: `
<div class="iq-container">
  <div class="iq-badge">
    <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="#16a34a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
  </div>
  <h1 class="iq-title">Subscription Active!</h1>
  <p class="iq-subtitle">Welcome to Wellness360 on Asiacell Iraq. Your daily subscription is now active.</p>
</div>
`,
  },
};
