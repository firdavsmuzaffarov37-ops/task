import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Download,
  ListChecks,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
  Wand2,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTasks } from '../context/TaskContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../components/Toast';
import { useConfirm } from '../components/ConfirmDialog';
import { supabase } from '../lib/supabase';
import StatCard from '../components/StatCard';
import SearchBar from '../components/SearchBar';
import { Avatar, Badge, Spinner } from '../components/ui';
import {
  CATEGORY_DOT,
  CATEGORY_STYLES,
  PRIORITY_STYLES,
  STATUSES,
  cn,
  getCategoryData,
  isOverdue,
} from '../utils/helpers';

export default function Admin() {
  const { tasks, stats, profile, isDark, addDemoTasks, clearCompleted, setTaskStatus, deleteTask } = useTasks();
  const { user, isConfigured } = useAuth();
  const { t, tCategory, tPriority, tStatus, formatDate } = useLanguage();
  const { toast } = useToast();
  const confirm = useConfirm();

  const [tab, setTab] = useState('overview'); // 'overview' | 'tasks' | 'users'
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      if (isConfigured && user && !user.isDemoAdmin && supabase) {
        const { data, error } = await supabase.from('profiles').select('*').order('updated_at', { ascending: false });
        if (!error && Array.isArray(data) && data.length > 0) {
          setUsers(data);
          return;
        }
      }
      // Fallback: current profile
      setUsers([
        {
          id: user?.id || 'local-user',
          name: profile.name,
          email: profile.email,
          university: profile.university,
          major: profile.major,
          avatar: profile.avatar,
        },
      ]);
    } finally {
      setLoadingUsers(false);
    }
  }, [isConfigured, user, profile]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const categoryData = useMemo(
    () =>
      getCategoryData(tasks).map((c) => ({
        ...c,
        label: tCategory(c.name),
      })),
    [tasks, tCategory],
  );

  const filteredTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tasks;
    return tasks.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q),
    );
  }, [tasks, query]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify({ app: 'TaskFlow', exportedAt: new Date().toISOString(), profile, tasks }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `taskflow-admin-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast(t('toasts.backupDownloaded', { count: tasks.length }), 'success', { title: t('toasts.backupTitle') });
  };

  const handleDemo = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 350));
    addDemoTasks(100);
    setBusy(false);
    toast(t('toasts.demoAdded'), 'success', { title: t('toasts.demoTitle') });
  };

  const handleClearCompleted = async () => {
    if (!stats.completed) return;
    const ok = await confirm({
      title: t('confirms.clearCompletedTitle'),
      message: t('confirms.clearCompletedMsg', { count: stats.completed }),
      confirmText: t('confirms.clearCompletedBtn'),
    });
    if (ok) {
      clearCompleted();
      toast(t('toasts.completedCleared'), 'success');
    }
  };

  const handleDeleteTask = async (task) => {
    const ok = await confirm({
      title: t('confirms.deleteTaskTitle'),
      message: t('confirms.deleteTaskMsg', { title: task.title }),
      confirmText: t('confirms.deleteTaskBtn'),
    });
    if (ok) {
      deleteTask(task.id);
      toast(t('toasts.taskDeleted'), 'success');
    }
  };

  const axis = {
    stroke: isDark ? '#736E65' : '#8A847A',
    fontSize: 11,
    fontFamily: '"JetBrains Mono", monospace',
  };
  const grid = isDark ? '#242320' : '#ECE9E1';

  const tabs = [
    { id: 'overview', label: t('adminPage.tabOverview'), icon: BarChart3 },
    { id: 'tasks', label: t('adminPage.tabTasks'), icon: ListChecks, count: tasks.length },
    { id: 'users', label: t('adminPage.tabUsers'), icon: Users, count: users.length },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-600 ring-1 ring-inset ring-primary-500/20 dark:bg-primary-500/10 dark:text-primary-300">
            <ShieldCheck size={14} />
            {t('adminPage.roleAdmin')}
          </div>
          <h1 className="page-title">{t('adminPage.title')}</h1>
          <p className="page-subtitle">{t('adminPage.subtitle')}</p>
        </div>

        {/* Segmented tabs */}
        <div className="flex w-fit rounded-lg border border-slate-200/90 bg-slate-100/80 p-0.5 dark:border-white/10 dark:bg-slate-900">
          {tabs.map(({ id, label, icon: Icon, count }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all',
                tab === id
                  ? 'bg-ink text-[#FAF9F6] shadow-soft dark:bg-[#F3F1EC] dark:text-ink'
                  : 'text-slate-600 hover:text-ink dark:text-slate-400 dark:hover:text-white',
              )}
            >
              <Icon size={15} />
              <span className="hidden sm:inline">{label}</span>
              {count !== undefined && (
                <span
                  className={cn(
                    'rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                    tab === id ? 'bg-white/20 text-current dark:bg-black/10' : 'bg-white text-slate-600 dark:bg-white/10 dark:text-slate-300',
                  )}
                >
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title={t('adminPage.statUsers')}
          value={users.length}
          icon={Users}
          tone="info"
          hint={user ? t('adminPage.cloudHint') : t('adminPage.localModeHint')}
        />
        <StatCard
          title={t('adminPage.statTasks')}
          value={stats.total}
          icon={ListChecks}
          tone="primary"
          hint={`${stats.inProgress} ${tStatus('In Progress').toLowerCase()}`}
          delay={60}
        />
        <StatCard
          title={t('adminPage.statCompletion')}
          value={`${stats.productivity}%`}
          icon={CheckCircle2}
          tone="success"
          hint={`${stats.completed} / ${stats.total}`}
          delay={120}
        />
        <StatCard
          title={t('adminPage.statOverdue')}
          value={stats.overdue}
          icon={AlertTriangle}
          tone="danger"
          hint={stats.overdue ? t('dashboard.overdueHintYes') : t('dashboard.overdueHintNo')}
          delay={180}
        />
      </div>

      {/* Tab: Overview */}
      {tab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <section className="card p-5 sm:p-6 lg:col-span-2">
            <h2 className="text-base font-bold text-ink dark:text-white">{t('adminPage.categoryChartTitle')}</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t('adminPage.categoryChartSub')}</p>
            <div className="mt-5 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }} barGap={6}>
                  <CartesianGrid strokeDasharray="4 4" stroke={grid} vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} {...axis} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} {...axis} />
                  <Tooltip
                    contentStyle={{
                      background: isDark ? '#191816' : '#FFFFFF',
                      border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #E5E2DA',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="total" name={t('dashboard.chartTotal')} fill={isDark ? '#3A3833' : '#DCD8CE'} radius={[4, 4, 0, 0]} maxBarSize={32} />
                  <Bar dataKey="completed" name={t('dashboard.chartCompleted')} fill="#BE4E26" radius={[4, 4, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="card flex flex-col gap-3 p-5 sm:p-6">
            <div>
              <h2 className="text-base font-bold text-ink dark:text-white">{t('adminPage.quickActionsTitle')}</h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t('adminPage.quickActionsSub')}</p>
            </div>
            <button onClick={handleExport} className="btn-secondary w-full justify-start">
              <Download size={16} /> {t('settingsPage.exportBtn')}
            </button>
            <button onClick={handleDemo} disabled={busy} className="btn-secondary w-full justify-start">
              {busy ? <Spinner /> : <Wand2 size={16} />} {t('settingsPage.demoBtn')}
            </button>
            <button
              onClick={handleClearCompleted}
              disabled={!stats.completed}
              className="btn w-full justify-start text-danger ring-1 ring-inset ring-red-200 hover:bg-red-50 dark:ring-red-500/30 dark:hover:bg-red-500/10"
            >
              <Trash2 size={16} /> {t('completedPage.clearCompleted')}
            </button>
            <div className="mt-auto rounded-2xl border border-amber-200/70 bg-amber-50/70 p-3.5 text-xs leading-relaxed text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
              {t('adminPage.rlsNote')}
            </div>
          </section>
        </div>
      )}

      {/* Tab: Tasks Management Table */}
      {tab === 'tasks' && (
        <section className="card overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-ink dark:text-white">{t('adminPage.tableTitle')}</h2>
              <p className="text-xs text-slate-500">{t('adminPage.tableSub')}</p>
            </div>
            <SearchBar value={query} onChange={setQuery} placeholder={t('common.searchByTitle')} className="sm:w-72" />
          </div>
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">{t('adminPage.colTask')}</th>
                  <th className="px-4 py-3.5">{t('adminPage.colCategory')}</th>
                  <th className="px-4 py-3.5">{t('adminPage.colPriority')}</th>
                  <th className="px-4 py-3.5">{t('adminPage.colStatus')}</th>
                  <th className="px-4 py-3.5">{t('adminPage.colDue')}</th>
                  <th className="px-5 py-3.5 text-right">{t('adminPage.colActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                      {t('adminPage.noTasks')}
                    </td>
                  </tr>
                ) : (
                  filteredTasks.slice(0, 50).map((task) => {
                    const late = isOverdue(task);
                    return (
                      <tr key={task.id} className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                        <td className="max-w-[260px] px-5 py-3.5">
                          <p className="truncate font-semibold text-ink dark:text-white">{task.title}</p>
                          <p className="truncate text-xs text-slate-400">{task.description}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge className={CATEGORY_STYLES[task.category]} dot={CATEGORY_DOT[task.category]}>
                            {tCategory(task.category)}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge className={PRIORITY_STYLES[task.priority]}>{tPriority(task.priority)}</Badge>
                        </td>
                        <td className="px-4 py-3.5">
                          <select
                            value={task.status}
                            onChange={(e) => {
                              setTaskStatus(task.id, e.target.value);
                              toast(t('toasts.statusChanged', { status: tStatus(e.target.value) }), 'info');
                            }}
                            aria-label={t('common.setStatus')}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-ink focus:border-primary-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          >
                            {STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {tStatus(s)}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className={cn('px-4 py-3.5 font-mono text-xs font-medium', late ? 'text-danger' : 'text-slate-500 dark:text-slate-400')}>
                          {task.dueDate ? formatDate(task.dueDate) : '—'}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            onClick={() => handleDeleteTask(task)}
                            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-danger dark:hover:bg-red-500/10"
                            aria-label={t('common.deleteTask')}
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Tab: Users */}
      {tab === 'users' && (
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 p-5 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-ink dark:text-white">{t('adminPage.usersTitle')}</h2>
              <p className="text-xs text-slate-500">{t('adminPage.usersSub')}</p>
            </div>
            <button onClick={loadUsers} className="btn-secondary py-2" disabled={loadingUsers}>
              <RefreshCw size={15} className={cn(loadingUsers && 'animate-spin')} /> {t('adminPage.refresh')}
            </button>
          </div>
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">{t('adminPage.colUser')}</th>
                  <th className="px-4 py-3.5">{t('adminPage.colEmail')}</th>
                  <th className="px-4 py-3.5">{t('adminPage.colUniversity')}</th>
                  <th className="px-4 py-3.5">{t('adminPage.colMajor')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-slate-500">
                      {t('adminPage.noUsers')}
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id} className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar src={u.avatar} name={u.name} size={36} />
                          <span className="font-semibold text-ink dark:text-white">{u.name || '—'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">{u.email || '—'}</td>
                      <td className="px-4 py-3.5 text-slate-500">{u.university || '—'}</td>
                      <td className="px-4 py-3.5 text-slate-500">{u.major || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 bg-amber-50/50 px-5 py-3 text-xs text-amber-800 dark:border-slate-800 dark:bg-amber-500/5 dark:text-amber-300">
            {t('adminPage.rlsNote')}
          </div>
        </section>
      )}
    </div>
  );
}
