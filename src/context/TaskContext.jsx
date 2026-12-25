import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import { computeStats, generateDemoTasks, generateId, getSeedTasks } from '../utils/helpers';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

const TaskContext = createContext(null);

const EMPTY_PROFILE = {
  name: '',
  email: '',
  university: '',
  major: '',
  bio: '',
  avatar: '',
};

const ADMIN_DEFAULT_PROFILE = {
  name: 'Admin',
  email: '',
  university: 'TaskFlow',
  major: 'Administrator',
  bio: 'TaskFlow platform administrator.',
  avatar: '',
};

const DEFAULT_SETTINGS = {
  theme: 'light', // 'light' | 'dark' | 'system'
  sidebarCollapsed: false,
  reminders: true,
  reminderDays: 2,
  defaultView: 'list', // 'list' | 'board'
};

/** Apply status side-effects (completion timestamp). */
const withStatus = (task, status) => ({
  ...task,
  status,
  completedAt: status === 'Completed' ? task.completedAt || new Date().toISOString() : null,
  updatedAt: new Date().toISOString(),
});

const mapRowToTask = (r) => ({
  id: r.id,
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

const mapTaskToRow = (t, userId, position = 0) => ({
  id: t.id,
  user_id: userId,
  title: t.title,
  description: t.description || '',
  category: t.category,
  priority: t.priority,
  status: t.status,
  due_date: t.dueDate || null,
  position,
  completed_at: t.completedAt || null,
  created_at: t.createdAt,
  updated_at: t.updatedAt || new Date().toISOString(),
});

export function TaskProvider({ children }) {
  const { user, isAdmin } = useAuth();
  const [tasks, setTasks] = useLocalStorage('taskflow_tasks', []);
  const [userProfile, setUserProfile] = useLocalStorage('taskflow_profile', EMPTY_PROFILE);
  const [adminProfile, setAdminProfile] = useLocalStorage('taskflow_admin_profile', ADMIN_DEFAULT_PROFILE);
  const [settingsRaw, setSettings] = useLocalStorage('taskflow_settings', DEFAULT_SETTINGS);
  const [syncing, setSyncing] = useState(false);

  const settings = useMemo(() => ({ ...DEFAULT_SETTINGS, ...settingsRaw }), [settingsRaw]);
  const isCloudUser = Boolean(user && supabase);
  const profile = isAdmin ? adminProfile : userProfile;
  const setActiveProfile = isAdmin ? setAdminProfile : setUserProfile;

  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const prevUserIdRef = useRef(user?.id || null);

  /* ---------------- Clear stale data on sign-out / account switch ---------------- */
  useEffect(() => {
    const currentId = user?.id || null;
    if (!currentId) {
      if (prevUserIdRef.current !== null || tasksRef.current.length > 0) {
        setTasks([]);
        setUserProfile(EMPTY_PROFILE);
      }
      prevUserIdRef.current = null;
      return;
    }
    if (prevUserIdRef.current && prevUserIdRef.current !== currentId) {
      setTasks([]);
      if (!isAdmin) setUserProfile(EMPTY_PROFILE);
    }
    prevUserIdRef.current = currentId;
  }, [user?.id, isAdmin, setTasks, setUserProfile]);

  /* ---------------- Cloud hydration on sign-in ---------------- */
  useEffect(() => {
    if (!isCloudUser) return undefined;
    let cancelled = false;

    const loadCloudData = async () => {
      setSyncing(true);
      try {
        const [{ data: taskRows, error: tasksErr }, { data: profRow, error: profErr }] = await Promise.all([
          supabase.from('tasks').select('*').eq('user_id', user.id).order('position', { ascending: true }).order('created_at', { ascending: false }),
          supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
        ]);

        if (cancelled) return;

        if (!tasksErr && Array.isArray(taskRows)) {
          setTasks(taskRows.map(mapRowToTask));
        } else if (tasksErr) {
          console.warn('Cloud tasks load failed:', tasksErr.message);
        }

        if (!profErr && profRow) {
          setActiveProfile({
            name: profRow.name || user.user_metadata?.name || user.email?.split('@')[0] || (isAdmin ? 'Admin' : 'Student'),
            email: profRow.email || user.email || '',
            university: profRow.university || '',
            major: profRow.major || '',
            bio: profRow.bio || '',
            avatar: profRow.avatar || '',
          });
        } else if (!profErr && !profRow) {
          const initial = {
            name: user.user_metadata?.name || user.email?.split('@')[0] || (isAdmin ? 'Admin' : 'Student'),
            email: user.email || '',
            university: isAdmin ? 'TaskFlow' : '',
            major: isAdmin ? 'Administrator' : '',
            bio: isAdmin ? 'TaskFlow platform administrator.' : '',
            avatar: '',
          };
          setActiveProfile(initial);
          await supabase.from('profiles').upsert({ id: user.id, ...initial, updated_at: new Date().toISOString() });
        }
      } catch (err) {
        console.warn('Cloud hydration error:', err);
      } finally {
        if (!cancelled) setSyncing(false);
      }
    };

    loadCloudData();
    return () => {
      cancelled = true;
    };
  }, [user, isAdmin, isCloudUser, setTasks, setActiveProfile]);

  /* ---------------- Theme ---------------- */
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = settings.theme === 'dark' || (settings.theme === 'system' && media.matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [settings.theme]);

  const isDark =
    settings.theme === 'dark' ||
    (settings.theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const updateSettings = useCallback((patch) => setSettings((s) => ({ ...DEFAULT_SETTINGS, ...s, ...patch })), [setSettings]);
  const toggleTheme = useCallback(() => updateSettings({ theme: isDark ? 'light' : 'dark' }), [isDark, updateSettings]);

  /* ---------------- Task CRUD ---------------- */
  const addTask = useCallback(
    (data) => {
      const now = new Date().toISOString();
      const task = withStatus(
        {
          id: generateId(),
          title: data.title.trim(),
          description: data.description.trim(),
          category: data.category,
          priority: data.priority,
          dueDate: data.dueDate,
          createdAt: now,
          completedAt: null,
        },
        data.status,
      );
      setTasks((prev) => [task, ...prev]);
      if (isCloudUser) {
        supabase.from('tasks').insert(mapTaskToRow(task, user.id, 0)).then(({ error }) => {
          if (error) console.warn('Cloud insert failed:', error.message);
        });
      }
      return task;
    },
    [setTasks, user, isCloudUser],
  );

  const updateTask = useCallback(
    (id, data) => {
      const existing = tasksRef.current.find((t) => t.id === id);
      if (!existing) return;
      const merged = {
        ...existing,
        ...data,
        title: (data.title ?? existing.title).trim(),
        description: (data.description ?? existing.description).trim(),
      };
      const updated = withStatus(merged, merged.status);
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      if (isCloudUser) {
        supabase
          .from('tasks')
          .update(mapTaskToRow(updated, user.id))
          .eq('id', id)
          .eq('user_id', user.id)
          .then(({ error }) => {
            if (error) console.warn('Cloud update failed:', error.message);
          });
      }
    },
    [setTasks, user, isCloudUser],
  );

  const deleteTask = useCallback(
    (id) => {
      setTasks((prev) => prev.filter((t) => t.id !== id));
      if (isCloudUser) {
        supabase
          .from('tasks')
          .delete()
          .eq('id', id)
          .eq('user_id', user.id)
          .then(({ error }) => {
            if (error) console.warn('Cloud delete failed:', error.message);
          });
      }
    },
    [setTasks, user, isCloudUser],
  );

  const deleteTasks = useCallback(
    (ids) => {
      const set = new Set(ids);
      setTasks((prev) => prev.filter((t) => !set.has(t.id)));
      if (isCloudUser && ids.length) {
        supabase
          .from('tasks')
          .delete()
          .in('id', ids)
          .eq('user_id', user.id)
          .then(({ error }) => {
            if (error) console.warn('Cloud bulk delete failed:', error.message);
          });
      }
    },
    [setTasks, user, isCloudUser],
  );

  const setTaskStatus = useCallback(
    (id, status) => {
      const existing = tasksRef.current.find((t) => t.id === id);
      if (!existing) return;
      const updated = withStatus(existing, status);
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      if (isCloudUser) {
        supabase
          .from('tasks')
          .update({ status: updated.status, completed_at: updated.completedAt, updated_at: updated.updatedAt })
          .eq('id', id)
          .eq('user_id', user.id)
          .then(({ error }) => {
            if (error) console.warn('Cloud status update failed:', error.message);
          });
      }
    },
    [setTasks, user, isCloudUser],
  );

  const toggleComplete = useCallback(
    (id) => {
      const current = tasksRef.current.find((t) => t.id === id);
      if (!current) return;
      setTaskStatus(id, current.status === 'Completed' ? 'To Do' : 'Completed');
    },
    [setTaskStatus],
  );

  /** Drag & drop: move a task to a status column, optionally before another task. */
  const moveTask = useCallback(
    (id, status, beforeId = null) => {
      const prev = tasksRef.current;
      const current = prev.find((t) => t.id === id);
      if (!current) return;
      const moved = current.status === status ? current : withStatus(current, status);
      const rest = prev.filter((t) => t.id !== id);
      const idx = beforeId ? rest.findIndex((t) => t.id === beforeId) : -1;
      const nextList = idx === -1 ? [...rest, moved] : [...rest.slice(0, idx), moved, ...rest.slice(idx)];
      const newPosition = nextList.indexOf(moved);

      setTasks(nextList);

      if (isCloudUser) {
        supabase
          .from('tasks')
          .update({
            status: moved.status,
            completed_at: moved.completedAt,
            updated_at: moved.updatedAt,
            position: newPosition,
          })
          .eq('id', id)
          .eq('user_id', user.id)
          .then(({ error }) => {
            if (error) console.warn('Cloud move failed:', error.message);
          });
      }
    },
    [setTasks, user, isCloudUser],
  );

  const getTask = useCallback((id) => tasks.find((t) => t.id === id), [tasks]);

  /* ---------------- Bulk / data ---------------- */
  const clearCompleted = useCallback(() => {
    setTasks((prev) => prev.filter((t) => t.status !== 'Completed'));
    if (isCloudUser) {
      supabase
        .from('tasks')
        .delete()
        .eq('user_id', user.id)
        .eq('status', 'Completed')
        .then(({ error }) => {
          if (error) console.warn('Cloud clearCompleted failed:', error.message);
        });
    }
  }, [setTasks, user, isCloudUser]);

  const addDemoTasks = useCallback(
    (n = 100) => {
      const demo = generateDemoTasks(n);
      setTasks((prev) => [...demo, ...prev]);
      if (isCloudUser) {
        supabase
          .from('tasks')
          .insert(demo.map((t, i) => mapTaskToRow(t, user.id, i)))
          .then(({ error }) => {
            if (error) console.warn('Cloud demo insert failed:', error.message);
          });
      }
    },
    [setTasks, user, isCloudUser],
  );

  const importTasks = useCallback(
    (list) => {
      // Assign fresh UUIDs so imported backups never clash with existing primary keys
      const normalized = list.map((t) => ({
        ...t,
        id: generateId(),
        updatedAt: t.updatedAt || t.createdAt || new Date().toISOString(),
      }));
      setTasks(normalized);
      if (isCloudUser) {
        supabase
          .from('tasks')
          .delete()
          .eq('user_id', user.id)
          .then(() =>
            normalized.length ? supabase.from('tasks').insert(normalized.map((t, i) => mapTaskToRow(t, user.id, i))) : null,
          )
          .then((res) => {
            if (res?.error) console.warn('Cloud import failed:', res.error.message);
          });
      }
    },
    [setTasks, user, isCloudUser],
  );

  const resetAll = useCallback(() => {
    const seed = getSeedTasks();
    setTasks(seed);
    if (isAdmin) {
      setAdminProfile({ ...ADMIN_DEFAULT_PROFILE, email: user?.email || '' });
    } else {
      setUserProfile({
        ...EMPTY_PROFILE,
        name: user?.user_metadata?.name || user?.email?.split('@')[0] || 'Student',
        email: user?.email || '',
      });
    }
    setSettings(DEFAULT_SETTINGS);
    if (isCloudUser) {
      supabase
        .from('tasks')
        .delete()
        .eq('user_id', user.id)
        .then(() => supabase.from('tasks').insert(seed.map((t, i) => mapTaskToRow(t, user.id, i))))
        .catch((err) => console.warn('Cloud reset failed:', err));
    }
  }, [isAdmin, setTasks, setAdminProfile, setUserProfile, setSettings, user, isCloudUser]);

  const clearAllTasks = useCallback(() => {
    setTasks([]);
    if (isCloudUser) {
      supabase
        .from('tasks')
        .delete()
        .eq('user_id', user.id)
        .then(({ error }) => {
          if (error) console.warn('Cloud clearAll failed:', error.message);
        });
    }
  }, [setTasks, user, isCloudUser]);

  /* ---------------- Profile ---------------- */
  const updateProfile = useCallback(
    (patch) => {
      const next = { ...profileRef.current, ...patch };
      setActiveProfile(next);
      if (isCloudUser) {
        supabase
          .from('profiles')
          .upsert({
            id: user.id,
            name: next.name || '',
            email: next.email || user.email || '',
            university: next.university || '',
            major: next.major || '',
            bio: next.bio || '',
            avatar: next.avatar || '',
            updated_at: new Date().toISOString(),
          })
          .then(({ error }) => {
            if (error) console.warn('Cloud profile upsert failed:', error.message);
          });
      }
    },
    [setActiveProfile, user, isCloudUser],
  );

  const stats = useMemo(() => computeStats(tasks), [tasks]);

  const value = useMemo(
    () => ({
      tasks,
      stats,
      syncing,
      addTask,
      updateTask,
      deleteTask,
      deleteTasks,
      setTaskStatus,
      toggleComplete,
      moveTask,
      getTask,
      clearCompleted,
      addDemoTasks,
      importTasks,
      clearAllTasks,
      resetAll,
      profile,
      updateProfile,
      settings,
      updateSettings,
      isDark,
      toggleTheme,
    }),
    [tasks, stats, syncing, addTask, updateTask, deleteTask, deleteTasks, setTaskStatus, toggleComplete, moveTask, getTask, clearCompleted, addDemoTasks, importTasks, clearAllTasks, resetAll, profile, updateProfile, settings, updateSettings, isDark, toggleTheme],
  );

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}

export function useTasks() {
  const ctx = useContext(TaskContext);
  if (!ctx) throw new Error('useTasks must be used within a TaskProvider');
  return ctx;
}
