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
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 text-white shadow-glow">
              <Plus size={22} />
            </span>
            <div>
              <h2 className="font-bold text-ink dark:text-white">{t('addPage.detailsTitle')}</h2>
              <p className="text-xs text-slate-500">{t('addPage.detailsSubtitle')}</p>
            </div>
          </div>
          <TaskForm onSubmit={handleSubmit} onCancel={() => navigate(-1)} onValuesChange={setPreview} submitIcon={Plus} submitLabel={t('form.createTask')} />
        </div>

        <aside className="space-y-6">
          <div className="card p-5">
            <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary-500">
              <Sparkles size={14} /> {t('addPage.livePreview')}
            </p>
            <div className="rounded-2xl border-2 border-dashed border-primary-200/80 bg-gradient-to-br from-primary-50/40 to-white p-4 dark:border-primary-500/30 dark:from-primary-500/5 dark:to-slate-900">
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
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-xs font-bold text-primary-600 dark:bg-primary-500/10 dark:text-primary-300">
                    {i + 1}
                  </span>
                  {tip}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 p-5 text-white shadow-glow">
            <p className="text-sm text-white/80">{t('addPage.currentlyHave')}</p>
            <p className="mt-1 text-3xl font-bold">{stats.pending}</p>
            <p className="text-sm text-white/80">{t('addPage.pendingCompleted', { completed: stats.completed })}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
