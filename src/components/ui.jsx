import { getInitials, cn } from '../utils/helpers';

export function Logo({ collapsed = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500 shadow-glow">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </div>
      {!collapsed && (
        <span className="text-xl font-extrabold tracking-tight text-ink dark:text-white">
          Task<span className="bg-gradient-to-r from-primary-500 to-secondary-500 bg-clip-text text-transparent">Flow</span>
        </span>
      )}
    </div>
  );
}

export function Avatar({ src, name, size = 40, className = '' }) {
  const style = { width: size, height: size, fontSize: Math.max(12, size * 0.38) };
  if (src) {
    return <img src={src} alt={name} style={style} className={cn('shrink-0 rounded-full object-cover ring-2 ring-white dark:ring-slate-900', className)} />;
  }
  return (
    <div
      style={style}
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 font-bold text-white ring-2 ring-white dark:ring-slate-900',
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
