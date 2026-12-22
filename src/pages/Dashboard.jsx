import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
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
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-xl dark:border-slate-700 dark:bg-slate-800">
      {label && <p className="mb-1 font-semibold text-ink dark:text-white">{label}</p>}
      {payload.map((p) => (
        <p key={p.dataKey || p.name} className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.payload?.fill }} />
          <span className="capitalize">{p.name}:</span>
          <span className="font-semibold text-ink dark:text-white">{p.value}</span>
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
          <h2 className="text-base font-bold text-ink dark:text-white">{title}</h2>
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
    <Link to={to} className="inline-flex items-center gap-1 text-sm font-semibold text-primary-500 transition-all hover:gap-2 hover:text-primary-600">
      {t('common.viewAll')} <ArrowRight size={15} />
    </Link>
  );
}

export default function Dashboard() {
  const { tasks, stats, profile, isDark } = useTasks();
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
    { name: tStatus('Completed'), value: stats.completed, fill: '#22C55E' },
    { name: tStatus('In Progress'), value: stats.inProgress, fill: '#6366F1' },
    { name: tStatus('To Do'), value: stats.pending - stats.inProgress, fill: isDark ? '#475569' : '#CBD5E1' },
  ];

  const axis = { stroke: isDark ? '#64748B' : '#94A3B8', fontSize: 12 };
  const grid = isDark ? '#1E293B' : '#F1F5F9';
  const firstName = profile.name?.split(' ')[0] || '—';

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-primary-500 to-purple-600 p-6 text-white shadow-2xl shadow-primary-500/25 sm:p-8">
        <div className="hero-pattern pointer-events-none absolute inset-0 opacity-25" />
        <div className="orb-float pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-fuchsia-400/30 blur-3xl" />
        <div className="orb-float-delayed pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-sky-300/25 blur-3xl" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
              <CalendarDays size={14} /> {formatDate(new Date(), { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </p>
            <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
              {getGreeting()}, {firstName}! <span className="inline-block origin-bottom-right animate-[wave_2s_ease-in-out_1]">👋</span>
            </h1>
            <p className="mt-2 max-w-lg text-sm text-white/85 sm:text-base">
              {stats.overdue > 0
                ? t('dashboard.heroOverdue', { count: stats.overdue })
                : stats.pending > 0
                  ? t('dashboard.heroPending', { count: stats.pending })
                  : t('dashboard.heroAllDone')}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                onClick={() => setQuickAdd(true)}
                className="btn bg-white text-primary-600 shadow-lg hover:-translate-y-0.5 hover:bg-white/95"
              >
                <Plus size={18} /> {t('dashboard.quickAdd')}
              </button>
              <Link to="/tasks" className="btn bg-white/15 text-white backdrop-blur hover:bg-white/25">
                {t('dashboard.viewMyTasks')}
              </Link>
            </div>
          </div>
          <div className="w-full rounded-2xl border border-white/20 bg-white/15 p-5 shadow-lg backdrop-blur-md md:w-72">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">{t('dashboard.todayProgress')}</span>
              <span className="font-bold">
                {todayDone}/{todayTasks.length}
              </span>
            </div>
            <ProgressBar
              value={todayTasks.length ? (todayDone / todayTasks.length) * 100 : 0}
              className="mt-3"
              trackClassName="bg-white/25"
              barClassName="bg-white"
            />
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="font-medium">{t('dashboard.productivity')}</span>
              <span className="text-2xl font-bold">{stats.productivity}%</span>
            </div>
          </div>
        </div>
        <style>{'@keyframes wave{0%,100%{transform:rotate(0)}20%,60%{transform:rotate(14deg)}40%,80%{transform:rotate(-8deg)}}'}</style>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 xl:grid-cols-4">
        <StatCard title={t('dashboard.totalTasks')} value={stats.total} icon={ListChecks} tone="primary" hint={t('dashboard.inProgressHint', { count: stats.inProgress })} onClick={() => navigate('/tasks')} />
        <StatCard title={t('common.completed')} value={stats.completed} icon={CheckCircle2} tone="success" hint={t('dashboard.weeklyDoneHint', { count: weeklyCompleted })} onClick={() => navigate('/completed')} delay={60} />
        <StatCard title={t('common.pending')} value={stats.pending} icon={Clock} tone="warning" hint={t('dashboard.pendingHint')} onClick={() => navigate('/tasks?status=pending')} delay={120} />
        <StatCard title={t('common.overdue')} value={stats.overdue} icon={AlertTriangle} tone="danger" hint={stats.overdue ? t('dashboard.overdueHintYes') : t('dashboard.overdueHintNo')} onClick={() => navigate('/tasks?status=overdue')} delay={180} />
      </div>

      {/* Charts row 1 */}
      <div className="grid gap-6 lg:grid-cols-3">
        <SectionCard
          title={t('dashboard.weeklyTitle')}
          subtitle={t('dashboard.weeklySubtitle')}
          className="lg:col-span-2"
          action={
            <span className="inline-flex items-center gap-1 rounded-lg bg-green-50 px-2 py-1 text-xs font-semibold text-green-600 dark:bg-green-500/10 dark:text-green-400">
              <TrendingUp size={14} /> {t('dashboard.weeklyDoneBadge', { count: weeklyCompleted })}
            </span>
          }
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weekly} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="gCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366F1" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#6366F1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" stroke={grid} vertical={false} />
                <XAxis dataKey="day" tickLine={false} axisLine={false} {...axis} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} {...axis} />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#6366F1', strokeDasharray: 4 }} />
                <Area type="monotone" dataKey="created" name={t('dashboard.chartCreated')} stroke="#8B5CF6" strokeWidth={2} strokeDasharray="5 4" fill="url(#gCreated)" />
                <Area type="monotone" dataKey="completed" name={t('dashboard.chartCompleted')} stroke="#6366F1" strokeWidth={3} fill="url(#gCompleted)" activeDot={{ r: 6 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title={t('dashboard.completionTitle')} subtitle={t('dashboard.completionSubtitle')}>
          <div className="relative h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius="68%" outerRadius="95%" paddingAngle={stats.total ? 3 : 0} cornerRadius={6} stroke="none" startAngle={90} endAngle={-270}>
                  {pieData.map((d) => (
                    <Cell key={d.name} fill={d.fill} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold text-ink dark:text-white">{stats.productivity}%</span>
              <span className="text-xs text-slate-500">{t('dashboard.completedLabel')}</span>
            </div>
          </div>
          <div className="mt-4 space-y-2">
            {pieData.map((d) => (
              <div key={d.name} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.fill }} /> {d.name}
                </span>
                <span className="font-semibold text-ink dark:text-white">{d.value}</span>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* Charts row 2 */}
      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title={t('dashboard.priorityTitle')} subtitle={t('dashboard.prioritySubtitle')}>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }} barGap={6}>
                <CartesianGrid strokeDasharray="4 4" stroke={grid} vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} {...axis} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} {...axis} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(99,102,241,0.06)' }} />
                <Bar dataKey="total" name={t('dashboard.chartTotal')} radius={[8, 8, 0, 0]} maxBarSize={36}>
                  {priorityData.map((d) => (
                    <Cell key={d.name} fill={d.fill} fillOpacity={0.3} />
                  ))}
                </Bar>
                <Bar dataKey="completed" name={t('dashboard.chartCompleted')} radius={[8, 8, 0, 0]} maxBarSize={36}>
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
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
                      <span className={cn('h-2.5 w-2.5 rounded-full', CATEGORY_DOT[c.name])} /> {tCategory(c.name)}
                    </span>
                    <span className="text-xs text-slate-500">
                      {c.completed}/{c.total} · <span className="font-semibold text-ink dark:text-white">{Math.round(pct)}%</span>
                    </span>
                  </div>
                  <ProgressBar value={pct} />
                </div>
              );
            })}
          </div>
        </SectionCard>
      </div>

      {/* Lists */}
      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title={t('dashboard.recentTitle')} subtitle={t('dashboard.recentSubtitle')} action={<ViewAll to="/tasks" />}>
          {recent.length === 0 ? (
            <EmptyState small type="tasks" title={t('dashboard.noTasksTitle')} message={t('dashboard.noTasksMsg')} action={<button onClick={() => setQuickAdd(true)} className="btn-primary"><Plus size={16} /> {t('common.addTask')}</button>} />
          ) : (
            <ul className="-mx-2 divide-y divide-slate-100 dark:divide-slate-800">
              {recent.map((task) => (
                <li key={task.id} className="flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <button
                    onClick={() => toggle(task)}
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors',
                      task.status === 'Completed' ? 'border-success bg-success text-white' : 'border-slate-300 hover:border-success dark:border-slate-600',
                    )}
                    aria-label={task.status === 'Completed' ? t('common.markNotCompleted') : t('common.markCompleted')}
                  >
                    {task.status === 'Completed' && <CheckCircle2 size={12} />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={cn('truncate text-sm font-medium text-ink dark:text-white', task.status === 'Completed' && 'text-slate-400 line-through dark:text-slate-500')}>
                      {task.title}
                    </p>
                    <p className="text-xs text-slate-400">{t('common.createdAt', { date: formatDate(task.createdAt, { month: 'short', day: 'numeric' }) })}</p>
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
            <ul className="space-y-3">
              {upcoming.map((task) => {
                const due = getDueInfo(task);
                const d = new Date(`${task.dueDate}T00:00:00`);
                return (
                  <li key={task.id} className="flex items-center gap-4 rounded-2xl border border-slate-100 p-3 transition-all hover:border-primary-200 hover:shadow-sm dark:border-slate-800 dark:hover:border-primary-500/30">
                    <div
                      className={cn(
                        'flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl text-center',
                        due.tone === 'danger'
                          ? 'bg-red-50 text-danger dark:bg-red-500/10'
                          : due.tone === 'warning'
                            ? 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400'
                            : 'bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-300',
                      )}
                    >
                      <span className="text-[10px] font-semibold uppercase leading-none">{formatDate(d, { month: 'short' })}</span>
                      <span className="text-lg font-bold leading-tight">{d.getDate()}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink dark:text-white">{task.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge className={PRIORITY_STYLES[task.priority]}>{tPriority(task.priority)}</Badge>
                        <span className={cn('text-xs font-medium', due.tone === 'danger' ? 'text-danger' : due.tone === 'warning' ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500')}>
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
        <div className="card flex animate-fade-up items-center gap-4 p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-warning dark:bg-amber-500/10">
            <Sparkles size={22} />
          </span>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-ink dark:text-white">{t('dashboard.streakBold')}</span> {t('dashboard.streakText', { pct: stats.productivity })}
          </p>
        </div>
      )}

      <TaskModal open={quickAdd} onClose={() => setQuickAdd(false)} />
    </div>
  );
}
