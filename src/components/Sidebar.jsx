import { NavLink } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronsLeft,
  ChevronsRight,
  LayoutDashboard,
  ListTodo,
  PlusCircle,
  Settings,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { cn } from '../utils/helpers';
import { Logo } from './ui';
import ProgressBar from './ProgressBar';

export const NAV_ITEMS = [
  { to: '/', labelKey: 'nav.dashboard', icon: LayoutDashboard, end: true },
  { to: '/tasks', labelKey: 'nav.tasks', icon: ListTodo, countKey: 'pending' },
  { to: '/add', labelKey: 'nav.add', icon: PlusCircle },
  { to: '/completed', labelKey: 'nav.completed', icon: CheckCircle2, countKey: 'completed' },
  { to: '/profile', labelKey: 'nav.profile', icon: User },
  { to: '/admin', labelKey: 'nav.admin', icon: ShieldCheck },
  { to: '/settings', labelKey: 'nav.settings', icon: Settings },
];

function NavItem({ item, collapsed, count, onNavigate, label }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      title={collapsed ? label : undefined}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
          collapsed && 'justify-center px-0',
          isActive
            ? 'bg-gradient-to-r from-primary-500/15 to-secondary-500/10 text-primary-600 shadow-sm ring-1 ring-inset ring-primary-500/20 dark:from-primary-500/20 dark:to-secondary-500/10 dark:text-primary-200 dark:ring-primary-400/25'
            : 'text-slate-500 hover:bg-slate-100/90 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span className="absolute -left-4 top-1/2 h-7 w-1.5 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-primary-500 to-secondary-500" />
          )}
          <Icon size={20} className={cn('shrink-0 transition-transform duration-200 group-hover:scale-110', isActive && 'text-primary-500')} />
          {!collapsed && <span className="flex-1 truncate">{label}</span>}
          {!collapsed && count > 0 && (
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                isActive ? 'bg-primary-500 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
              )}
            >
              {count}
            </span>
          )}
          {collapsed && count > 0 && <span className="absolute right-3 top-2 h-2 w-2 rounded-full bg-primary-500" />}
          {collapsed && (
            <span className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 dark:bg-slate-700">
              {label}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}

function SidebarContent({ collapsed, onNavigate, onToggleCollapse, onClose, mobile }) {
  const { stats } = useTasks();
  const { isAdmin } = useAuth();
  const { t } = useLanguage();
  const visibleItems = NAV_ITEMS.filter((item) => item.to !== '/admin' || isAdmin);
  return (
    <div className="flex h-full flex-col">
      <div className={cn('flex h-20 items-center px-5', collapsed ? 'justify-center px-0' : 'justify-between')}>
        <Logo collapsed={collapsed} />
        {mobile && (
          <button onClick={onClose} className="icon-btn" aria-label={t('common.closeMenu')}>
            <X size={20} />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-2 scrollbar-thin">
        {!collapsed && <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{t('common.menu')}</p>}
        {visibleItems.map((item) => (
          <NavItem
            key={item.to}
            item={item}
            label={t(item.labelKey)}
            collapsed={collapsed}
            count={item.countKey ? stats[item.countKey] : 0}
            onNavigate={onNavigate}
          />
        ))}
      </nav>

      {!collapsed && (
        <div className="relative mx-4 mb-4 overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-primary-500 to-purple-600 p-4 text-white shadow-glow">
          <div className="hero-pattern pointer-events-none absolute inset-0 opacity-20" />
          <div className="relative">
            <p className="text-xs font-medium text-white/80">{t('common.overallProgress')}</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums">{stats.productivity}%</p>
            <ProgressBar value={stats.productivity} className="mt-2" trackClassName="bg-white/25" barClassName="bg-white" />
            <p className="mt-2 text-xs text-white/80">
              {t('common.tasksDone', { completed: stats.completed, total: stats.total })}
            </p>
          </div>
        </div>
      )}

      {!mobile && (
        <div className="border-t border-slate-200/70 p-4 dark:border-slate-800">
          <button
            onClick={onToggleCollapse}
            className={cn('btn-ghost w-full', collapsed && 'px-0')}
            aria-label={collapsed ? t('common.expandSidebar') : t('common.collapseSidebar')}
          >
            {collapsed ? <ChevronsRight size={18} /> : <><ChevronsLeft size={18} /> {t('common.collapse')}</>}
          </button>
        </div>
      )}
    </div>
  );
}

export default function Sidebar({ mobileOpen, onMobileClose }) {
  const { settings, updateSettings } = useTasks();
  const collapsed = settings.sidebarCollapsed;

  return (
    <>
      {/* Desktop / tablet sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 hidden border-r border-slate-200/70 bg-white transition-[width] duration-300 dark:border-slate-800 dark:bg-slate-900 lg:block',
          collapsed ? 'w-20' : 'w-64',
        )}
      >
        <SidebarContent collapsed={collapsed} onToggleCollapse={() => updateSettings({ sidebarCollapsed: !collapsed })} />
      </aside>

      {/* Mobile drawer */}
      <div className={cn('fixed inset-0 z-50 lg:hidden', mobileOpen ? 'pointer-events-auto' : 'pointer-events-none')}>
        <div
          className={cn('absolute inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity duration-300', mobileOpen ? 'opacity-100' : 'opacity-0')}
          onClick={onMobileClose}
        />
        <aside
          className={cn(
            'absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-white shadow-2xl transition-transform duration-300 dark:bg-slate-900',
            mobileOpen ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          <SidebarContent mobile onNavigate={onMobileClose} onClose={onMobileClose} />
        </aside>
      </div>
    </>
  );
}
