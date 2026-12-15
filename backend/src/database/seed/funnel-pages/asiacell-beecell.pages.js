import { CampaignPageType } from '../../entities/campaign-page.entity.js';

const asiacellWellnessCss = `
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
  background-color: transparent;
  color: #1e1b4b;
  -webkit-font-smoothing: antialiased;
}
.wjo-container {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px 16px;
  background: radial-gradient(circle at 50% 25%, #4c4270 0%, #2f274c 55%, #1c1732 100%);
  direction: rtl;
}
.wjo-card {
  width: 100%;
  max-width: 390px;
  background: #ffffff;
  border-radius: 38px;
  padding: 32px 22px 24px;
  text-align: center;
  box-shadow: 0 25px 60px -12px rgba(0, 0, 0, 0.45);
}
.wjo-logo {
  display: block;
  margin: 0 auto 16px;
  width: 110px;
  height: auto;
}
.wjo-illustration {
  display: block;
  margin: 0 auto 18px;
  width: 250px;
  max-width: 100%;
  height: auto;
}
.wjo-title-wrap {
  margin-bottom: 20px;
}
.wjo-title {
  font-size: 16px;
  font-weight: 700;
  color: #2e264e;
  line-height: 1.45;
  margin-bottom: 10px;
}
.wjo-divider {
  position: relative;
  width: 140px;
  height: 8px;
  margin: 0 auto;
  background: radial-gradient(ellipse at 50% 50%, rgba(99, 102, 241, 0.35) 0%, transparent 70%);
  display: flex;
  align-items: center;
  justify-content: center;
}
.wjo-divider-dot {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: #6366f1;
  box-shadow: 0 0 10px rgba(99, 102, 241, 0.7);
}
.wjo-step-1,
.wjo-step-2 {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  box-sizing: border-box;
}
.wjo-phone-wrap {
  width: 100%;
  max-width: 320px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #ffffff;
  border: 1.5px solid #dce0ee;
  border-radius: 16px;
  height: 52px;
  margin: 0 auto 14px;
  padding: 0;
  overflow: hidden;
  box-sizing: border-box;
  transition: border-color 0.15s, box-shadow 0.15s;
  direction: ltr;
}
.wjo-phone-wrap:focus-within {
  border-color: #6366f1;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12);
}
.wjo-country-code {
  background: #f0f4ff;
  color: #4f46e5;
  font-weight: 700;
  font-size: 15px;
  padding: 0 14px;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  border-right: 1.5px solid #dce0ee;
  user-select: none;
  flex-shrink: 0;
  direction: ltr;
}
.wjo-phone-input {
  width: 100%;
  height: 100%;
  border: none;
  outline: none;
  padding: 0 14px;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #1e1b4b;
  background: transparent;
  text-align: center;
  direction: ltr;
  font-family: inherit;
  box-sizing: border-box;
}
.wjo-phone-input::placeholder {
  color: #94a3b8;
  font-weight: 600;
  font-size: 15px;
  letter-spacing: 0.06em;
  text-align: center;
  direction: ltr;
}
.wjo-pin-pill {
  display: inline-block;
  padding: 7px 22px;
  background: #ffffff;
  border: 1.5px solid #dce0ee;
  border-radius: 12px;
  font-size: 14.5px;
  font-weight: 700;
  color: #374151;
  margin: 0 auto 18px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.03);
  align-self: center;
}
.wjo-otp-wrap {
  margin-bottom: 14px;
  display: flex;
  justify-content: center;
  width: 100%;
}
.wjo-otp-input {
  width: 100%;
  max-width: 280px;
  height: 54px;
  background: #ffffff;
  border: 2px solid #6366f1;
  border-radius: 16px;
  text-align: center;
  font-size: 22px;
  font-weight: 800;
  letter-spacing: 0.35em;
  color: #1e1b4b;
  outline: none;
  font-family: inherit;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12);
  box-sizing: border-box;
  direction: ltr;
}
.wjo-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 52px;
  background: linear-gradient(135deg, #6366f1 0%, #6d28d9 100%);
  color: #ffffff;
  border: none;
  border-radius: 18px;
  font-size: 17.5px;
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 8px 22px rgba(109, 40, 217, 0.35);
  transition: transform 0.15s, box-shadow 0.15s;
  margin-bottom: 16px;
  font-family: inherit;
  box-sizing: border-box;
  align-self: stretch;
}
.wjo-btn:hover {
  box-shadow: 0 10px 26px rgba(109, 40, 217, 0.45);
  transform: translateY(-1px);
}
.wjo-btn:active {
  transform: scale(0.985);
}
.wjo-resend-row {
  margin: -2px 0 12px;
  text-align: center;
}
.wjo-resend-btn {
  background: none;
  border: none;
  padding: 0;
  color: #6366f1;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  text-decoration: underline;
  font-family: inherit;
}
.wjo-error {
  min-height: 18px;
  color: #ef4444;
  font-size: 12.5px;
  font-weight: 600;
  margin-bottom: 8px;
  text-align: center;
}
.wjo-status {
  min-height: 18px;
  color: #10b981;
  font-size: 12.5px;
  font-weight: 600;
  margin-bottom: 8px;
  text-align: center;
}
.wjo-disclaimer {
  font-size: 11px;
  line-height: 1.65;
  color: #64748b;
  text-align: center;
  margin: 0 0 16px;
  padding-top: 2px;
  font-weight: 400;
  direction: rtl;
}
.wjo-beecell-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  padding-top: 4px;
  direction: ltr;
}
.wjo-status-badge {
  width: 68px;
  height: 68px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 4px auto 18px;
}
.wjo-status-badge--success {
  background: #dcfce7;
  color: #16a34a;
}
.wjo-status-badge--blocked {
  background: #fee2e2;
  color: #dc2626;
}
.wjo-status-badge--error {
  background: #fef3c7;
  color: #d97706;
}
.wjo-spinner {
  width: 52px;
  height: 52px;
  border: 4px solid #e0e7ff;
  border-top-color: #6366f1;
  border-radius: 50%;
  margin: 8px auto 18px;
  animation: wjo-spin 0.9s linear infinite;
}
@keyframes wjo-spin {
  to { transform: rotate(360deg); }
}
.wjo-status-subtitle {
  font-size: 14px;
  color: #475569;
  line-height: 1.65;
  margin: 0 auto 18px;
  max-width: 310px;
}
`;

const beecellFooterSvg = `
<div class="wjo-beecell-footer">
  <svg width="136" height="36" viewBox="0 0 136 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Beecell Digital Media">
    <polygon points="18,2 25,6 25,14 18,18 11,14 11,6" fill="#d9e021" />
    <polygon points="10,15 17,19 17,27 10,31 3,27 3,19" fill="#1b75bc" />
    <polygon points="22,19 29,23 29,31 22,35 15,31 15,23" fill="#29abe2" opacity="0.9" />
    <text x="36" y="21" font-family="Inter, system-ui, sans-serif" font-size="16" font-weight="800" fill="#1f2937">Beecell</text>
    <text x="62" y="30" font-family="Inter, system-ui, sans-serif" font-size="6.5" font-weight="500" fill="#6b7280">Digital Media</text>
  </svg>
</div>
`;

const asiacellDisclaimerHtml = `
<p class="wjo-disclaimer">
  اهلا بك في خدمة wellness360 لمشتركي آسياسيل : عند الاشتراك سوف يحصل المشتركين الجدد على اول 3 ايام مجانا وبعد انتهاء المدة المجانية سوف يتم استقطاع 300 د.ع يوميا, لإلغاء الاشتراك ارسل 0 مجاناً إلى 2362
</p>
`;

export const asiacellBeecellPages = {
  // Step 1 (HOME) - Mobile number entry (Asiacell Iraq +964)
  [CampaignPageType.HOME]: {
    css: asiacellWellnessCss,
    html: `
<div class="wjo-container">
  <div class="wjo-card">
    <img src="/templates/wellness-jo/logo.png" alt="Wellness 360" class="wjo-logo" />
    <img src="/templates/wellness-jo/illustration.png" alt="Fitness Illustration" class="wjo-illustration" />

    <div data-otp-step="1" class="wjo-step-1">
      <div class="wjo-title-wrap">
        <h2 class="wjo-title">أدخل رقم هاتفك لبدء رحلتك في عالم اللياقة البدنية</h2>
        <div class="wjo-divider"><span class="wjo-divider-dot"></span></div>
      </div>

      <div class="wjo-phone-wrap">
        <span class="wjo-country-code" data-country-code="+964">+964</span>
        <input
          class="wjo-phone-input"
          data-otp-field="phone"
          data-country-code="+964"
          data-input-restriction="numbers"
          type="tel"
          inputmode="numeric"
          maxlength="13"
          placeholder="77x xxx xxxx"
          dir="ltr"
        />
      </div>

      <div data-otp-slot="error" class="wjo-error"></div>
      <div data-otp-slot="status" class="wjo-status"></div>

      <button type="button" data-otp-action="send" class="wjo-btn">اشترك</button>
    </div>

    ${asiacellDisclaimerHtml}
    ${beecellFooterSvg}
  </div>
</div>
`,
  },

  // Step 2 (OTP) - Shared 2-step (Mobile Number + PIN verification) for MSISDN/OTP-first & Show-HOME-first
  [CampaignPageType.OTP]: {
    css: asiacellWellnessCss,
    html: `
<div class="wjo-container">
  <div class="wjo-card">
    <img src="/templates/wellness-jo/logo.png" alt="Wellness 360" class="wjo-logo" />
    <img src="/templates/wellness-jo/illustration.png" alt="Fitness Illustration" class="wjo-illustration" />

    <div data-otp-step="1" class="wjo-step-1">
      <div class="wjo-title-wrap">
        <h2 class="wjo-title">أدخل رقم هاتفك لبدء رحلتك في عالم اللياقة البدنية</h2>
        <div class="wjo-divider"><span class="wjo-divider-dot"></span></div>
      </div>

      <div class="wjo-phone-wrap">
        <span class="wjo-country-code" data-country-code="+964">+964</span>
        <input
          class="wjo-phone-input"
          data-otp-field="phone"
          data-country-code="+964"
          data-input-restriction="numbers"
          type="tel"
          inputmode="numeric"
          maxlength="13"
          placeholder="77x xxx xxxx"
          dir="ltr"
        />
      </div>

      <div data-otp-slot="error" class="wjo-error"></div>
      <div data-otp-slot="status" class="wjo-status"></div>

      <button type="button" data-otp-action="send" class="wjo-btn">اشترك</button>
    </div>

    <div data-otp-step="2" class="wjo-step-2">
      <div class="wjo-title-wrap">
        <h2 class="wjo-title">أدخل رمز التحقق لتأكيد اشتراكك</h2>
        <div class="wjo-divider"><span class="wjo-divider-dot"></span></div>
      </div>

      <div class="wjo-pin-pill">أدخل الرقم السري</div>

      <div class="wjo-otp-wrap">
        <input
          class="wjo-otp-input"
          data-otp-field="otp"
          data-input-restriction="numbers"
          type="text"
          inputmode="numeric"
          maxlength="12"
          placeholder="• • • •"
          autocomplete="one-time-code"
        />
      </div>

      <div class="wjo-resend-row">
        <button type="button" data-otp-action="send" class="wjo-resend-btn">إعادة إرسال الرمز</button>
      </div>

      <div data-otp-slot="error" class="wjo-error"></div>
      <div data-otp-slot="status" class="wjo-status"></div>

      <button type="button" data-otp-action="verify" class="wjo-btn">تأكيد</button>
    </div>

    ${asiacellDisclaimerHtml}
    ${beecellFooterSvg}
  </div>
</div>
`,
  },

  // Step 3 (INPROGRESS) - Confirming active subscription via /info
  [CampaignPageType.INPROGRESS]: {
    css: asiacellWellnessCss,
    html: `
<div class="wjo-container">
  <div class="wjo-card">
    <img src="/templates/wellness-jo/logo.png" alt="Wellness 360" class="wjo-logo" />
    <img src="/templates/wellness-jo/illustration.png" alt="Fitness Illustration" class="wjo-illustration" />
    <div class="wjo-spinner"></div>
    <div class="wjo-title-wrap">
      <h2 class="wjo-title">جاري تأكيد الاشتراك...</h2>
      <div class="wjo-divider"><span class="wjo-divider-dot"></span></div>
    </div>
    <p class="wjo-status-subtitle">يرجى الانتظار بينما نقوم بتأكيد تفعيل اشتراكك في خدمة Wellness360 لمشتركي آسياسيل.</p>
    ${asiacellDisclaimerHtml}
    ${beecellFooterSvg}
  </div>
</div>
`,
  },

  // Step 4 (THANKYOU) - Active confirmation
  [CampaignPageType.THANKYOU]: {
    css: asiacellWellnessCss,
    html: `
<div class="wjo-container">
  <div class="wjo-card">
    <img src="/templates/wellness-jo/logo.png" alt="Wellness 360" class="wjo-logo" />
    <div class="wjo-status-badge wjo-status-badge--success">
      <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
    </div>
    <div class="wjo-title-wrap">
      <h2 class="wjo-title">تم تفعيل اشتراكك بنجاح!</h2>
      <div class="wjo-divider"><span class="wjo-divider-dot"></span></div>
    </div>
    <p class="wjo-status-subtitle">أهلاً بك في خدمة Wellness360 لمشتركي آسياسيل العراق. اشتراكك اليومي مفعل الآن.</p>
    ${asiacellDisclaimerHtml}
    ${beecellFooterSvg}
  </div>
</div>
`,
  },

  // Blocked page
  [CampaignPageType.BLOCKED]: {
    css: asiacellWellnessCss,
    html: `
<div class="wjo-container">
  <div class="wjo-card">
    <img src="/templates/wellness-jo/logo.png" alt="Wellness 360" class="wjo-logo" />
    <div class="wjo-status-badge wjo-status-badge--blocked">
      <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line></svg>
    </div>
    <div class="wjo-title-wrap">
      <h2 class="wjo-title">عذراً، الخدمة غير متاحة</h2>
      <div class="wjo-divider"><span class="wjo-divider-dot"></span></div>
    </div>
    <p class="wjo-status-subtitle">هذه الخدمة متاحة فقط لمشتركي آسياسيل العراق (+964) أو أن رقمك غير مؤهل للاشتراك حالياً.</p>
    ${asiacellDisclaimerHtml}
    ${beecellFooterSvg}
  </div>
</div>
`,
  },

  // Error page
  [CampaignPageType.ERROR]: {
    css: asiacellWellnessCss,
    html: `
<div class="wjo-container">
  <div class="wjo-card">
    <img src="/templates/wellness-jo/logo.png" alt="Wellness 360" class="wjo-logo" />
    <div class="wjo-status-badge wjo-status-badge--error">
      <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
    </div>
    <div class="wjo-title-wrap">
      <h2 class="wjo-title">حدث خطأ غير متوقع</h2>
      <div class="wjo-divider"><span class="wjo-divider-dot"></span></div>
    </div>
    <p class="wjo-status-subtitle">تعذر إتمام طلبك في الوقت الحالي. يرجى المحاولة مرة أخرى لاحقاً.</p>
    ${asiacellDisclaimerHtml}
    ${beecellFooterSvg}
  </div>
</div>
`,
  },
};
