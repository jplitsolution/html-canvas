import { CampaignPageType, VerificationMode } from '../../database/entities/index.js';

export function normalizeModeId(mode) {
  const m = String(mode || 'BOTH').trim().toUpperCase();
  if (m === 'MSISDN_ONLY') return VerificationMode.HEADER_INJECTION;
  if (m === 'NULL' || m === '') return VerificationMode.BOTH;
  return Object.values(VerificationMode).includes(m) ? m : VerificationMode.BOTH;
}

function edge(source, target, condition) {
  return { id: `${source}-${condition}-${target}`, source, target, condition };
}

const OUTCOME_NODES = [
  { id: 'THANKYOU', pageType: 'THANKYOU', position: { x: 860, y: 40 } },
  { id: 'INPROGRESS', pageType: 'INPROGRESS', position: { x: 860, y: 150 } },
  { id: 'LOW_BALANCE', pageType: 'LOW_BALANCE', position: { x: 860, y: 260 } },
  { id: 'BLOCKED', pageType: 'BLOCKED', position: { x: 860, y: 370 } },
  { id: 'ERROR', pageType: 'ERROR', position: { x: 860, y: 480 } },
];

function outcomeEdgesFrom(source) {
  return [
    edge(source, 'THANKYOU', 'SUBSCRIBED'),
    edge(source, 'INPROGRESS', 'PENDING'),
    edge(source, 'LOW_BALANCE', 'LOW_BALANCE'),
    edge(source, 'BLOCKED', 'BLOCKED'),
    edge(source, 'ERROR', 'ERROR'),
  ];
}

export function getDefaultFlowConfig(mode) {
  const normalized = normalizeModeId(mode);

  const presets = {
    [VerificationMode.HEADER_INJECTION]: {
      entryPage: 'HOME',
      nodes: [{ id: 'HOME', pageType: 'HOME', position: { x: 60, y: 180 } }, ...OUTCOME_NODES],
      edges: [edge('HOME', 'ERROR', 'HEADER_UNRESOLVED'), ...outcomeEdgesFrom('HOME')],
      startConfig: { runHe: true, runBlocklist: true, runChecksub: true },
    },
    [VerificationMode.OTP_ONLY]: {
      entryPage: 'OTP',
      nodes: [
        { id: 'OTP', pageType: 'OTP', position: { x: 60, y: 180 } },
        { id: 'HOME', pageType: 'HOME', position: { x: 420, y: 180 } },
        ...OUTCOME_NODES,
      ],
      edges: [edge('OTP', 'HOME', 'OTP_VERIFIED'), ...outcomeEdgesFrom('HOME')],
      startConfig: { runHe: false, runBlocklist: true, runChecksub: true },
    },
    [VerificationMode.BOTH]: {
      entryPage: 'HOME',
      nodes: [
        { id: 'HOME', pageType: 'HOME', position: { x: 60, y: 180 } },
        { id: 'OTP', pageType: 'OTP', position: { x: 420, y: 60 } },
        ...OUTCOME_NODES,
      ],
      edges: [
        edge('HOME', 'OTP', 'HEADER_UNRESOLVED'),
        edge('OTP', 'HOME', 'OTP_VERIFIED'),
        ...outcomeEdgesFrom('HOME'),
      ],
      startConfig: { runHe: true, runBlocklist: true, runChecksub: true },
    },
    [VerificationMode.NONE]: {
      entryPage: 'HOME',
      nodes: [
        { id: 'HOME', pageType: 'HOME', position: { x: 60, y: 180 } },
        { id: 'THANKYOU', pageType: 'THANKYOU', position: { x: 460, y: 120 } },
        { id: 'ERROR', pageType: 'ERROR', position: { x: 460, y: 260 } },
      ],
      edges: [edge('HOME', 'THANKYOU', 'SUBSCRIBED'), edge('HOME', 'ERROR', 'ERROR')],
      startConfig: { runHe: false, runBlocklist: false, runChecksub: false },
    },
    [VerificationMode.CG_HOME]: {
      entryPage: 'HOME',
      nodes: [
        { id: 'HOME', pageType: 'HOME', position: { x: 60, y: 180 } },
        { id: 'THANKYOU', pageType: 'THANKYOU', position: { x: 460, y: 120 } },
        { id: 'ERROR', pageType: 'ERROR', position: { x: 460, y: 260 } },
      ],
      edges: [edge('HOME', 'THANKYOU', 'SUBSCRIBED'), edge('HOME', 'ERROR', 'ERROR')],
      startConfig: { runHe: false, runBlocklist: false, runChecksub: false },
    },
    [VerificationMode.UNIVERSE_DCB]: {
      entryPage: 'OTP',
      nodes: [
        { id: 'OTP', pageType: 'OTP', position: { x: 60, y: 180 } },
        { id: 'HOME', pageType: 'HOME', position: { x: 380, y: 180 } },
        { id: 'INPROGRESS', pageType: 'INPROGRESS', position: { x: 660, y: 180 } },
        { id: 'THANKYOU', pageType: 'THANKYOU', position: { x: 960, y: 60 } },
        { id: 'LOW_BALANCE', pageType: 'LOW_BALANCE', position: { x: 960, y: 200 } },
        { id: 'BLOCKED', pageType: 'BLOCKED', position: { x: 960, y: 340 } },
        { id: 'ERROR', pageType: 'ERROR', position: { x: 960, y: 480 } },
      ],
      edges: [
        edge('OTP', 'HOME', 'MSISDN_CHECKED'),
        edge('HOME', 'OTP', 'PIN_REQUESTED'),
        edge('OTP', 'INPROGRESS', 'PIN_CONFIRMED'),
        edge('INPROGRESS', 'THANKYOU', 'ACTIVATED'),
        edge('INPROGRESS', 'LOW_BALANCE', 'LOW_BALANCE'),
        edge('INPROGRESS', 'ERROR', 'ERROR'),
      ],
      startConfig: { runHe: true, runBlocklist: true, runChecksub: true },
    },
    [VerificationMode.ORANGE_BF]: {
      entryPage: 'HOME',
      isLocked: true,
      nodes: [
        { id: 'HOME', pageType: 'HOME', position: { x: 60, y: 180 } },
        { id: 'CONFIRM', pageType: 'CONFIRM', position: { x: 340, y: 180 } },
        { id: 'OTP', pageType: 'OTP', position: { x: 620, y: 180 } },
        { id: 'THANKYOU', pageType: 'THANKYOU', position: { x: 900, y: 100 } },
        { id: 'BLOCKED', pageType: 'BLOCKED', position: { x: 900, y: 240 } },
        { id: 'ERROR', pageType: 'ERROR', position: { x: 900, y: 380 } },
      ],
      edges: [
        edge('HOME', 'CONFIRM', 'SUBSCRIBE'),
        edge('CONFIRM', 'OTP', 'OTP_SENT'),
        edge('CONFIRM', 'THANKYOU', 'ACTIVE_SUBSCRIBER'),
        edge('OTP', 'THANKYOU', 'OTP_VERIFIED'),
        edge('OTP', 'ERROR', 'ERROR'),
      ],
      startConfig: { runHe: false, runBlocklist: true, runChecksub: true },
    },
    [VerificationMode.ASIACELL_BEECELL]: {
      entryPage: 'HOME',
      nodes: [
        { id: 'HOME', pageType: 'HOME', position: { x: 60, y: 180 } },
        { id: 'OTP', pageType: 'OTP', position: { x: 360, y: 180 } },
        { id: 'INPROGRESS', pageType: 'INPROGRESS', position: { x: 660, y: 180 } },
        { id: 'THANKYOU', pageType: 'THANKYOU', position: { x: 940, y: 120 } },
        { id: 'ERROR', pageType: 'ERROR', position: { x: 940, y: 280 } },
      ],
      edges: [
        edge('HOME', 'OTP', 'DEFAULT'),
        edge('OTP', 'INPROGRESS', 'OTP_VERIFIED'),
        edge('INPROGRESS', 'THANKYOU', 'ACTIVATED'),
        edge('INPROGRESS', 'ERROR', 'ERROR'),
      ],
      startConfig: { runHe: false, runBlocklist: false, runChecksub: false },
    },
  };

  return presets[normalized] || presets[VerificationMode.BOTH];
}

export function validateFlowConfig(flowConfig) {
  if (!flowConfig || typeof flowConfig !== 'object') {
    return 'flowConfig must be an object';
  }
  const nodes = Array.isArray(flowConfig.nodes) ? flowConfig.nodes : [];
  const edges = Array.isArray(flowConfig.edges) ? flowConfig.edges : [];
  const entryPage = String(flowConfig.entryPage || '').toUpperCase();

  if (entryPage === 'API_EXPOSE') {
    return null;
  }

  const validTypes = new Set(Object.values(CampaignPageType));
  const nodeIds = new Set();
  for (const n of nodes) {
    if (!n?.id || !validTypes.has(String(n.pageType || '').toUpperCase())) {
      return `Invalid node: ${JSON.stringify(n)}`;
    }
    nodeIds.add(n.id);
  }
  for (const e of edges) {
    if (!e?.source || !e?.target || !nodeIds.has(e.source) || !nodeIds.has(e.target)) {
      return `Invalid edge referencing missing node: ${e?.source} -> ${e?.target}`;
    }
  }
  return null;
}
