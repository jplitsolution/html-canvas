const PHONE_SELECTOR = '[data-otp-field="phone"], input[type="tel"]';
const OTP_SELECTOR = '[data-otp-field="otp"]';

function parseDoc(html) {
  if (typeof DOMParser === 'undefined' || !html) return null;
  return new DOMParser().parseFromString(html, 'text/html');
}

function extractStep(doc, stepNumber) {
  if (!doc?.body) return '';
  const existing = doc.body.querySelector(`[data-otp-step="${stepNumber}"]`);
  if (existing) {
    const clone = existing.cloneNode(true);
    if (clone.style?.display === 'none') clone.style.removeProperty('display');
    return clone.outerHTML;
  }
  const inner = doc.body.innerHTML.trim();
  return inner ? `<div data-otp-step="${stepNumber}">${inner}</div>` : '';
}

export function mergeOtpStepsIfNeeded({
  step,
  currentHtml,
  currentCss = '',
  previousHtml = '',
  previousCss = '',
}) {
  const s = String(step || '').toLowerCase();
  if (s !== 'number' && s !== 'otp') {
    return { html: currentHtml, css: currentCss, merged: false };
  }

  const curDoc = parseDoc(currentHtml);
  const prevDoc = parseDoc(previousHtml);
  if (!curDoc?.body || !prevDoc?.body) {
    return { html: currentHtml, css: currentCss, merged: false };
  }

  const curHasPhone = Boolean(curDoc.body.querySelector(PHONE_SELECTOR));
  const curHasOtp = Boolean(curDoc.body.querySelector(OTP_SELECTOR));
  const prevHasPhone = Boolean(prevDoc.body.querySelector(PHONE_SELECTOR));
  const prevHasOtp = Boolean(prevDoc.body.querySelector(OTP_SELECTOR));

  if (s === 'number' && curHasPhone && !curHasOtp && prevHasOtp) {
    const s1 = extractStep(curDoc, 1);
    const s2 = extractStep(prevDoc, 2);
    if (s1 && s2) {
      return {
        html: `<div class="otp-steps-shell">${s1}${s2}</div>`,
        css: currentCss || previousCss,
        merged: true,
      };
    }
  }

  if (s === 'otp' && curHasOtp && !curHasPhone && prevHasPhone) {
    const s1 = extractStep(prevDoc, 1);
    const s2 = extractStep(curDoc, 2);
    if (s1 && s2) {
      return {
        html: `<div class="otp-steps-shell">${s1}${s2}</div>`,
        css: currentCss || previousCss,
        merged: true,
      };
    }
  }

  return { html: currentHtml, css: currentCss, merged: false };
}
