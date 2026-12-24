import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CircleDot, Columns3, LayoutList, ListTodo, CheckCircle2, Plus, SlidersHorizontal, X } from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { useLanguage } from '../context/LanguageContext';
import SearchBar from '../components/SearchBar';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';
import EmptyState from '../components/EmptyState';
import ProgressBar from '../components/ProgressBar';
import { useToast } from '../components/Toast';
import { CATEGORIES, PRIORITIES, STATUSES, cn, filterAndSortTasks, filterTasks } from '../utils/helpers';

const PAGE_SIZE = 12;

const COLUMNS = [
  { status: 'To Do', icon: ListTodo, accent: 'bg-slate-400', ring: 'ring-slate-300 dark:ring-white/20' },
  { status: 'In Progress', icon: CircleDot, accent: 'bg-primary-500', ring: 'ring-primary-300 dark:ring-primary-500/40' },
  { status: 'Completed', icon: CheckCircle2, accent: 'bg-success', ring: 'ring-[#CFE3D8] dark:ring-emerald-500/40' },
];

function Select({ value, onChange, options, label }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="input cursor-pointer py-2.5">
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function Board({ tasks, onEdit }) {
  const { moveTask } = useTasks();
  const { t, tStatus } = useLanguage();
  const { toast } = useToast();
  const [dragId, setDragId] = useState(null);
  const [over, setOver] = useState({ status: null, beforeId: null });

  const drop = (status, beforeId) => {
    const id = dragId;
    setDragId(null);
    setOver({ status: null, beforeId: null });
    if (!id || id === beforeId) return;
    const task = tasks.find((x) => x.id === id);
    moveTask(id, status, beforeId);
    if (task && task.status !== status) {
      toast(t('toasts.taskMoved', { status: tStatus(status) }), status === 'Completed' ? 'success' : 'info');
    }
  };

  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 scrollbar-thin sm:mx-0 sm:px-0">
      <div className="grid min-w-[840px] grid-cols-3 gap-5">
        {COLUMNS.map(({ status, icon: Icon, accent, ring }) => {
          const items = tasks.filter((x) => x.status === status);
          const isOver = dragId && over.status === status;
          return (
            <div
              key={status}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (over.status !== status || over.beforeId !== null) setOver({ status, beforeId: null });
              }}
              onDrop={(e) => {
                e.preventDefault();
                drop(status, null);
              }}
              className={cn(
                'flex min-h-[420px] flex-col rounded-xl border border-slate-200/80 bg-[#F0EEE8]/75 p-3 transition-colors duration-150 dark:border-white/[0.06] dark:bg-[#151513]',
                isOver && `ring-2 ${ring}`,
              )}
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className={cn('h-2 w-2 rounded-full', accent)} />
                  <h3 className="text-sm font-semibold text-ink dark:text-[#F3F1EC]">{tStatus(status)}</h3>
                  <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600 ring-1 ring-slate-200/80 dark:bg-white/[0.06] dark:text-slate-300 dark:ring-white/10">
                    {items.length}
                  </span>
                </div>
                <Icon size={15} className="text-slate-400" />
              </div>
              <div className="flex flex-1 flex-col gap-3">
                {items.map((task) => (
                  <div
                    key={task.id}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (over.beforeId !== task.id) setOver({ status, beforeId: task.id });
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      drop(status, task.id);
                    }}
                  >
                    {dragId && over.beforeId === task.id && dragId !== task.id && <div className="mb-3 h-1 rounded-full bg-primary-500" />}
                    <TaskCard
                      task={task}
                      variant="board"
                      onEdit={onEdit}
                      draggable
                      isDragging={dragId === task.id}
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', task.id);
                        setDragId(task.id);
                      }}
                      onDragEnd={() => {
                        setDragId(null);
                        setOver({ status: null, beforeId: null });
                      }}
                    />
                  </div>
                ))}
                {items.length === 0 && (
                  <div className="flex flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 p-6 text-center text-sm text-slate-400 dark:border-slate-700">
                    <Icon size={22} className="mb-2" />
                    {dragId ? t('tasksPage.dropHere') : t('tasksPage.noTasksHere')}
                  </div>
                )}
                {isOver && over.beforeId === null && items.length > 0 && <div className="h-1 rounded-full bg-primary-500" />}
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-center text-xs text-slate-400">{t('tasksPage.boardTip')}</p>
    </div>
  );
}

export default function MyTasks() {
  const { tasks, settings, updateSettings } = useTasks();
  const { t, tCategory, tPriority, tStatus } = useLanguage();
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);

  const statusFilters = useMemo(
    () => [
      { value: 'All', label: t('tasksPage.allStatuses') },
      ...STATUSES.map((s) => ({ value: s, label: tStatus(s) })),
      { value: 'pending', label: t('tasksPage.pendingNotDone') },
      { value: 'overdue', label: t('common.overdue') },
    ],
    [t, tStatus],
  );

  const sorts = useMemo(
    () => [
      { value: 'deadline-asc', label: t('tasksPage.sortDeadlineAsc') },
      { value: 'deadline-desc', label: t('tasksPage.sortDeadlineDesc') },
      { value: 'created-desc', label: t('tasksPage.sortCreatedDesc') },
      { value: 'created-asc', label: t('tasksPage.sortCreatedAsc') },
      { value: 'priority', label: t('tasksPage.sortPriority') },
      { value: 'title', label: t('tasksPage.sortTitle') },
    ],
    [t],
  );

  const view = settings.defaultView;
  const filters = {
    query: params.get('q') || '',
    category: params.get('category') || 'All',
    priority: params.get('priority') || 'All',
    status: params.get('status') || 'All',
    sort: params.get('sort') || 'deadline-asc',
  };
  const paramKey = { query: 'q', category: 'category', priority: 'priority', status: 'status', sort: 'sort' };

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    const defaults = { query: '', category: 'All', priority: 'All', status: 'All', sort: 'deadline-asc' };
    if (value === defaults[key]) next.delete(paramKey[key]);
    else next.set(paramKey[key], value);
    setParams(next, { replace: true });
    setLimit(PAGE_SIZE);
  };

  const clearFilters = () => {
    setParams({}, { replace: true });
    setLimit(PAGE_SIZE);
  };

  const activeCount = ['category', 'priority', 'status'].filter((k) => filters[k] !== 'All').length + (filters.query ? 1 : 0);

  const filtered = useMemo(
    () => filterAndSortTasks(tasks, filters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tasks, filters.query, filters.category, filters.priority, filters.status, filters.sort],
  );

  const boardTasks = useMemo(
    () => filterTasks(tasks, { ...filters, status: 'All' }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tasks, filters.query, filters.category, filters.priority],
  );

  const completedCount = filtered.filter((x) => x.status === 'Completed').length;
  const progress = filtered.length ? (completedCount / filtered.length) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">{t('tasksPage.title')}</h1>
          <p className="page-subtitle">{t('tasksPage.subtitle', { count: tasks.length })}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-white/10 dark:bg-slate-900">
            {[
              { v: 'list', icon: LayoutList, label: t('common.list') },
              { v: 'board', icon: Columns3, label: t('common.board') },
            ].map(({ v, icon: Icon, label }) => (
              <button
                key={v}
                onClick={() => updateSettings({ defaultView: v })}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all',
                  view === v
                    ? 'bg-white text-ink shadow-soft dark:bg-slate-800 dark:text-[#F3F1EC]'
                    : 'text-slate-500 hover:text-ink dark:text-slate-400 dark:hover:text-white',
                )}
                aria-pressed={view === v}
              >
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>
          <Link to="/add" className="btn-primary">
            <Plus size={16} /> <span className="hidden sm:inline">{t('common.addTask')}</span>
          </Link>
        </div>
      </div>

      {/* Toolbar */}
      <div className="card space-y-4 p-4">
        <div className="flex gap-3">
          <SearchBar value={filters.query} onChange={(v) => setFilter('query', v)} placeholder={t('common.searchByTitle')} className="flex-1" />
          <button
            onClick={() => setShowFilters((s) => !s)}
            className={cn('btn-secondary relative lg:hidden', showFilters && 'border-primary-500 text-primary-600')}
            aria-expanded={showFilters}
          >
            <SlidersHorizontal size={18} />
            <span className="hidden sm:inline">{t('common.filters')}</span>
            {activeCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary-500 text-[10px] font-bold text-white">
                {activeCount}
              </span>
            )}
          </button>
        </div>
        <div className={cn('grid gap-3 sm:grid-cols-2 lg:grid-cols-4', !showFilters && 'hidden lg:grid')}>
          <Select
            label={t('tasksPage.filterCategoryAria')}
            value={filters.category}
            onChange={(v) => setFilter('category', v)}
            options={[{ value: 'All', label: t('tasksPage.allCategories') }, ...CATEGORIES.map((c) => ({ value: c, label: tCategory(c) }))]}
          />
          <Select
            label={t('tasksPage.filterPriorityAria')}
            value={filters.priority}
            onChange={(v) => setFilter('priority', v)}
            options={[{ value: 'All', label: t('tasksPage.allPriorities') }, ...PRIORITIES.map((p) => ({ value: p, label: t('common.prioritySuffix', { priority: tPriority(p) }) }))]}
          />
          {view === 'list' ? (
            <>
              <Select label={t('tasksPage.filterStatusAria')} value={filters.status} onChange={(v) => setFilter('status', v)} options={statusFilters} />
              <Select label={t('tasksPage.sortAria')} value={filters.sort} onChange={(v) => setFilter('sort', v)} options={sorts} />
            </>
          ) : (
            <p className="flex items-center text-xs text-slate-400 sm:col-span-2">{t('tasksPage.boardHint')}</p>
          )}
        </div>
        {activeCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <span className="text-xs font-medium text-slate-500">{t('common.activeFilters')}</span>
            {filters.query && <FilterChip label={`"${filters.query}"`} onRemove={() => setFilter('query', '')} removeLabel={t('common.removeFilter', { label: filters.query })} />}
            {filters.category !== 'All' && <FilterChip label={tCategory(filters.category)} onRemove={() => setFilter('category', 'All')} removeLabel={t('common.removeFilter', { label: tCategory(filters.category) })} />}
            {filters.priority !== 'All' && <FilterChip label={t('common.prioritySuffix', { priority: tPriority(filters.priority) })} onRemove={() => setFilter('priority', 'All')} removeLabel={t('common.removeFilter', { label: tPriority(filters.priority) })} />}
            {filters.status !== 'All' && view === 'list' && (
              <FilterChip
                label={statusFilters.find((s) => s.value === filters.status)?.label}
                onRemove={() => setFilter('status', 'All')}
                removeLabel={t('common.removeFilter', { label: filters.status })}
              />
            )}
            <button onClick={clearFilters} className="ml-auto text-xs font-semibold text-primary-500 hover:underline">
              {t('common.clearAll')}
            </button>
          </div>
        )}
      </div>

      {/* Progress */}
      {view === 'list' && filtered.length > 0 && (
        <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <p className="shrink-0 text-sm font-medium text-slate-600 dark:text-slate-300">
            {t('tasksPage.showing')} <span className="font-bold text-ink dark:text-white">{Math.min(limit, filtered.length)}</span> {t('tasksPage.of')} {filtered.length} · {t('tasksPage.completedCount', { count: completedCount })}
          </p>
          <ProgressBar value={progress} showLabel className="flex-1" />
        </div>
      )}

      {/* Content */}
      {tasks.length === 0 ? (
        <div className="card">
          <EmptyState
            title={t('tasksPage.emptyTitle')}
            message={t('tasksPage.emptyMsg')}
            action={
              <Link to="/add" className="btn-primary">
                <Plus size={18} /> {t('tasksPage.createFirst')}
              </Link>
            }
          />
        </div>
      ) : view === 'board' ? (
        <Board tasks={boardTasks} onEdit={setEditing} />
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            type="search"
            title={t('tasksPage.noMatchTitle')}
            message={t('tasksPage.noMatchMsg')}
            action={
              <button onClick={clearFilters} className="btn-secondary">
                {t('common.clearFilters')}
              </button>
            }
          />
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {filtered.slice(0, limit).map((task, i) => (
              <TaskCard key={task.id} task={task} onEdit={setEditing} style={{ animationDelay: `${Math.min(i % PAGE_SIZE, 8) * 30}ms` }} />
            ))}
          </div>
          {limit < filtered.length && (
            <div className="flex justify-center">
              <button onClick={() => setLimit((l) => l + PAGE_SIZE)} className="btn-secondary">
                {t('tasksPage.loadMore', { count: filtered.length - limit })}
              </button>
            </div>
          )}
        </>
      )}

      <TaskModal open={!!editing} task={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function FilterChip({ label, onRemove, removeLabel }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-lg bg-primary-50 py-1 pl-2.5 pr-1 text-xs font-medium text-primary-600 dark:bg-primary-500/10 dark:text-primary-300">
      {label}
      <button onClick={onRemove} className="rounded p-0.5 hover:bg-primary-100 dark:hover:bg-primary-500/20" aria-label={removeLabel}>
        <X size={12} />
      </button>
    </span>
  );
}
