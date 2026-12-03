import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useForensics } from '../context/ForensicContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useForensics();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const iconMap = {
          success: <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />,
          error: <XCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />,
          warning: <AlertTriangle className="h-4 w-4 text-orange-400 shrink-0 mt-0.5" />,
          info: <Info className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />,
        };

        return (
          <div
            key={toast.id}
            role="status"
            className="glass-panel rounded-xl p-3.5 shadow-lg transition-all duration-200 flex items-start gap-3"
          >
            {iconMap[toast.type]}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {toast.title}
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
