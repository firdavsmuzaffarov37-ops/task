import { cn } from '../utils/helpers';

export default function ProgressBar({
  value = 0,
  className = '',
  trackClassName = 'bg-slate-100 dark:bg-slate-800',
  barClassName = 'bg-gradient-to-r from-primary-500 to-secondary-500',
  size = 'sm',
  showLabel = false,
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const heights = { xs: 'h-1', sm: 'h-2', md: 'h-3' };
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div
        className={cn('w-full overflow-hidden rounded-full', heights[size], trackClassName)}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={cn('h-full rounded-full transition-all duration-700 ease-out', barClassName)} style={{ width: `${pct}%` }} />
      </div>
      {showLabel && <span className="w-10 text-right text-xs font-semibold text-slate-600 dark:text-slate-300">{pct}%</span>}
    </div>
  );
}
