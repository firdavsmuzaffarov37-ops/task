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
  danger: 'text-danger bg-[#FCEEEB] dark:bg-red-500/10',
  warning: 'text-warning bg-[#FAF3E6] dark:bg-amber-500/10 dark:text-amber-400',
  primary: 'text-primary-600 bg-primary-50 dark:bg-primary-500/10 dark:text-primary-300',
  muted: 'text-slate-500 bg-slate-100 dark:bg-white/[0.05] dark:text-slate-400',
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

  const item = 'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors';

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-ink dark:hover:bg-white/[0.06] dark:hover:text-white"
        aria-label={t('common.taskActions')}
        aria-expanded={open}
      >
        <MoreVertical size={16} />
      </button>
      {open && (
        <div className="absolute right-0 top-8 z-30 w-52 animate-scale-in rounded-xl border border-slate-200 bg-white p-1.5 shadow-elevated dark:border-white/10 dark:bg-slate-900">
          <button
            className={cn(item, 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/[0.06]')}
            onClick={() => {
              setOpen(false);
              onEdit?.(task);
            }}
          >
            <Pencil size={15} /> {t('common.editTask')}
          </button>
          <p className="px-2.5 pb-1 pt-2 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-slate-400">
            {t('common.setStatus')}
          </p>
          {STATUSES.map((s) => {
            const Icon = STATUS_ICONS[s];
            return (
              <button
                key={s}
                className={cn(
                  item,
                  task.status === s
                    ? 'bg-slate-100 font-semibold text-ink dark:bg-white/[0.08] dark:text-white'
                    : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/[0.04]',
                )}
                onClick={() => {
                  setOpen(false);
                  changeStatus(task, s);
                }}
              >
                <Icon size={15} /> {tStatus(s)}
                {task.status === s && <Check size={14} className="ml-auto text-primary-500" />}
              </button>
            );
          })}
          <div className="my-1 h-px bg-slate-100 dark:bg-white/[0.06]" />
          <button
            className={cn(item, 'text-danger hover:bg-[#FCEEEB] dark:hover:bg-red-500/10')}
            onClick={() => {
              setOpen(false);
              remove(task);
            }}
          >
            <Trash2 size={15} /> {t('common.deleteTask')}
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
        'card group relative animate-fade-up p-4 transition-colors duration-150 hover:border-slate-300 dark:hover:border-white/15',
        overdue && 'border-l-[3px] border-l-danger',
        draggable && 'cursor-grab active:cursor-grabbing',
        isDragging && 'opacity-40',
      )}
    >
      <div className="flex items-start gap-3">
        {draggable && (
          <GripVertical size={15} className="mt-1 hidden shrink-0 text-slate-300 group-hover:text-slate-500 dark:text-slate-600 sm:block" />
        )}
        {variant !== 'completed' && (
          <button
            onClick={() => toggle(task)}
            className={cn(
              'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.75px] transition-colors duration-150',
              done
                ? 'border-success bg-success text-white'
                : 'border-slate-300 text-transparent hover:border-primary-500 hover:text-primary-500/60 dark:border-slate-600',
            )}
            aria-label={done ? t('common.markNotCompleted') : t('common.markCompleted')}
            title={done ? t('common.markNotCompleted') : t('common.markCompleted')}
          >
            <Check size={12} strokeWidth={3} />
          </button>
        )}
        {variant === 'completed' && (
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success text-white">
            <Check size={12} strokeWidth={3} />
          </span>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3
              className={cn(
                'text-[15px] font-semibold leading-snug text-ink transition-colors dark:text-[#F3F1EC]',
                done && 'text-slate-400 line-through decoration-1 dark:text-slate-500',
              )}
            >
              {task.title}
            </h3>
            {variant !== 'completed' && <TaskMenu task={task} onEdit={onEdit} />}
          </div>
          <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">{task.description}</p>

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

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 font-mono text-[11px] dark:border-white/[0.06]">
            <span className={cn('inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 font-medium', DUE_TONE[due.tone])}>
              <CalendarDays size={12} /> {due.label}
            </span>
            {variant === 'completed' ? (
              <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400" title={formatDateTime(task.completedAt)}>
                <CheckCircle2 size={12} className="text-success" /> {t('common.doneAt', { date: formatDate(task.completedAt) })}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-slate-400" title={t('common.createdAt', { date: formatDateTime(task.createdAt) })}>
                <Clock size={12} /> {t('common.createdAt', { date: formatDate(task.createdAt, { month: 'short', day: 'numeric' }) })}
              </span>
            )}
          </div>

          {variant === 'completed' && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={() => restore(task)} className="btn-secondary py-1.5 text-xs">
                <RotateCcw size={14} /> {t('common.restore')}
              </button>
              <button
                onClick={() => remove(task)}
                className="btn py-1.5 text-xs text-danger ring-1 ring-inset ring-[#F3D1CC] hover:bg-[#FCEEEB] dark:ring-red-500/30 dark:hover:bg-red-500/10"
              >
                <Trash2 size={14} /> {t('common.delete')}
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
