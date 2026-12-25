import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Plus } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import EmptyState from './components/EmptyState';
import AuthModal from './components/AuthModal';
import { Logo, Spinner } from './components/ui';
import { useTasks } from './context/TaskContext';
import { useAuth } from './context/AuthContext';
import { useLanguage } from './context/LanguageContext';
import { useToast } from './components/Toast';
import { cn, getReminders, isOverdue } from './utils/helpers';
import Dashboard from './pages/Dashboard';
import MyTasks from './pages/MyTasks';
import AddTask from './pages/AddTask';
import Completed from './pages/Completed';
import Profile from './pages/Profile';
import Admin from './pages/Admin';
import Settings from './pages/Settings';
import Login from './pages/Login';
import Register from './pages/Register';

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
  const { user } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const shown = useRef(false);

  useEffect(() => {
    if (shown.current || !settings.reminders) return undefined;
    if (!user) return undefined;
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
  }, [user]);
}

export default function App() {
  const { settings } = useTasks();
  const { user, isAdmin, loading } = useAuth();
  const { t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useStartupReminder();

  // Close drawer & scroll to top on route change
  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-canvas dark:bg-slate-950">
        <Logo />
        <Spinner className="h-6 w-6 text-primary-500" />
      </div>
    );
  }

  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';

  // Always require login before entering the app (for every first-time or signed-out visitor)
  if (!user) {
    return (
      <Routes location={location}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  // Dedicated standalone Admin Portal — completely isolated from the regular user workspace
  if (user && isAdmin) {
    return (
      <div className="min-h-screen bg-canvas dark:bg-slate-950">
        <Routes location={location}>
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </div>
    );
  }

  // Already signed in regular user: keep out of /login and /register
  if (user && isAuthPage) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen">
      <Sidebar mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />

      <div className={cn('flex min-h-screen flex-col transition-[padding] duration-200', settings.sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-60')}>
        <Header onMenuClick={() => setMobileOpen(true)} />
        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 sm:pb-8 lg:px-8 lg:py-8">
          <div key={location.pathname} className="mx-auto max-w-7xl animate-fade-up">
            <Routes location={location}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/tasks" element={<MyTasks />} />
              <Route path="/add" element={<AddTask />} />
              <Route path="/completed" element={<Completed />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/admin" element={<Navigate to="/" replace />} />
              <Route path="/admin/*" element={<Navigate to="/" replace />} />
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
          className="fixed bottom-5 right-5 z-30 flex h-12 w-12 items-center justify-center rounded-xl bg-ink text-[#FAF9F6] shadow-elevated transition-transform hover:scale-105 active:scale-95 dark:bg-[#F3F1EC] dark:text-ink sm:hidden"
          aria-label={t('common.addNewTask')}
        >
          <Plus size={22} />
        </Link>
      )}

      <AuthModal />
    </div>
  );
}
