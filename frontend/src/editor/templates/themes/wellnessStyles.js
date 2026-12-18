export const wellnessJoOtpCss = `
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
  margin: 0 auto 16px;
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
  font-weight: 500;
  font-size: 13.5px;
  letter-spacing: normal;
  text-align: center;
  direction: rtl;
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
  margin: 0 auto 20px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.03);
  align-self: center;
}
.wjo-otp-wrap {
  margin-bottom: 18px;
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
}
.wjo-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100% !important;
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
  margin: -6px 0 16px;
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
  margin-bottom: 10px;
  text-align: center;
}
.wjo-status {
  min-height: 18px;
  color: #10b981;
  font-size: 12.5px;
  font-weight: 600;
  margin-bottom: 10px;
  text-align: center;
}
.wjo-disclaimer {
  font-size: 10.5px;
  line-height: 1.65;
  color: #64748b;
  text-align: justify;
  text-align-last: center;
  margin: 0;
  padding-top: 4px;
  font-weight: 400;
  direction: rtl;
}
.wjo-beecell-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  padding-top: 14px;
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
`

