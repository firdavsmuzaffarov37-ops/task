import { getInitials, cn } from '../utils/helpers';

export function Logo({ collapsed = false, inverted = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <img
        src="/icon.png"
        alt="TaskFlow"
        width={36}
        height={36}
        className={cn(
          'h-9 w-9 shrink-0 rounded-[9px] object-contain shadow-soft',
          inverted ? 'ring-1 ring-white/15' : 'ring-1 ring-black/5 dark:ring-white/15',
        )}
      />
      {!collapsed && (
        <span className="font-sans text-[20px] font-extrabold tracking-[-0.025em]">
          <span className={cn(inverted ? 'text-[#F3F1EC]' : 'text-ink dark:text-[#F3F1EC]')}>Task</span>
          <span className="bg-gradient-to-r from-[#FF8A00] to-[#EA580C] bg-clip-text text-transparent">Flow</span>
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
