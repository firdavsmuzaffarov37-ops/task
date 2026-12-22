import { cn } from '../utils/helpers';

const TONES = {
  primary: {
    icon: 'from-primary-500 to-secondary-500 shadow-primary-500/35',
    glow: 'bg-primary-500',
    line: 'from-primary-500 to-secondary-500',
  },
  success: {
    icon: 'from-green-400 to-emerald-600 shadow-green-500/35',
    glow: 'bg-success',
    line: 'from-green-400 to-emerald-500',
  },
  warning: {
    icon: 'from-amber-400 to-orange-500 shadow-amber-500/35',
    glow: 'bg-warning',
    line: 'from-amber-400 to-orange-500',
  },
  danger: {
    icon: 'from-red-400 to-rose-600 shadow-red-500/35',
    glow: 'bg-danger',
    line: 'from-red-400 to-rose-500',
  },
  info: {
    icon: 'from-sky-400 to-blue-600 shadow-sky-500/35',
    glow: 'bg-sky-500',
    line: 'from-sky-400 to-blue-500',
  },
};

export default function StatCard({ title, value, icon: Icon, tone = 'primary', hint, onClick, delay = 0 }) {
  const t = TONES[tone] || TONES.primary;
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      onClick={onClick}
      style={{ animationDelay: `${delay}ms` }}
      className={cn(
        'card group relative w-full animate-fade-up overflow-hidden p-5 text-left transition-all duration-300 hover:-translate-y-1 hover:border-primary-200/80 hover:shadow-xl hover:shadow-primary-500/10 dark:hover:border-primary-500/30 dark:hover:shadow-black/40',
        onClick && 'cursor-pointer',
      )}
    >
      {/* Top gradient accent bar on hover */}
      <span className={cn('absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r transition-transform duration-300 group-hover:scale-x-100', t.line)} />
      {/* Ambient corner glow */}
      <span className={cn('absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-10 blur-2xl transition-opacity duration-300 group-hover:opacity-30', t.glow)} />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-ink tabular-nums dark:text-white">{value}</p>
        </div>
        <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg transition-all duration-300 group-hover:rotate-6 group-hover:scale-110', t.icon)}>
          <Icon size={22} />
        </span>
      </div>
      {hint && <p className="relative mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">{hint}</p>}
    </Comp>
  );
}
