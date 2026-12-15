const PHONE_SELECTOR = '[data-otp-field="phone"], [data-field="phone"], input[type="tel"]'
const OTP_SELECTOR = '[data-otp-field="otp"], [data-field="otp"]'

function parseHtmlDoc(html) {
  if (typeof DOMParser === 'undefined' || !html || typeof html !== 'string') return null
  return new DOMParser().parseFromString(html, 'text/html')
}

function clearHiddenInlineDisplay(root) {
  if (!root || typeof root.querySelectorAll !== 'function') return
  const clearEl = (el) => {
    if (el?.style?.display === 'none') {
      el.style.removeProperty('display')
      if (!el.getAttribute('style')?.trim()) {
        el.removeAttribute('style')
      }
    }
  }
  clearEl(root)
  root
    .querySelectorAll('[data-otp-step], [data-otp-action], [data-otp-field], [data-field]')
    .forEach(clearEl)
}

function unwrapPageWrapper(body) {
  let current = body
  while (
    current &&
    current.children.length === 1 &&
    current.firstElementChild.classList?.contains('page-wrapper') &&
    !current.firstElementChild.hasAttribute('data-otp-step')
  ) {
    current = current.firstElementChild
  }
  return current
}

function extractStepMarkup(doc, stepNumber) {
  if (!doc?.body) return ''
  const existing = doc.body.querySelector(`[data-otp-step="${stepNumber}"]`)
  if (existing) {
    const clone = existing.cloneNode(true)
    clearHiddenInlineDisplay(clone)
    return clone.outerHTML
  }
  const cloneBody = doc.body.cloneNode(true)
  const unwrapped = unwrapPageWrapper(cloneBody)
  clearHiddenInlineDisplay(unwrapped)
  const inner = unwrapped.innerHTML.trim()
  if (!inner) return ''
  return `<div data-otp-step="${stepNumber}">${inner}</div>`
}

function mergeCss(baseCss = '', overrideCss = '') {
  const base = String(baseCss || '').trim()
  const override = String(overrideCss || '').trim()
  if (!base) return override
  if (!override || base === override || override.includes(base)) return override
  if (base.includes(override)) return base
  return `${base}\n${override}`
}

function buildMergedShellHtml(hostDoc, hostStepNumber, step1Html, step2Html) {
  const hostStepEl = hostDoc?.body?.querySelector?.(`[data-otp-step="${hostStepNumber}"]`)
  if (hostStepEl && hostStepEl.parentElement && hostStepEl.parentElement !== hostDoc.body) {
    const bodyClone = hostDoc.body.cloneNode(true)
    const targetStep = bodyClone.querySelector(`[data-otp-step="${hostStepNumber}"]`)
    if (targetStep && targetStep.parentElement) {
      // Remove any stale sibling step so we don't duplicate step 1 or step 2
      bodyClone
        .querySelectorAll('[data-otp-step]')
        .forEach((el) => {
          if (el !== targetStep) el.remove()
        })
      const temp = hostDoc.createElement('div')
      temp.innerHTML = `${step1Html}${step2Html}`
      const parent = targetStep.parentElement
      while (temp.firstChild) {
        parent.insertBefore(temp.firstChild, targetStep)
      }
      targetStep.remove()
      clearHiddenInlineDisplay(bodyClone)
      const unwrapped = unwrapPageWrapper(bodyClone)
      return unwrapped.innerHTML.trim()
    }
  }
  return `<div class="otp-steps-shell">${step1Html}${step2Html}</div>`
}

/**
 * Keep both Number (step 1) and Verify OTP (step 2) when an editor view
 * only saves or applies one half of the shared OTP page.
 */
export function mergeOtpStepsIfNeeded({
  step,
  currentHtml,
  currentCss = '',
  previousHtml = '',
  previousCss = '',
}) {
  const normalizedStep = String(step || '').trim().toLowerCase()
  const isNumberStep = normalizedStep === 'number'
  const isVerifyStep = normalizedStep === 'otp' || normalizedStep === 'pin'
  if (!isNumberStep && !isVerifyStep) {
    return { html: currentHtml, css: currentCss, merged: false }
  }

  const currentDoc = parseHtmlDoc(currentHtml)
  const previousDoc = parseHtmlDoc(previousHtml)
  if (!currentDoc?.body || !previousDoc?.body) {
    return { html: currentHtml, css: currentCss, merged: false }
  }

  const curHasPhone = Boolean(currentDoc.body.querySelector(PHONE_SELECTOR))
  const curHasOtp = Boolean(currentDoc.body.querySelector(OTP_SELECTOR))
  const prevHasPhone = Boolean(previousDoc.body.querySelector(PHONE_SELECTOR))
  const prevHasOtp = Boolean(previousDoc.body.querySelector(OTP_SELECTOR))

  if (isNumberStep && curHasPhone && !curHasOtp && prevHasOtp) {
    const step1Html = extractStepMarkup(currentDoc, 1)
    const step2Html = extractStepMarkup(previousDoc, 2)
    if (step1Html && step2Html) {
      return {
        html: buildMergedShellHtml(currentDoc, 1, step1Html, step2Html),
        css: mergeCss(previousCss, currentCss),
        merged: true,
      }
    }
  }

  if (isVerifyStep && curHasOtp && !curHasPhone && prevHasPhone) {
    const step1Html = extractStepMarkup(previousDoc, 1)
    const step2Html = extractStepMarkup(currentDoc, 2)
    if (step1Html && step2Html) {
      return {
        html: buildMergedShellHtml(currentDoc, 2, step1Html, step2Html),
        css: mergeCss(previousCss, currentCss),
        merged: true,
      }
    }
  }

  return { html: currentHtml, css: currentCss, merged: false }
}
