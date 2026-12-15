import crypto from 'crypto';

export function formatTrackingId(countryCode, operatorCode, campaignId) {
  const cc = String(countryCode || '').trim().toUpperCase();
  const oc = String(operatorCode || '').trim().toUpperCase();
  if (cc && oc) return `${cc}-${oc}-${campaignId}`;
  return String(campaignId);
}

export function parseTrackingId(raw) {
  const str = String(raw || '').trim();
  if (!str) return null;
  if (/^\d+$/.test(str)) {
    return { campaignId: Number(str) };
  }
  const parts = str.split('-');
  if (parts.length >= 3) {
    const id = Number(parts[parts.length - 1]);
    if (Number.isInteger(id) && id > 0) {
      return {
        countryCode: parts[0].toUpperCase(),
        operatorCode: parts.slice(1, -1).join('-').toUpperCase(),
        campaignId: id,
      };
    }
  }
  return null;
}

export function mintClickId(length = 24) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export function substituteMacros(template, vars = {}) {
  if (!template) return '';
  return String(template).replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key) => {
    const val = vars[key];
    return val !== undefined && val !== null ? encodeURIComponent(String(val)) : match;
  });
}
