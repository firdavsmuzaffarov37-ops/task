import { cn } from '../utils/helpers';

const TONES = {
  primary: { icon: 'from-primary-500 to-secondary-500 shadow-primary-500/30', glow: 'bg-primary-500' },
  success: { icon: 'from-green-400 to-emerald-600 shadow-green-500/30', glow: 'bg-success' },
  warning: { icon: 'from-amber-400 to-orange-500 shadow-amber-500/30', glow: 'bg-warning' },
  danger: { icon: 'from-red-400 to-rose-600 shadow-red-500/30', glow: 'bg-danger' },
  info: { icon: 'from-sky-400 to-blue-600 shadow-sky-500/30', glow: 'bg-sky-500' },
};

export default function StatCard({ title, value, icon: Icon, tone = 'primary', hint, onClick, delay = 0 }) {
  const t = TONES[tone] || TONES.primary;
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      onClick={onClick}
      style={{ animationDelay: `${delay}ms` }}
      className={cn(
        'card group relative w-full animate-fade-up overflow-hidden p-5 text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-200/60 dark:hover:shadow-black/30',
        onClick && 'cursor-pointer',
      )}
    >
      <span className={cn('absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-10 blur-2xl transition-opacity group-hover:opacity-25', t.glow)} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-ink dark:text-white">{value}</p>
        </div>
        <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3', t.icon)}>
          <Icon size={22} />
        </span>
      </div>
      {hint && <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
    </Comp>
  );
}
