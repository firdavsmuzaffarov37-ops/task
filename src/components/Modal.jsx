import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { cn } from '../utils/helpers';

/** Accessible modal dialog with backdrop, ESC to close and scroll lock. */
export default function Modal({ open, onClose, title, description, children, size = 'md', hideClose = false }) {
  const { t } = useLanguage();
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  const widths = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl' };

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 animate-fade-in bg-ink/45 backdrop-blur-[2px]" onClick={onClose} />
      <div
        className={cn(
          'relative max-h-[92vh] w-full animate-scale-in overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-6 shadow-elevated scrollbar-thin dark:border-white/10 dark:bg-slate-900 sm:rounded-xl',
          widths[size],
        )}
      >
        {(title || !hideClose) && (
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              {title && <h2 className="font-display text-xl font-semibold tracking-tight text-ink dark:text-[#F3F1EC]">{title}</h2>}
              {description && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
            </div>
            {!hideClose && (
              <button onClick={onClose} className="icon-btn -mr-2 -mt-2 h-9 w-9" aria-label={t('common.closeDialog')}>
                <X size={18} />
              </button>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
