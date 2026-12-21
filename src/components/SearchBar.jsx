import { Search, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { cn } from '../utils/helpers';

export default function SearchBar({ value, onChange, placeholder, className = '', onSubmit, autoFocus }) {
  const { t } = useLanguage();
  const ph = placeholder ?? t('common.searchPlaceholder');
  return (
    <form
      className={cn('relative', className)}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.(value);
      }}
      role="search"
    >
      <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={ph}
        autoFocus={autoFocus}
        aria-label={ph}
        className="input pl-10 pr-9"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700"
          aria-label={t('common.clearSearch')}
        >
          <X size={14} />
        </button>
      )}
    </form>
  );
}
