import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Flag, Pencil, Play, Trash2 } from 'lucide-react';

export const StartEndNode = memo(function StartEndNode({ data, selected }) {
  const isStart = data.kind === 'START';
  const checks = data.startConfig || {};

  return (
    <div
      className={`group relative px-3.5 py-3 rounded-xl border-2 min-w-[165px] text-center shadow-sm transition-all ${
        isStart
          ? selected
            ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200'
            : 'border-emerald-400 bg-emerald-50/90'
          : selected
            ? 'border-zinc-700 bg-zinc-100 ring-2 ring-zinc-300'
            : 'border-zinc-400 bg-zinc-50'
      }`}
    >
      {!isStart && (
        <Handle
          type="target"
          position={Position.Left}
          id="target"
          className="!w-3.5 !h-3.5 !bg-emerald-500 !border-2 !border-white !rounded-full"
          style={{ left: -7 }}
        />
      )}

      <div className="font-semibold text-xs text-zinc-800 flex items-center justify-center gap-1.5">
        {isStart ? (
          <Play className="w-3.5 h-3.5 text-emerald-600" />
        ) : (
          <Flag className="w-3.5 h-3.5 text-zinc-600" />
        )}
        {isStart ? 'START' : 'END'}
      </div>

      {isStart ? (
        <div className="mt-2 text-left space-y-0.5">
          <p className="text-[9px] font-semibold text-emerald-800 uppercase tracking-wide">
            Before first page
          </p>
          <ul className="text-[10px] text-zinc-600 leading-snug space-y-0.5">
            <li>{checks.runHe ? '✓' : '–'} Header enrichment (HE)</li>
            <li>{checks.runBlocklist ? '✓' : '–'} Blocklist check</li>
            <li>{checks.runChecksub ? '✓' : '–'} Check subscription</li>
          </ul>
        </div>
      ) : (
        <p className="text-[10px] text-zinc-500 mt-1 leading-snug">
          Funnel finished (thank you / blocked / error)
        </p>
      )}

      {isStart && (
        <Handle
          type="source"
          position={Position.Right}
          id="source"
          className="!w-3.5 !h-3.5 !bg-blue-500 !border-2 !border-white !rounded-full"
          style={{ right: -7 }}
        />
      )}
    </div>
  );
});

const FRIENDLY_LABELS = {
  HOME: 'Home',
  OTP: 'OTP',
  CONFIRM: 'Confirm',
  THANKYOU: 'Thank you',
  INPROGRESS: 'In progress',
  LOW_BALANCE: 'Low balance',
  BLOCKED: 'Blocked',
  ERROR: 'Error',
};

export const PageNode = memo(function PageNode({ data, selected }) {
  const pageType = data?.pageType || 'HOME';
  const label = data?.label || FRIENDLY_LABELS[pageType] || pageType;

  return (
    <div
      className={`group relative px-3 py-2.5 rounded-xl border-2 bg-blue-50/80 min-w-[145px] text-center shadow-sm transition-all ${
        selected ? 'border-blue-500 shadow-md ring-2 ring-blue-200' : 'border-zinc-300'
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        id="target"
        className="!w-3.5 !h-3.5 !bg-emerald-500 !border-2 !border-white !rounded-full"
        style={{ left: -7 }}
      />

      <div className="font-semibold text-xs text-zinc-800 flex items-center justify-center gap-1.5">
        {data.isEntry && (
          <span className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-emerald-500 text-white">
            Start
          </span>
        )}
        {label}
      </div>

      <div className="flex items-center justify-center gap-1.5 mt-2 nodrag nopan">
        {data.onEditPage && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              data.onEditPage(pageType);
            }}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-white border border-zinc-200 text-zinc-700 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-colors cursor-pointer"
          >
            <Pencil className="w-3 h-3" />
            Edit
          </button>
        )}
        {data.onDeleteNode && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              data.onDeleteNode(pageType);
            }}
            className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium bg-white border border-red-200 text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        )}
      </div>

      <div className="text-[9px] text-zinc-400 mt-1 leading-tight">
        Edit opens the HTML canvas
      </div>

      <Handle
        type="source"
        position={Position.Right}
        id="source"
        className="!w-3.5 !h-3.5 !bg-blue-500 !border-2 !border-white !rounded-full"
        style={{ right: -7 }}
      />
    </div>
  );
});
