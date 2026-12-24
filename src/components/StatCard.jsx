import { cn } from '../utils/helpers';

const TONES = {
  primary: {
    icon: 'bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-300',
    dot: 'bg-primary-500',
  },
  success: {
    icon: 'bg-[#ECF4F0] text-success dark:bg-emerald-500/10 dark:text-emerald-400',
    dot: 'bg-success',
  },
  warning: {
    icon: 'bg-[#FAF3E6] text-warning dark:bg-amber-500/10 dark:text-amber-400',
    dot: 'bg-warning',
  },
  danger: {
    icon: 'bg-[#FCEEEB] text-danger dark:bg-red-500/10 dark:text-red-400',
    dot: 'bg-danger',
  },
  info: {
    icon: 'bg-[#EEF3F8] text-[#234E70] dark:bg-sky-500/10 dark:text-sky-300',
    dot: 'bg-[#2B6CB0]',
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
        'card w-full animate-fade-up p-5 text-left transition-colors duration-150',
        onClick && 'cursor-pointer hover:border-slate-300 dark:hover:border-white/15',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{title}</p>
        <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-md', t.icon)}>
          <Icon size={15} />
        </span>
      </div>
      <p className="mt-2.5 font-mono text-[28px] font-semibold leading-none tracking-tight tabular-nums text-ink dark:text-[#F3F1EC]">
        {value}
      </p>
      {hint && (
        <p className="mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-2.5 text-xs text-slate-500 dark:border-white/[0.06] dark:text-slate-400">
          <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', t.dot)} />
          <span className="truncate">{hint}</span>
        </p>
      )}
    </Comp>
  );
}
