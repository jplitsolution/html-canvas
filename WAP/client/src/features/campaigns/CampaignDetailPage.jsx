import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  ArrowLeft,
  Pencil,
  Lock,
  Save,
  RotateCcw,
  Trash2,
  Link2,
  Plus,
  Store,
  SlidersHorizontal,
  Settings,
  FileText,
  ExternalLink,
  BarChart3,
} from 'lucide-react';
import AdminLayout from '../../shared/components/AdminLayout.jsx';
import Button from '../../shared/components/Button.jsx';
import Input from '../../shared/components/Input.jsx';
import { campaignsApi } from '../../services/api/campaigns.api.js';
import { FUNNEL_PAGE_TYPES, VERIFICATION_MODES } from '../../shared/constants.js';
import { useStore } from '../../store/useStore.js';
import { CampaignApiConfigModal } from './CampaignApiConfigModal.jsx';
import { CampaignVendorsModal } from './CampaignVendorsModal.jsx';
import { PageNode, StartEndNode } from '../flow-builder/FlowNodes.jsx';
import {
  START_NODE_ID,
  END_NODE_ID,
  defaultFlowForMode,
  getValidConditions,
  stripMetaNodes,
  withVisualStartEnd,
} from '../flow-builder/flowGraph.util.js';

const nodeTypes = {
  pageNode: PageNode,
  startEndNode: StartEndNode,
};

export function CampaignDetailPage() {
  const { id, countryCode, operatorCode } = useParams();
  const navigate = useNavigate();
  const { addToast } = useStore();

  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingFlow, setSavingFlow] = useState(false);
  const [showVendorStats, setShowVendorStats] = useState(false);
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [vendorsModalOpen, setVendorsModalOpen] = useState(false);

  // React Flow state
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [verificationMode, setVerificationMode] = useState('BOTH');
  const [entryPage, setEntryPage] = useState('HOME');
  const [startConfig, setStartConfig] = useState({
    runHe: true,
    runBlocklist: true,
    runChecksub: true,
  });

  // Add connection form state
  const [connFrom, setConnFrom] = useState('');
  const [connTo, setConnTo] = useState('');
  const [connCond, setConnCond] = useState('DEFAULT');

  // Campaign settings below canvas
  const [funnelLayout, setFunnelLayout] = useState('classic');
  const [cgRedirectUrl, setCgRedirectUrl] = useState('');
  const [successRedirectUrl, setSuccessRedirectUrl] = useState('');
  const [successRedirectMode, setSuccessRedirectMode] = useState('thankyou');
  const [postbackRegisterAt, setPostbackRegisterAt] = useState('confirm');
  const [cappingEnabled, setCappingEnabled] = useState(false);

  const basePath =
    countryCode && operatorCode
      ? `/markets/${countryCode}/${operatorCode}/campaigns/${id}`
      : `/campaigns/${id}`;

  const handleEditPage = useCallback(
    (pageType) => navigate(`${basePath}/edit/${pageType}`),
    [navigate, basePath],
  );

  const handleDeleteNode = useCallback(
    (pageType) => {
      setNodes((nds) => nds.filter((n) => n.id !== pageType));
      setEdges((eds) => eds.filter((e) => e.source !== pageType && e.target !== pageType));
    },
    [setNodes, setEdges],
  );

  const hydrateGraph = useCallback(
    (flowConfig, mode) => {
      const visual = withVisualStartEnd(flowConfig, mode);
      setNodes(
        visual.nodes.map((n) =>
          n.type === 'pageNode'
            ? { ...n, data: { ...n.data, onEditPage: handleEditPage, onDeleteNode: handleDeleteNode } }
            : n,
        ),
      );
      setEdges(visual.edges);
      setStartConfig(visual.startConfig);
      setEntryPage(visual.entryPage);
    },
    [handleEditPage, handleDeleteNode, setEdges, setNodes],
  );

  useEffect(() => {
    setLoading(true);
    campaignsApi
      .get(id)
      .then((c) => {
        setCampaign(c);
        setVerificationMode(c.verificationMode || 'BOTH');
        setFunnelLayout(c.funnelLayout || 'classic');
        setCgRedirectUrl(c.cgRedirectUrl || '');
        setSuccessRedirectUrl(c.successRedirectUrl || '');
        setSuccessRedirectMode(c.successRedirectMode || 'thankyou');
        setPostbackRegisterAt(c.postbackRegisterAt || 'confirm');
        setCappingEnabled(Boolean(c.cappingEnabled));
        hydrateGraph(c.flowConfig, c.verificationMode);
      })
      .catch((err) => addToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [id, hydrateGraph, addToast]);

  const onConnect = useCallback(
    (params) => {
      if (params.source === START_NODE_ID || params.target === END_NODE_ID) return;
      const valid = getValidConditions(params.source, verificationMode);
      const condition = valid[0] || 'DEFAULT';
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            id: `${params.source}-${condition}-${params.target}-${Date.now()}`,
            label: condition,
            data: { condition },
            style: { stroke: '#6b7280', strokeWidth: 1.25, strokeDasharray: '4 4' },
          },
          eds,
        ),
      );
    },
    [setEdges, verificationMode],
  );

  const handleModeSelect = (nextMode) => {
    setVerificationMode(nextMode);
    const preset = defaultFlowForMode(nextMode);
    hydrateGraph(preset, nextMode);
  };

  const handleSaveFlow = async () => {
    setSavingFlow(true);
    try {
      const flowConfig = stripMetaNodes(nodes, edges, entryPage, startConfig);
      await campaignsApi.saveFlow(id, {
        verificationMode,
        funnelLayout,
        cgRedirectUrl: cgRedirectUrl.trim() || null,
        successRedirectUrl: successRedirectUrl.trim() || null,
        successRedirectMode,
        postbackRegisterAt,
        flowConfig,
      });
      addToast('Flow saved', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingFlow(false);
    }
  };

  const handleResetPages = async () => {
    if (!window.confirm('Reset all 8 funnel pages to defaults for this mode?')) return;
    try {
      const updated = await campaignsApi.applyDefaults(id, verificationMode);
      setCampaign(updated);
      addToast('Pages reset to mode defaults', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleAddConnection = () => {
    if (!connFrom || !connTo || connFrom === connTo) return;
    setEdges((eds) => [
      ...eds,
      {
        id: `${connFrom}-${connCond}-${connTo}-${Date.now()}`,
        source: connFrom,
        target: connTo,
        label: connCond,
        data: { condition: connCond },
        style: { stroke: '#6b7280', strokeWidth: 1.25, strokeDasharray: '4 4' },
      },
    ]);
    setConnFrom('');
    setConnTo('');
  };

  const handleAddNode = (pageType) => {
    if (nodes.some((n) => n.id === pageType)) return;
    setNodes((nds) => [
      ...nds,
      {
        id: pageType,
        type: 'pageNode',
        position: { x: 460, y: 260 },
        data: {
          pageType,
          isEntry: pageType === entryPage,
          onEditPage: handleEditPage,
          onDeleteNode: handleDeleteNode,
        },
      },
    ]);
  };

  const handleToggleActive = async () => {
    if (!campaign) return;
    try {
      const updated = await campaignsApi.update(id, { active: !campaign.active });
      setCampaign(updated);
      addToast(`Campaign ${updated.active ? 'activated' : 'paused'}`, 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const saveQuickField = async (patch, msg) => {
    try {
      const updated = await campaignsApi.update(id, patch);
      setCampaign(updated);
      addToast(msg, 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const activePageNodes = nodes
    .filter((n) => n.type === 'pageNode')
    .map((n) => n.data?.pageType || n.id);
  const missingPages = FUNNEL_PAGE_TYPES.filter((p) => !activePageNodes.includes(p.id));
  const editableEdges = edges.filter((e) => !e.data?.isMeta);

  return (
    <AdminLayout>
      {/* Top Action Pill Bar matching Screenshot 3 */}
      <div className="bg-bg-elevated border-b border-border px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link to={countryCode ? `/markets/${countryCode}/${operatorCode}` : '/campaigns'}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </Button>
          </Link>
          <div className="min-w-0">
            <div className="text-[11px] text-fg-subtle truncate">
              Markets / {campaign?.country || countryCode} / {campaign?.operator || operatorCode}
            </div>
            <div className="text-sm font-semibold text-fg flex items-center gap-1.5 truncate">
              {campaign ? campaign.name : `Campaign #${id}`}
              <Pencil className="w-3 h-3 text-fg-subtle" />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button variant="primary" size="sm">
            Flow Canvas
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowVendorStats((v) => !v)}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Vendor Stats
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setVendorsModalOpen(true)}
          >
            <Store className="w-3.5 h-3.5" />
            Vendors
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => addToast('Capping modal will be wired next', 'info')}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Capping
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setApiModalOpen(true)}
          >
            <Settings className="w-3.5 h-3.5" />
            API
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => addToast('Logs view will be wired next', 'info')}
          >
            <FileText className="w-3.5 h-3.5" />
            Logs
          </Button>
          {campaign && (
            <a href={`/flow/${campaign.trackingId}`} target="_blank" rel="noreferrer">
              <Button variant="outline" size="sm">
                <ExternalLink className="w-3.5 h-3.5" />
                Preview
              </Button>
            </a>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className={campaign?.active ? 'text-success-fg font-semibold' : 'text-fg-muted'}>
            {campaign?.active ? 'Active' : 'Paused'}
          </span>
          <span className="text-fg-subtle">Live</span>
          <button
            type="button"
            onClick={handleToggleActive}
            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
              campaign?.active ? 'bg-success' : 'bg-border-strong'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                campaign?.active ? 'translate-x-4.5' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      <div className="page-container space-y-5">
        {loading ? (
          <div className="surface-card p-8 h-64 animate-pulse bg-bg-muted" />
        ) : (
          <>
            {/* Flow Builder Card (Screenshots 3 & 4) */}
            <div className="surface-card p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold text-fg">Flow builder</h2>
                    <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-success-muted text-success-fg">
                      Editable
                    </span>
                  </div>
                  <p className="text-xs text-fg-muted mt-0.5">
                    START configures checks before the first page (HE / blocklist / checksub). END
                    marks funnel outcomes. Edit page content from any page node.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => addToast('Lock Flow toggle ready', 'info')}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Lock Flow
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleSaveFlow}
                    disabled={savingFlow}
                  >
                    <Save className="w-3.5 h-3.5" />
                    {savingFlow ? 'Saving...' : 'Save flow'}
                  </Button>
                </div>
              </div>

              {/* 4x2 Verification Mode Selector */}
              <div>
                <div className="text-xs font-medium text-fg-muted mb-2">Verification mode</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {VERIFICATION_MODES.map((m) => {
                    const selected = verificationMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleModeSelect(m.id)}
                        className={`text-left p-3 rounded-lg border transition-all cursor-pointer ${
                          selected
                            ? 'border-accent bg-accent-muted/40 ring-1 ring-accent'
                            : 'border-border bg-bg-elevated hover:border-border-strong'
                        }`}
                      >
                        <div className="text-xs font-semibold text-fg">{m.label}</div>
                        <div className="text-[11px] text-fg-muted mt-1 leading-snug">{m.hint}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Landing Page Sub-Options */}
              {verificationMode === 'OTP_ONLY' && (
                <div>
                  <div className="text-xs font-medium text-fg-muted mb-2">Landing page</div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {[
                      { id: 'HOME', title: 'HOME first', desc: 'Show intro, then OTP, then HOME packs.' },
                      { id: 'OTP', title: 'OTP first', desc: 'Skip HOME on landing — PIN first, then HOME packs.' },
                      { id: 'API_EXPOSE', title: 'API expose', desc: 'No WAP pages — expose public OTP send/verify URLs.' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setEntryPage(opt.id);
                          hydrateGraph(
                            stripMetaNodes(nodes, edges, opt.id, startConfig),
                            verificationMode,
                          );
                        }}
                        className={`text-left p-3 rounded-lg border transition-all cursor-pointer ${
                          entryPage === opt.id
                            ? 'border-accent bg-accent-muted/40 ring-1 ring-accent'
                            : 'border-border bg-bg-elevated hover:border-border-strong'
                        }`}
                      >
                        <div className="text-xs font-semibold text-fg">{opt.title}</div>
                        <div className="text-[11px] text-fg-muted mt-0.5">{opt.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleModeSelect(verificationMode)}
                >
                  Reset layout to default for this mode
                </Button>
                <Button variant="outline" size="sm" onClick={handleResetPages}>
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset pages to default
                </Button>
              </div>
            </div>

            {/* Canvas + Right Sidebar (Screenshots 4 & 6) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-9 surface-card overflow-hidden h-[520px]">
                <ReactFlow
                  nodes={nodes}
                  edges={edges}
                  onNodesChange={onNodesChange}
                  onEdgesChange={onEdgesChange}
                  onConnect={onConnect}
                  nodeTypes={nodeTypes}
                  fitView
                >
                  <Background color="#e5e7eb" gap={16} />
                  <Controls />
                  <MiniMap />
                </ReactFlow>
              </div>

              <div className="lg:col-span-3 space-y-4">
                {/* Card 1: START — before first page */}
                <div className="surface-card p-4 space-y-3">
                  <div className="text-xs font-semibold text-fg">START — before first page</div>
                  <p className="text-[11px] text-fg-muted leading-snug">
                    These run on landing (detect) before HOME / OTP is shown.
                  </p>
                  <div className="space-y-2">
                    {[
                      { key: 'runHe', label: 'Header enrichment (HE)' },
                      { key: 'runBlocklist', label: 'Blocklist check', sub: 'If blocked → BLOCKED page' },
                      { key: 'runChecksub', label: 'Check subscription', sub: 'If already active → Thank you / redirect' },
                    ].map((item) => (
                      <label
                        key={item.key}
                        className="flex items-start gap-2 p-2 rounded-md border border-border bg-bg-subtle cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(startConfig[item.key])}
                          onChange={(e) => {
                            const next = { ...startConfig, [item.key]: e.target.checked };
                            setStartConfig(next);
                            setNodes((nds) =>
                              nds.map((n) =>
                                n.id === START_NODE_ID
                                  ? { ...n, data: { ...n.data, startConfig: next } }
                                  : n,
                              ),
                            );
                          }}
                          className="mt-0.5 rounded border-border text-accent"
                        />
                        <div>
                          <div className="text-xs font-medium text-fg">{item.label}</div>
                          {item.sub && <div className="text-[10px] text-fg-muted">{item.sub}</div>}
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Card 2: Connections */}
                <div className="surface-card p-4 space-y-3">
                  <div>
                    <div className="text-xs font-semibold text-fg">Connections</div>
                    <p className="text-[11px] text-fg-muted">
                      Set flow paths here. Drag nodes only to reposition.
                    </p>
                  </div>

                  <div className="space-y-2 pt-1">
                    <div className="text-[11px] font-medium text-fg-muted">Add connection</div>
                    <select
                      value={connFrom}
                      onChange={(e) => {
                        setConnFrom(e.target.value);
                        const valid = getValidConditions(e.target.value, verificationMode);
                        setConnCond(valid[0] || 'DEFAULT');
                      }}
                      className="w-full rounded-md border border-border bg-bg-elevated px-2.5 py-1.5 text-xs text-fg"
                    >
                      <option value="">From page...</option>
                      {activePageNodes.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                    <select
                      value={connTo}
                      onChange={(e) => setConnTo(e.target.value)}
                      className="w-full rounded-md border border-border bg-bg-elevated px-2.5 py-1.5 text-xs text-fg"
                    >
                      <option value="">To page...</option>
                      {activePageNodes.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                    <select
                      value={connCond}
                      onChange={(e) => setConnCond(e.target.value)}
                      className="w-full rounded-md border border-border bg-bg-elevated px-2.5 py-1.5 text-xs text-fg"
                    >
                      {getValidConditions(connFrom || 'HOME', verificationMode).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <Button
                      variant="primary"
                      size="sm"
                      className="w-full"
                      onClick={handleAddConnection}
                      disabled={!connFrom || !connTo || connFrom === connTo}
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      Add connection
                    </Button>
                  </div>

                  {editableEdges.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-border max-h-48 overflow-y-auto">
                      {editableEdges.map((edge) => (
                        <div
                          key={edge.id}
                          className="p-2 rounded-md border border-border bg-bg-subtle space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-[11px] font-medium text-fg">
                            <span>
                              {edge.source} → {edge.target}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setEdges((eds) => eds.filter((item) => item.id !== edge.id))
                              }
                              className="text-danger hover:opacity-80 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          <select
                            value={edge.data?.condition || 'DEFAULT'}
                            onChange={(e) => {
                              const cond = e.target.value;
                              setEdges((eds) =>
                                eds.map((item) =>
                                  item.id === edge.id
                                    ? { ...item, label: cond, data: { ...item.data, condition: cond } }
                                    : item,
                                ),
                              );
                            }}
                            className="w-full rounded border border-border bg-bg-elevated px-2 py-1 text-[11px] text-fg"
                          >
                            {getValidConditions(edge.source, verificationMode).map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Card 3: Pages */}
                <div className="surface-card p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-fg">Pages</span>
                    <span className="text-[11px] text-fg-muted">{activePageNodes.length} in flow</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activePageNodes.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => handleEditPage(p)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-border bg-bg-subtle hover:border-accent hover:text-accent text-[11px] font-medium cursor-pointer"
                      >
                        {p}
                        <Pencil className="w-2.5 h-2.5" />
                      </button>
                    ))}
                    {missingPages.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleAddNode(p.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-dashed border-border-strong text-[11px] text-fg-muted hover:border-accent hover:text-accent cursor-pointer"
                      >
                        <Plus className="w-2.5 h-2.5" />
                        {p.id}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Settings Cards Below Canvas (Screenshots 5 & 7) */}
            <div className="surface-card p-5 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-fg">Landing layout</h3>
                <p className="text-xs text-fg-muted">
                  Identity checks run before Home. Home itself stays a free canvas — pack buttons
                  are optional on any page.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  { id: 'classic', title: 'Classic', desc: 'Home CTA then OTP / Confirm as today.' },
                  {
                    id: 'packs_on_home',
                    title: 'Checks before Home',
                    desc: 'HE-only miss → Error + fail URL. OTP-only → OTP then checks.',
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFunnelLayout(opt.id)}
                    className={`text-left p-3.5 rounded-lg border cursor-pointer ${
                      funnelLayout === opt.id
                        ? 'border-accent bg-accent-muted/30 ring-1 ring-accent'
                        : 'border-border bg-bg-elevated'
                    }`}
                  >
                    <div className="text-xs font-semibold text-fg">{opt.title}</div>
                    <div className="text-[11px] text-fg-muted mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
              <div className="flex justify-end">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => saveQuickField({ funnelLayout }, 'Landing layout saved')}
                >
                  Save landing layout
                </Button>
              </div>
            </div>

            <div className="surface-card p-5 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-fg">CG / home redirect URL</h3>
                <p className="text-xs text-fg-muted">
                  Used for None / CG via HOME modes or HE fallback. Supports {'{{msisdn}}'} /{' '}
                  {'{click_id}'}.
                </p>
              </div>
              <div className="flex gap-2">
                <Input
                  value={cgRedirectUrl}
                  onChange={(e) => setCgRedirectUrl(e.target.value)}
                  placeholder="https://dsdp-cg.example/path"
                />
                <Button
                  variant="primary"
                  onClick={() =>
                    saveQuickField({ cgRedirectUrl: cgRedirectUrl.trim() || null }, 'CG URL saved')
                  }
                >
                  Save
                </Button>
              </div>
            </div>

            <div className="surface-card p-5 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-fg">Success / content URL</h3>
                <p className="text-xs text-fg-muted">
                  Portal / content URL after a successful subscribe.
                </p>
              </div>
              <div className="flex gap-2">
                <Input
                  value={successRedirectUrl}
                  onChange={(e) => setSuccessRedirectUrl(e.target.value)}
                  placeholder="https://content.example/portal?msisdn={{msisdn}}"
                />
                <Button
                  variant="primary"
                  onClick={() =>
                    saveQuickField(
                      {
                        successRedirectUrl: successRedirectUrl.trim() || null,
                        successRedirectMode,
                      },
                      'Success URL saved',
                    )
                  }
                >
                  Save
                </Button>
              </div>
              <div className="text-xs font-medium text-fg-muted pt-1">After success</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  { id: 'thankyou', title: 'Show thank-you', desc: 'Show thank-you ~2s, then redirect.' },
                  { id: 'immediate', title: 'Redirect immediately', desc: 'Skip thank-you — go straight to portal.' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSuccessRedirectMode(opt.id)}
                    className={`text-left p-3 rounded-lg border cursor-pointer ${
                      successRedirectMode === opt.id
                        ? 'border-accent bg-accent-muted/30 ring-1 ring-accent'
                        : 'border-border bg-bg-elevated'
                    }`}
                  >
                    <div className="text-xs font-semibold text-fg">{opt.title}</div>
                    <div className="text-[11px] text-fg-muted mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="surface-card p-5 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-fg">Vendor CPA callback</h3>
                <p className="text-xs text-fg-muted">
                  Pending is queued here. Fire happens later when the operator hits /api/flow/callback.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  { id: 'confirm', title: 'On Confirm', desc: 'Queue when user clicks Confirm / subscribe.' },
                  { id: 'otp', title: 'On OTP verify', desc: 'Queue right after OTP verify.' },
                  { id: 'both', title: 'Both', desc: 'Upsert on OTP and Confirm click.' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPostbackRegisterAt(opt.id)}
                    className={`text-left p-3 rounded-lg border cursor-pointer ${
                      postbackRegisterAt === opt.id
                        ? 'border-accent bg-accent-muted/30 ring-1 ring-accent'
                        : 'border-border bg-bg-elevated'
                    }`}
                  >
                    <div className="text-xs font-semibold text-fg">{opt.title}</div>
                    <div className="text-[11px] text-fg-muted mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
              <div className="flex justify-end">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() =>
                    saveQuickField({ postbackRegisterAt }, 'Callback timing saved')
                  }
                >
                  Save callback timing
                </Button>
              </div>
            </div>

            <div className="surface-card p-5 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-fg">Offer Capping &amp; Traffic Fallback</h3>
                <p className="text-xs text-fg-muted">
                  Set conversion or click limits for this offer.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !cappingEnabled;
                  setCappingEnabled(next);
                  saveQuickField({ cappingEnabled: next }, `Capping ${next ? 'enabled' : 'disabled'}`);
                }}
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                  cappingEnabled ? 'bg-accent' : 'bg-border-strong'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                    cappingEnabled ? 'translate-x-4.5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {showVendorStats && (
              <div className="surface-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-fg">Vendor Traffic &amp; Postbacks</h3>
                    <p className="text-xs text-fg-muted">
                      Click Vendors above to assign vendors and configure Payout %.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <CampaignApiConfigModal
        isOpen={apiModalOpen}
        onClose={() => setApiModalOpen(false)}
        campaign={campaign}
      />
      <CampaignVendorsModal
        isOpen={vendorsModalOpen}
        onClose={() => setVendorsModalOpen(false)}
        campaignId={id}
      />
    </AdminLayout>
  );
}
