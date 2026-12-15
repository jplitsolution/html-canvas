import {
  defaultPages,
  orangeBfPages,
  asiacellBeecellPages,
  dcbPages,
  headerInjectionPages,
  otpOnlyPages,
  bothPages,
  cgHomePages,
  nonePages,
} from './funnel-pages/index.js';

function pageRecord(page) {
  const html = (page.html || '').trim();
  const css = (page.css || '').trim();
  return {
    editor: 'grapesjs',
    projectData: {
      deviceLayouts: {
        desktop: { html, css, customWidth: '', customHeight: '' },
        mobile: { html, css, customWidth: '375', customHeight: '' },
      },
    },
    html,
    css,
  };
}

export function getDefaultFunnelPageData(pageType, options = {}) {
  const rawMode = String(options.verificationMode || options.mode || '').toUpperCase();
  const mode = rawMode === 'MSISDN_ONLY' ? 'HEADER_INJECTION' : rawMode;

  if (mode === 'ORANGE_BF' && orangeBfPages[pageType]) {
    return pageRecord(orangeBfPages[pageType]);
  }
  if (mode === 'ASIACELL_BEECELL' && asiacellBeecellPages[pageType]) {
    return pageRecord(asiacellBeecellPages[pageType]);
  }
  if (mode === 'UNIVERSE_DCB' && dcbPages[pageType]) {
    return pageRecord(dcbPages[pageType]);
  }
  if (mode === 'HEADER_INJECTION' && headerInjectionPages[pageType]) {
    return pageRecord(headerInjectionPages[pageType]);
  }
  if (mode === 'OTP_ONLY' && otpOnlyPages[pageType]) {
    return pageRecord(otpOnlyPages[pageType]);
  }
  if (mode === 'BOTH' && bothPages[pageType]) {
    return pageRecord(bothPages[pageType]);
  }
  if (mode === 'CG_HOME' && cgHomePages[pageType]) {
    return pageRecord(cgHomePages[pageType]);
  }
  if (mode === 'NONE' && nonePages[pageType]) {
    return pageRecord(nonePages[pageType]);
  }

  const fallback = defaultPages[pageType];
  if (!fallback) {
    return { editor: 'grapesjs', projectData: {}, html: '', css: '' };
  }
  return pageRecord(fallback);
}
