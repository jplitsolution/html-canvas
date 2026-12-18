export const wellnessJoOtpHtml = `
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
        <span class="wjo-country-code" data-country-code="+962">+962</span>
        <input
          class="wjo-phone-input"
          data-otp-field="phone"
          data-country-code="+962"
          data-input-restriction="numbers"
          data-min-length="7"
          data-max-length="10"
          minlength="7"
          maxlength="10"
          type="tel"
          inputmode="numeric"
          placeholder="أدخل رقم الهاتف المحمول (من 7 إلى 9 أرقام)"
          dir="ltr"
        />
      </div>

      <div data-otp-slot="error" class="wjo-error"></div>
      <div data-otp-slot="status" class="wjo-status"></div>

      <button type="button" data-otp-action="send" class="wjo-btn" style="width: 100%; min-height: 52px;">اشترك</button>
    </div>

    <div data-otp-step="2" class="wjo-step-2">
      <div class="wjo-pin-pill">أدخل الرقم السري</div>

      <div class="wjo-otp-wrap">
        <input
          class="wjo-otp-input"
          data-otp-field="otp"
          data-input-restriction="numbers"
          data-min-length="4"
          data-max-length="5"
          minlength="4"
          maxlength="5"
          type="text"
          inputmode="numeric"
          placeholder="• • • • •"
          autocomplete="one-time-code"
        />
      </div>

      <div class="wjo-resend-row">
        <button type="button" data-otp-action="send" class="wjo-resend-btn">إعادة إرسال الرمز</button>
      </div>

      <div data-otp-slot="error" class="wjo-error"></div>
      <div data-otp-slot="status" class="wjo-status"></div>

      <button type="button" data-otp-action="verify" class="wjo-btn" style="width: 100%; min-height: 52px;">تأكيد</button>
    </div>

    <p class="wjo-disclaimer">
      مرحبًا بك في منصة Wellness360 هي منصة رقمية للصحة والعافية مدعومة بالذكاء الاصطناعي، وتوفر خدمات اللياقة البدنية، واليوغا، والتأمل، والزومبا، ومحتوى مخصصًا للعافية، بالإضافة إلى مدرب لياقة بدنية يعمل بالذكاء الاصطناعي. سعر الخدمة 0.25 دينار أردني / يومياً ويتم تجديد الاشتراك تلقائيًا. لإلغاء الاشتراك في أي وقت عن طريق الرسائل القصيرة بإرسال u25 إلى 98860 لمشتركي أورانج من خلال الاشتراك في الخدمة، فإنك تقبل جميع الشروط والأحكام وتوافق على مشاركة معلوماتك مع مزود الخدمة. للاستفادة من هذه الخدمة، يجب أن يكون عمرك أكثر من 18 عامًا أو أنك حصلت على إذن من والديك أو الشخص المفوض بدفع فاتورتك.
    </p>
  </div>
</div>
`

export const asiacellBeecellFooterHtml = `
<div class="wjo-beecell-footer">
  <svg width="136" height="36" viewBox="0 0 136 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Beecell Digital Media">
    <polygon points="18,2 25,6 25,14 18,18 11,14 11,6" fill="#d9e021" />
    <polygon points="10,15 17,19 17,27 10,31 3,27 3,19" fill="#1b75bc" />
    <polygon points="22,19 29,23 29,31 22,35 15,31 15,23" fill="#29abe2" opacity="0.9" />
    <text x="36" y="21" font-family="Inter, system-ui, sans-serif" font-size="16" font-weight="800" fill="#1f2937">Beecell</text>
    <text x="62" y="30" font-family="Inter, system-ui, sans-serif" font-size="6.5" font-weight="500" fill="#6b7280">Digital Media</text>
  </svg>
</div>
`

export const asiacellDisclaimerText = `اهلا بك في خدمة wellness360 لمشتركي آسياسيل : عند الاشتراك سوف يحصل المشتركين الجدد على اول 3 ايام مجانا وبعد انتهاء المدة المجانية سوف يتم استقطاع 300 د.ع يوميا, لإلغاء الاشتراك ارسل 0 مجاناً إلى 2362`

export const wellnessAsiacellOtpHtml = `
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

      <button type="button" data-otp-action="send" class="wjo-btn" style="width: 100%; min-height: 52px;">اشترك</button>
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

      <button type="button" data-otp-action="verify" class="wjo-btn" style="width: 100%; min-height: 52px;">تأكيد</button>
    </div>

    <p class="wjo-disclaimer">${asiacellDisclaimerText}</p>
    ${asiacellBeecellFooterHtml}
  </div>
</div>
`

export const wellnessAsiacellInprogressHtml = `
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
    <p class="wjo-disclaimer">${asiacellDisclaimerText}</p>
    ${asiacellBeecellFooterHtml}
  </div>
</div>
`

export const wellnessAsiacellThankyouHtml = `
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
    <p class="wjo-disclaimer">${asiacellDisclaimerText}</p>
    ${asiacellBeecellFooterHtml}
  </div>
</div>
`

export const wellnessAsiacellBlockedHtml = `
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
    <p class="wjo-disclaimer">${asiacellDisclaimerText}</p>
    ${asiacellBeecellFooterHtml}
  </div>
</div>
`

export const wellnessAsiacellErrorHtml = `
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
    <p class="wjo-disclaimer">${asiacellDisclaimerText}</p>
    ${asiacellBeecellFooterHtml}
  </div>
</div>
`

export const wellnessJoNumberHtml = `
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
        <span class="wjo-country-code" data-country-code="+962">+962</span>
        <input
          class="wjo-phone-input"
          data-otp-field="phone"
          data-country-code="+962"
          data-input-restriction="numbers"
          data-min-length="7"
          data-max-length="10"
          minlength="7"
          maxlength="10"
          type="tel"
          inputmode="numeric"
          placeholder="أدخل رقم الهاتف المحمول (من 7 إلى 9 أرقام)"
          dir="ltr"
        />
      </div>

      <div data-otp-slot="error" class="wjo-error"></div>
      <div data-otp-slot="status" class="wjo-status"></div>

      <button type="button" data-otp-action="send" class="wjo-btn" style="width: 100%; min-height: 52px;">اشترك</button>
    </div>

    <p class="wjo-disclaimer">
      مرحبًا بك في منصة Wellness360 هي منصة رقمية للصحة والعافية مدعومة بالذكاء الاصطناعي، وتوفر خدمات اللياقة البدنية، واليوغا، والتأمل، والزومبا، ومحتوى مخصصًا للعافية، بالإضافة إلى مدرب لياقة بدنية يعمل بالذكاء الاصطناعي. سعر الخدمة 0.25 دينار أردني / يومياً ويتم تجديد الاشتراك تلقائيًا. لإلغاء الاشتراك في أي وقت عن طريق الرسائل القصيرة بإرسال u25 إلى 98860 لمشتركي أورانج من خلال الاشتراك في الخدمة، فإنك تقبل جميع الشروط والأحكام وتوافق على مشاركة معلوماتك مع مزود الخدمة. للاستفادة من هذه الخدمة، يجب أن يكون عمرك أكثر من 18 عامًا أو أنك حصلت على إذن من والديك أو الشخص المفوض بدفع فاتورتك.
    </p>
  </div>
</div>
`

export const wellnessJoVerifyHtml = `
<div class="wjo-container">
  <div class="wjo-card">
    <img src="/templates/wellness-jo/logo.png" alt="Wellness 360" class="wjo-logo" />
    <img src="/templates/wellness-jo/illustration.png" alt="Fitness Illustration" class="wjo-illustration" />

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
          data-min-length="4"
          data-max-length="5"
          minlength="4"
          maxlength="5"
          type="text"
          inputmode="numeric"
          placeholder="• • • • •"
          autocomplete="one-time-code"
        />
      </div>

      <div class="wjo-resend-row">
        <button type="button" data-otp-action="send" class="wjo-resend-btn">إعادة إرسال الرمز</button>
      </div>

      <div data-otp-slot="error" class="wjo-error"></div>
      <div data-otp-slot="status" class="wjo-status"></div>

      <button type="button" data-otp-action="verify" class="wjo-btn" style="width: 100%; min-height: 52px;">تأكيد</button>
    </div>

    <p class="wjo-disclaimer">
      مرحبًا بك في منصة Wellness360 هي منصة رقمية للصحة والعافية مدعومة بالذكاء الاصطناعي، وتوفر خدمات اللياقة البدنية، واليوغا، والتأمل، والزومبا، ومحتوى مخصصًا للعافية، بالإضافة إلى مدرب لياقة بدنية يعمل بالذكاء الاصطناعي. سعر الخدمة 0.25 دينار أردني / يومياً ويتم تجديد الاشتراك تلقائيًا. لإلغاء الاشتراك في أي وقت عن طريق الرسائل القصيرة بإرسال u25 إلى 98860 لمشتركي أورانج من خلال الاشتراك في الخدمة، فإنك تقبل جميع الشروط والأحكام وتوافق على مشاركة معلوماتك مع مزود الخدمة. للاستفادة من هذه الخدمة، يجب أن يكون عمرك أكثر من 18 عامًا أو أنك حصلت على إذن من والديك أو الشخص المفوض بدفع فاتورتك.
    </p>
  </div>
</div>
`

export const wellnessAsiacellNumberHtml = `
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

      <button type="button" data-otp-action="send" class="wjo-btn" style="width: 100%; min-height: 52px;">اشترك</button>
    </div>

    <p class="wjo-disclaimer">${asiacellDisclaimerText}</p>
    ${asiacellBeecellFooterHtml}
  </div>
</div>
`

export const wellnessAsiacellVerifyHtml = `
<div class="wjo-container">
  <div class="wjo-card">
    <img src="/templates/wellness-jo/logo.png" alt="Wellness 360" class="wjo-logo" />
    <img src="/templates/wellness-jo/illustration.png" alt="Fitness Illustration" class="wjo-illustration" />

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

      <button type="button" data-otp-action="verify" class="wjo-btn" style="width: 100%; min-height: 52px;">تأكيد</button>
    </div>

    <p class="wjo-disclaimer">${asiacellDisclaimerText}</p>
    ${asiacellBeecellFooterHtml}
  </div>
</div>
`
