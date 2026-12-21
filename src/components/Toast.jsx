import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const ToastContext = createContext(null);

const ICONS = {
  success: { Icon: CheckCircle2, cls: 'text-success bg-green-50 dark:bg-green-500/10', bar: 'bg-success' },
  error: { Icon: XCircle, cls: 'text-danger bg-red-50 dark:bg-red-500/10', bar: 'bg-danger' },
  warning: { Icon: AlertTriangle, cls: 'text-warning bg-amber-50 dark:bg-amber-500/10', bar: 'bg-warning' },
  info: { Icon: Info, cls: 'text-primary-500 bg-primary-50 dark:bg-primary-500/10', bar: 'bg-primary-500' },
};

export function ToastProvider({ children }) {
  const { t } = useLanguage();
  const [toasts, setToasts] = useState([]);
  const timers = useRef({});

  const dismiss = useCallback((id) => {
    clearTimeout(timers.current[id]);
    delete timers.current[id];
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const toast = useCallback(
    (message, type = 'success', { title, duration = 3500 } = {}) => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((t) => [...t.slice(-3), { id, message, type, title, duration }]);
      timers.current[id] = setTimeout(() => dismiss(id), duration);
      return id;
    },
    [dismiss],
  );

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-4 sm:items-end"
      >
        {toasts.map(({ id, message, type, title, duration }) => {
          const { Icon, cls, bar } = ICONS[type] || ICONS.info;
          return (
            <div
              key={id}
              role="status"
              className="pointer-events-auto relative flex w-full max-w-sm animate-slide-in items-start gap-3 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 pr-10 shadow-xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900"
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${cls}`}>
                <Icon size={18} />
              </span>
              <div className="min-w-0 pt-0.5">
                {title && <p className="text-sm font-semibold text-ink dark:text-white">{title}</p>}
                <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p>
              </div>
              <button
                onClick={() => dismiss(id)}
                className="absolute right-2 top-2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                aria-label={t('common.dismissNotification')}
              >
                <X size={14} />
              </button>
              <span
                className={`absolute bottom-0 left-0 h-0.5 ${bar}`}
                style={{ animation: `toastbar ${duration}ms linear forwards` }}
              />
            </div>
          );
        })}
      </div>
      <style>{'@keyframes toastbar{from{width:100%}to{width:0}}'}</style>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}
