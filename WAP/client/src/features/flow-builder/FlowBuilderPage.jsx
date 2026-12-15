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
import { ArrowLeft, Save, RotateCcw } from 'lucide-react';
import Button from '../../shared/components/Button.jsx';
import { campaignsApi } from '../../services/api/campaigns.api.js';
import { FUNNEL_PAGE_TYPES } from '../../shared/constants.js';
import { useStore } from '../../store/useStore.js';
import { PageNode, StartEndNode } from './FlowNodes.jsx';
import { FlowSettingsDrawer } from './FlowSettingsDrawer.jsx';
import {
  START_NODE_ID,
  END_NODE_ID,
  defaultFlowForMode,
  getValidConditions,
  stripMetaNodes,
  withVisualStartEnd,
} from './flowGraph.util.js';

const nodeTypes = {
  pageNode: PageNode,
  startEndNode: StartEndNode,
};

export function FlowBuilderPage() {
  const { id, countryCode, operatorCode } = useParams();
  const navigate = useNavigate();
  const { addToast } = useStore();

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [settings, setSettings] = useState({
    verificationMode: 'BOTH',
    funnelLayout: 'classic',
    cgRedirectUrl: '',
    successRedirectUrl: '',
    successRedirectMode: 'thankyou',
    postbackRegisterAt: 'confirm',
  });
  const [startConfig, setStartConfig] = useState({
    runHe: true,
    runBlocklist: true,
    runChecksub: true,
  });
  const [entryPage, setEntryPage] = useState('HOME');
  const [selectedEdge, setSelectedEdge] = useState(null);
  const [saving, setSaving] = useState(false);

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
            ? {
                ...n,
                data: { ...n.data, onEditPage: handleEditPage, onDeleteNode: handleDeleteNode },
              }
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
    campaignsApi
      .getFlow(id)
      .then((res) => {
        setSettings({
          verificationMode: res.verificationMode || 'BOTH',
          funnelLayout: res.funnelLayout || 'classic',
          cgRedirectUrl: res.cgRedirectUrl || '',
          successRedirectUrl: res.successRedirectUrl || '',
          successRedirectMode: res.successRedirectMode || 'thankyou',
          postbackRegisterAt: res.postbackRegisterAt || 'confirm',
        });
        hydrateGraph(res.flowConfig, res.verificationMode);
      })
      .catch((err) => addToast(err.message, 'error'));
  }, [id, hydrateGraph, addToast]);

  const onConnect = useCallback(
    (params) => {
      if (params.source === START_NODE_ID || params.target === END_NODE_ID) return;
      const valid = getValidConditions(params.source, settings.verificationMode);
      const condition = valid[0] || 'DEFAULT';
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            id: `${params.source}-${condition}-${params.target}-${Date.now()}`,
            label: condition,
            data: { condition },
            style: { stroke: '#3b82f6', strokeWidth: 1.5 },
          },
          eds,
        ),
      );
    },
    [setEdges, settings.verificationMode],
  );

  const handleResetModeDefault = () => {
    const preset = defaultFlowForMode(settings.verificationMode);
    hydrateGraph(preset, settings.verificationMode);
    addToast(`Reset graph to ${settings.verificationMode} default`, 'info');
  };

  const handleAddNode = (pageType) => {
    if (nodes.some((n) => n.id === pageType)) return;
    setNodes((nds) => [
      ...nds,
      {
        id: pageType,
        type: 'pageNode',
        position: { x: 400, y: 260 },
        data: {
          pageType,
          isEntry: pageType === entryPage,
          onEditPage: handleEditPage,
          onDeleteNode: handleDeleteNode,
        },
      },
    ]);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const flowConfig = stripMetaNodes(nodes, edges, entryPage, startConfig);
      await campaignsApi.saveFlow(id, { ...settings, flowConfig });
      addToast('Flow graph saved', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const activePageNodes = nodes
    .filter((n) => n.type === 'pageNode')
    .map((n) => n.data?.pageType || n.id);
  const missingPageTypes = FUNNEL_PAGE_TYPES.filter((p) => !activePageNodes.includes(p.id));

  return (
    <div className="h-screen flex flex-col bg-bg-base">
      <header className="h-14 bg-bg-elevated border-b border-border px-4 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <Link to={basePath}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-3.5 h-3.5" />
              Campaign
            </Button>
          </Link>
          <div>
            <h1 className="text-sm font-semibold text-fg">Visual Flow Graph</h1>
            <p className="text-xs text-fg-muted">
              Drag nodes, connect handles, click edges to edit conditions
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {missingPageTypes.length > 0 && (
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) handleAddNode(e.target.value);
                e.target.value = '';
              }}
              className="h-8 rounded-md border border-border bg-bg-elevated px-2.5 text-xs font-medium text-fg"
            >
              <option value="" disabled>
                + Add Page Node
              </option>
              {missingPageTypes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          )}
          <Button variant="outline" size="sm" onClick={handleResetModeDefault}>
            <RotateCcw className="w-3.5 h-3.5" />
            Mode Default
          </Button>
          <Button variant="primary" size="sm" onClick={handleSave} disabled={saving}>
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Flow'}
          </Button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        <div className="flex-1 relative bg-bg-base">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onEdgeClick={(_evt, edge) => {
              if (!edge.data?.isMeta) setSelectedEdge(edge);
            }}
            nodeTypes={nodeTypes}
            fitView
          >
            <Background color="#e5e7eb" gap={16} />
            <Controls />
            <MiniMap />
          </ReactFlow>

          {selectedEdge && (
            <div className="surface-card absolute bottom-4 left-4 p-4 w-72 space-y-3 z-20">
              <div className="text-xs font-semibold text-fg">
                Edge: {selectedEdge.source} → {selectedEdge.target}
              </div>
              <select
                value={selectedEdge.data?.condition || 'DEFAULT'}
                onChange={(e) => {
                  const cond = e.target.value;
                  setEdges((eds) =>
                    eds.map((ed) =>
                      ed.id === selectedEdge.id
                        ? { ...ed, label: cond, data: { ...ed.data, condition: cond } }
                        : ed,
                    ),
                  );
                  setSelectedEdge((prev) =>
                    prev ? { ...prev, label: cond, data: { ...prev.data, condition: cond } } : null,
                  );
                }}
                className="w-full rounded-md border border-border bg-bg-elevated px-2.5 py-1.5 text-xs text-fg"
              >
                {getValidConditions(selectedEdge.source, settings.verificationMode).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <div className="flex justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setEdges((eds) => eds.filter((ed) => ed.id !== selectedEdge.id));
                    setSelectedEdge(null);
                  }}
                  className="font-medium text-danger hover:underline cursor-pointer"
                >
                  Delete Edge
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedEdge(null)}
                  className="font-medium text-fg-muted hover:underline cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>

        <FlowSettingsDrawer
          settings={settings}
          onChange={setSettings}
          startConfig={startConfig}
          onStartConfigChange={(next) => {
            setStartConfig(next);
            setNodes((nds) =>
              nds.map((n) =>
                n.id === START_NODE_ID ? { ...n, data: { ...n.data, startConfig: next } } : n,
              ),
            );
          }}
          entryPage={entryPage}
          onEntryPageChange={(nextEntry) => {
            setEntryPage(nextEntry);
            hydrateGraph(
              stripMetaNodes(nodes, edges, nextEntry, startConfig),
              settings.verificationMode,
            );
          }}
          availablePages={activePageNodes}
        />
      </div>
    </div>
  );
}
