import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useStore } from '../../store/useStore.js';

export function ToastContainer() {
  const { toasts, removeToast } = useStore();
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
      {toasts.map((t) => {
        const isErr = t.type === 'error';
        const isOk = t.type === 'success';
        return (
          <div
            key={t.id}
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
              isErr
                ? 'bg-red-50 border-red-200 text-red-800'
                : isOk
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            {isErr ? (
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            ) : isOk ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
            ) : (
              <Info className="w-4 h-4 shrink-0 text-indigo-500" />
            )}
            <span className="flex-1">{t.message}</span>
            <button
              type="button"
              onClick={() => removeToast(t.id)}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
