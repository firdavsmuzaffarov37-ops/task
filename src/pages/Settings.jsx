import { useRef, useState } from 'react';
import {
  Bell,
  Database,
  Download,
  Globe,
  LayoutList,
  Columns3,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../components/Toast';
import { useConfirm } from '../components/ConfirmDialog';
import { Spinner } from '../components/ui';
import { CATEGORIES, PRIORITIES, STATUSES, cn } from '../utils/helpers';

function Section({ icon: Icon, title, description, children }) {
  return (
    <section className="card animate-fade-up p-5 sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-[#F3F1EC]">
          <Icon size={18} />
        </span>
        <div>
          <h2 className="font-display text-base font-semibold text-ink dark:text-[#F3F1EC]">{title}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
        </div>
      </div>
      <div className="divide-y divide-slate-100 dark:divide-slate-800">{children}</div>
    </section>
  );
}

function Row({ title, description, children }) {
  return (
    <div className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm font-medium text-ink dark:text-white">{title}</p>
        {description && <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn('relative h-7 w-12 rounded-full transition-colors duration-200', checked ? 'bg-primary-500' : 'bg-slate-300 dark:bg-slate-700')}
    >
      <span className={cn('absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all duration-200', checked ? 'left-6' : 'left-1')} />
    </button>
  );
}

const isValidTask = (x) =>
  x &&
  typeof x.id === 'string' &&
  typeof x.title === 'string' &&
  typeof x.description === 'string' &&
  CATEGORIES.includes(x.category) &&
  PRIORITIES.includes(x.priority) &&
  STATUSES.includes(x.status) &&
  typeof x.createdAt === 'string';

export default function Settings() {
  const { settings, updateSettings, tasks, stats, profile, addDemoTasks, clearCompleted, clearAllTasks, importTasks, resetAll } = useTasks();
  const { lang, languages, setLanguage, t } = useLanguage();
  const { toast } = useToast();
  const confirm = useConfirm();
  const fileRef = useRef(null);
  const [generating, setGenerating] = useState(false);

  const storageKB = (() => {
    try {
      let total = 0;
      Object.keys(localStorage)
        .filter((k) => k.startsWith('taskflow_'))
        .forEach((k) => {
          total += (localStorage.getItem(k) || '').length;
        });
      return (total / 1024).toFixed(1);
    } catch {
      return '0';
    }
  })();

  const themes = [
    { value: 'light', label: t('settingsPage.themeLight'), icon: Sun },
    { value: 'dark', label: t('settingsPage.themeDark'), icon: Moon },
    { value: 'system', label: t('settingsPage.themeSystem'), icon: Monitor },
  ];

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ app: 'TaskFlow', exportedAt: new Date().toISOString(), profile, tasks }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `taskflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast(t('toasts.backupDownloaded', { count: tasks.length }), 'success', { title: t('toasts.backupTitle') });
  };

  const importData = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const data = JSON.parse(reader.result);
        const list = Array.isArray(data) ? data : data.tasks;
        if (!Array.isArray(list) || !list.every(isValidTask)) throw new Error('invalid');
        const ok = await confirm({
          title: t('confirms.importTitle'),
          message: t('confirms.importMsg', { current: tasks.length, incoming: list.length }),
          confirmText: t('confirms.importBtn'),
          tone: 'warning',
        });
        if (!ok) return;
        importTasks(list);
        toast(t('toasts.importComplete', { count: list.length }), 'success', { title: t('toasts.importCompleteTitle') });
      } catch {
        toast(t('toasts.importFailed'), 'error', { title: t('toasts.importFailedTitle') });
      }
    };
    reader.readAsText(file);
  };

  const generateDemo = async () => {
    setGenerating(true);
    await new Promise((r) => setTimeout(r, 400));
    addDemoTasks(100);
    setGenerating(false);
    toast(t('toasts.demoAdded'), 'success', { title: t('toasts.demoTitle') });
  };

  const danger = async (opts, action, msg) => {
    if (await confirm(opts)) {
      action();
      toast(msg, 'success');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">{t('settingsPage.title')}</h1>
        <p className="page-subtitle">{t('settingsPage.subtitle')}</p>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Section icon={Palette} title={t('settingsPage.appearanceTitle')} description={t('settingsPage.appearanceDesc')}>
          <div className="pb-4">
            <p className="mb-3 text-sm font-medium text-ink dark:text-white">{t('settingsPage.theme')}</p>
            <div className="grid grid-cols-3 gap-3">
              {themes.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  onClick={() => {
                    updateSettings({ theme: value });
                    toast(t('toasts.themeApplied', { theme: label }), 'info');
                  }}
                  aria-pressed={settings.theme === value}
                  className={cn(
                    'flex flex-col items-center gap-2 rounded-xl border-[1.5px] p-3.5 text-xs font-semibold transition-colors duration-150',
                    settings.theme === value
                      ? 'border-ink bg-slate-50 text-ink dark:border-[#F3F1EC] dark:bg-white/[0.07] dark:text-[#F3F1EC]'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300 dark:border-white/10 dark:text-slate-300 dark:hover:border-white/20',
                  )}
                >
                  <Icon size={19} />
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="py-4">
            <p className="mb-1 flex items-center gap-2 text-sm font-medium text-ink dark:text-white">
              <Globe size={16} className="text-primary-500" /> {t('settingsPage.languageTitle')}
            </p>
            <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">{t('settingsPage.languageDesc')}</p>
            <div className="grid grid-cols-3 gap-3">
              {languages.map((item) => (
                <button
                  key={item.code}
                  onClick={() => setLanguage(item.code)}
                  aria-pressed={lang === item.code}
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-xl border-[1.5px] p-3 text-xs font-semibold transition-colors duration-150',
                    lang === item.code
                      ? 'border-ink bg-slate-50 text-ink dark:border-[#F3F1EC] dark:bg-white/[0.07] dark:text-[#F3F1EC]'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300 dark:border-white/10 dark:text-slate-300 dark:hover:border-white/20',
                  )}
                >
                  <span className="text-xl leading-none">{item.flag}</span>
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
          <Row title={t('settingsPage.collapsedSidebar')} description={t('settingsPage.collapsedSidebarDesc')}>
            <Toggle checked={settings.sidebarCollapsed} onChange={(v) => updateSettings({ sidebarCollapsed: v })} label={t('settingsPage.collapsedSidebar')} />
          </Row>
          <Row title={t('settingsPage.defaultView')} description={t('settingsPage.defaultViewDesc')}>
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
                    settings.defaultView === v ? 'bg-white text-ink shadow-soft dark:bg-slate-800 dark:text-[#F3F1EC]' : 'text-slate-500 hover:text-ink dark:hover:text-white',
                  )}
                >
                  <Icon size={14} /> {label}
                </button>
              ))}
            </div>
          </Row>
        </Section>

        <Section icon={Bell} title={t('settingsPage.notificationsTitle')} description={t('settingsPage.notificationsDesc')}>
          <Row title={t('settingsPage.remindersTitle')} description={t('settingsPage.remindersDesc')}>
            <Toggle
              checked={settings.reminders}
              onChange={(v) => {
                updateSettings({ reminders: v });
                toast(v ? t('toasts.remindersEnabled') : t('toasts.remindersDisabled'), 'info');
              }}
              label={t('settingsPage.remindersTitle')}
            />
          </Row>
          <Row title={t('settingsPage.remindMe')} description={t('settingsPage.remindMeDesc')}>
            <select
              className="input w-48 cursor-pointer py-2"
              value={settings.reminderDays}
              disabled={!settings.reminders}
              onChange={(e) => updateSettings({ reminderDays: Number(e.target.value) })}
              aria-label={t('settingsPage.remindMe')}
            >
              {[0, 1, 2, 3, 5, 7].map((d) => (
                <option key={d} value={d}>
                  {d === 0 ? t('settingsPage.onDueDate') : t('settingsPage.daysBefore', { count: d })}
                </option>
              ))}
            </select>
          </Row>
          <Row title={t('settingsPage.sessionReminder')} description={t('settingsPage.sessionReminderDesc')}>
            <button
              className="btn-secondary py-2"
              onClick={() => {
                sessionStorage.removeItem('taskflow_reminded');
                toast(t('toasts.sessionReset'), 'info');
              }}
            >
              <RotateCcw size={15} /> {t('common.reset')}
            </button>
          </Row>
        </Section>
      </div>

      <Section icon={Database} title={t('settingsPage.dataTitle')} description={t('settingsPage.dataDesc', { count: stats.total, size: storageKB })}>
        <Row title={t('settingsPage.exportTitle')} description={t('settingsPage.exportDesc')}>
          <button onClick={exportData} className="btn-secondary py-2">
            <Download size={15} /> {t('settingsPage.exportBtn')}
          </button>
        </Row>
        <Row title={t('settingsPage.importTitle')} description={t('settingsPage.importDesc')}>
          <button onClick={() => fileRef.current?.click()} className="btn-secondary py-2">
            <Upload size={15} /> {t('settingsPage.importBtn')}
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={importData} />
        </Row>
        <Row title={t('settingsPage.demoTitle')} description={t('settingsPage.demoDesc')}>
          <button onClick={generateDemo} className="btn-secondary py-2" disabled={generating}>
            {generating ? <Spinner /> : <Wand2 size={15} />} {t('settingsPage.demoBtn')}
          </button>
        </Row>
        <Row title={t('settingsPage.clearCompletedTitle')} description={t('settingsPage.clearCompletedDesc', { count: stats.completed })}>
          <button
            disabled={!stats.completed}
            onClick={() =>
              danger(
                { title: t('confirms.clearCompletedTitle'), message: t('confirms.clearCompletedMsg', { count: stats.completed }), confirmText: t('common.clear') },
                clearCompleted,
                t('toasts.completedCleared'),
              )
            }
            className="btn py-2 text-danger ring-1 ring-inset ring-red-200 hover:bg-red-50 dark:ring-red-500/30 dark:hover:bg-red-500/10"
          >
            <Trash2 size={15} /> {t('common.clear')}
          </button>
        </Row>
        <Row title={t('settingsPage.deleteAllTitle')} description={t('settingsPage.deleteAllDesc')}>
          <button
            disabled={!stats.total}
            onClick={() =>
              danger(
                { title: t('confirms.clearAllTitle'), message: t('confirms.clearAllMsg', { count: stats.total }), confirmText: t('confirms.clearAllBtn') },
                clearAllTasks,
                t('toasts.allTasksDeleted'),
              )
            }
            className="btn py-2 text-danger ring-1 ring-inset ring-red-200 hover:bg-red-50 dark:ring-red-500/30 dark:hover:bg-red-500/10"
          >
            <Trash2 size={15} /> {t('settingsPage.deleteAllBtn')}
          </button>
        </Row>
        <Row title={t('settingsPage.resetTitle')} description={t('settingsPage.resetDesc')}>
          <button
            onClick={() =>
              danger(
                { title: t('confirms.resetTitle'), message: t('confirms.resetMsg'), confirmText: t('confirms.resetBtn') },
                resetAll,
                t('toasts.appReset'),
              )
            }
            className="btn-danger py-2"
          >
            <RotateCcw size={15} /> {t('common.reset')}
          </button>
        </Row>
      </Section>
    </div>
  );
}
