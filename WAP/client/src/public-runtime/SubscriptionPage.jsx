import { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { flowApi } from '../services/api/flow.api.js';
import { otpApi } from '../services/api/otp.api.js';
import { FLOW_RUNTIME_CSS, FLOW_RUNTIME_STYLESHEET_HREFS } from '../features/page-editor/flowRuntimeCss.js';
import { pickLivePageData } from '../features/page-editor/deviceLayouts.js';

export function SubscriptionPage() {
  const { campid: paramCampid } = useParams();
  const [searchParams] = useSearchParams();
  const campid = paramCampid || searchParams.get('campid') || '';
  const trackingCampid = searchParams.get('tracking_campid') || campid;
  const vid = searchParams.get('vid') || '';

  const hostRef = useRef(null);
  const shadowRef = useRef(null);
  const visitIdRef = useRef(null);
  const phoneRef = useRef('');
  const packRef = useRef('daily');
  const txidRef = useRef('');

  const [pageType, setPageType] = useState(null);
  const [pageData, setPageData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!campid && !trackingCampid) {
      setError('Missing campid parameter');
      return;
    }

    let rcid = sessionStorage.getItem(`wap_rcid_${trackingCampid}`);
    if (!rcid) {
      rcid = `rc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem(`wap_rcid_${trackingCampid}`, rcid);
    }

    flowApi
      .entry({ campid, tracking_campid: trackingCampid, rcid, vid })
      .then((entry) => {
        visitIdRef.current = entry.visitId;
        return flowApi.detect({ campid, tracking_campid: trackingCampid, rcid });
      })
      .then((detect) => {
        if (detect.externalRedirect) {
          window.location.replace(detect.externalRedirect);
          return null;
        }
        if (detect.msisdn) phoneRef.current = detect.msisdn;
        return flowApi.page({
          campid,
          tracking_campid: trackingCampid,
          pageType: detect.entryPage || 'HOME',
          visitId: visitIdRef.current,
        });
      })
      .then((res) => {
        if (res) {
          setPageType(res.pageType);
          setPageData(res.data);
        }
      })
      .catch((err) => setError(err.message || 'Failed to load funnel'));
  }, [campid, trackingCampid, vid]);

  useEffect(() => {
    if (!hostRef.current || !pageData) return;
    if (!shadowRef.current) {
      shadowRef.current = hostRef.current.attachShadow({ mode: 'open' });
    }
    const shadow = shadowRef.current;
    const live = pickLivePageData(pageData, window.innerWidth);

    const fontLinks = FLOW_RUNTIME_STYLESHEET_HREFS.map(
      (href) => `<link rel="stylesheet" href="${href}" />`,
    ).join('');

    shadow.innerHTML = `
      ${fontLinks}
      <style>${FLOW_RUNTIME_CSS}\n${live.css || ''}</style>
      <div class="flow-page-inner">${live.html || ''}</div>
    `;

    const setSlot = (sel, text, color) => {
      const els = shadow.querySelectorAll(sel);
      els.forEach((el) => {
        el.textContent = text || '';
        if (color) el.style.color = color;
        if (text) {
          el.hidden = false;
          if (el.style.display === 'none') el.style.display = '';
        }
      });
    };

    const showOtpError = (msg) => {
      const hasSlot = shadow.querySelector('[data-otp-slot="error"], [data-slot="error"]');
      if (hasSlot) {
        setSlot('[data-otp-slot="error"], [data-slot="error"]', msg, '#dc2626');
      } else if (msg) {
        let fallback = shadow.querySelector('.otp-injected-error');
        if (!fallback) {
          fallback = document.createElement('div');
          fallback.className = 'otp-injected-error';
          fallback.style.cssText = 'color:#dc2626;font-size:13px;font-weight:600;margin:8px 0;text-align:center;';
          const card = shadow.querySelector('.otp-card, .home-card') || shadow.querySelector('.flow-page-inner');
          card?.appendChild(fallback);
        }
        fallback.textContent = msg;
      }
    };

    // Pack selection
    shadow.querySelectorAll('.pack-option').forEach((opt) => {
      opt.addEventListener('click', () => {
        shadow.querySelectorAll('.pack-option').forEach((o) => o.classList.remove('is-selected'));
        opt.classList.add('is-selected');
        packRef.current = opt.getAttribute('data-pack') || 'daily';
      });
    });

    // OTP 2-step real backend integration
    const step1 = shadow.querySelector('[data-otp-step="1"]');
    const step2 = shadow.querySelector('[data-otp-step="2"]');
    const phoneInput = shadow.querySelector('[data-otp-field="phone"], [data-field="phone"], input[type="tel"]');
    const otpInput = shadow.querySelector('[data-otp-field="otp"], [data-field="otp"]');

    const handleSendOtp = async () => {
      showOtpError('');
      const phone = String(phoneInput?.value || phoneRef.current || '').replace(/\D/g, '');
      if (!phone) {
        showOtpError('Please enter your mobile number');
        return;
      }
      try {
        const res = await otpApi.send({
          visitId: visitIdRef.current,
          campaignId: trackingCampid || campid,
          phone,
        });
        phoneRef.current = phone;
        if (res.alreadySubscribed) {
          const next = await flowApi.page({
            campid,
            tracking_campid: trackingCampid,
            pageType: res.nextPage || 'THANKYOU',
            visitId: visitIdRef.current,
          });
          setPageType(next.pageType);
          setPageData(next.data);
          return;
        }
        txidRef.current = res.txid || '';
        if (step1 && step2) {
          step1.style.display = 'none';
          step2.style.display = 'block';
        }
        setSlot('[data-otp-slot="status"], [data-slot="status"]', res.message || 'OTP sent!', '#059669');
      } catch (err) {
        showOtpError(err.message || 'Failed to send OTP');
      }
    };

    shadow.querySelectorAll('[data-otp-action="send"], [data-otp-action="resend"], [data-action="send-otp"]').forEach((btn) => {
      btn.addEventListener('click', handleSendOtp);
    });

    shadow.querySelectorAll('[data-otp-action="verify"], [data-action="verify-otp"]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        showOtpError('');
        const otp = String(otpInput?.value || '').trim();
        if (!otp) {
          showOtpError('Please enter the verification PIN');
          return;
        }
        try {
          await otpApi.verify({
            visitId: visitIdRef.current,
            campaignId: trackingCampid || campid,
            phone: phoneRef.current,
            otp,
            txid: txidRef.current,
          });
          const tr = await flowApi.transition({
            campid,
            tracking_campid: trackingCampid,
            visitId: visitIdRef.current,
            fromPage: pageType,
            condition: 'OTP_VERIFIED',
            phone: phoneRef.current,
          });
          const next = await flowApi.page({
            campid,
            tracking_campid: trackingCampid,
            pageType: tr.nextPage,
            visitId: visitIdRef.current,
          });
          setPageType(next.pageType);
          setPageData(next.data);
        } catch (err) {
          showOtpError(err.message || 'Invalid OTP');
        }
      });
    });

    // Flow CTA buttons (HOME -> OTP / CONFIRM -> THANKYOU)
    shadow.querySelectorAll('[data-action]').forEach((btn) => {
      const action = btn.getAttribute('data-action');
      if (action === 'EXTERNAL' || action === 'send-otp' || action === 'verify-otp') return;
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        try {
          const tr = await flowApi.transition({
            campid,
            tracking_campid: trackingCampid,
            visitId: visitIdRef.current,
            fromPage: pageType,
            action,
            phone: phoneRef.current,
            pack: packRef.current,
          });

          if (tr.nextPage === 'THANKYOU' && tr.successRedirectUrl && tr.successRedirectMode === 'immediate') {
            window.location.replace(tr.successRedirectUrl);
            return;
          }

          const next = await flowApi.page({
            campid,
            tracking_campid: trackingCampid,
            pageType: tr.nextPage,
            visitId: visitIdRef.current,
          });
          setPageType(next.pageType);
          setPageData(next.data);

          if (tr.nextPage === 'THANKYOU' && tr.successRedirectUrl) {
            setTimeout(() => {
              window.location.replace(tr.successRedirectUrl);
            }, 2000);
          }
        } catch (err) {
          showOtpError(err.message || 'Transition failed');
        }
      });
    });
  }, [pageData, pageType, campid, trackingCampid]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-base p-6">
        <div className="surface-card p-6 max-w-md text-center space-y-2">
          <div className="font-semibold text-danger">Funnel Error</div>
          <p className="text-sm text-fg-muted">{error}</p>
        </div>
      </div>
    );
  }

  return <div ref={hostRef} className="flow-runtime-host min-h-screen w-full" />;
}
