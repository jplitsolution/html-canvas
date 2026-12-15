export const START_NODE_ID = '__START__';
export const END_NODE_ID = '__END__';

export function defaultStartConfig(mode) {
  const m = String(mode || 'BOTH').toUpperCase();
  if (m === 'OTP_ONLY' || m === 'NONE' || m === 'CG_HOME') {
    return { runHe: false, runBlocklist: m === 'OTP_ONLY', runChecksub: m === 'OTP_ONLY' };
  }
  if (m === 'ORANGE_BF') {
    return { runHe: false, runBlocklist: true, runChecksub: true };
  }
  return { runHe: true, runBlocklist: true, runChecksub: true };
}

export function getValidConditions(sourcePageType, mode) {
  const m = String(mode || 'BOTH').toUpperCase();
  switch (sourcePageType) {
    case 'HOME':
      if (m === 'ORANGE_BF') return ['SUBSCRIBE', 'DEFAULT', 'BLOCKED', 'ERROR'];
      if (m === 'UNIVERSE_DCB') return ['PIN_REQUESTED', 'ENTITLED', 'LOW_BALANCE', 'BLOCKED', 'ERROR'];
      if (m === 'HEADER_INJECTION' || m === 'BOTH') {
        return ['HEADER_RESOLVED', 'HEADER_UNRESOLVED', 'SUBSCRIBED', 'PENDING', 'LOW_BALANCE', 'BLOCKED', 'ERROR'];
      }
      return ['DEFAULT', 'SUBSCRIBED', 'PENDING', 'LOW_BALANCE', 'BLOCKED', 'ERROR'];
    case 'OTP':
      if (m === 'UNIVERSE_DCB') return ['MSISDN_CHECKED', 'PIN_CONFIRMED', 'ERROR'];
      return ['OTP_VERIFIED', 'DEFAULT', 'BLOCKED', 'ERROR'];
    case 'CONFIRM':
      if (m === 'ORANGE_BF') return ['OTP_SENT', 'ACTIVE_SUBSCRIBER', 'BLOCKED', 'ERROR'];
      return ['SUBSCRIBED', 'PENDING', 'LOW_BALANCE', 'BLOCKED', 'ERROR'];
    case 'INPROGRESS':
      return ['ACTIVATED', 'PENDING', 'LOW_BALANCE', 'ERROR', 'DEFAULT'];
    default:
      return ['DEFAULT'];
  }
}

export function defaultFlowForMode(mode) {
  const m = String(mode || 'BOTH').toUpperCase();
  // Left-to-Right layout matching Screenshots 4 & 6
  const outcomeNodes = [
    { id: 'THANKYOU', pageType: 'THANKYOU', position: { x: 760, y: 20 } },
    { id: 'INPROGRESS', pageType: 'INPROGRESS', position: { x: 760, y: 125 } },
    { id: 'LOW_BALANCE', pageType: 'LOW_BALANCE', position: { x: 760, y: 230 } },
    { id: 'BLOCKED', pageType: 'BLOCKED', position: { x: 760, y: 335 } },
    { id: 'ERROR', pageType: 'ERROR', position: { x: 760, y: 440 } },
  ];
  const e = (s, t, c) => ({ id: `${s}-${c}-${t}`, source: s, target: t, condition: c });
  const outcomeEdges = (s) => [
    e(s, 'THANKYOU', 'SUBSCRIBED'),
    e(s, 'INPROGRESS', 'PENDING'),
    e(s, 'LOW_BALANCE', 'LOW_BALANCE'),
    e(s, 'BLOCKED', 'BLOCKED'),
    e(s, 'ERROR', 'ERROR'),
  ];

  if (m === 'HEADER_INJECTION') {
    return {
      entryPage: 'HOME',
      startConfig: defaultStartConfig(m),
      nodes: [{ id: 'HOME', pageType: 'HOME', position: { x: 260, y: 200 } }, ...outcomeNodes],
      edges: [e('HOME', 'ERROR', 'HEADER_UNRESOLVED'), ...outcomeEdges('HOME')],
    };
  }
  if (m === 'OTP_ONLY') {
    return {
      entryPage: 'OTP',
      startConfig: defaultStartConfig(m),
      nodes: [
        { id: 'OTP', pageType: 'OTP', position: { x: 260, y: 200 } },
        { id: 'HOME', pageType: 'HOME', position: { x: 480, y: 200 } },
        ...outcomeNodes,
      ],
      edges: [e('OTP', 'HOME', 'OTP_VERIFIED'), ...outcomeEdges('HOME')],
    };
  }
  if (m === 'ORANGE_BF') {
    return {
      entryPage: 'HOME',
      isLocked: true,
      startConfig: defaultStartConfig(m),
      nodes: [
        { id: 'HOME', pageType: 'HOME', position: { x: 240, y: 200 } },
        { id: 'CONFIRM', pageType: 'CONFIRM', position: { x: 430, y: 200 } },
        { id: 'OTP', pageType: 'OTP', position: { x: 610, y: 200 } },
        { id: 'THANKYOU', pageType: 'THANKYOU', position: { x: 800, y: 80 } },
        { id: 'BLOCKED', pageType: 'BLOCKED', position: { x: 800, y: 210 } },
        { id: 'ERROR', pageType: 'ERROR', position: { x: 800, y: 340 } },
      ],
      edges: [
        e('HOME', 'CONFIRM', 'SUBSCRIBE'),
        e('CONFIRM', 'OTP', 'OTP_SENT'),
        e('CONFIRM', 'THANKYOU', 'ACTIVE_SUBSCRIBER'),
        e('OTP', 'THANKYOU', 'OTP_VERIFIED'),
        e('OTP', 'ERROR', 'ERROR'),
      ],
    };
  }
  if (m === 'NONE' || m === 'CG_HOME') {
    return {
      entryPage: 'HOME',
      startConfig: defaultStartConfig(m),
      nodes: [
        { id: 'HOME', pageType: 'HOME', position: { x: 260, y: 200 } },
        { id: 'THANKYOU', pageType: 'THANKYOU', position: { x: 560, y: 120 } },
        { id: 'ERROR', pageType: 'ERROR', position: { x: 560, y: 280 } },
      ],
      edges: [e('HOME', 'THANKYOU', 'SUBSCRIBED'), e('HOME', 'ERROR', 'ERROR')],
    };
  }
  return {
    entryPage: 'HOME',
    startConfig: defaultStartConfig(m),
    nodes: [
      { id: 'HOME', pageType: 'HOME', position: { x: 250, y: 200 } },
      { id: 'OTP', pageType: 'OTP', position: { x: 480, y: 110 } },
      ...outcomeNodes,
    ],
    edges: [
      e('HOME', 'OTP', 'HEADER_UNRESOLVED'),
      e('OTP', 'HOME', 'OTP_VERIFIED'),
      ...outcomeEdges('HOME'),
    ],
  };
}

export function withVisualStartEnd(flowConfig, mode) {
  const cfg = flowConfig || defaultFlowForMode(mode);
  const startConfig = cfg.startConfig || defaultStartConfig(mode);
  const entryPage = cfg.entryPage || 'HOME';

  const pageNodes = (cfg.nodes || []).map((n) => ({
    id: n.id,
    type: 'pageNode',
    position: n.position || { x: 260, y: 200 },
    data: {
      pageType: n.pageType,
      isEntry: n.pageType === entryPage,
    },
  }));

  const startNode = {
    id: START_NODE_ID,
    type: 'startEndNode',
    position: { x: 20, y: 185 },
    data: { kind: 'START', startConfig },
  };

  const endNode = {
    id: END_NODE_ID,
    type: 'startEndNode',
    position: { x: 990, y: 215 },
    data: { kind: 'END' },
  };

  const pageEdges = (cfg.edges || []).map((e) => ({
    id: e.id || `${e.source}-${e.condition}-${e.target}`,
    source: e.source,
    target: e.target,
    label: e.condition || 'DEFAULT',
    data: { condition: e.condition || 'DEFAULT' },
    animated: e.condition === 'PENDING',
    style: { stroke: '#6b7280', strokeWidth: 1.25, strokeDasharray: '4 4' },
  }));

  const hasEntry = pageNodes.some((n) => n.id === entryPage);
  const extraEdges = [];
  if (hasEntry) {
    extraEdges.push({
      id: `${START_NODE_ID}->${entryPage}`,
      source: START_NODE_ID,
      target: entryPage,
      label: 'AFTER_CHECKS',
      data: { isMeta: true },
      style: { stroke: '#10b981', strokeDasharray: '4 4', strokeWidth: 1.5 },
    });
  }
  for (const terminal of ['THANKYOU', 'INPROGRESS', 'LOW_BALANCE', 'BLOCKED', 'ERROR']) {
    if (pageNodes.some((n) => n.id === terminal)) {
      extraEdges.push({
        id: `${terminal}->${END_NODE_ID}`,
        source: terminal,
        target: END_NODE_ID,
        label: 'DONE',
        data: { isMeta: true },
        style: { stroke: '#9ca3af', strokeDasharray: '4 4' },
      });
    }
  }

  return {
    nodes: [startNode, ...pageNodes, endNode],
    edges: [...pageEdges, ...extraEdges],
    startConfig,
    entryPage,
  };
}

export function stripMetaNodes(rfNodes, rfEdges, entryPage, startConfig) {
  const nodes = rfNodes
    .filter((n) => n.id !== START_NODE_ID && n.id !== END_NODE_ID)
    .map((n) => ({
      id: n.id,
      pageType: n.data?.pageType || n.id,
      position: { x: Math.round(n.position.x), y: Math.round(n.position.y) },
    }));

  const edges = rfEdges
    .filter((e) => e.source !== START_NODE_ID && e.target !== END_NODE_ID && !e.data?.isMeta)
    .map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      condition: e.data?.condition || e.label || 'DEFAULT',
    }));

  return { entryPage, startConfig, nodes, edges };
}
