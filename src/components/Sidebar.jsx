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
          'group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition-colors duration-150',
          collapsed && 'justify-center px-0',
          isActive
            ? 'bg-white font-semibold text-ink shadow-soft ring-1 ring-slate-200/90 dark:bg-white/[0.07] dark:text-[#F3F1EC] dark:ring-white/10'
            : 'text-slate-600 hover:bg-black/[0.04] hover:text-ink dark:text-slate-400 dark:hover:bg-white/[0.04] dark:hover:text-[#F3F1EC]',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon size={17} className={cn('shrink-0', isActive ? 'text-primary-500 dark:text-primary-400' : 'text-slate-500 dark:text-slate-400')} />
          {!collapsed && <span className="flex-1 truncate">{label}</span>}
          {!collapsed && count > 0 && (
            <span
              className={cn(
                'rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums',
                isActive
                  ? 'bg-primary-50 text-primary-600 dark:bg-primary-500/15 dark:text-primary-300'
                  : 'bg-black/[0.05] text-slate-600 dark:bg-white/[0.06] dark:text-slate-300',
              )}
            >
              {count}
            </span>
          )}
          {collapsed && count > 0 && <span className="absolute right-2.5 top-2 h-1.5 w-1.5 rounded-full bg-primary-500" />}
          {collapsed && (
            <span className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap rounded-lg border border-slate-700 bg-ink px-2.5 py-1 text-xs font-medium text-[#FAF9F6] opacity-0 shadow-elevated transition-opacity group-hover:opacity-100">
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
      <div className={cn('flex h-16 items-center border-b border-slate-200/80 px-4 dark:border-white/[0.07]', collapsed ? 'justify-center px-0' : 'justify-between')}>
        <Logo collapsed={collapsed} />
        {mobile && (
          <button onClick={onClose} className="icon-btn" aria-label={t('common.closeMenu')}>
            <X size={18} />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4 scrollbar-thin">
        {!collapsed && (
          <p className="mb-2 px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-slate-400">
            {t('common.menu')}
          </p>
        )}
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
        <div className="mx-3 mb-3 rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-soft dark:border-white/[0.07] dark:bg-white/[0.03]">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t('common.overallProgress')}</p>
            <p className="font-mono text-lg font-semibold tabular-nums text-ink dark:text-[#F3F1EC]">{stats.productivity}%</p>
          </div>
          <ProgressBar value={stats.productivity} size="xs" className="mt-2.5" trackClassName="bg-slate-100 dark:bg-white/10" barClassName="bg-primary-500" />
          <p className="mt-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {t('common.tasksDone', { completed: stats.completed, total: stats.total })}
          </p>
        </div>
      )}

      {!mobile && (
        <div className="border-t border-slate-200/80 p-3 dark:border-white/[0.07]">
          <button
            onClick={onToggleCollapse}
            className={cn('btn-ghost w-full py-2 text-xs', collapsed && 'px-0')}
            aria-label={collapsed ? t('common.expandSidebar') : t('common.collapseSidebar')}
          >
            {collapsed ? <ChevronsRight size={16} /> : <><ChevronsLeft size={16} /> {t('common.collapse')}</>}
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
          'fixed inset-y-0 left-0 z-40 hidden border-r border-slate-200/90 bg-sidebar transition-[width] duration-200 dark:border-white/[0.07] dark:bg-[#151513] lg:block',
          collapsed ? 'w-[72px]' : 'w-60',
        )}
      >
        <SidebarContent collapsed={collapsed} onToggleCollapse={() => updateSettings({ sidebarCollapsed: !collapsed })} />
      </aside>

      {/* Mobile drawer */}
      <div className={cn('fixed inset-0 z-50 lg:hidden', mobileOpen ? 'pointer-events-auto' : 'pointer-events-none')}>
        <div
          className={cn('absolute inset-0 bg-ink/45 backdrop-blur-[2px] transition-opacity duration-200', mobileOpen ? 'opacity-100' : 'opacity-0')}
          onClick={onMobileClose}
        />
        <aside
          className={cn(
            'absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-slate-200 bg-sidebar shadow-elevated transition-transform duration-200 dark:border-white/[0.07] dark:bg-[#151513]',
            mobileOpen ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          <SidebarContent mobile onNavigate={onMobileClose} onClose={onMobileClose} />
        </aside>
      </div>
    </>
  );
}
