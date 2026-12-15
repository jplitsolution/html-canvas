export const FLOW_RUNTIME_STYLESHEET_HREFS = [
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap',
];

export const FLOW_RUNTIME_CSS = `
*, *::before, *::after {
  box-sizing: border-box;
}
html, body, :host {
  width: 100%;
  max-width: 100%;
  overflow-x: hidden;
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
}
img, video, iframe {
  max-width: 100%;
  height: auto;
}
.flow-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  cursor: pointer;
}
@media (max-width: 767px) {
  .home-card, .otp-card, .confirm-card, .status-card {
    max-width: 100% !important;
    padding: 20px 16px !important;
  }
}
`;
