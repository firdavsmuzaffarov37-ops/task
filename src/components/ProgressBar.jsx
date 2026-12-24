import { cn } from '../utils/helpers';

export default function ProgressBar({
  value = 0,
  className = '',
  trackClassName = 'bg-slate-100 dark:bg-white/[0.08]',
  barClassName = 'bg-primary-500',
  size = 'sm',
  showLabel = false,
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const heights = { xs: 'h-1', sm: 'h-1.5', md: 'h-2.5' };
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div
        className={cn('w-full overflow-hidden rounded-full', heights[size], trackClassName)}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={cn('h-full rounded-full transition-all duration-500 ease-out', barClassName)} style={{ width: `${pct}%` }} />
      </div>
      {showLabel && <span className="w-10 text-right font-mono text-xs font-medium tabular-nums text-slate-600 dark:text-slate-300">{pct}%</span>}
    </div>
  );
}
