import { Link2, Pencil, Plus, Trash2 } from 'lucide-react'
import Button from '../ui/Button'
import { PAGE_TYPE_LABELS } from '../../services/api/campaigns'
import { conditionLabel } from './flowConditions'
import { isNullIdentityMode } from './verificationModes'
import { END_NODE_ID, START_NODE_ID } from './startConfig'
import { PAGE_TYPES, orangeBfPageLabel } from './flowBuilderUtils'

export function FlowSidebarInspector({
  canvasHeight,
  selectedNode,
  selectedNodeId,
  setSelectedNodeId,
  editNode,
  removeNode,
  mode,
  startConfig,
  patchStartConfig,
  pageNodes,
  newConnSource,
  setNewConnSource,
  newConnTarget,
  setNewConnTarget,
  newConnCondition,
  setNewConnCondition,
  newConnConditionOptions,
  addConnection,
  edges,
  nodeLabel,
  removeEdge,
  setEdgeCondition,
  getEdgeConditionOptions,
  existingPageTypes,
  addNode,
}) {
  const startCheckRows = [
    {
      key: 'runHe',
      label: 'Header enrichment (HE)',
      hint: 'Resolve MSISDN before showing the first page',
      disabled: mode === 'OTP_ONLY' || mode === 'ORANGE_BF' || isNullIdentityMode(mode),
    },
    {
      key: 'runBlocklist',
      label: 'Blocklist check',
      hint: 'If blocked → BLOCKED page',
    },
    {
      key: 'runChecksub',
      label: 'Check subscription',
      hint: 'If already active → Thank you / redirect',
    },
  ]

  return (
    <div
      className="flex flex-col gap-3 lg:sticky lg:top-4 overflow-y-auto"
      style={{ maxHeight: canvasHeight }}
    >
      {selectedNode && selectedNode.id !== START_NODE_ID && (
        <div className="surface-card p-3 shrink-0 border border-accent/30 bg-accent-muted/20">
          {selectedNode.id === END_NODE_ID ? (
            <>
              <p className="text-[11px] font-medium text-fg-muted mb-2">END</p>
              <p className="text-xs text-fg-muted leading-snug">
                Outcomes (Thank you, blocked, error, …) connect here. No settings — this is the visual
                finish of the funnel.
              </p>
            </>
          ) : (
            <>
              <p className="text-[11px] font-medium text-fg-muted mb-2">Selected page</p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-fg">{selectedNode.data.label}</span>
                <span className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => editNode(selectedNode.data.pageType)}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeNode(selectedNode.id)}
                    title="Remove from flow"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-danger" />
                  </Button>
                </span>
              </div>
            </>
          )}
        </div>
      )}

      <div
        className="surface-card p-3 shrink-0 border border-emerald-300/50 bg-emerald-50/40"
        data-testid="flow-start-checks"
      >
        <p className="text-[11px] font-medium text-fg-muted mb-2">START — before first page</p>
        <p className="text-xs text-fg-muted mb-3 leading-snug">
          These run on landing (detect) before HOME / OTP is shown. Partner API URLs still come from Campaign
          API settings.
        </p>
        <div className="space-y-2">
          {startCheckRows.map((row) => (
            <label
              key={row.key}
              className={`flex items-start gap-2 rounded-lg border border-border bg-bg-elevated px-2.5 py-2 ${
                row.disabled ? 'opacity-50' : ''
              }`}
            >
              <input
                type="checkbox"
                className="mt-0.5"
                checked={Boolean(startConfig[row.key])}
                disabled={row.disabled}
                onChange={(e) => patchStartConfig({ [row.key]: e.target.checked })}
              />
              <span>
                <span className="text-xs font-semibold text-fg block">{row.label}</span>
                <span className="text-[11px] text-fg-muted leading-snug">
                  {row.disabled ? `Locked off for ${mode} mode` : row.hint}
                </span>
              </span>
            </label>
          ))}
        </div>
        {(mode === 'HEADER_INJECTION' || mode === 'BOTH') && (
          <p className="text-[11px] text-fg-muted mt-3 leading-snug">
            Tip: HE campaigns usually design HOME for “number already known → Subscribe API”. OTP_ONLY
            campaigns use a different HOME that asks for PIN.
          </p>
        )}
      </div>

      <div className="surface-card p-4 flex flex-col shrink-0">
        <h3 className="text-sm font-semibold text-fg mb-1">Connections</h3>
        <p className="text-xs text-fg-muted mb-3">Set flow paths here. Drag nodes only to reposition.</p>

        <div className="rounded-lg border border-accent/40 bg-accent-muted/30 p-3 mb-3 space-y-2">
          <p className="text-xs font-medium text-fg">Add connection</p>
          <label className="block">
            <span className="text-[11px] text-fg-muted">From</span>
            <select
              className="mt-0.5 w-full text-xs border border-border rounded-md px-2 py-1.5 bg-bg-base"
              value={newConnSource}
              onChange={(ev) => setNewConnSource(ev.target.value)}
            >
              <option value="">Select page...</option>
              {pageNodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.data.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] text-fg-muted">To</span>
            <select
              className="mt-0.5 w-full text-xs border border-border rounded-md px-2 py-1.5 bg-bg-base"
              value={newConnTarget}
              onChange={(ev) => setNewConnTarget(ev.target.value)}
            >
              <option value="">Select page...</option>
              {pageNodes
                .filter((n) => n.id !== newConnSource)
                .map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.data.label}
                  </option>
                ))}
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] text-fg-muted">When</span>
            <select
              className="mt-0.5 w-full text-xs border border-border rounded-md px-2 py-1.5 bg-bg-base"
              value={newConnCondition}
              onChange={(ev) => setNewConnCondition(ev.target.value)}
              disabled={!newConnSource}
            >
              {newConnConditionOptions.map((c) => (
                <option key={c} value={c}>
                  {conditionLabel(c)}
                </option>
              ))}
            </select>
          </label>
          <Button
            variant="primary"
            size="sm"
            className="w-full"
            onClick={addConnection}
            disabled={!newConnSource || !newConnTarget}
          >
            <Link2 className="w-3.5 h-3.5" />
            Add connection
          </Button>
        </div>

        <div className="max-h-40 overflow-y-auto space-y-2 pr-0.5">
          {edges.map((e) => (
            <div key={e.id} className="rounded-lg border border-border p-2">
              <div className="flex items-center justify-between text-xs text-fg-muted mb-1.5">
                <span>
                  {nodeLabel(e.source)} → {nodeLabel(e.target)}
                </span>
                <button
                  type="button"
                  onClick={() => removeEdge(e.id)}
                  className="text-danger hover:opacity-70 cursor-pointer"
                  title="Delete connection"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <select
                className="w-full text-xs border border-border rounded-md px-2 py-1 bg-bg-base"
                value={e.data?.condition || 'DEFAULT'}
                onChange={(ev) => setEdgeCondition(e.id, ev.target.value)}
              >
                {getEdgeConditionOptions(e.source, e.data?.condition).map((c) => (
                  <option key={c} value={c}>
                    {conditionLabel(c)}
                  </option>
                ))}
              </select>
            </div>
          ))}
          {edges.length === 0 && (
            <p className="text-xs text-fg-muted">
              No connections yet. Use the form above or blue dot → green dot on canvas.
            </p>
          )}
        </div>
      </div>

      <div className="surface-card p-3 shrink-0">
        <div className="flex items-center justify-between gap-2 mb-2">
          <h3 className="text-sm font-semibold text-fg">Pages</h3>
          <span className="text-[11px] text-fg-muted">{pageNodes.length} in flow</span>
        </div>
        <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
          {pageNodes.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setSelectedNodeId(n.id)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs border transition-colors cursor-pointer ${
                selectedNodeId === n.id
                  ? 'border-accent bg-accent-muted text-fg font-medium'
                  : 'border-border bg-bg-subtle text-fg-muted hover:border-fg-muted'
              }`}
            >
              {n.data.label}
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation()
                  editNode(n.data.pageType)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.stopPropagation()
                    editNode(n.data.pageType)
                  }
                }}
                className="p-0.5 rounded hover:bg-bg-muted"
                title="Edit"
              >
                <Pencil className="w-3 h-3" />
              </span>
            </button>
          ))}
          {pageNodes.length === 0 && <p className="text-xs text-fg-muted">No pages yet.</p>}
        </div>
        <div className="flex flex-wrap gap-1.5 mt-2 pt-2 border-t border-border">
          {PAGE_TYPES.filter((pt) => !existingPageTypes.has(pt)).map((pt) => (
            <Button key={pt} variant="outline" size="sm" onClick={() => addNode(pt)}>
              <Plus className="w-3 h-3" />
              {mode === 'ORANGE_BF' ? orangeBfPageLabel(pt) : PAGE_TYPE_LABELS[pt] || pt}
            </Button>
          ))}
        </div>
      </div>
    </div>
  )
}
