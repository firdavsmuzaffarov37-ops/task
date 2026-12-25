import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  ListChecks,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTasks } from '../context/TaskContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import StatCard from '../components/StatCard';
import ProgressBar from '../components/ProgressBar';
import EmptyState from '../components/EmptyState';
import TaskModal from '../components/TaskModal';
import { useTaskActions } from '../components/TaskCard';
import { Badge } from '../components/ui';
import {
  CATEGORY_DOT,
  CATEGORY_STYLES,
  PRIORITY_STYLES,
  STATUS_DOT,
  STATUS_STYLES,
  cn,
  getCategoryData,
  getPriorityData,
  getWeeklyData,
  todayISO,
} from '../utils/helpers';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-elevated dark:border-white/10 dark:bg-slate-900">
      {label && <p className="mb-1 font-mono text-[11px] font-semibold text-ink dark:text-[#F3F1EC]">{label}</p>}
      {payload.map((p) => (
        <p key={p.dataKey || p.name} className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.payload?.fill }} />
          <span className="capitalize">{p.name}:</span>
          <span className="font-mono font-semibold text-ink dark:text-[#F3F1EC]">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

function SectionCard({ title, subtitle, action, children, className = '' }) {
  return (
    <section className={cn('card animate-fade-up p-5 sm:p-6', className)}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-[17px] font-semibold tracking-[-0.01em] text-ink dark:text-[#F3F1EC]">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function ViewAll({ to }) {
  const { t } = useLanguage();
  return (
    <Link to={to} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 transition-colors hover:text-primary-500 dark:text-slate-400 dark:hover:text-primary-300">
      {t('common.viewAll')} <ArrowRight size={13} />
    </Link>
  );
}

export default function Dashboard() {
  const { tasks, stats, profile, isDark } = useTasks();
  const { user } = useAuth();
  const { t, tCategory, tPriority, tStatus, formatDate, getGreeting, getDueInfo, getWeekdayShort } = useLanguage();
  const { toggle } = useTaskActions();
  const navigate = useNavigate();
  const [quickAdd, setQuickAdd] = useState(false);

  const weekly = useMemo(
    () =>
      getWeeklyData(tasks).map((d) => ({
        ...d,
        day: getWeekdayShort(d.date),
      })),
    [tasks, getWeekdayShort],
  );
  const priorityData = useMemo(
    () =>
      getPriorityData(tasks).map((p) => ({
        ...p,
        name: tPriority(p.name),
      })),
    [tasks, tPriority],
  );
  const categoryData = useMemo(() => getCategoryData(tasks), [tasks]);
  const weeklyCompleted = weekly.reduce((s, d) => s + d.completed, 0);

  const recent = useMemo(() => [...tasks].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5), [tasks]);
  const upcoming = useMemo(
    () =>
      tasks
        .filter((tItem) => tItem.status !== 'Completed' && tItem.dueDate)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 5),
    [tasks],
  );

  const today = todayISO();
  const todayTasks = tasks.filter((tItem) => tItem.dueDate === today);
  const todayDone = todayTasks.filter((tItem) => tItem.status === 'Completed').length;

  const pieData = [
    { name: tStatus('Completed'), value: stats.completed, fill: '#2D6A4F' },
    { name: tStatus('In Progress'), value: stats.inProgress, fill: '#BE4E26' },
    { name: tStatus('To Do'), value: stats.pending - stats.inProgress, fill: isDark ? '#2A2926' : '#E5E2DA' },
  ];
  const chartPieData = stats.total ? pieData : [{ name: '—', value: 1, fill: isDark ? '#242320' : '#ECE9E1' }];

  const axis = {
    stroke: isDark ? '#736E65' : '#8A847A',
    fontSize: 11,
    fontFamily: '"JetBrains Mono", monospace',
  };
  const grid = isDark ? '#242320' : '#ECE9E1';
  const fallbackName = user?.user_metadata?.name || user?.email?.split('@')[0] || '';
  const firstName = (profile.name || fallbackName).trim().split(/\s+/)[0] || '';

  return (
    <div className="space-y-6">
      {/* Editorial Briefing Header */}
      <section className="flex flex-col gap-6 border-b border-slate-200/90 pb-6 dark:border-white/[0.08] lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-primary-500 dark:text-primary-300">
            {formatDate(new Date(), { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-[-0.02em] text-ink dark:text-[#F3F1EC] sm:text-4xl">
            {firstName ? `${getGreeting()}, ${firstName}.` : `${getGreeting()}.`}
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-slate-600 dark:text-slate-400">
            {stats.overdue > 0
              ? t('dashboard.heroOverdue', { count: stats.overdue })
              : stats.pending > 0
                ? t('dashboard.heroPending', { count: stats.pending })
                : t('dashboard.heroAllDone')}
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button onClick={() => setQuickAdd(true)} className="btn-primary">
              <Plus size={16} /> {t('dashboard.quickAdd')}
            </button>
            <Link to="/tasks" className="btn-secondary">
              {t('dashboard.viewMyTasks')}
            </Link>
          </div>
        </div>

        {/* Today's Ledger Card */}
        <div className="card w-full p-4 lg:w-80">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{t('dashboard.todayProgress')}</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-ink dark:text-[#F3F1EC]">
                {todayDone}
                <span className="text-sm font-normal text-slate-400">/{todayTasks.length}</span>
              </p>
            </div>
            <div className="border-l border-slate-100 pl-4 dark:border-white/[0.06]">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{t('dashboard.productivity')}</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-primary-500 dark:text-primary-300">
                {stats.productivity}%
              </p>
            </div>
          </div>
          <ProgressBar
            value={todayTasks.length ? (todayDone / todayTasks.length) * 100 : stats.productivity}
            size="xs"
            className="mt-3.5"
            barClassName="bg-primary-500"
          />
        </div>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 xl:grid-cols-4">
        <StatCard title={t('dashboard.totalTasks')} value={stats.total} icon={ListChecks} tone="primary" hint={t('dashboard.inProgressHint', { count: stats.inProgress })} onClick={() => navigate('/tasks')} />
        <StatCard title={t('common.completed')} value={stats.completed} icon={CheckCircle2} tone="success" hint={t('dashboard.weeklyDoneHint', { count: weeklyCompleted })} onClick={() => navigate('/completed')} delay={50} />
        <StatCard title={t('common.pending')} value={stats.pending} icon={Clock} tone="warning" hint={t('dashboard.pendingHint')} onClick={() => navigate('/tasks?status=pending')} delay={100} />
        <StatCard title={t('common.overdue')} value={stats.overdue} icon={AlertTriangle} tone="danger" hint={stats.overdue ? t('dashboard.overdueHintYes') : t('dashboard.overdueHintNo')} onClick={() => navigate('/tasks?status=overdue')} delay={150} />
      </div>

      {/* Charts row 1 */}
      <div className="grid gap-5 lg:grid-cols-3">
        <SectionCard
          title={t('dashboard.weeklyTitle')}
          subtitle={t('dashboard.weeklySubtitle')}
          className="lg:col-span-2"
          action={
            <span className="inline-flex items-center gap-1 rounded-md bg-[#ECF4F0] px-2 py-1 font-mono text-[11px] font-medium text-[#23533D] ring-1 ring-inset ring-[#CFE3D8] dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/20">
              <TrendingUp size={13} /> {t('dashboard.weeklyDoneBadge', { count: weeklyCompleted })}
            </span>
          }
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weekly} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="gCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#BE4E26" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="#BE4E26" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
                <XAxis dataKey="day" tickLine={false} axisLine={false} {...axis} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} {...axis} />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#BE4E26', strokeDasharray: 3 }} />
                <Area
                  type="monotone"
                  dataKey="created"
                  name={t('dashboard.chartCreated')}
                  stroke={isDark ? '#A39E93' : '#736E65'}
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  fill="none"
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name={t('dashboard.chartCompleted')}
                  stroke="#BE4E26"
                  strokeWidth={2}
                  fill="url(#gCompleted)"
                  activeDot={{ r: 5, fill: '#BE4E26', stroke: '#FAF9F6', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title={t('dashboard.completionTitle')} subtitle={t('dashboard.completionSubtitle')}>
          <div className="relative h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={chartPieData} dataKey="value" nameKey="name" innerRadius="70%" outerRadius="94%" paddingAngle={stats.total ? 2 : 0} cornerRadius={4} stroke="none" startAngle={90} endAngle={-270}>
                  {chartPieData.map((d) => (
                    <Cell key={d.name} fill={d.fill} />
                  ))}
                </Pie>
                {stats.total > 0 && <Tooltip content={<ChartTooltip />} />}
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-2xl font-semibold tabular-nums text-ink dark:text-[#F3F1EC]">{stats.productivity}%</span>
              <span className="text-[11px] text-slate-500">{t('dashboard.completedLabel')}</span>
            </div>
          </div>
          <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 dark:border-white/[0.06]">
            {pieData.map((d) => (
              <div key={d.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <span className="h-2 w-2 rounded-full" style={{ background: d.fill }} /> {d.name}
                </span>
                <span className="font-mono font-semibold tabular-nums text-ink dark:text-[#F3F1EC]">{d.value}</span>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* Charts row 2 */}
      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard title={t('dashboard.priorityTitle')} subtitle={t('dashboard.prioritySubtitle')}>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke={grid} vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} {...axis} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} {...axis} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(24,24,22,0.03)' }} />
                <Bar dataKey="total" name={t('dashboard.chartTotal')} radius={[4, 4, 0, 0]} maxBarSize={32}>
                  {priorityData.map((d) => (
                    <Cell key={d.name} fill={d.fill} fillOpacity={0.22} />
                  ))}
                </Bar>
                <Bar dataKey="completed" name={t('dashboard.chartCompleted')} radius={[4, 4, 0, 0]} maxBarSize={32}>
                  {priorityData.map((d) => (
                    <Cell key={d.name} fill={d.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title={t('dashboard.categoryTitle')} subtitle={t('dashboard.categorySubtitle')}>
          <div className="space-y-4">
            {categoryData.map((c) => {
              const pct = c.total ? (c.completed / c.total) * 100 : 0;
              return (
                <div key={c.name}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
                      <span className={cn('h-2 w-2 rounded-full', CATEGORY_DOT[c.name])} /> {tCategory(c.name)}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {c.completed}/{c.total} · <span className="font-semibold text-ink dark:text-[#F3F1EC]">{Math.round(pct)}%</span>
                    </span>
                  </div>
                  <ProgressBar value={pct} size="xs" />
                </div>
              );
            })}
          </div>
        </SectionCard>
      </div>

      {/* Lists */}
      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard title={t('dashboard.recentTitle')} subtitle={t('dashboard.recentSubtitle')} action={<ViewAll to="/tasks" />}>
          {recent.length === 0 ? (
            <EmptyState small type="tasks" title={t('dashboard.noTasksTitle')} message={t('dashboard.noTasksMsg')} action={<button onClick={() => setQuickAdd(true)} className="btn-primary"><Plus size={16} /> {t('common.addTask')}</button>} />
          ) : (
            <ul className="-mx-2 divide-y divide-slate-100 dark:divide-white/[0.06]">
              {recent.map((task) => (
                <li key={task.id} className="flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                  <button
                    onClick={() => toggle(task)}
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.75px] transition-colors',
                      task.status === 'Completed'
                        ? 'border-success bg-success text-white'
                        : 'border-slate-300 text-transparent hover:border-primary-500 dark:border-slate-600',
                    )}
                    aria-label={task.status === 'Completed' ? t('common.markNotCompleted') : t('common.markCompleted')}
                  >
                    <Check size={11} strokeWidth={3} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={cn('truncate text-sm font-medium text-ink dark:text-[#F3F1EC]', task.status === 'Completed' && 'text-slate-400 line-through dark:text-slate-500')}>
                      {task.title}
                    </p>
                    <p className="font-mono text-[11px] text-slate-400">
                      {t('common.createdAt', { date: formatDate(task.createdAt, { month: 'short', day: 'numeric' }) })}
                    </p>
                  </div>
                  <Badge className={cn('hidden sm:inline-flex', CATEGORY_STYLES[task.category])}>{tCategory(task.category)}</Badge>
                  <Badge className={STATUS_STYLES[task.status]} dot={STATUS_DOT[task.status]}>
                    {tStatus(task.status)}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title={t('dashboard.upcomingTitle')} subtitle={t('dashboard.upcomingSubtitle')} action={<ViewAll to="/tasks" />}>
          {upcoming.length === 0 ? (
            <EmptyState small type="calendar" title={t('dashboard.noUpcomingTitle')} message={t('dashboard.noUpcomingMsg')} />
          ) : (
            <ul className="space-y-2.5">
              {upcoming.map((task) => {
                const due = getDueInfo(task);
                const d = new Date(`${task.dueDate}T00:00:00`);
                return (
                  <li key={task.id} className="flex items-center gap-3.5 rounded-xl border border-slate-200/80 p-3 transition-colors hover:border-slate-300 dark:border-white/[0.07] dark:hover:border-white/15">
                    <div
                      className={cn(
                        'flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg border text-center',
                        due.tone === 'danger'
                          ? 'border-[#F3D1CC] bg-[#FCEEEB] text-danger dark:border-red-500/20 dark:bg-red-500/10'
                          : due.tone === 'warning'
                            ? 'border-[#EDE0C4] bg-[#FAF3E6] text-warning dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400'
                            : 'border-slate-200 bg-slate-50 text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-[#F3F1EC]',
                      )}
                    >
                      <span className="font-mono text-[9px] font-semibold uppercase leading-none opacity-75">{formatDate(d, { month: 'short' })}</span>
                      <span className="mt-0.5 font-mono text-base font-semibold leading-none">{d.getDate()}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink dark:text-[#F3F1EC]">{task.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge className={PRIORITY_STYLES[task.priority]}>{tPriority(task.priority)}</Badge>
                        <span className={cn('font-mono text-[11px] font-medium', due.tone === 'danger' ? 'text-danger' : due.tone === 'warning' ? 'text-warning dark:text-amber-400' : 'text-slate-500')}>
                          {due.label}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </SectionCard>
      </div>

      {stats.total > 0 && stats.productivity >= 75 && (
        <div className="card flex animate-fade-up items-center gap-3.5 p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#ECF4F0] text-success dark:bg-emerald-500/10 dark:text-emerald-400">
            <Sparkles size={18} />
          </span>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-ink dark:text-[#F3F1EC]">{t('dashboard.streakBold')}</span> {t('dashboard.streakText', { pct: stats.productivity })}
          </p>
        </div>
      )}

      <TaskModal open={quickAdd} onClose={() => setQuickAdd(false)} />
    </div>
  );
}
