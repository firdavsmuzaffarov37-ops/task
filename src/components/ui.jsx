import { getInitials, cn } from '../utils/helpers';

export function Logo({ collapsed = false, inverted = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className={cn(
          'relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
          inverted
            ? 'bg-[#F3F1EC] text-ink'
            : 'bg-ink text-[#FAF9F6] dark:bg-[#F3F1EC] dark:text-ink',
        )}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
        <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-primary-500" />
      </div>
      {!collapsed && (
        <span
          className={cn(
            'font-display text-[20px] font-semibold tracking-tight',
            inverted ? 'text-[#F3F1EC]' : 'text-ink dark:text-[#F3F1EC]',
          )}
        >
          TaskFlow
        </span>
      )}
    </div>
  );
}

export function Avatar({ src, name, size = 40, className = '' }) {
  const style = { width: size, height: size, fontSize: Math.max(12, size * 0.36) };
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        style={style}
        className={cn('shrink-0 rounded-full object-cover ring-1 ring-slate-300/80 dark:ring-white/15', className)}
      />
    );
  }
  return (
    <div
      style={style}
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full bg-slate-200/90 font-semibold text-ink ring-1 ring-slate-300/80 dark:bg-slate-800 dark:text-[#F3F1EC] dark:ring-white/10',
        className,
      )}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  );
}

export function Badge({ className, children, dot }) {
  return (
    <span className={cn('badge', className)}>
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', dot)} />}
      {children}
    </span>
  );
}

export function Spinner({ className = 'h-4 w-4' }) {
  return (
    <svg className={cn('animate-spin', className)} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
