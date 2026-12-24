import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import Modal from './Modal';

const ConfirmContext = createContext(null);

/**
 * Promise-based confirmation dialog:
 *   const ok = await confirm({ title, message, confirmText, tone });
 */
export function ConfirmProvider({ children }) {
  const { t } = useLanguage();
  const [state, setState] = useState(null);
  const resolver = useRef(null);

  const confirm = useCallback(
    (opts) =>
      new Promise((resolve) => {
        resolver.current = resolve;
        setState({ title: t('common.areYouSure'), confirmText: t('common.delete'), tone: 'danger', ...opts });
      }),
    [t],
  );

  const close = (result) => {
    resolver.current?.(result);
    resolver.current = null;
    setState(null);
  };

  const danger = state?.tone === 'danger';

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal open={!!state} onClose={() => close(false)} size="sm" hideClose>
        {state && (
          <div className="text-center">
            <div
              className={`mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${
                danger ? 'bg-[#FCEEEB] text-danger dark:bg-red-500/10' : 'bg-[#FAF3E6] text-warning dark:bg-amber-500/10'
              }`}
            >
              {danger ? <Trash2 size={22} /> : <AlertTriangle size={22} />}
            </div>
            <h3 className="font-display text-xl font-semibold text-ink dark:text-[#F3F1EC]">{state.title}</h3>
            {state.message && <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{state.message}</p>}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button className="btn-secondary" onClick={() => close(false)}>
                {t('common.cancel')}
              </button>
              <button
                className={danger ? 'btn-danger' : 'btn-primary'}
                onClick={() => close(true)}
                autoFocus
              >
                {state.confirmText}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used within a ConfirmProvider');
  return ctx;
}
