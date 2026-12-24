import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Lightbulb, Plus, Sparkles } from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../components/Toast';
import TaskForm, { EMPTY_TASK } from '../components/TaskForm';
import { Badge } from '../components/ui';
import { CATEGORY_DOT, CATEGORY_STYLES, PRIORITY_STYLES, STATUS_DOT, STATUS_STYLES } from '../utils/helpers';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function AddTask() {
  const { addTask, stats } = useTasks();
  const { t, tCategory, tPriority, tStatus, formatDate } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [preview, setPreview] = useState(EMPTY_TASK);

  const tips = [t('addPage.tip1'), t('addPage.tip2'), t('addPage.tip3'), t('addPage.tip4')];

  const handleSubmit = async (values) => {
    await wait(500);
    try {
      addTask(values);
      toast(t('toasts.taskCreated', { title: values.title.trim() }), 'success', { title: t('toasts.taskCreatedFullTitle') });
      navigate('/tasks');
    } catch {
      toast(t('toasts.saveError'), 'error', { title: t('toasts.saveErrorTitle') });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">{t('addPage.title')}</h1>
        <p className="page-subtitle">{t('addPage.subtitle')}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-5 sm:p-7 lg:col-span-2">
          <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4 dark:border-white/[0.06]">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-[#F3F1EC]">
              <Plus size={18} />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold text-ink dark:text-[#F3F1EC]">{t('addPage.detailsTitle')}</h2>
              <p className="text-xs text-slate-500">{t('addPage.detailsSubtitle')}</p>
            </div>
          </div>
          <TaskForm onSubmit={handleSubmit} onCancel={() => navigate(-1)} onValuesChange={setPreview} submitIcon={Plus} submitLabel={t('form.createTask')} />
        </div>

        <aside className="space-y-6">
          <div className="card p-5">
            <p className="mb-3 flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-slate-500">
              <Sparkles size={13} className="text-primary-500" /> {t('addPage.livePreview')}
            </p>
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 dark:border-white/15 dark:bg-white/[0.02]">
              <h3 className="break-words font-semibold text-ink dark:text-white">{preview.title || t('addPage.previewTitle')}</h3>
              <p className="mt-1 line-clamp-2 break-words text-sm text-slate-500">{preview.description || t('addPage.previewDesc')}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge className={CATEGORY_STYLES[preview.category]} dot={CATEGORY_DOT[preview.category]}>
                  {tCategory(preview.category)}
                </Badge>
                <Badge className={PRIORITY_STYLES[preview.priority]}>{tPriority(preview.priority)}</Badge>
                <Badge className={STATUS_STYLES[preview.status]} dot={STATUS_DOT[preview.status]}>
                  {tStatus(preview.status)}
                </Badge>
              </div>
              <p className="mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800">
                <CalendarDays size={13} /> {preview.dueDate ? t('addPage.previewDue', { date: formatDate(preview.dueDate) }) : t('addPage.previewNoDue')}
              </p>
            </div>
          </div>

          <div className="card p-5">
            <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Lightbulb size={14} /> {t('addPage.tipsTitle')}
            </p>
            <ul className="space-y-3">
              {tips.map((tip, i) => (
                <li key={i} className="flex gap-3 text-sm text-slate-600 dark:text-slate-300">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-[11px] font-semibold text-ink dark:bg-white/[0.08] dark:text-[#F3F1EC]">
                    0{i + 1}
                  </span>
                  {tip}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-ink p-5 text-[#FAF9F6] shadow-soft dark:border dark:border-white/10 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-300">{t('addPage.currentlyHave')}</p>
            <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums">{stats.pending}</p>
            <p className="mt-1 text-xs text-slate-400">{t('addPage.pendingCompleted', { completed: stats.completed })}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
