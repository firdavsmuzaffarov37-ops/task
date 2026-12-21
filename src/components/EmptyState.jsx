import { cn } from '../utils/helpers';

const ILLUSTRATIONS = {
  tasks: (
    <svg viewBox="0 0 200 160" className="h-full w-full" fill="none">
      <ellipse cx="100" cy="148" rx="70" ry="8" className="fill-slate-200 dark:fill-slate-800" />
      <rect x="45" y="20" width="110" height="120" rx="14" className="fill-white stroke-slate-200 dark:fill-slate-800 dark:stroke-slate-700" strokeWidth="2" />
      <rect x="75" y="12" width="50" height="16" rx="8" fill="url(#eg1)" />
      {[48, 74, 100].map((y, i) => (
        <g key={y}>
          <rect x="60" y={y} width="16" height="16" rx="5" className={i === 0 ? 'fill-primary-500' : 'stroke-slate-300 dark:stroke-slate-600'} strokeWidth="2" fill={i === 0 ? undefined : 'none'} />
          {i === 0 && <path d={`M64 ${y + 8}l3 3 6-6`} stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
          <rect x="84" y={y + 3} width={i === 1 ? 44 : 56} height="4" rx="2" className="fill-slate-200 dark:fill-slate-600" />
          <rect x="84" y={y + 10} width={i === 2 ? 28 : 36} height="3" rx="1.5" className="fill-slate-100 dark:fill-slate-700" />
        </g>
      ))}
      <circle cx="158" cy="40" r="14" fill="url(#eg1)" opacity="0.9" />
      <path d="M152 40h12M158 34v12" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="36" cy="60" r="4" className="fill-secondary-500" opacity="0.4" />
      <circle cx="170" cy="110" r="3" className="fill-primary-500" opacity="0.4" />
      <defs>
        <linearGradient id="eg1" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#6366F1" />
          <stop offset="1" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
    </svg>
  ),
  search: (
    <svg viewBox="0 0 200 160" className="h-full w-full" fill="none">
      <ellipse cx="100" cy="148" rx="60" ry="7" className="fill-slate-200 dark:fill-slate-800" />
      <circle cx="90" cy="70" r="42" className="fill-white stroke-slate-200 dark:fill-slate-800 dark:stroke-slate-700" strokeWidth="2" />
      <circle cx="90" cy="70" r="30" stroke="url(#eg2)" strokeWidth="8" />
      <path d="M113 95l30 30" stroke="url(#eg2)" strokeWidth="12" strokeLinecap="round" />
      <path d="M80 62l20 16M100 62L80 78" className="stroke-slate-300 dark:stroke-slate-600" strokeWidth="4" strokeLinecap="round" />
      <defs>
        <linearGradient id="eg2" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#6366F1" />
          <stop offset="1" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
    </svg>
  ),
  completed: (
    <svg viewBox="0 0 200 160" className="h-full w-full" fill="none">
      <ellipse cx="100" cy="148" rx="60" ry="7" className="fill-slate-200 dark:fill-slate-800" />
      <path d="M100 18l12 8 14-1 5 13 12 8-4 14 4 14-12 8-5 13-14-1-12 8-12-8-14 1-5-13-12-8 4-14-4-14 12-8 5-13 14 1z" fill="url(#eg3)" opacity="0.15" />
      <circle cx="100" cy="70" r="38" fill="url(#eg3)" />
      <path d="M82 70l12 12 24-24" stroke="white" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="40" cy="40" r="4" fill="#22C55E" opacity="0.5" />
      <circle cx="162" cy="50" r="5" fill="#F59E0B" opacity="0.5" />
      <circle cx="155" cy="115" r="3" fill="#8B5CF6" opacity="0.5" />
      <defs>
        <linearGradient id="eg3" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#22C55E" />
          <stop offset="1" stopColor="#10B981" />
        </linearGradient>
      </defs>
    </svg>
  ),
  calendar: (
    <svg viewBox="0 0 200 160" className="h-full w-full" fill="none">
      <ellipse cx="100" cy="148" rx="60" ry="7" className="fill-slate-200 dark:fill-slate-800" />
      <rect x="50" y="30" width="100" height="100" rx="14" className="fill-white stroke-slate-200 dark:fill-slate-800 dark:stroke-slate-700" strokeWidth="2" />
      <path d="M50 44a14 14 0 0114-14h72a14 14 0 0114 14v12H50z" fill="url(#eg4)" />
      <rect x="72" y="22" width="6" height="18" rx="3" className="fill-slate-400" />
      <rect x="122" y="22" width="6" height="18" rx="3" className="fill-slate-400" />
      {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => (
        <rect key={`${r}-${c}`} x={64 + c * 20} y={68 + r * 18} width="12" height="10" rx="3" className={r === 1 && c === 2 ? 'fill-primary-500' : 'fill-slate-100 dark:fill-slate-700'} />
      )))}
      <defs>
        <linearGradient id="eg4" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#6366F1" />
          <stop offset="1" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
    </svg>
  ),
};

export default function EmptyState({ type = 'tasks', title, message, action, className = '', small = false }) {
  return (
    <div className={cn('flex animate-fade-up flex-col items-center justify-center px-6 text-center', small ? 'py-8' : 'py-16', className)}>
      <div className={cn(small ? 'h-24 w-28' : 'h-40 w-48')}>{ILLUSTRATIONS[type]}</div>
      <h3 className={cn('mt-4 font-bold text-ink dark:text-white', small ? 'text-base' : 'text-lg')}>{title}</h3>
      {message && <p className="mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
