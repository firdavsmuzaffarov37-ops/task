import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ListTodo, Trash2, TrendingUp, Trophy } from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { useLanguage } from '../context/LanguageContext';
import { useConfirm } from '../components/ConfirmDialog';
import { useToast } from '../components/Toast';
import TaskCard from '../components/TaskCard';
import SearchBar from '../components/SearchBar';
import EmptyState from '../components/EmptyState';
import ProgressBar from '../components/ProgressBar';
import StatCard from '../components/StatCard';
import { CATEGORIES, cn, getWeeklyData } from '../utils/helpers';

export default function Completed() {
  const { tasks, stats, clearCompleted } = useTasks();
  const { t, tCategory } = useLanguage();
  const confirm = useConfirm();
  const { toast } = useToast();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  const completed = useMemo(
    () =>
      tasks
        .filter((x) => x.status === 'Completed')
        .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || '')),
    [tasks],
  );

  const visible = completed.filter(
    (x) => (!query.trim() || x.title.toLowerCase().includes(query.trim().toLowerCase())) && (category === 'All' || x.category === category),
  );

  const thisWeek = getWeeklyData(tasks).reduce((s, d) => s + d.completed, 0);

  const handleClear = async () => {
    const ok = await confirm({
      title: t('confirms.clearCompletedTitle'),
      message: t('confirms.clearCompletedMsg', { count: completed.length }),
      confirmText: t('confirms.clearCompletedBtn'),
    });
    if (ok) {
      clearCompleted();
      toast(t('toasts.completedCleared'), 'success');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">{t('completedPage.title')}</h1>
          <p className="page-subtitle">{t('completedPage.subtitle')}</p>
        </div>
        {completed.length > 0 && (
          <button onClick={handleClear} className="btn text-danger ring-1 ring-inset ring-red-200 hover:bg-red-50 dark:ring-red-500/30 dark:hover:bg-red-500/10">
            <Trash2 size={16} /> {t('completedPage.clearCompleted')}
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title={t('completedPage.statCompleted')} value={completed.length} icon={Trophy} tone="success" hint={t('completedPage.statOutOf', { total: stats.total })} />
        <StatCard title={t('completedPage.statWeek')} value={thisWeek} icon={TrendingUp} tone="primary" hint={t('completedPage.statWeekHint')} delay={60} />
        <div className="card animate-fade-up p-5" style={{ animationDelay: '120ms' }}>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{t('completedPage.statRate')}</p>
          <p className="mt-2 text-3xl font-bold text-ink dark:text-white">{stats.productivity}%</p>
          <ProgressBar value={stats.productivity} className="mt-4" barClassName="bg-gradient-to-r from-green-400 to-emerald-500" />
        </div>
      </div>

      {completed.length > 0 && (
        <div className="card flex flex-col gap-3 p-4 md:flex-row md:items-center">
          <SearchBar value={query} onChange={setQuery} placeholder={t('common.searchCompleted')} className="md:max-w-sm md:flex-1" />
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-thin md:pb-0">
            {['All', ...CATEGORIES].map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={cn(
                  'whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-medium transition-all',
                  category === c
                    ? 'bg-primary-500 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700',
                )}
              >
                {c === 'All' ? t('common.all') : tCategory(c)}
              </button>
            ))}
          </div>
        </div>
      )}

      {completed.length === 0 ? (
        <div className="card">
          <EmptyState
            type="completed"
            title={t('completedPage.emptyTitle')}
            message={t('completedPage.emptyMsg')}
            action={
              <Link to="/tasks" className="btn-primary">
                <ListTodo size={18} /> {t('completedPage.goToTasks')}
              </Link>
            }
          />
        </div>
      ) : visible.length === 0 ? (
        <div className="card">
          <EmptyState type="search" title={t('completedPage.noMatchTitle')} message={t('completedPage.noMatchMsg')} />
        </div>
      ) : (
        <>
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <CheckCircle2 size={16} className="text-success" />
            {t('completedPage.showing', { count: visible.length })}
          </p>
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {visible.map((task) => (
              <TaskCard key={task.id} task={task} variant="completed" />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
