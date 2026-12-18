import { useCallback, useState } from 'react'
import { AlertTriangle, Check, ChevronDown, ChevronRight, Copy } from 'lucide-react'
import { formatDate } from '../../utils/date'
import { JsonBlock } from './JsonBlock'
import { getRequestPayload, statusClass } from './sessionEventHelpers'

export function ApiCallCard({ call, defaultOpen }) {
  const [open, setOpen] = useState(Boolean(defaultOpen))
  const [copiedUrl, setCopiedUrl] = useState(false)
  const summary = call.summary || {}

  const handleCopyUrl = useCallback(() => {
    if (!call.requestUrl) return
    navigator.clipboard.writeText(call.requestUrl)
    setCopiedUrl(true)
    setTimeout(() => setCopiedUrl(false), 2000)
  }, [call.requestUrl])

  const httpStatus = call.responseStatus
  const isHttpOk = httpStatus != null && httpStatus >= 200 && httpStatus < 300

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50/80 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          {open ? (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          )}
          <span className="text-xs font-black uppercase tracking-wide text-slate-800">
            {call.eventType?.replace(/_/g, ' ')}
          </span>
          {call.statusLabel && (
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${statusClass(call.statusLabel)}`}
            >
              {call.statusLabel}
            </span>
          )}
          {httpStatus != null && (
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border ${
                isHttpOk
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              HTTP {httpStatus}
            </span>
          )}
        </div>
        <span className="text-[11px] font-mono text-slate-400 shrink-0">
          {call.createdAt ? formatDate(call.createdAt) : '—'}
        </span>
      </button>

      {open && (
        <div className="px-4 pb-4 border-t border-slate-100 space-y-4 pt-3">
          {(call.callType === 'checksub' ||
            call.callType === 'priority' ||
            call.callType === 'subscribe' ||
            String(call.callType || '').startsWith('orange_bf') ||
            String(call.callType || '').startsWith('asiacell_')) && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50/70 p-3 rounded-lg border border-slate-100">
              {call.callType === 'priority' && summary.priority != null && (
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">priority</p>
                  <p className="text-xs font-semibold text-slate-800 mt-0.5">
                    #{summary.priority}
                    {summary.pageType ? ` · ${summary.pageType}` : ''}
                  </p>
                </div>
              )}
              {call.callType === 'subscribe' && summary.pack ? (
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">pack</p>
                  <p className="text-xs font-semibold text-slate-800 mt-0.5">{summary.pack}</p>
                </div>
              ) : null}
              <div>
                <p className="text-[10px] font-bold uppercase text-slate-400">currentStatus</p>
                <p className="text-xs font-semibold text-slate-800 mt-0.5">{summary.currentStatus || '—'}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase text-slate-400">subscriptionStatus</p>
                <p className="text-xs font-semibold text-slate-800 mt-0.5">
                  {summary.subscriptionStatus || '—'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase text-slate-400">serviceId</p>
                <p className="text-xs font-semibold text-slate-800 mt-0.5">{summary.serviceId || '—'}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase text-slate-400">responseCode</p>
                <p className="text-xs font-semibold text-slate-800 mt-0.5">
                  {summary.responseCode != null
                    ? String(summary.responseCode)
                    : httpStatus != null
                      ? String(httpStatus)
                      : '—'}
                </p>
              </div>
            </div>
          )}

          {String(call.callType || '').startsWith('asiacell') && summary && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50/70 p-3 rounded-lg border border-slate-100">
              <div>
                <p className="text-[10px] font-bold uppercase text-slate-400">operator</p>
                <p className="text-xs font-semibold text-slate-800 mt-0.5">
                  {summary.status || (summary.success === false ? 'FAILED' : 'SUCCESS')}
                </p>
              </div>
              {summary.pinRequestId ? (
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">pinRequestId</p>
                  <p className="text-xs font-semibold text-slate-800 mt-0.5 break-all">
                    {summary.pinRequestId}
                  </p>
                </div>
              ) : null}
              {summary.trackerRequestId ? (
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">trackerRequestId</p>
                  <p className="text-xs font-semibold text-slate-800 mt-0.5 break-all">
                    {summary.trackerRequestId}
                  </p>
                </div>
              ) : null}
              {summary.message ? (
                <div className="col-span-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">message</p>
                  <p className="text-xs font-semibold text-slate-800 mt-0.5">{summary.message}</p>
                </div>
              ) : null}
            </div>
          )}

          {summary.responseMessage && (
            <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md p-2">
              {summary.responseMessage}
            </p>
          )}

          {call.errorMessage && (
            <div className="flex items-start gap-2 p-2.5 rounded-lg bg-rose-50/80 border border-rose-200 text-rose-800 text-xs">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <span className="font-bold">Error: </span>
                <span>{call.errorMessage}</span>
              </div>
            </div>
          )}

          <div className="rounded-lg border border-slate-200 bg-slate-50/40 p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                  REQ
                </span>
                <span className="text-xs font-bold text-slate-800">Request</span>
              </div>
              {call.msisdn && (
                <span className="text-[11px] font-mono text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded">
                  MSISDN: <span className="font-semibold text-slate-900">{call.msisdn}</span>
                </span>
              )}
            </div>

            {call.requestUrl && (
              <div className="mb-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Request URL</span>
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="inline-flex items-center gap-1 text-[10px] text-slate-500 hover:text-slate-800 bg-white border border-slate-200 px-1.5 py-0.5 rounded cursor-pointer"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-600">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy URL</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[11px] font-mono text-blue-800 break-all bg-white rounded-md p-2 border border-blue-100 select-all">
                  {call.requestUrl}
                </p>
              </div>
            )}

            <JsonBlock
              value={getRequestPayload(call)}
              label="Request Body / Parameters"
              fallbackText={
                call.requestUrl
                  ? 'No body payload or parameters recorded'
                  : 'No request payload recorded'
              }
            />
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/40 p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5">
                <span
                  className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    isHttpOk ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  RES
                </span>
                <span className="text-xs font-bold text-slate-800">Response</span>
              </div>
              {httpStatus != null && (
                <span
                  className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded border ${
                    isHttpOk
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}
                >
                  HTTP {httpStatus}
                </span>
              )}
            </div>

            <JsonBlock
              value={call.responseBody}
              label="Response Body"
              fallbackText={
                call.errorMessage
                  ? `No response body received (${call.errorMessage})`
                  : 'No response body recorded'
              }
            />
          </div>
        </div>
      )}
    </div>
  )
}
