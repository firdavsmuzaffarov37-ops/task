import { cn } from '../utils/helpers';

const ILLUSTRATIONS = {
  tasks: (
    <svg viewBox="0 0 200 160" className="h-full w-full" fill="none">
      <ellipse cx="100" cy="146" rx="64" ry="6" className="fill-slate-200/80 dark:fill-white/[0.05]" />
      <rect x="46" y="20" width="108" height="118" rx="10" className="fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-white/15" strokeWidth="1.5" />
      <rect x="76" y="13" width="48" height="14" rx="4" className="fill-ink dark:fill-[#F3F1EC]" />
      {[48, 74, 100].map((y, i) => (
        <g key={y}>
          <circle cx="68" cy={y + 8} r="7" className={i === 0 ? 'fill-[#2D6A4F]' : 'stroke-slate-300 dark:stroke-slate-600'} strokeWidth="1.5" fill={i === 0 ? undefined : 'none'} />
          {i === 0 && <path d={`M64.5 ${y + 8}l2.5 2.5 4.5-4.5`} stroke="#FAF9F6" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />}
          <rect x="84" y={y + 3} width={i === 1 ? 42 : 54} height="4" rx="2" className="fill-slate-300 dark:fill-slate-600" />
          <rect x="84" y={y + 10} width={i === 2 ? 26 : 36} height="3" rx="1.5" className="fill-slate-200 dark:fill-slate-700" />
        </g>
      ))}
      <circle cx="156" cy="40" r="13" fill="#BE4E26" />
      <path d="M150.5 40h11M156 34.5v11" stroke="#FAF9F6" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  ),
  search: (
    <svg viewBox="0 0 200 160" className="h-full w-full" fill="none">
      <ellipse cx="100" cy="146" rx="56" ry="6" className="fill-slate-200/80 dark:fill-white/[0.05]" />
      <circle cx="90" cy="70" r="40" className="fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-white/15" strokeWidth="1.5" />
      <circle cx="90" cy="70" r="28" stroke="#181816" className="dark:stroke-[#F3F1EC]" strokeWidth="6" />
      <path d="M112 93l28 28" stroke="#BE4E26" strokeWidth="8" strokeLinecap="round" />
      <path d="M81 62l18 16M99 62L81 78" className="stroke-slate-300 dark:stroke-slate-600" strokeWidth="3" strokeLinecap="round" />
    </svg>
  ),
  completed: (
    <svg viewBox="0 0 200 160" className="h-full w-full" fill="none">
      <ellipse cx="100" cy="146" rx="56" ry="6" className="fill-slate-200/80 dark:fill-white/[0.05]" />
      <circle cx="100" cy="72" r="46" className="stroke-[#2D6A4F]/20" strokeWidth="1.5" strokeDasharray="4 4" />
      <circle cx="100" cy="72" r="34" fill="#2D6A4F" />
      <path d="M85 72l10 10 21-21" stroke="#FAF9F6" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="44" cy="44" r="3.5" fill="#BE4E26" opacity="0.65" />
      <circle cx="158" cy="52" r="4" fill="#B45309" opacity="0.55" />
    </svg>
  ),
  calendar: (
    <svg viewBox="0 0 200 160" className="h-full w-full" fill="none">
      <ellipse cx="100" cy="146" rx="56" ry="6" className="fill-slate-200/80 dark:fill-white/[0.05]" />
      <rect x="50" y="30" width="100" height="98" rx="10" className="fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-white/15" strokeWidth="1.5" />
      <path d="M50 40a10 10 0 0110-10h80a10 10 0 0110 10v14H50z" className="fill-ink dark:fill-[#F3F1EC]" />
      <rect x="72" y="23" width="5" height="14" rx="2.5" fill="#BE4E26" />
      <rect x="123" y="23" width="5" height="14" rx="2.5" fill="#BE4E26" />
      {[0, 1, 2].map((r) =>
        [0, 1, 2, 3].map((c) => (
          <rect
            key={`${r}-${c}`}
            x={64 + c * 20}
            y={68 + r * 18}
            width="12"
            height="10"
            rx="2.5"
            className={r === 1 && c === 2 ? 'fill-primary-500' : 'fill-slate-100 dark:fill-white/10'}
          />
        )),
      )}
    </svg>
  ),
};

export default function EmptyState({ type = 'tasks', title, message, action, className = '', small = false }) {
  return (
    <div className={cn('flex animate-fade-up flex-col items-center justify-center px-6 text-center', small ? 'py-8' : 'py-16', className)}>
      <div className={cn(small ? 'h-24 w-28' : 'h-36 w-44')}>{ILLUSTRATIONS[type]}</div>
      <h3 className={cn('mt-4 font-display font-semibold tracking-tight text-ink dark:text-[#F3F1EC]', small ? 'text-base' : 'text-xl')}>{title}</h3>
      {message && <p className="mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
