export const LAYOUT_DESKTOP = 'desktop';
export const LAYOUT_MOBILE = 'mobile';

export function layoutKeyForDevice(deviceName) {
  return String(deviceName || '') === 'Mobile' ? LAYOUT_MOBILE : LAYOUT_DESKTOP;
}

export function isMobileViewport(width = typeof window !== 'undefined' ? window.innerWidth : 1024) {
  return Number(width) <= 767;
}

function normalizeLayout(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const html = typeof raw.html === 'string' ? raw.html : '';
  if (!html.trim()) return null;
  return {
    html,
    css: typeof raw.css === 'string' ? raw.css : '',
    customWidth: raw.customWidth != null ? String(raw.customWidth) : '',
    customHeight: raw.customHeight != null ? String(raw.customHeight) : '',
  };
}

export function parseDeviceLayouts(projectData, fallbackHtml, fallbackCss) {
  const stored =
    projectData?.deviceLayouts && typeof projectData.deviceLayouts === 'object'
      ? projectData.deviceLayouts
      : {};
  const desktop = normalizeLayout(stored.desktop);
  const mobile = normalizeLayout(stored.mobile);
  const fallback = normalizeLayout({ html: fallbackHtml, css: fallbackCss });

  return {
    [LAYOUT_DESKTOP]: desktop || fallback,
    [LAYOUT_MOBILE]: mobile || desktop || fallback,
  };
}

export function snapshotEditor(editor) {
  const html = editor?.getHtml ? editor.getHtml() : '';
  const css = editor?.getCss ? editor.getCss() : '';
  return { html, css };
}

export function buildSavePayload(editor, layouts, currentKey) {
  const snap = snapshotEditor(editor);
  const currentLayout = {
    html: snap.html,
    css: snap.css,
    customWidth: currentKey === LAYOUT_MOBILE ? '375' : '',
    customHeight: '',
  };

  const nextLayouts = {
    desktop: currentKey === LAYOUT_DESKTOP ? currentLayout : layouts?.desktop || currentLayout,
    mobile: currentKey === LAYOUT_MOBILE ? currentLayout : layouts?.mobile || currentLayout,
  };

  const grapes = editor?.getProjectData ? editor.getProjectData() : {};
  grapes.deviceLayouts = nextLayouts;
  grapes.activeDeviceLayout = currentKey;

  return {
    projectData: grapes,
    html: nextLayouts.desktop.html || snap.html,
    css: nextLayouts.desktop.css || snap.css,
  };
}

export function pickLivePageData(data, viewportWidth) {
  if (!data) return { html: '', css: '' };
  const layouts = parseDeviceLayouts(data.projectData, data.html, data.css);
  const chosen = isMobileViewport(viewportWidth) ? layouts.mobile : layouts.desktop;
  return {
    html: chosen?.html || data.html || '',
    css: chosen?.css || data.css || '',
  };
}
