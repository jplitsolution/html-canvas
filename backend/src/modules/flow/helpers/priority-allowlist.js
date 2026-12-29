import { getRepository } from '../../../database/index.js';
import { CampaignPage } from '../../../database/entities/campaign-page.entity.js';
import { Visit } from '../../../database/entities/visit.entity.js';

const decodeHtml = (value) =>
  String(value || '')
    .replace(/&quot;/g, '"')
    .replace(/&#34;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

const collectActionUrls = (actions, into) => {
  if (!Array.isArray(actions)) return;
  for (const step of actions) {
    if (!step || typeof step !== 'object') continue;
    for (const key of ['url', 'failUrl', 'missUrl', 'matchUrl']) {
      const url = String(step[key] || '').trim();
      if (url) into.add(url);
    }
    if (Array.isArray(step.rules)) {
      for (const rule of step.rules) {
        const url = String(rule?.url || '').trim();
        if (url) into.add(url);
      }
    }
  }
};

export const extractConfiguredChainUrls = (html) => {
  const urls = new Set();
  const source = decodeHtml(html);
  const attrRe = /data-actions\s*=\s*(['"])([\s\S]*?)\1/gi;
  let match;
  while ((match = attrRe.exec(source))) {
    try {
      collectActionUrls(JSON.parse(match[2]), urls);
    } catch {
      // ignore malformed canvas JSON; unmatched requests stay denied
    }
  }
  return [...urls];
};

export const fillPriorityPlaceholders = (template, vars = {}) =>
  String(template || '')
    .replace(/\{\{msisdn\}\}/gi, vars.msisdn || '')
    .replace(/\{\{phone\}\}/gi, vars.msisdn || '')
    .replace(/\{\{country\}\}/gi, vars.country || '')
    .replace(/\{\{operator\}\}/gi, vars.operator || '');

export const normalizeUrlForMatch = (raw) => {
  const parsed = new URL(String(raw || '').trim());
  parsed.hash = '';
  const entries = [...parsed.searchParams.entries()].sort(([a], [b]) =>
    a.localeCompare(b),
  );
  parsed.search = '';
  for (const [key, value] of entries) parsed.searchParams.append(key, value);
  return parsed.toString();
};

export const loadPriorityAllowlistContext = async ({ campaignId, visitId }) => {
  const visit = await getRepository(Visit).findOne({
    where: { id: Number(visitId) },
  });
  if (!visit) {
    const err = new Error('visit not found');
    err.statusCode = 404;
    throw err;
  }
  if (Number(visit.campaignId) !== Number(campaignId)) {
    const err = new Error('visitId does not belong to this campaign');
    err.statusCode = 400;
    throw err;
  }

  const pages = await getRepository(CampaignPage).find({
    where: { campaignId: Number(campaignId) },
    relations: ['template'],
  });

  const configured = new Set();
  for (const page of pages) {
    const html = page?.template?.data?.html || '';
    for (const url of extractConfiguredChainUrls(html)) configured.add(url);
    const project = page?.template?.data?.projectData;
    if (project) {
      try {
        for (const url of extractConfiguredChainUrls(JSON.stringify(project))) {
          configured.add(url);
        }
      } catch {
        // ignore
      }
    }
  }

  return { visit, configuredUrls: [...configured] };
};

export const isAllowedPriorityUrl = (requestedUrl, configuredUrls, vars) => {
  let requested;
  try {
    requested = normalizeUrlForMatch(requestedUrl);
  } catch {
    return false;
  }

  return configuredUrls.some((template) => {
    const filled = fillPriorityPlaceholders(template, vars);
    try {
      return normalizeUrlForMatch(filled) === requested;
    } catch {
      return false;
    }
  });
};
