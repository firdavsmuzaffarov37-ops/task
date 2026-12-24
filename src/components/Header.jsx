import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, BellOff, CalendarClock, Check, Cloud, Globe, LogOut, Menu, Moon, Plus, Sun } from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from './Toast';
import { cn, getReminders } from '../utils/helpers';
import SearchBar from './SearchBar';
import { Avatar, Logo } from './ui';

const TITLE_KEYS = {
  '/': 'nav.dashboard',
  '/tasks': 'nav.tasks',
  '/add': 'nav.add',
  '/completed': 'nav.completed',
  '/profile': 'nav.profile',
  '/admin': 'nav.admin',
  '/settings': 'nav.settings',
};

function useClickOutside(ref, handler) {
  useEffect(() => {
    const listener = (e) => {
      if (ref.current && !ref.current.contains(e.target)) handler();
    };
    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);
    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, [ref, handler]);
}

function LanguageSwitcher() {
  const { lang, languages, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false));
  const current = languages.find((l) => l.code === lang) || languages[0];

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-slate-300 dark:hover:bg-white/[0.06] dark:hover:text-white"
        aria-label={t('common.language')}
        aria-expanded={open}
      >
        <Globe size={15} />
        <span className="hidden font-mono sm:inline">{current.short}</span>
      </button>
      {open && (
        <div className="absolute right-0 top-10 z-50 w-44 animate-scale-in overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-elevated dark:border-white/10 dark:bg-slate-900">
          {languages.map((item) => {
            const active = item.code === lang;
            return (
              <button
                key={item.code}
                onClick={() => {
                  setLanguage(item.code);
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-slate-100 text-ink dark:bg-white/[0.08] dark:text-white'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-ink dark:text-slate-300 dark:hover:bg-white/[0.04]',
                )}
              >
                <span className="text-sm leading-none">{item.flag}</span>
                <span className="flex-1 text-left">{item.label}</span>
                {active && <Check size={14} className="text-primary-500" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Reminders() {
  const { tasks, settings } = useTasks();
  const { t, tCategory, getDueInfo } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();
  useClickOutside(ref, () => setOpen(false));

  const reminders = settings.reminders ? getReminders(tasks, settings.reminderDays) : [];
  const countLabel = t(reminders.length === 1 ? 'common.taskCount' : 'common.taskCountPlural', { count: reminders.length });

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="icon-btn relative h-8 w-8" aria-label={t('reminders.title')} aria-expanded={open}>
        {settings.reminders ? <Bell size={16} /> : <BellOff size={16} />}
        {reminders.length > 0 && (
          <span className="absolute right-1 top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-danger px-1 font-mono text-[9px] font-bold text-white ring-2 ring-white dark:ring-slate-900">
            {reminders.length > 9 ? '9+' : reminders.length}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-10 z-50 w-[calc(100vw-2rem)] max-w-sm animate-scale-in overflow-hidden rounded-xl border border-slate-200 bg-white shadow-elevated dark:border-white/10 dark:bg-slate-900 sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-white/[0.06]">
            <p className="text-sm font-semibold text-ink dark:text-[#F3F1EC]">{t('reminders.title')}</p>
            <span className="font-mono text-xs text-slate-500">{countLabel}</span>
          </div>
          <div className="max-h-80 overflow-y-auto scrollbar-thin">
            {!settings.reminders ? (
              <div className="p-6 text-center text-sm text-slate-500">
                {t('reminders.turnedOff')}{' '}
                <Link to="/settings" onClick={() => setOpen(false)} className="font-medium text-primary-500 hover:underline">
                  {t('reminders.enableInSettings')}
                </Link>
              </div>
            ) : reminders.length === 0 ? (
              <div className="p-8 text-center">
                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-[#ECF4F0] text-success dark:bg-emerald-500/10">
                  <CalendarClock size={18} />
                </div>
                <p className="text-sm font-medium text-ink dark:text-[#F3F1EC]">{t('reminders.allCaughtUp')}</p>
                <p className="mt-1 text-xs text-slate-500">{t('reminders.noneInDays', { days: settings.reminderDays })}</p>
              </div>
            ) : (
              reminders.map((task) => {
                const due = getDueInfo(task);
                return (
                  <button
                    key={task.id}
                    onClick={() => {
                      setOpen(false);
                      navigate(`/tasks?q=${encodeURIComponent(task.title)}`);
                    }}
                    className="flex w-full items-start gap-3 border-b border-slate-100 px-4 py-3 text-left transition-colors last:border-0 hover:bg-slate-50 dark:border-white/[0.05] dark:hover:bg-white/[0.03]"
                  >
                    <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', due.tone === 'danger' ? 'bg-danger' : 'bg-warning')} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink dark:text-[#F3F1EC]">{task.title}</span>
                      <span className={cn('font-mono text-[11px] font-medium', due.tone === 'danger' ? 'text-danger' : 'text-warning')}>{due.label}</span>
                      <span className="text-xs text-slate-400"> · {tCategory(task.category)}</span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Header({ onMenuClick }) {
  const { profile, isDark, toggleTheme } = useTasks();
  const { user, isConfigured, signOut } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const handleSignOut = async () => {
    try {
      await signOut();
      toast(t('auth.signedOutToast'), 'info');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const pageTitle = TITLE_KEYS[pathname] ? t(TITLE_KEYS[pathname]) : 'TaskFlow';
  const displayName = user?.isDemoAdmin ? 'Admin' : profile.name;
  const displayRole = user?.isDemoAdmin ? t('adminPage.roleAdmin') : profile.major || t('common.student');
  const displayAvatar = user?.isDemoAdmin ? '' : profile.avatar;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-canvas/90 backdrop-blur-md transition-colors dark:border-white/[0.07] dark:bg-slate-950/90">
      <div className="flex h-16 items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
        <button onClick={onMenuClick} className="icon-btn -ml-2 lg:hidden" aria-label={t('common.openMenu')}>
          <Menu size={20} />
        </button>
        <div className="lg:hidden">
          <Link to="/" aria-label="TaskFlow home" className="sm:hidden">
            <Logo collapsed />
          </Link>
          <p className="hidden font-display text-lg font-semibold text-ink dark:text-[#F3F1EC] sm:block">{pageTitle}</p>
        </div>

        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder={t('common.searchPlaceholder')}
          className="hidden max-w-sm flex-1 md:block"
          onSubmit={(q) => {
            navigate(`/tasks${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
            setQuery('');
          }}
        />

        <div className="ml-auto flex items-center gap-2">
          <Link to="/add" className="btn-primary hidden px-3 py-1.5 text-xs sm:inline-flex">
            <Plus size={15} /> {t('common.newTask')}
          </Link>
          <div className="flex items-center gap-0.5 rounded-lg border border-slate-200/90 bg-white p-0.5 dark:border-white/[0.08] dark:bg-slate-900">
            <LanguageSwitcher />
            <button onClick={toggleTheme} className="icon-btn h-8 w-8" aria-label={isDark ? t('common.switchToLight') : t('common.switchToDark')}>
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <Reminders />
          </div>
          {isConfigured &&
            (user ? (
              <button
                onClick={handleSignOut}
                className="icon-btn h-9 w-9"
                aria-label={t('auth.signOut')}
                title={`${t('auth.cloudSynced')} · ${user.email}`}
              >
                <LogOut size={17} />
              </button>
            ) : (
              <Link
                to="/login"
                className="btn-secondary py-1.5 text-xs"
                title={t('auth.localMode')}
              >
                <Cloud size={15} className="text-primary-500" />
                <span className="hidden sm:inline">{t('auth.signIn')}</span>
              </Link>
            ))}
          <span className="hidden h-5 w-px bg-slate-200 dark:bg-white/10 sm:block" />
          <Link to="/profile" className="flex items-center gap-2.5 rounded-lg p-1 transition-colors hover:bg-slate-100 dark:hover:bg-white/[0.06] sm:pr-2.5" aria-label={t('nav.profile')}>
            <Avatar src={displayAvatar} name={displayName} size={32} />
            <span className="hidden text-left xl:block">
              <span className="block max-w-[136px] truncate text-xs font-semibold text-ink dark:text-[#F3F1EC]">{displayName}</span>
              <span className="block max-w-[136px] truncate text-[11px] text-slate-500">{displayRole}</span>
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
