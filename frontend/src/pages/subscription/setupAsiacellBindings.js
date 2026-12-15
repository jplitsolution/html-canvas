import {
  executeProviderScript,
  getAsiacellInfo,
  getAsiacellJs,
  sendAsiacellPin,
  verifyAsiacellPin,
} from '../../services/asiacellFlowClient'

const SESSION_RESET_ERRORS = new Set([
  'JS_TRACKER_NOT_FOUND',
  'JS_TRACKER_AMBIGUOUS',
  'INVALID_ANTIFRAUD_SESSION',
  'ANTIFRAUD_SESSION_ALREADY_USED',
])

// In-memory session per tab (never trims antiFrauduniqId)
let currentSession = {
  trackerRequestId: null,
  antiFrauduniqId: null,
  pinRequestId: null,
  msisdn: null,
}

export function clearAsiacellSession() {
  currentSession = {
    trackerRequestId: null,
    antiFrauduniqId: null,
    pinRequestId: null,
    msisdn: null,
  }
}

export function isAsiacellFlowContext(pageData) {
  return String(pageData?.verificationMode || '').toUpperCase() === 'ASIACELL_BEECELL'
}

const normalizeIraqMsisdn = (raw) => {
  const digits = String(raw || '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('964')) return digits
  if (digits.startsWith('0') && digits.length >= 10) {
    return `964${digits.slice(1)}`
  }
  return `964${digits}`
}

const setSlot = (shadow, selector, text, isError = false) => {
  const el = shadow.querySelector(selector)
  if (!el) return
  el.textContent = text || ''
  if (isError) el.style.color = '#dc2626'
}

const syncAsiacellStepVisibility = (shadow, activeStep) => {
  const step1Els = shadow.querySelectorAll('[data-otp-step="1"], .wjo-step-1')
  const step2Els = shadow.querySelectorAll('[data-otp-step="2"], .wjo-step-2')
  if (!step1Els.length && !step2Els.length) return
  step1Els.forEach((el) => {
    el.style.display = activeStep === 1 ? '' : 'none'
  })
  step2Els.forEach((el) => {
    el.style.display = activeStep === 2 ? '' : 'none'
  })
}

export function setupAsiacellBindings(
  shadow,
  { pageData, loadPage, setPhone, phoneRef, visitIdRef } = {},
) {
  let cancelled = false
  let busy = false

  const campaignId = pageData?.campaignId || null
  const pageType = String(pageData?.pageType || '').toUpperCase()

  const ensureJsSession = async (force = false) => {
    if (!force && currentSession.trackerRequestId && currentSession.antiFrauduniqId) {
      return currentSession
    }
    const res = await getAsiacellJs({
      campaignId,
      visitId: visitIdRef?.current,
    })
    if (cancelled) return null
    if (!res?.success || !res?.trackerRequestId || res?.antiFrauduniqId == null) {
      throw new Error('Failed to initialize Beecell Anti-Fraud session')
    }
    currentSession = {
      ...currentSession,
      trackerRequestId: res.trackerRequestId,
      antiFrauduniqId: String(res.antiFrauduniqId).trim(),
      pinRequestId: null,
    }
    executeProviderScript(res.script)
    return currentSession
  }

  // Step 1: On HOME mount, fetch Get JS and execute provider Anti-Fraud JS
  if (pageType === 'HOME') {
    syncAsiacellStepVisibility(shadow, 1)
    ensureJsSession(false).catch((err) => {
      if (!cancelled) {
        setSlot(shadow, '[data-otp-slot="error"]', err.message, true)
      }
    })
  }

  // Step 2: On OTP mount, show step 2 if PIN already sent (or no step 1 exists), else step 1
  if (pageType === 'OTP') {
    const hasStep1 = Boolean(shadow.querySelector('[data-otp-step="1"], .wjo-step-1'))
    const activeStep = currentSession.pinRequestId || !hasStep1 ? 2 : 1
    syncAsiacellStepVisibility(shadow, activeStep)
    if (activeStep === 1) {
      ensureJsSession(false).catch(() => {})
    }
  }

  // Step 4: On INPROGRESS mount, poll /info until Active
  if (pageType === 'INPROGRESS') {
    const msisdn = currentSession.msisdn || phoneRef?.current || ''
    const poll = async () => {
      const deadline = Date.now() + 30000
      while (!cancelled && Date.now() < deadline) {
        try {
          const info = await getAsiacellInfo({
            campaignId,
            visitId: visitIdRef?.current,
            msisdn,
          })
          if (cancelled) return
          if (info?.status === 'Active' || info?.isActive) {
            clearAsiacellSession()
            if (loadPage) await loadPage('THANKYOU', { direct: true })
            return
          }
        } catch {
          // Keep polling until deadline
        }
        await new Promise((r) => setTimeout(r, 2500))
      }
    }
    if (msisdn) poll()
  }

  const handleClick = async (event) => {
    const btn = event.target?.closest?.('[data-otp-action]')
    if (!btn || busy) return
    const action = String(btn.getAttribute('data-otp-action') || '').toLowerCase()
    if (action !== 'send' && action !== 'verify') return

    event.preventDefault()
    event.stopPropagation()

    if (action === 'send') {
      const phoneInput = shadow.querySelector('[data-otp-field="phone"]')
      const rawPhone = phoneInput?.value || phoneRef?.current || ''
      const msisdn = normalizeIraqMsisdn(rawPhone)
      if (!msisdn || msisdn.length < 10) {
        setSlot(shadow, '[data-otp-slot="error"]', 'Please enter a valid Asiacell number', true)
        return
      }

      busy = true
      btn.disabled = true
      setSlot(shadow, '[data-otp-slot="error"]', '')
      try {
        // Resend or subsequent send must fetch a fresh Anti-Fraud JS session
        const session = await ensureJsSession(Boolean(currentSession.pinRequestId))
        const res = await sendAsiacellPin({
          campaignId,
          visitId: visitIdRef?.current,
          msisdn,
          trackerRequestId: session.trackerRequestId,
          antiFrauduniqId: String(session.antiFrauduniqId || '').trim(),
        })
        if (!res?.success || !res?.pinRequestId) {
          setSlot(
            shadow,
            '[data-otp-slot="error"]',
            res?.message || 'Failed to send OTP',
            true,
          )
          return
        }
        currentSession.msisdn = msisdn
        currentSession.pinRequestId = res.pinRequestId
        if (phoneRef) phoneRef.current = msisdn
        if (setPhone) setPhone(msisdn)
        if (res.script) executeProviderScript(res.script)
        if (pageType === 'OTP') {
          syncAsiacellStepVisibility(shadow, 2)
          setSlot(shadow, '[data-otp-slot="status"]', 'PIN sent! Please check your SMS.')
        } else if (loadPage) {
          await loadPage('OTP', { direct: true })
        }
      } catch (err) {
        const code = err?.response?.data?.error || err?.code
        const msg = err?.response?.data?.message || err.message || 'Failed to send PIN'
        if (
          SESSION_RESET_ERRORS.has(code) ||
          /reload the subscription page|already been used|does not match this tracker/i.test(msg)
        ) {
          clearAsiacellSession()
          ensureJsSession(true).catch(() => {})
        }
        setSlot(shadow, '[data-otp-slot="error"]', msg, true)
      } finally {
        busy = false
        btn.disabled = false
      }
    }

    if (action === 'verify') {
      const otpInput = shadow.querySelector('[data-otp-field="otp"]')
      const pin = String(otpInput?.value || '').trim()
      const msisdn = currentSession.msisdn || phoneRef?.current || ''
      if (!pin || pin.length < 3) {
        setSlot(shadow, '[data-otp-slot="error"]', 'Please enter the verification PIN', true)
        return
      }
      if (!currentSession.pinRequestId) {
        setSlot(shadow, '[data-otp-slot="error"]', 'Session expired, please request a new PIN', true)
        return
      }

      busy = true
      btn.disabled = true
      setSlot(shadow, '[data-otp-slot="error"]', '')
      setSlot(shadow, '[data-otp-slot="status"]', 'Verifying PIN...')
      try {
        const res = await verifyAsiacellPin({
          campaignId,
          visitId: visitIdRef?.current,
          msisdn,
          pin,
          pinRequestId: currentSession.pinRequestId,
        })
        if (!res?.success) {
          setSlot(shadow, '[data-otp-slot="status"]', '')
          setSlot(
            shadow,
            '[data-otp-slot="error"]',
            res?.message || 'Invalid OTP',
            true,
          )
          return
        }
        setSlot(shadow, '[data-otp-slot="status"]', 'Verified! Confirming activation...')
        if (loadPage) await loadPage('INPROGRESS', { direct: true })
      } catch (err) {
        const status = err?.response?.status
        const msg = err?.response?.data?.message || err.message || 'OTP verification failed'
        setSlot(shadow, '[data-otp-slot="status"]', '')
        setSlot(shadow, '[data-otp-slot="error"]', msg, true)
        if (status === 429 || status === 404) {
          clearAsiacellSession()
        }
      } finally {
        busy = false
        btn.disabled = false
      }
    }
  }

  shadow.addEventListener('click', handleClick)
  return () => {
    cancelled = true
    shadow.removeEventListener('click', handleClick)
  }
}
