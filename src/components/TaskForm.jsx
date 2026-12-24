import { useEffect, useState } from 'react';
import { AlertCircle, Briefcase, CalendarDays, FolderKanban, GraduationCap, Heart, Layers } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { CATEGORIES, PRIORITIES, STATUSES, cn, todayISO } from '../utils/helpers';
import { Spinner } from './ui';

const CATEGORY_ICONS = { Education: GraduationCap, Personal: Heart, Work: Briefcase, Projects: FolderKanban, Other: Layers };

const PRIORITY_ACTIVE = {
  Low: 'border-success bg-[#ECF4F0] text-[#23533D] dark:bg-emerald-500/10 dark:text-emerald-300',
  Medium: 'border-warning bg-[#FAF3E6] text-[#85520E] dark:bg-amber-500/10 dark:text-amber-300',
  High: 'border-danger bg-[#FCEEEB] text-[#9E2A22] dark:bg-red-500/10 dark:text-red-300',
};
const PRIORITY_DOT = { Low: 'bg-success', Medium: 'bg-warning', High: 'bg-danger' };

export const EMPTY_TASK = {
  title: '',
  description: '',
  category: 'Education',
  priority: 'Medium',
  status: 'To Do',
  dueDate: '',
};

const TITLE_MAX = 100;
const DESC_MAX = 500;

export function validateTask(values, t) {
  const errors = {};
  if (!values.title.trim()) errors.title = t('form.errTitleReq');
  else if (values.title.trim().length < 3) errors.title = t('form.errTitleMin');
  else if (values.title.length > TITLE_MAX) errors.title = t('form.errTitleMax', { max: TITLE_MAX });
  if (!values.description.trim()) errors.description = t('form.errDescReq');
  else if (values.description.length > DESC_MAX) errors.description = t('form.errDescMax', { max: DESC_MAX });
  if (!values.dueDate) errors.dueDate = t('form.errDueReq');
  return errors;
}

function FieldError({ msg }) {
  if (!msg) return null;
  return (
    <p className="mt-1.5 flex animate-fade-in items-center gap-1 text-xs font-medium text-danger">
      <AlertCircle size={13} /> {msg}
    </p>
  );
}

export default function TaskForm({ initialValues = EMPTY_TASK, onSubmit, onCancel, onValuesChange, submitLabel, submitIcon: SubmitIcon }) {
  const { t, tCategory, tPriority, tStatus } = useLanguage();
  const [values, setValues] = useState({ ...EMPTY_TASK, ...initialValues });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    onValuesChange?.(values);
  }, [values, onValuesChange]);

  const set = (field, value) => {
    const next = { ...values, [field]: value };
    setValues(next);
    if (touched[field] || errors[field]) setErrors(validateTask(next, t));
  };

  const blur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors(validateTask(values, t));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validateTask(values, t);
    setErrors(errs);
    setTouched({ title: true, description: true, dueDate: true });
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    try {
      await onSubmit(values);
    } finally {
      setSubmitting(false);
    }
  };

  const showErr = (f) => (touched[f] ? validateTask(values, t)[f] : undefined);
  const isPast = values.dueDate && values.dueDate < todayISO() && values.status !== 'Completed';

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div>
        <label htmlFor="title" className="label">
          {t('form.titleLabel')} <span className="text-danger">*</span>
        </label>
        <input
          id="title"
          className={cn('input', showErr('title') && 'input-error')}
          placeholder={t('form.titlePlaceholder')}
          value={values.title}
          maxLength={TITLE_MAX + 20}
          onChange={(e) => set('title', e.target.value)}
          onBlur={() => blur('title')}
          autoFocus
        />
        <div className="flex justify-between">
          <FieldError msg={showErr('title')} />
          <span className={cn('ml-auto mt-1.5 text-xs', values.title.length > TITLE_MAX ? 'text-danger' : 'text-slate-400')}>
            {values.title.length}/{TITLE_MAX}
          </span>
        </div>
      </div>

      <div>
        <label htmlFor="description" className="label">
          {t('form.descriptionLabel')} <span className="text-danger">*</span>
        </label>
        <textarea
          id="description"
          rows={4}
          className={cn('input resize-none', showErr('description') && 'input-error')}
          placeholder={t('form.descriptionPlaceholder')}
          value={values.description}
          onChange={(e) => set('description', e.target.value)}
          onBlur={() => blur('description')}
        />
        <div className="flex justify-between">
          <FieldError msg={showErr('description')} />
          <span className={cn('ml-auto mt-1.5 text-xs', values.description.length > DESC_MAX ? 'text-danger' : 'text-slate-400')}>
            {values.description.length}/{DESC_MAX}
          </span>
        </div>
      </div>

      <div>
        <span className="label">{t('form.categoryLabel')}</span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICONS[c];
            const active = values.category === c;
            return (
              <button
                type="button"
                key={c}
                onClick={() => set('category', c)}
                aria-pressed={active}
                className={cn(
                  'flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors duration-150',
                  active
                    ? 'border-ink bg-slate-100 text-ink dark:border-[#F3F1EC] dark:bg-white/[0.08] dark:text-[#F3F1EC]'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/[0.04]',
                )}
              >
                <Icon size={16} /> <span className="truncate">{tCategory(c)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <span className="label">{t('form.priorityLabel')}</span>
          <div className="grid grid-cols-3 gap-2">
            {PRIORITIES.map((p) => (
              <button
                type="button"
                key={p}
                onClick={() => set('priority', p)}
                aria-pressed={values.priority === p}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-sm font-medium transition-colors duration-150',
                  values.priority === p
                    ? PRIORITY_ACTIVE[p]
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/[0.04]',
                )}
              >
                <span className={cn('h-2 w-2 shrink-0 rounded-full', PRIORITY_DOT[p])} /> <span className="truncate">{tPriority(p)}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="status" className="label">
            {t('form.statusLabel')}
          </label>
          <select id="status" className="input cursor-pointer" value={values.status} onChange={(e) => set('status', e.target.value)}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {tStatus(s)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="dueDate" className="label">
          {t('form.dueDateLabel')} <span className="text-danger">*</span>
        </label>
        <div className="relative">
          <CalendarDays size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            id="dueDate"
            type="date"
            className={cn('input cursor-pointer pl-10', showErr('dueDate') && 'input-error')}
            value={values.dueDate}
            onChange={(e) => set('dueDate', e.target.value)}
            onBlur={() => blur('dueDate')}
          />
        </div>
        <FieldError msg={showErr('dueDate')} />
        {isPast && !showErr('dueDate') && (
          <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-warning">
            <AlertCircle size={13} /> {t('form.pastDateWarning')}
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row sm:justify-end">
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-secondary" disabled={submitting}>
            {t('common.cancel')}
          </button>
        )}
        <button type="submit" className="btn-primary min-w-[160px]" disabled={submitting}>
          {submitting ? <Spinner /> : SubmitIcon && <SubmitIcon size={18} />}
          {submitting ? t('common.saving') : submitLabel || t('form.createTask')}
        </button>
      </div>
    </form>
  );
}
