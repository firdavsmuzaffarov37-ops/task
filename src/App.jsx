import { useEffect, useRef, useState } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { Plus } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import EmptyState from './components/EmptyState';
import { useTasks } from './context/TaskContext';
import { useLanguage } from './context/LanguageContext';
import { useToast } from './components/Toast';
import { cn, getReminders, isOverdue } from './utils/helpers';
import Dashboard from './pages/Dashboard';
import MyTasks from './pages/MyTasks';
import AddTask from './pages/AddTask';
import Completed from './pages/Completed';
import Profile from './pages/Profile';
import Settings from './pages/Settings';

function NotFound() {
  const { t } = useLanguage();
  return (
    <div className="card">
      <EmptyState
        type="search"
        title={t('notFound.title')}
        message={t('notFound.msg')}
        action={
          <Link to="/" className="btn-primary">
            {t('notFound.back')}
          </Link>
        }
      />
    </div>
  );
}

/** Show a one-time deadline reminder toast per browser session. */
function useStartupReminder() {
  const { tasks, settings } = useTasks();
  const { t } = useLanguage();
  const { toast } = useToast();
  const shown = useRef(false);

  useEffect(() => {
    if (shown.current || !settings.reminders) return undefined;
    shown.current = true;
    if (sessionStorage.getItem('taskflow_reminded')) return undefined;
    const timer = setTimeout(() => {
      const due = getReminders(tasks, settings.reminderDays);
      if (!due.length) return;
      const overdue = due.filter(isOverdue).length;
      sessionStorage.setItem('taskflow_reminded', '1');
      toast(
        overdue
          ? t('reminders.startupOverdue', { overdue, soon: due.length - overdue })
          : t('reminders.startupSoon', { count: due.length, days: settings.reminderDays }),
        overdue ? 'warning' : 'info',
        { title: t('reminders.startupTitle'), duration: 6000 },
      );
    }, 800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

export default function App() {
  const { settings } = useTasks();
  const { t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useStartupReminder();

  // Close drawer & scroll to top on route change
  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="min-h-screen">
      <Sidebar mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />

      <div className={cn('flex min-h-screen flex-col transition-[padding] duration-300', settings.sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64')}>
        <Header onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 sm:pb-8 lg:px-8 lg:py-8">
          <div key={location.pathname} className="mx-auto max-w-7xl animate-fade-up">
            <Routes location={location}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/tasks" element={<MyTasks />} />
              <Route path="/add" element={<AddTask />} />
              <Route path="/completed" element={<Completed />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </div>
        </main>
      </div>

      {/* Mobile floating add button */}
      {location.pathname !== '/add' && (
        <Link
          to="/add"
          className="fixed bottom-5 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 text-white shadow-glow transition-transform hover:scale-105 active:scale-95 sm:hidden"
          aria-label={t('common.addNewTask')}
        >
          <Plus size={26} />
        </Link>
      )}
    </div>
  );
}
