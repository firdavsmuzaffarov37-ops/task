import { useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  Check,
  CircleDot,
  Clock,
  GripVertical,
  ListTodo,
  MoreVertical,
  Pencil,
  RotateCcw,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from './Toast';
import { useConfirm } from './ConfirmDialog';
import { Badge } from './ui';
import {
  CATEGORY_DOT,
  CATEGORY_STYLES,
  PRIORITY_STYLES,
  STATUSES,
  STATUS_DOT,
  STATUS_STYLES,
  cn,
  isOverdue,
} from '../utils/helpers';

const DUE_TONE = {
  danger: 'text-danger bg-red-50 dark:bg-red-500/10',
  warning: 'text-amber-600 bg-amber-50 dark:bg-amber-500/10 dark:text-amber-400',
  primary: 'text-primary-600 bg-primary-50 dark:bg-primary-500/10 dark:text-primary-300',
  muted: 'text-slate-500 bg-slate-100 dark:bg-slate-800 dark:text-slate-400',
};

const STATUS_ICONS = { 'To Do': ListTodo, 'In Progress': CircleDot, Completed: CheckCircle2 };

export function useTaskActions() {
  const { deleteTask, toggleComplete, setTaskStatus } = useTasks();
  const { t, tStatus } = useLanguage();
  const { toast } = useToast();
  const confirm = useConfirm();

  const remove = async (task) => {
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

  const toggle = (task) => {
    const done = task.status !== 'Completed';
    toggleComplete(task.id);
    toast(done ? t('toasts.taskCompleted') : t('toasts.taskReopened'), done ? 'success' : 'info');
  };

  const changeStatus = (task, status) => {
    if (task.status === status) return;
    setTaskStatus(task.id, status);
    toast(t('toasts.statusChanged', { status: tStatus(status) }), 'info');
  };

  const restore = (task) => {
    setTaskStatus(task.id, 'To Do');
    toast(t('toasts.taskRestored'), 'success');
  };

  return { remove, toggle, changeStatus, restore };
}

function TaskMenu({ task, onEdit }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { t, tStatus } = useLanguage();
  const { remove, changeStatus } = useTaskActions();

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const item = 'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors';

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
        aria-label={t('common.taskActions')}
        aria-expanded={open}
      >
        <MoreVertical size={18} />
      </button>
      {open && (
        <div className="absolute right-0 top-9 z-30 w-56 animate-scale-in rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <button
            className={cn(item, 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800')}
            onClick={() => {
              setOpen(false);
              onEdit?.(task);
            }}
          >
            <Pencil size={16} /> {t('common.editTask')}
          </button>
          <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{t('common.setStatus')}</p>
          {STATUSES.map((s) => {
            const Icon = STATUS_ICONS[s];
            return (
              <button
                key={s}
                className={cn(
                  item,
                  task.status === s
                    ? 'bg-primary-50 font-medium text-primary-600 dark:bg-primary-500/10 dark:text-primary-300'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800',
                )}
                onClick={() => {
                  setOpen(false);
                  changeStatus(task, s);
                }}
              >
                <Icon size={16} /> {tStatus(s)}
                {task.status === s && <Check size={14} className="ml-auto" />}
              </button>
            );
          })}
          <div className="my-1 h-px bg-slate-100 dark:bg-slate-800" />
          <button
            className={cn(item, 'text-danger hover:bg-red-50 dark:hover:bg-red-500/10')}
            onClick={() => {
              setOpen(false);
              remove(task);
            }}
          >
            <Trash2 size={16} /> {t('common.deleteTask')}
          </button>
        </div>
      )}
    </div>
  );
}

export default function TaskCard({ task, onEdit, variant = 'default', draggable = false, onDragStart, onDragEnd, isDragging, style }) {
  const { toggle, remove, restore } = useTaskActions();
  const { t, tCategory, tPriority, tStatus, formatDate, formatDateTime, getDueInfo } = useLanguage();
  const done = task.status === 'Completed';
  const overdue = isOverdue(task);
  const due = getDueInfo(task);
  const compact = variant === 'board';

  return (
    <article
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      style={style}
      className={cn(
        'card group relative animate-fade-up p-4 transition-all duration-300 hover:-translate-y-1 hover:border-primary-200/80 hover:shadow-xl hover:shadow-primary-500/10 dark:hover:border-primary-500/30 dark:hover:shadow-black/40',
        overdue && 'border-l-4 border-l-danger',
        draggable && 'cursor-grab active:cursor-grabbing',
        isDragging && 'rotate-1 opacity-40',
      )}
    >
      <div className="flex items-start gap-3">
        {draggable && (
          <GripVertical size={16} className="mt-1 hidden shrink-0 text-slate-300 group-hover:text-slate-400 dark:text-slate-600 sm:block" />
        )}
        {variant !== 'completed' && (
          <button
            onClick={() => toggle(task)}
            className={cn(
              'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition-all duration-200',
              done
                ? 'border-success bg-success text-white'
                : 'border-slate-300 text-transparent hover:border-success hover:text-success/60 dark:border-slate-600',
            )}
            aria-label={done ? t('common.markNotCompleted') : t('common.markCompleted')}
            title={done ? t('common.markNotCompleted') : t('common.markCompleted')}
          >
            <Check size={14} strokeWidth={3} />
          </button>
        )}
        {variant === 'completed' && (
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-success text-white">
            <Check size={14} strokeWidth={3} />
          </span>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3
              className={cn(
                'font-semibold leading-snug text-ink transition-colors dark:text-white',
                done && 'text-slate-400 line-through decoration-2 dark:text-slate-500',
              )}
            >
              {task.title}
            </h3>
            {variant !== 'completed' && <TaskMenu task={task} onEdit={onEdit} />}
          </div>
          <p className={cn('mt-1 text-sm text-slate-500 dark:text-slate-400', compact ? 'line-clamp-2' : 'line-clamp-2')}>{task.description}</p>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <Badge className={CATEGORY_STYLES[task.category]} dot={CATEGORY_DOT[task.category]}>
              {tCategory(task.category)}
            </Badge>
            <Badge className={PRIORITY_STYLES[task.priority]}>{tPriority(task.priority)}</Badge>
            {!compact && (
              <Badge className={STATUS_STYLES[task.status]} dot={STATUS_DOT[task.status]}>
                {tStatus(task.status)}
              </Badge>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
            <span className={cn('inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-medium', DUE_TONE[due.tone])}>
              <CalendarDays size={13} /> {due.label}
            </span>
            {variant === 'completed' ? (
              <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400" title={formatDateTime(task.completedAt)}>
                <CheckCircle2 size={13} className="text-success" /> {t('common.doneAt', { date: formatDate(task.completedAt) })}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-slate-400" title={t('common.createdAt', { date: formatDateTime(task.createdAt) })}>
                <Clock size={13} /> {t('common.createdAt', { date: formatDate(task.createdAt, { month: 'short', day: 'numeric' }) })}
              </span>
            )}
          </div>

          {variant === 'completed' && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={() => restore(task)} className="btn-secondary py-2">
                <RotateCcw size={15} /> {t('common.restore')}
              </button>
              <button
                onClick={() => remove(task)}
                className="btn py-2 text-danger ring-1 ring-inset ring-red-200 hover:bg-red-50 dark:ring-red-500/30 dark:hover:bg-red-500/10"
              >
                <Trash2 size={15} /> {t('common.delete')}
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
