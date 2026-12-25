import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  Globe,
  ListChecks,
  LogIn,
  LogOut,
  Moon,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
  TrendingUp,
  User,
  UserPlus,
  Users,
  Wand2,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTasks } from '../context/TaskContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../components/Toast';
import { useConfirm } from '../components/ConfirmDialog';
import { supabase } from '../lib/supabase';
import StatCard from '../components/StatCard';
import SearchBar from '../components/SearchBar';
import Modal from '../components/Modal';
import ProgressBar from '../components/ProgressBar';
import { Avatar, Badge, Logo, Spinner } from '../components/ui';
import Profile from './Profile';
import {
  CATEGORY_DOT,
  CATEGORY_STYLES,
  PRIORITY_STYLES,
  STATUSES,
  cn,
  computeStats,
  generateDemoTasks,
  getCategoryData,
  isOverdue,
} from '../utils/helpers';

const mapRowToTask = (r) => ({
  id: r.id,
  userId: r.user_id || '',
  title: r.title,
  description: r.description || '',
  category: r.category,
  priority: r.priority,
  status: r.status,
  dueDate: r.due_date || '',
  createdAt: r.created_at,
  updatedAt: r.updated_at || r.created_at,
  completedAt: r.completed_at || null,
});

const ACTION_META = {
  sign_in: {
    labelKey: 'adminPage.actSignIn',
    icon: LogIn,
    badgeCls: 'bg-[#ECF4F0] text-[#2D6A4F] ring-1 ring-inset ring-[#2D6A4F]/20 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  sign_up: {
    labelKey: 'adminPage.actSignUp',
    icon: UserPlus,
    badgeCls: 'bg-[#EEF2F6] text-[#3B5978] ring-1 ring-inset ring-[#3B5978]/20 dark:bg-sky-500/15 dark:text-sky-300',
  },
  task_added: {
    labelKey: 'adminPage.actTaskAdded',
    icon: PlusCircle,
    badgeCls: 'bg-primary-50 text-primary-600 ring-1 ring-inset ring-primary-500/20 dark:bg-primary-500/15 dark:text-primary-300',
  },
  task_completed: {
    labelKey: 'adminPage.actTaskCompleted',
    icon: CheckCircle2,
    badgeCls: 'bg-[#ECF4F0] text-[#2D6A4F] ring-1 ring-inset ring-[#2D6A4F]/20 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  task_deleted: {
    labelKey: 'adminPage.actTaskDeleted',
    icon: Trash2,
    badgeCls: 'bg-[#FCEEEB] text-danger ring-1 ring-inset ring-danger/20 dark:bg-red-500/15 dark:text-red-300',
  },
};

const toLocalDayKey = (value) => {
  if (!value) return '';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const csvEscape = (val) => {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
};

const downloadCsv = (filename, headers, rows) => {
  const lines = [headers.map(csvEscape).join(','), ...rows.map((r) => r.map(csvEscape).join(','))];
  // UTF-8 BOM ensures Excel opens Uzbek and Cyrillic characters cleanly
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

function AdminLanguageSwitcher() {
  const { lang, languages, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const listener = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', listener);
    document.addEventListener('touchstart', listener);
    return () => {
      document.removeEventListener('mousedown', listener);
      document.removeEventListener('touchstart', listener);
    };
  }, []);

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

export default function Admin() {
  const {
    tasks: localTasks,
    profile,
    isDark,
    toggleTheme,
    addDemoTasks,
    clearCompleted,
    setTaskStatus,
    deleteTask,
  } = useTasks();
  const { user, isConfigured, signOut } = useAuth();
  const { t, tCategory, tPriority, tStatus, formatDate } = useLanguage();
  const { toast } = useToast();
  const confirm = useConfirm();

  const [tab, setTab] = useState('overview'); // 'overview' | 'activity' | 'tasks' | 'users' | 'profile'
  const [trendDays, setTrendDays] = useState(7); // 7 | 14
  const [query, setQuery] = useState('');
  const [userQuery, setUserQuery] = useState('');
  const [activityFilter, setActivityFilter] = useState('all'); // 'all' | 'logins' | 'tasks_added' | 'updates'
  const [activityQuery, setActivityQuery] = useState('');
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [userModalTab, setUserModalTab] = useState('tasks'); // 'tasks' | 'activity'
  const [users, setUsers] = useState([]);
  const [cloudTasks, setCloudTasks] = useState(null);
  const [activityLogs, setActivityLogs] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [busy, setBusy] = useState(false);

  const isCloudAdmin = Boolean(isConfigured && user && supabase);

  const formatClock = useCallback(
    (iso) => {
      if (!iso) return { time: '—', date: '' };
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return { time: '—', date: '' };
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      return {
        time: `${hh}:${mm}`,
        date: formatDate(d, { month: 'short', day: 'numeric', year: 'numeric' }),
      };
    },
    [formatDate],
  );

  const loadPlatformData = useCallback(async () => {
    setLoadingData(true);
    try {
      if (isCloudAdmin) {
        const [
          { data: profRows, error: profErr },
          { data: taskRows, error: taskErr },
          { data: logRows, error: logErr },
        ] = await Promise.all([
          supabase.from('profiles').select('*').order('last_sign_in_at', { ascending: false, nullsFirst: false }),
          supabase.from('tasks').select('*').order('created_at', { ascending: false }),
          supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(200),
        ]);

        if (!profErr && Array.isArray(profRows)) {
          setUsers(profRows);
        } else {
          setUsers([
            {
              id: user?.id || 'admin',
              name: profile.name,
              email: profile.email || user?.email || '',
              university: profile.university,
              major: profile.major,
              avatar: profile.avatar,
              login_count: 1,
              last_sign_in_at: new Date().toISOString(),
            },
          ]);
        }

        if (!taskErr && Array.isArray(taskRows)) {
          setCloudTasks(taskRows.map(mapRowToTask));
        }

        if (!logErr && Array.isArray(logRows)) {
          setActivityLogs(logRows);
        }
        return;
      }

      setUsers([
        {
          id: user?.id || 'local-admin',
          name: profile.name,
          email: profile.email,
          university: profile.university,
          major: profile.major,
          avatar: profile.avatar,
          login_count: 1,
          last_sign_in_at: new Date().toISOString(),
        },
      ]);
      setCloudTasks(null);
      setActivityLogs([]);
    } finally {
      setLoadingData(false);
    }
  }, [isCloudAdmin, user, profile]);

  const loadRef = useRef(loadPlatformData);
  loadRef.current = loadPlatformData;

  useEffect(() => {
    loadPlatformData();
  }, [loadPlatformData]);

  // Live refresh when any user signs in or updates tasks (stable subscription without churn)
  useEffect(() => {
    if (!isCloudAdmin) return undefined;
    const channel = supabase
      .channel('admin-activity-watch')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'activity_logs' }, () => {
        loadRef.current();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, () => {
        loadRef.current();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        loadRef.current();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isCloudAdmin]);

  const platformTasks = cloudTasks !== null ? cloudTasks : localTasks;
  const platformStats = useMemo(() => computeStats(platformTasks), [platformTasks]);

  const usersById = useMemo(() => {
    const map = {};
    users.forEach((u) => {
      map[u.id] = u;
    });
    return map;
  }, [users]);

  const userTaskMetrics = useMemo(() => {
    const map = {};
    platformTasks.forEach((item) => {
      if (!item.userId) return;
      if (!map[item.userId]) map[item.userId] = { total: 0, completed: 0, overdue: 0 };
      map[item.userId].total += 1;
      if (item.status === 'Completed') map[item.userId].completed += 1;
      if (isOverdue(item)) map[item.userId].overdue += 1;
    });
    return map;
  }, [platformTasks]);

  const analytics = useMemo(() => {
    const todayStr = new Date().toDateString();

    const uniqueLoggedInIds = new Set();
    let profileLoginSum = 0;
    let todayActiveUsers = 0;

    users.forEach((u) => {
      const lc = Number(u.login_count || 0);
      profileLoginSum += lc;
      if (lc > 0 || u.last_sign_in_at) {
        uniqueLoggedInIds.add(u.id);
      }
      if (u.last_sign_in_at && new Date(u.last_sign_in_at).toDateString() === todayStr) {
        todayActiveUsers += 1;
      }
    });

    let authLogCount = 0;
    activityLogs.forEach((log) => {
      if (log.action === 'sign_in' || log.action === 'sign_up') {
        authLogCount += 1;
        if (log.user_id) uniqueLoggedInIds.add(log.user_id);
      }
    });

    const todayTasksAdded = platformTasks.filter(
      (item) => item.createdAt && new Date(item.createdAt).toDateString() === todayStr,
    ).length;

    return {
      uniqueLoggedIn: uniqueLoggedInIds.size,
      totalLogins: Math.max(profileLoginSum, authLogCount),
      todayActiveUsers,
      todayTasksAdded,
    };
  }, [users, activityLogs, platformTasks]);

  // 7-day / 14-day daily trend series
  const trendData = useMemo(() => {
    const buckets = [];
    const byDay = {};
    const now = new Date();
    for (let i = trendDays - 1; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = toLocalDayKey(d);
      const row = {
        key,
        label: formatDate(d, { month: 'short', day: 'numeric' }),
        logins: 0,
        tasksAdded: 0,
        completed: 0,
      };
      buckets.push(row);
      byDay[key] = row;
    }

    activityLogs.forEach((log) => {
      const key = toLocalDayKey(log.created_at);
      const bucket = byDay[key];
      if (!bucket) return;
      if (log.action === 'sign_in' || log.action === 'sign_up') bucket.logins += 1;
    });

    platformTasks.forEach((item) => {
      const addKey = toLocalDayKey(item.createdAt);
      if (byDay[addKey]) byDay[addKey].tasksAdded += 1;
      if (item.status === 'Completed' && item.completedAt) {
        const doneKey = toLocalDayKey(item.completedAt);
        if (byDay[doneKey]) byDay[doneKey].completed += 1;
      }
    });

    return buckets;
  }, [trendDays, activityLogs, platformTasks, formatDate]);

  // Most active users leaderboard
  const leaderboard = useMemo(() => {
    return users
      .map((u) => {
        const m = userTaskMetrics[u.id] || { total: 0, completed: 0, overdue: 0 };
        const logins = Number(u.login_count || 0);
        const rate = m.total > 0 ? Math.round((m.completed / m.total) * 100) : 0;
        const score = m.completed * 3 + m.total * 2 + logins;
        return { ...u, taskTotal: m.total, taskCompleted: m.completed, rate, logins, score };
      })
      .sort((a, b) => b.score - a.score || b.logins - a.logins)
      .slice(0, 5);
  }, [users, userTaskMetrics]);

  const categoryData = useMemo(
    () =>
      getCategoryData(platformTasks).map((c) => ({
        ...c,
        label: tCategory(c.name),
      })),
    [platformTasks, tCategory],
  );

  const filteredTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return platformTasks;
    return platformTasks.filter((item) => {
      const owner = usersById[item.userId];
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q) ||
        (owner?.name || '').toLowerCase().includes(q) ||
        (owner?.email || '').toLowerCase().includes(q)
      );
    });
  }, [platformTasks, query, usersById]);

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.university || '').toLowerCase().includes(q) ||
        (u.major || '').toLowerCase().includes(q),
    );
  }, [users, userQuery]);

  const filteredActivity = useMemo(() => {
    const q = activityQuery.trim().toLowerCase();
    return activityLogs.filter((log) => {
      if (activityFilter === 'logins' && log.action !== 'sign_in' && log.action !== 'sign_up') return false;
      if (activityFilter === 'tasks_added' && log.action !== 'task_added') return false;
      if (activityFilter === 'updates' && log.action !== 'task_completed' && log.action !== 'task_deleted') return false;
      if (!q) return true;
      return (
        (log.user_name || '').toLowerCase().includes(q) ||
        (log.user_email || '').toLowerCase().includes(q) ||
        (log.task_title || '').toLowerCase().includes(q) ||
        (log.task_category || '').toLowerCase().includes(q)
      );
    });
  }, [activityLogs, activityFilter, activityQuery]);

  // Selected user inspector state
  const selectedUser = selectedUserId ? usersById[selectedUserId] || null : null;
  const selectedUserTasks = useMemo(
    () => (selectedUser ? platformTasks.filter((item) => item.userId === selectedUser.id) : []),
    [selectedUser, platformTasks],
  );
  const selectedUserLogs = useMemo(
    () =>
      selectedUser
        ? activityLogs.filter(
            (log) =>
              log.user_id === selectedUser.id ||
              (selectedUser.email && log.user_email?.toLowerCase() === selectedUser.email.toLowerCase()),
          )
        : [],
    [selectedUser, activityLogs],
  );

  const openUserModal = (uid) => {
    setSelectedUserId(uid);
    setUserModalTab('tasks');
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      toast(t('auth.signedOutToast'), 'info');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const handleStatusChange = async (task, nextStatus) => {
    const completedAt = nextStatus === 'Completed' ? task.completedAt || new Date().toISOString() : null;
    const updatedAt = new Date().toISOString();

    if (isCloudAdmin && cloudTasks !== null) {
      setCloudTasks((prev) =>
        (prev || []).map((item) => (item.id === task.id ? { ...item, status: nextStatus, completedAt, updatedAt } : item)),
      );
      const { error } = await supabase
        .from('tasks')
        .update({ status: nextStatus, completed_at: completedAt, updated_at: updatedAt })
        .eq('id', task.id);
      if (error) {
        toast(error.message, 'error');
        loadPlatformData();
        return;
      }
      loadPlatformData();
    } else {
      setTaskStatus(task.id, nextStatus);
    }
    toast(t('toasts.statusChanged', { status: tStatus(nextStatus) }), 'info');
  };

  const handleExportJson = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          { app: 'TaskFlow', exportedAt: new Date().toISOString(), users, tasks: platformTasks, activityLogs },
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `taskflow-admin-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast(t('toasts.backupDownloaded', { count: platformTasks.length }), 'success', { title: t('toasts.backupTitle') });
  };

  const handleExportTasksCsv = () => {
    const headers = [
      t('adminPage.colTask'),
      t('adminPage.colUser'),
      t('adminPage.colEmail'),
      t('adminPage.colCategory'),
      t('adminPage.colPriority'),
      t('adminPage.colStatus'),
      t('adminPage.colAddedAt'),
      t('adminPage.colDue'),
    ];
    const rows = filteredTasks.map((task) => {
      const owner = usersById[task.userId];
      const added = formatClock(task.createdAt);
      return [
        task.title,
        owner?.name || '',
        owner?.email || '',
        tCategory(task.category),
        tPriority(task.priority),
        tStatus(task.status),
        added.date ? `${added.date} ${added.time}` : '',
        task.dueDate || '',
      ];
    });
    downloadCsv(`taskflow-tasks-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    toast(t('adminPage.csvExported', { count: rows.length }), 'success', { title: t('adminPage.csvExportTitle') });
  };

  const handleExportUsersCsv = () => {
    const headers = [
      t('adminPage.colUser'),
      t('adminPage.colEmail'),
      t('adminPage.colUniversity'),
      t('adminPage.colMajor'),
      t('adminPage.colLogins'),
      t('adminPage.colLastLogin'),
      t('adminPage.colUserTasks'),
      t('common.done'),
    ];
    const rows = filteredUsers.map((u) => {
      const m = userTaskMetrics[u.id] || { total: 0, completed: 0 };
      const last = formatClock(u.last_sign_in_at);
      return [
        u.name || '',
        u.email || '',
        u.university || '',
        u.major || '',
        u.login_count || 0,
        u.last_sign_in_at ? `${last.date} ${last.time}` : t('adminPage.neverLoggedIn'),
        m.total,
        m.completed,
      ];
    });
    downloadCsv(`taskflow-users-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    toast(t('adminPage.csvExported', { count: rows.length }), 'success', { title: t('adminPage.csvExportTitle') });
  };

  const handleExportActivityCsv = () => {
    const headers = [
      t('adminPage.colTime'),
      t('adminPage.colUser'),
      t('adminPage.colEmail'),
      t('adminPage.colAction'),
      t('adminPage.colDetails'),
      t('adminPage.colCategory'),
      t('adminPage.colPriority'),
    ];
    const rows = filteredActivity.map((log) => {
      const meta = ACTION_META[log.action] || ACTION_META.sign_in;
      const clock = formatClock(log.created_at);
      return [
        clock.date ? `${clock.date} ${clock.time}` : '',
        log.user_name || '',
        log.user_email || '',
        t(meta.labelKey),
        log.task_title || (log.action === 'sign_up' ? t('adminPage.actSignupDetail') : t('adminPage.actLoginDetail')),
        log.task_category ? tCategory(log.task_category) : '',
        log.task_priority ? tPriority(log.task_priority) : '',
      ];
    });
    downloadCsv(`taskflow-activity-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    toast(t('adminPage.csvExported', { count: rows.length }), 'success', { title: t('adminPage.csvExportTitle') });
  };

  const handleDemo = async () => {
    setBusy(true);
    try {
      if (isCloudAdmin && user) {
        const demo = generateDemoTasks(100);
        const rows = demo.map((d, i) => ({
          id: d.id,
          user_id: user.id,
          title: d.title,
          description: d.description || '',
          category: d.category,
          priority: d.priority,
          status: d.status,
          due_date: d.dueDate || null,
          position: i,
          completed_at: d.completedAt || null,
          created_at: d.createdAt,
          updated_at: d.updatedAt || new Date().toISOString(),
        }));
        const { error } = await supabase.from('tasks').insert(rows);
        if (error) {
          toast(error.message, 'error');
          return;
        }
        await loadPlatformData();
      } else {
        await new Promise((r) => setTimeout(r, 350));
        addDemoTasks(100);
      }
      toast(t('toasts.demoAdded'), 'success', { title: t('toasts.demoTitle') });
    } finally {
      setBusy(false);
    }
  };

  const handleClearCompleted = async () => {
    if (!platformStats.completed) return;
    const ok = await confirm({
      title: t('confirms.clearCompletedTitle'),
      message: t('confirms.clearCompletedMsg', { count: platformStats.completed }),
      confirmText: t('confirms.clearCompletedBtn'),
    });
    if (!ok) return;
    if (isCloudAdmin && cloudTasks !== null) {
      const { error } = await supabase.from('tasks').delete().eq('status', 'Completed');
      if (error) {
        toast(error.message, 'error');
        return;
      }
      await loadPlatformData();
    } else {
      clearCompleted();
    }
    toast(t('toasts.completedCleared'), 'success');
  };

  const handleDeleteTask = async (task) => {
    const ok = await confirm({
      title: t('confirms.deleteTaskTitle'),
      message: t('confirms.deleteTaskMsg', { title: task.title }),
      confirmText: t('confirms.deleteTaskBtn'),
    });
    if (!ok) return;
    if (isCloudAdmin && cloudTasks !== null) {
      const { error } = await supabase.from('tasks').delete().eq('id', task.id);
      if (error) {
        toast(error.message, 'error');
        return;
      }
      await loadPlatformData();
    } else {
      deleteTask(task.id);
    }
    toast(t('toasts.taskDeleted'), 'success');
  };

  const renderActivityRow = (log) => {
    const meta = ACTION_META[log.action] || ACTION_META.sign_in;
    const ActionIcon = meta.icon;
    const owner = usersById[log.user_id];
    const displayUser = log.user_name || owner?.name || '—';
    const displayEmail = log.user_email || owner?.email || '';
    const clock = formatClock(log.created_at);
    const isTaskEvent = log.action === 'task_added' || log.action === 'task_completed' || log.action === 'task_deleted';

    return (
      <tr key={log.id} className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
        <td className="whitespace-nowrap px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Clock size={14} className="shrink-0 text-primary-500" />
            <div>
              <p className="font-mono text-xs font-semibold tabular-nums text-ink dark:text-[#F3F1EC]">{clock.time}</p>
              <p className="font-mono text-[11px] text-slate-400">{clock.date}</p>
            </div>
          </div>
        </td>
        <td className="max-w-[220px] px-4 py-3.5">
          <button
            type="button"
            onClick={() => owner && openUserModal(owner.id)}
            disabled={!owner}
            className={cn('flex items-center gap-2.5 text-left', owner && 'group cursor-pointer')}
          >
            <Avatar src={owner?.avatar} name={displayUser} size={32} />
            <div className="min-w-0">
              <p className={cn('truncate text-sm font-semibold text-ink dark:text-white', owner && 'group-hover:text-primary-500')}>
                {displayUser}
              </p>
              {displayEmail && <p className="truncate text-xs text-slate-400">{displayEmail}</p>}
            </div>
          </button>
        </td>
        <td className="whitespace-nowrap px-4 py-3.5">
          <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', meta.badgeCls)}>
            <ActionIcon size={13} />
            {t(meta.labelKey)}
          </span>
        </td>
        <td className="max-w-[320px] px-5 py-3.5">
          {isTaskEvent ? (
            <div className="space-y-1">
              <p className="truncate font-semibold text-ink dark:text-white">{log.task_title || '—'}</p>
              <div className="flex flex-wrap items-center gap-1.5">
                {log.task_category && (
                  <Badge className={CATEGORY_STYLES[log.task_category]} dot={CATEGORY_DOT[log.task_category]}>
                    {tCategory(log.task_category)}
                  </Badge>
                )}
                {log.task_priority && (
                  <Badge className={PRIORITY_STYLES[log.task_priority]}>{tPriority(log.task_priority)}</Badge>
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {log.action === 'sign_up' ? t('adminPage.actSignupDetail') : t('adminPage.actLoginDetail')}
            </p>
          )}
        </td>
      </tr>
    );
  };

  const axis = {
    stroke: isDark ? '#736E65' : '#8A847A',
    fontSize: 11,
    fontFamily: '"JetBrains Mono", monospace',
  };
  const grid = isDark ? '#242320' : '#ECE9E1';
  const tooltipStyle = {
    background: isDark ? '#191816' : '#FFFFFF',
    border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #E5E2DA',
    borderRadius: '8px',
    fontSize: '12px',
  };

  const tabs = [
    { id: 'overview', label: t('adminPage.tabOverview'), icon: BarChart3 },
    { id: 'activity', label: t('adminPage.tabActivity'), icon: Activity, count: activityLogs.length },
    { id: 'tasks', label: t('adminPage.tabTasks'), icon: ListChecks, count: platformTasks.length },
    { id: 'users', label: t('adminPage.tabUsers'), icon: Users, count: users.length },
    { id: 'profile', label: t('nav.profile'), icon: User },
  ];

  const activityFilters = [
    { id: 'all', label: t('adminPage.filterAll') },
    { id: 'logins', label: t('adminPage.filterLogins') },
    { id: 'tasks_added', label: t('adminPage.filterTasksAdded') },
    { id: 'updates', label: t('adminPage.filterTaskUpdates') },
  ];

  const displayName = profile.name || t('adminPage.roleAdmin');
  const displayRole = profile.major || t('adminPage.roleAdmin');

  const selectedMetrics = selectedUser ? userTaskMetrics[selectedUser.id] || { total: 0, completed: 0, overdue: 0 } : null;
  const selectedCompletionRate =
    selectedMetrics && selectedMetrics.total > 0 ? Math.round((selectedMetrics.completed / selectedMetrics.total) * 100) : 0;

  return (
    <div className="min-h-screen bg-canvas dark:bg-slate-950">
      {/* Standalone Admin Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-canvas/90 backdrop-blur-md transition-colors dark:border-white/[0.07] dark:bg-slate-950/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="hidden items-center gap-1.5 rounded-full bg-primary-50 px-2.5 py-0.5 text-[11px] font-semibold text-primary-600 ring-1 ring-inset ring-primary-500/20 dark:bg-primary-500/10 dark:text-primary-300 sm:inline-flex">
              <ShieldCheck size={13} />
              {t('adminPage.roleAdmin')}
            </span>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={loadPlatformData}
              disabled={loadingData}
              className="btn-secondary hidden py-1.5 text-xs sm:inline-flex"
              title={t('adminPage.refresh')}
            >
              <RefreshCw size={14} className={cn(loadingData && 'animate-spin')} />
              {t('adminPage.refresh')}
            </button>

            <div className="flex items-center gap-0.5 rounded-lg border border-slate-200/90 bg-white p-0.5 dark:border-white/[0.08] dark:bg-slate-900">
              <AdminLanguageSwitcher />
              <button
                onClick={toggleTheme}
                className="icon-btn h-8 w-8"
                aria-label={isDark ? t('common.switchToLight') : t('common.switchToDark')}
              >
                {isDark ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            </div>

            <button
              onClick={handleSignOut}
              className="icon-btn h-9 w-9"
              aria-label={t('auth.signOut')}
              title={t('auth.signOut')}
            >
              <LogOut size={17} />
            </button>

            <span className="hidden h-5 w-px bg-slate-200 dark:bg-white/10 sm:block" />

            <button
              type="button"
              onClick={() => setTab('profile')}
              className={cn(
                'flex items-center gap-2.5 rounded-lg p-1 transition-colors hover:bg-slate-100 dark:hover:bg-white/[0.06] sm:pr-2.5',
                tab === 'profile' && 'bg-slate-100 dark:bg-white/[0.08]',
              )}
              aria-label={t('nav.profile')}
            >
              <Avatar src={profile.avatar} name={displayName} size={32} />
              <span className="hidden text-left md:block">
                <span className="block max-w-[136px] truncate text-xs font-semibold text-ink dark:text-[#F3F1EC]">{displayName}</span>
                <span className="block max-w-[136px] truncate text-[11px] text-slate-500">{displayRole}</span>
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="animate-fade-up space-y-6">
          {/* Page Header + Segmented Tabs */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-600 ring-1 ring-inset ring-primary-500/20 dark:bg-primary-500/10 dark:text-primary-300">
                <ShieldCheck size={14} />
                {t('adminPage.roleAdmin')}
              </div>
              <h1 className="page-title">{t('adminPage.title')}</h1>
              <p className="page-subtitle">{t('adminPage.subtitle')}</p>
            </div>

            <div className="flex w-fit flex-wrap rounded-lg border border-slate-200/90 bg-slate-100/80 p-0.5 dark:border-white/10 dark:bg-slate-900">
              {tabs.map(({ id, label, icon: Icon, count }) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all',
                    tab === id
                      ? 'bg-ink text-[#FAF9F6] shadow-soft dark:bg-[#F3F1EC] dark:text-ink'
                      : 'text-slate-600 hover:text-ink dark:text-slate-400 dark:hover:text-white',
                  )}
                >
                  <Icon size={15} />
                  <span className="hidden sm:inline">{label}</span>
                  {count !== undefined && (
                    <span
                      className={cn(
                        'rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                        tab === id ? 'bg-white/20 text-current dark:bg-black/10' : 'bg-white text-slate-600 dark:bg-white/10 dark:text-slate-300',
                      )}
                    >
                      {count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {tab !== 'profile' && (
            <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              <StatCard
                title={t('adminPage.statUsers')}
                value={users.length}
                icon={Users}
                tone="info"
                hint={t('adminPage.statTodayActiveHint', { count: analytics.todayActiveUsers })}
              />
              <StatCard
                title={t('adminPage.statLogins')}
                value={analytics.uniqueLoggedIn}
                icon={LogIn}
                tone="success"
                hint={t('adminPage.statLoginsHint', { total: analytics.totalLogins })}
                delay={45}
              />
              <StatCard
                title={t('adminPage.statTasks')}
                value={platformStats.total}
                icon={ListChecks}
                tone="primary"
                hint={t('adminPage.statTodayTasksHint', { count: analytics.todayTasksAdded })}
                delay={90}
              />
              <StatCard
                title={t('adminPage.statCompletion')}
                value={`${platformStats.productivity}%`}
                icon={CheckCircle2}
                tone="success"
                hint={`${platformStats.completed} / ${platformStats.total}`}
                delay={135}
              />
              <StatCard
                title={t('adminPage.statOverdue')}
                value={platformStats.overdue}
                icon={AlertTriangle}
                tone="danger"
                hint={platformStats.overdue ? t('dashboard.overdueHintYes') : t('dashboard.overdueHintNo')}
                delay={180}
              />
            </div>
          )}

          {/* Tab: Overview */}
          {tab === 'overview' && (
            <div className="space-y-6">
              {/* 7/14-Day Daily Activity Trend Chart */}
              <section className="card p-5 sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-primary-500 dark:border-white/10 dark:bg-white/[0.04]">
                      <TrendingUp size={16} />
                    </span>
                    <div>
                      <h2 className="text-base font-bold text-ink dark:text-white">{t('adminPage.trendTitle')}</h2>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t('adminPage.trendSub')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="hidden items-center gap-3 text-[11px] font-medium text-slate-500 md:flex">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-[#2D6A4F]" /> {t('adminPage.trendLogins')}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-[#BE4E26]" /> {t('adminPage.trendTasksAdded')}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-[#3B5978]" /> {t('adminPage.trendCompleted')}
                      </span>
                    </div>
                    <div className="flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-white/10 dark:bg-slate-900">
                      {[
                        { days: 7, label: t('adminPage.trend7d') },
                        { days: 14, label: t('adminPage.trend14d') },
                      ].map((opt) => (
                        <button
                          key={opt.days}
                          onClick={() => setTrendDays(opt.days)}
                          className={cn(
                            'rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors',
                            trendDays === opt.days
                              ? 'bg-ink text-[#FAF9F6] dark:bg-[#F3F1EC] dark:text-ink'
                              : 'text-slate-600 hover:text-ink dark:text-slate-400 dark:hover:text-white',
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="mt-5 h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="adminLoginsGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2D6A4F" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#2D6A4F" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="adminTasksGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#BE4E26" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#BE4E26" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="4 4" stroke={grid} vertical={false} />
                      <XAxis dataKey="label" tickLine={false} axisLine={false} {...axis} />
                      <YAxis allowDecimals={false} tickLine={false} axisLine={false} {...axis} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Area
                        type="monotone"
                        dataKey="logins"
                        name={t('adminPage.trendLogins')}
                        stroke="#2D6A4F"
                        strokeWidth={2}
                        fill="url(#adminLoginsGrad)"
                      />
                      <Area
                        type="monotone"
                        dataKey="tasksAdded"
                        name={t('adminPage.trendTasksAdded')}
                        stroke="#BE4E26"
                        strokeWidth={2}
                        fill="url(#adminTasksGrad)"
                      />
                      <Area
                        type="monotone"
                        dataKey="completed"
                        name={t('adminPage.trendCompleted')}
                        stroke="#3B5978"
                        strokeWidth={2}
                        strokeDasharray="4 3"
                        fill="none"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </section>

              {/* Category Chart + Leaderboard + Quick Actions */}
              <div className="grid gap-6 lg:grid-cols-3">
                <section className="card p-5 sm:p-6">
                  <h2 className="text-base font-bold text-ink dark:text-white">{t('adminPage.categoryChartTitle')}</h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t('adminPage.categoryChartSub')}</p>
                  <div className="mt-5 h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={categoryData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }} barGap={6}>
                        <CartesianGrid strokeDasharray="4 4" stroke={grid} vertical={false} />
                        <XAxis dataKey="label" tickLine={false} axisLine={false} {...axis} />
                        <YAxis allowDecimals={false} tickLine={false} axisLine={false} {...axis} />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Bar dataKey="total" name={t('dashboard.chartTotal')} fill={isDark ? '#3A3833' : '#DCD8CE'} radius={[4, 4, 0, 0]} maxBarSize={28} />
                        <Bar dataKey="completed" name={t('dashboard.chartCompleted')} fill="#BE4E26" radius={[4, 4, 0, 0]} maxBarSize={28} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                {/* Most Active Users Leaderboard */}
                <section className="card flex flex-col p-5 sm:p-6">
                  <div className="mb-4 flex items-start justify-between gap-2">
                    <div>
                      <h2 className="flex items-center gap-1.5 text-base font-bold text-ink dark:text-white">
                        <Award size={16} className="text-primary-500" />
                        {t('adminPage.leaderboardTitle')}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t('adminPage.leaderboardSub')}</p>
                    </div>
                  </div>
                  {leaderboard.length === 0 ? (
                    <p className="my-auto py-8 text-center text-xs text-slate-500">{t('adminPage.leaderboardEmpty')}</p>
                  ) : (
                    <div className="space-y-2.5">
                      {leaderboard.map((u, idx) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => openUserModal(u.id)}
                          className="group flex w-full items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-2.5 text-left transition-colors hover:border-slate-200 hover:bg-slate-50 dark:border-white/[0.06] dark:bg-white/[0.02] dark:hover:border-white/15 dark:hover:bg-white/[0.05]"
                        >
                          <span
                            className={cn(
                              'flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold',
                              idx === 0
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                                : idx === 1
                                  ? 'bg-slate-200 text-slate-700 dark:bg-white/15 dark:text-slate-200'
                                  : 'bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400',
                            )}
                          >
                            {idx + 1}
                          </span>
                          <Avatar src={u.avatar} name={u.name} size={32} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-ink group-hover:text-primary-500 dark:text-[#F3F1EC]">
                              {u.name || u.email}
                            </p>
                            <div className="mt-1 flex items-center gap-2">
                              <ProgressBar value={u.rate} size="xs" className="flex-1" trackClassName="bg-slate-200/80 dark:bg-white/10" barClassName="bg-primary-500" />
                              <span className="font-mono text-[10px] font-semibold tabular-nums text-slate-500">{u.rate}%</span>
                            </div>
                          </div>
                          <div className="shrink-0 text-right font-mono text-[11px]">
                            <p className="font-semibold text-ink dark:text-[#F3F1EC]">{u.taskTotal} t</p>
                            <p className="text-[10px] text-slate-400">{u.logins} in</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </section>

                {/* Admin Quick Actions + CSV / JSON Export */}
                <section className="card flex flex-col gap-2.5 p-5 sm:p-6">
                  <div className="mb-1">
                    <h2 className="text-base font-bold text-ink dark:text-white">{t('adminPage.quickActionsTitle')}</h2>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t('adminPage.quickActionsSub')}</p>
                  </div>
                  <button onClick={handleExportTasksCsv} className="btn-secondary w-full justify-start">
                    <FileSpreadsheet size={16} className="text-success" /> {t('adminPage.exportTasksCsv')}
                  </button>
                  <button onClick={handleExportUsersCsv} className="btn-secondary w-full justify-start">
                    <FileSpreadsheet size={16} className="text-primary-500" /> {t('adminPage.exportUsersCsv')}
                  </button>
                  <button onClick={handleExportJson} className="btn-secondary w-full justify-start">
                    <Download size={16} /> {t('settingsPage.exportBtn')}
                  </button>
                  <button onClick={handleDemo} disabled={busy} className="btn-secondary w-full justify-start">
                    {busy ? <Spinner /> : <Wand2 size={16} />} {t('settingsPage.demoBtn')}
                  </button>
                  <button
                    onClick={handleClearCompleted}
                    disabled={!platformStats.completed}
                    className="btn w-full justify-start text-danger ring-1 ring-inset ring-red-200 hover:bg-red-50 dark:ring-red-500/30 dark:hover:bg-red-500/10"
                  >
                    <Trash2 size={16} /> {t('completedPage.clearCompleted')}
                  </button>
                  <div className="mt-auto rounded-xl border border-amber-200/70 bg-amber-50/70 p-3 text-xs leading-relaxed text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
                    {t('adminPage.rlsNote')}
                  </div>
                </section>
              </div>

              {/* Recent Activity Preview */}
              <section className="card overflow-hidden">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-base font-bold text-ink dark:text-white">{t('adminPage.recentActivityTitle')}</h2>
                    <p className="text-xs text-slate-500">{t('adminPage.recentActivitySub')}</p>
                  </div>
                  <button onClick={() => setTab('activity')} className="btn-secondary py-1.5 text-xs">
                    {t('adminPage.viewAllActivity')} <ArrowRight size={14} />
                  </button>
                </div>
                <div className="overflow-x-auto scrollbar-thin">
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                      <tr>
                        <th className="px-5 py-3">{t('adminPage.colTime')}</th>
                        <th className="px-4 py-3">{t('adminPage.colUser')}</th>
                        <th className="px-4 py-3">{t('adminPage.colAction')}</th>
                        <th className="px-5 py-3">{t('adminPage.colDetails')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {activityLogs.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-5 py-10 text-center text-slate-500">
                            {t('adminPage.noActivity')}
                          </td>
                        </tr>
                      ) : (
                        activityLogs.slice(0, 8).map(renderActivityRow)
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* Tab: Activity Log */}
          {tab === 'activity' && (
            <section className="card overflow-hidden">
              <div className="flex flex-col gap-4 border-b border-slate-100 p-5 dark:border-slate-800">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-base font-bold text-ink dark:text-white">{t('adminPage.activityTitle')}</h2>
                    <p className="text-xs text-slate-500">{t('adminPage.activitySub')}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <SearchBar
                      value={activityQuery}
                      onChange={setActivityQuery}
                      placeholder={t('adminPage.searchActivityPh')}
                      className="sm:w-64"
                    />
                    <button onClick={handleExportActivityCsv} className="btn-secondary py-2 text-xs">
                      <FileSpreadsheet size={15} className="text-success" /> {t('adminPage.exportActivityCsv')}
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {activityFilters.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setActivityFilter(f.id)}
                      className={cn(
                        'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                        activityFilter === f.id
                          ? 'bg-ink text-[#FAF9F6] dark:bg-[#F3F1EC] dark:text-ink'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-ink dark:bg-white/[0.06] dark:text-slate-300 dark:hover:bg-white/[0.1]',
                      )}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="overflow-x-auto scrollbar-thin">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-3.5">{t('adminPage.colTime')}</th>
                      <th className="px-4 py-3.5">{t('adminPage.colUser')}</th>
                      <th className="px-4 py-3.5">{t('adminPage.colAction')}</th>
                      <th className="px-5 py-3.5">{t('adminPage.colDetails')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredActivity.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-5 py-10 text-center text-slate-500">
                          {t('adminPage.noActivity')}
                        </td>
                      </tr>
                    ) : (
                      filteredActivity.slice(0, 100).map(renderActivityRow)
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Tab: Tasks Management Table */}
          {tab === 'tasks' && (
            <section className="card overflow-hidden">
              <div className="flex flex-col gap-3 border-b border-slate-100 p-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-bold text-ink dark:text-white">{t('adminPage.tableTitle')}</h2>
                  <p className="text-xs text-slate-500">{t('adminPage.tableSub')}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <SearchBar value={query} onChange={setQuery} placeholder={t('common.searchByTitle')} className="sm:w-64" />
                  <button onClick={handleExportTasksCsv} className="btn-secondary py-2 text-xs">
                    <FileSpreadsheet size={15} className="text-success" /> {t('adminPage.exportTasksCsv')}
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto scrollbar-thin">
                <table className="w-full min-w-[880px] text-left text-sm">
                  <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-3.5">{t('adminPage.colTask')}</th>
                      <th className="px-4 py-3.5">{t('adminPage.colUser')}</th>
                      <th className="px-4 py-3.5">{t('adminPage.colCategory')}</th>
                      <th className="px-4 py-3.5">{t('adminPage.colPriority')}</th>
                      <th className="px-4 py-3.5">{t('adminPage.colStatus')}</th>
                      <th className="px-4 py-3.5">{t('adminPage.colAddedAt')}</th>
                      <th className="px-4 py-3.5">{t('adminPage.colDue')}</th>
                      <th className="px-5 py-3.5 text-right">{t('adminPage.colActions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredTasks.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-5 py-10 text-center text-slate-500">
                          {t('adminPage.noTasks')}
                        </td>
                      </tr>
                    ) : (
                      filteredTasks.slice(0, 50).map((task) => {
                        const late = isOverdue(task);
                        const owner = usersById[task.userId];
                        const added = formatClock(task.createdAt);
                        return (
                          <tr key={task.id} className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                            <td className="max-w-[230px] px-5 py-3.5">
                              <p className="truncate font-semibold text-ink dark:text-white">{task.title}</p>
                              <p className="truncate text-xs text-slate-400">{task.description}</p>
                            </td>
                            <td className="max-w-[170px] px-4 py-3.5">
                              <button
                                type="button"
                                onClick={() => owner && openUserModal(owner.id)}
                                disabled={!owner}
                                className={cn('text-left', owner && 'hover:text-primary-500')}
                              >
                                <p className="truncate text-xs font-medium text-ink dark:text-slate-200">{owner?.name || '—'}</p>
                                {owner?.email && <p className="truncate text-[11px] text-slate-400">{owner.email}</p>}
                              </button>
                            </td>
                            <td className="px-4 py-3.5">
                              <Badge className={CATEGORY_STYLES[task.category]} dot={CATEGORY_DOT[task.category]}>
                                {tCategory(task.category)}
                              </Badge>
                            </td>
                            <td className="px-4 py-3.5">
                              <Badge className={PRIORITY_STYLES[task.priority]}>{tPriority(task.priority)}</Badge>
                            </td>
                            <td className="px-4 py-3.5">
                              <select
                                value={task.status}
                                onChange={(e) => handleStatusChange(task, e.target.value)}
                                aria-label={t('common.setStatus')}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-ink focus:border-primary-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                              >
                                {STATUSES.map((s) => (
                                  <option key={s} value={s}>
                                    {tStatus(s)}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5">
                              <p className="font-mono text-xs font-semibold tabular-nums text-ink dark:text-[#F3F1EC]">{added.time}</p>
                              <p className="font-mono text-[11px] text-slate-400">{added.date}</p>
                            </td>
                            <td className={cn('whitespace-nowrap px-4 py-3.5 font-mono text-xs font-medium', late ? 'text-danger' : 'text-slate-500 dark:text-slate-400')}>
                              {task.dueDate ? formatDate(task.dueDate) : '—'}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <button
                                onClick={() => handleDeleteTask(task)}
                                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-danger dark:hover:bg-red-500/10"
                                aria-label={t('common.deleteTask')}
                              >
                                <Trash2 size={16} />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Tab: Users */}
          {tab === 'users' && (
            <section className="card overflow-hidden">
              <div className="flex flex-col gap-3 border-b border-slate-100 p-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-bold text-ink dark:text-white">{t('adminPage.usersTitle')}</h2>
                  <p className="text-xs text-slate-500">{t('adminPage.usersSub')}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <SearchBar
                    value={userQuery}
                    onChange={setUserQuery}
                    placeholder={t('adminPage.searchUsersPh')}
                    className="sm:w-64"
                  />
                  <button onClick={handleExportUsersCsv} className="btn-secondary py-2 text-xs">
                    <FileSpreadsheet size={15} className="text-success" /> {t('adminPage.exportUsersCsv')}
                  </button>
                  <button onClick={loadPlatformData} className="btn-secondary py-2 text-xs" disabled={loadingData}>
                    <RefreshCw size={14} className={cn(loadingData && 'animate-spin')} /> {t('adminPage.refresh')}
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto scrollbar-thin">
                <table className="w-full min-w-[840px] text-left text-sm">
                  <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-3.5">{t('adminPage.colUser')}</th>
                      <th className="px-4 py-3.5">{t('adminPage.colEmail')}</th>
                      <th className="px-4 py-3.5">{t('adminPage.colLogins')}</th>
                      <th className="px-4 py-3.5">{t('adminPage.colLastLogin')}</th>
                      <th className="px-4 py-3.5">{t('adminPage.colUserTasks')}</th>
                      <th className="px-4 py-3.5">{t('adminPage.colUniversity')}</th>
                      <th className="px-5 py-3.5 text-right">{t('adminPage.colActions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                          {t('adminPage.noUsers')}
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => {
                        const lastLogin = formatClock(u.last_sign_in_at);
                        const m = userTaskMetrics[u.id] || { total: 0, completed: 0 };
                        return (
                          <tr
                            key={u.id}
                            onClick={() => openUserModal(u.id)}
                            className="cursor-pointer transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                          >
                            <td className="px-5 py-3.5">
                              <div className="flex items-center gap-3">
                                <Avatar src={u.avatar} name={u.name} size={36} />
                                <div>
                                  <p className="font-semibold text-ink dark:text-white">{u.name || '—'}</p>
                                  {u.major && <p className="text-xs text-slate-400">{u.major}</p>}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">{u.email || '—'}</td>
                            <td className="px-4 py-3.5">
                              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-ink dark:bg-white/10 dark:text-[#F3F1EC]">
                                <LogIn size={12} className="text-primary-500" />
                                {u.login_count || 0}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5">
                              {u.last_sign_in_at ? (
                                <div>
                                  <p className="font-mono text-xs font-semibold tabular-nums text-ink dark:text-[#F3F1EC]">{lastLogin.time}</p>
                                  <p className="font-mono text-[11px] text-slate-400">{lastLogin.date}</p>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400">{t('adminPage.neverLoggedIn')}</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="font-mono text-xs font-semibold tabular-nums text-ink dark:text-[#F3F1EC]">
                                {m.completed} / {m.total}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-slate-500">{u.university || '—'}</td>
                            <td className="px-5 py-3.5 text-right">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openUserModal(u.id);
                                }}
                                className="btn-secondary py-1.5 text-xs"
                              >
                                <Eye size={14} /> {t('adminPage.viewDetails')}
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-slate-100 bg-amber-50/50 px-5 py-3 text-xs text-amber-800 dark:border-slate-800 dark:bg-amber-500/5 dark:text-amber-300">
                {t('adminPage.rlsNote')}
              </div>
            </section>
          )}

          {/* Tab: Admin Profile */}
          {tab === 'profile' && <Profile />}
        </div>
      </main>

      {/* Detailed User Inspector Modal */}
      <Modal
        open={Boolean(selectedUser)}
        onClose={() => setSelectedUserId(null)}
        size="lg"
        title={
          selectedUser ? (
            <div className="flex items-center gap-3">
              <Avatar src={selectedUser.avatar} name={selectedUser.name} size={44} />
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-semibold text-ink dark:text-[#F3F1EC]">
                  {selectedUser.name || '—'}
                </p>
                <p className="truncate font-sans text-xs font-normal text-slate-500">{selectedUser.email}</p>
              </div>
            </div>
          ) : null
        }
      >
        {selectedUser && (
          <div className="space-y-5">
            {(selectedUser.university || selectedUser.major || selectedUser.bio) && (
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs dark:border-white/[0.06] dark:bg-white/[0.03]">
                {(selectedUser.major || selectedUser.university) && (
                  <p className="font-medium text-ink dark:text-[#F3F1EC]">
                    {[selectedUser.major, selectedUser.university].filter(Boolean).join(' · ')}
                  </p>
                )}
                {selectedUser.bio && <p className="mt-1 text-slate-500 dark:text-slate-400">{selectedUser.bio}</p>}
              </div>
            )}

            {/* User quick KPIs */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200/80 bg-white p-3 dark:border-white/[0.08] dark:bg-white/[0.02]">
                <p className="text-[11px] font-medium text-slate-500">{t('adminPage.colLogins')}</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-ink dark:text-[#F3F1EC]">
                  {selectedUser.login_count || 0}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-3 dark:border-white/[0.08] dark:bg-white/[0.02]">
                <p className="text-[11px] font-medium text-slate-500">{t('adminPage.colLastLogin')}</p>
                {selectedUser.last_sign_in_at ? (
                  <>
                    <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-ink dark:text-[#F3F1EC]">
                      {formatClock(selectedUser.last_sign_in_at).time}
                    </p>
                    <p className="font-mono text-[10px] text-slate-400">
                      {formatClock(selectedUser.last_sign_in_at).date}
                    </p>
                  </>
                ) : (
                  <p className="mt-1 text-xs text-slate-400">{t('adminPage.neverLoggedIn')}</p>
                )}
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-3 dark:border-white/[0.08] dark:bg-white/[0.02]">
                <p className="text-[11px] font-medium text-slate-500">{t('adminPage.colUserTasks')}</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-ink dark:text-[#F3F1EC]">
                  {selectedMetrics?.total || 0}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-3 dark:border-white/[0.08] dark:bg-white/[0.02]">
                <p className="text-[11px] font-medium text-slate-500">{t('adminPage.statCompletion')}</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-success">{selectedCompletionRate}%</p>
              </div>
            </div>

            {/* Inner tabs: Tasks / Activity */}
            <div className="flex w-fit rounded-lg border border-slate-200/90 bg-slate-100/80 p-0.5 dark:border-white/10 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setUserModalTab('tasks')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
                  userModalTab === 'tasks'
                    ? 'bg-ink text-[#FAF9F6] dark:bg-[#F3F1EC] dark:text-ink'
                    : 'text-slate-600 hover:text-ink dark:text-slate-300',
                )}
              >
                <ListChecks size={14} /> {t('adminPage.userDetailTasks')} ({selectedUserTasks.length})
              </button>
              <button
                type="button"
                onClick={() => setUserModalTab('activity')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
                  userModalTab === 'activity'
                    ? 'bg-ink text-[#FAF9F6] dark:bg-[#F3F1EC] dark:text-ink'
                    : 'text-slate-600 hover:text-ink dark:text-slate-300',
                )}
              >
                <Activity size={14} /> {t('adminPage.userDetailActivity')} ({selectedUserLogs.length})
              </button>
            </div>

            {userModalTab === 'tasks' ? (
              selectedUserTasks.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-white/10">
                  {t('adminPage.userDetailEmptyTasks')}
                </p>
              ) : (
                <div className="max-h-72 space-y-2 overflow-y-auto pr-1 scrollbar-thin">
                  {selectedUserTasks.map((task) => {
                    const added = formatClock(task.createdAt);
                    return (
                      <div
                        key={task.id}
                        className="flex flex-col gap-2 rounded-xl border border-slate-200/80 bg-white p-3 dark:border-white/[0.08] dark:bg-white/[0.02] sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink dark:text-white">{task.title}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <Badge className={CATEGORY_STYLES[task.category]} dot={CATEGORY_DOT[task.category]}>
                              {tCategory(task.category)}
                            </Badge>
                            <Badge className={PRIORITY_STYLES[task.priority]}>{tPriority(task.priority)}</Badge>
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                              <Clock size={11} /> {added.date} · {added.time}
                            </span>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <select
                            value={task.status}
                            onChange={(e) => handleStatusChange(task, e.target.value)}
                            aria-label={t('common.setStatus')}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-ink focus:border-primary-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          >
                            {STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {tStatus(s)}
                              </option>
                            ))}
                          </select>
                          <button
                            onClick={() => handleDeleteTask(task)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-danger dark:hover:bg-red-500/10"
                            aria-label={t('common.deleteTask')}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : selectedUserLogs.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-white/10">
                {t('adminPage.userDetailEmptyActivity')}
              </p>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1 scrollbar-thin">
                {selectedUserLogs.map((log) => {
                  const meta = ACTION_META[log.action] || ACTION_META.sign_in;
                  const ActionIcon = meta.icon;
                  const clock = formatClock(log.created_at);
                  const isTaskEvent =
                    log.action === 'task_added' || log.action === 'task_completed' || log.action === 'task_deleted';
                  return (
                    <div
                      key={log.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-3 dark:border-white/[0.08] dark:bg-white/[0.02]"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold', meta.badgeCls)}>
                          <ActionIcon size={12} /> {t(meta.labelKey)}
                        </span>
                        <p className="truncate text-xs font-medium text-ink dark:text-slate-200">
                          {isTaskEvent
                            ? log.task_title || '—'
                            : log.action === 'sign_up'
                              ? t('adminPage.actSignupDetail')
                              : t('adminPage.actLoginDetail')}
                        </p>
                      </div>
                      <div className="shrink-0 text-right font-mono">
                        <p className="text-xs font-semibold tabular-nums text-ink dark:text-[#F3F1EC]">{clock.time}</p>
                        <p className="text-[10px] text-slate-400">{clock.date}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
