import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import { computeStats, generateDemoTasks, generateId, getSeedTasks } from '../utils/helpers';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

const TaskContext = createContext(null);

const DEFAULT_PROFILE = {
  name: 'Alex Johnson',
  email: 'alex.johnson@university.edu',
  university: 'State University',
  major: 'Computer Science',
  bio: 'Second-year student who loves building things and staying organized.',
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
  const { user } = useAuth();
  const [tasks, setTasks] = useLocalStorage('taskflow_tasks', getSeedTasks);
  const [profile, setProfile] = useLocalStorage('taskflow_profile', DEFAULT_PROFILE);
  const [settingsRaw, setSettings] = useLocalStorage('taskflow_settings', DEFAULT_SETTINGS);
  const [syncing, setSyncing] = useState(false);
  const settings = useMemo(() => ({ ...DEFAULT_SETTINGS, ...settingsRaw }), [settingsRaw]);
  const isCloudUser = Boolean(user && !user.isDemoAdmin && supabase);
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;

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
          console.warn('Supabase tasks load failed:', tasksErr.message);
        }

        if (!profErr && profRow) {
          setProfile({
            name: profRow.name || user.user_metadata?.name || user.email?.split('@')[0] || 'Student',
            email: profRow.email || user.email || '',
            university: profRow.university || '',
            major: profRow.major || '',
            bio: profRow.bio || '',
            avatar: profRow.avatar || '',
          });
        } else if (!profErr && !profRow) {
          const initial = {
            name: user.user_metadata?.name || user.email?.split('@')[0] || 'Student',
            email: user.email || '',
            university: '',
            major: '',
            bio: '',
            avatar: '',
          };
          setProfile(initial);
          await supabase.from('profiles').upsert({ id: user.id, ...initial, updated_at: new Date().toISOString() });
        }
      } catch (err) {
        console.warn('Supabase hydration error:', err);
      } finally {
        if (!cancelled) setSyncing(false);
      }
    };

    loadCloudData();
    return () => {
      cancelled = true;
    };
  }, [user, setTasks, setProfile]);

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
          if (error) console.warn('Supabase insert failed:', error.message);
        });
      }
      return task;
    },
    [setTasks, user, isCloudUser],
  );

  const updateTask = useCallback(
    (id, data) => {
      let updated = null;
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          const merged = {
            ...t,
            ...data,
            title: (data.title ?? t.title).trim(),
            description: (data.description ?? t.description).trim(),
          };
          updated = withStatus(merged, merged.status);
          return updated;
        }),
      );
      if (isCloudUser && updated) {
        supabase.from('tasks').update(mapTaskToRow(updated, user.id)).eq('id', id).eq('user_id', user.id).then(({ error }) => {
          if (error) console.warn('Supabase update failed:', error.message);
        });
      }
    },
    [setTasks, user, isCloudUser],
  );

  const deleteTask = useCallback(
    (id) => {
      setTasks((prev) => prev.filter((t) => t.id !== id));
      if (isCloudUser) {
        supabase.from('tasks').delete().eq('id', id).eq('user_id', user.id).then(({ error }) => {
          if (error) console.warn('Supabase delete failed:', error.message);
        });
      }
    },
    [setTasks, user, isCloudUser],
  );

  const deleteTasks = useCallback(
    (ids) => {
      const set = new Set(ids);
      setTasks((prev) => prev.filter((t) => !set.has(t.id)));
      if (user && supabase && ids.length) {
        supabase.from('tasks').delete().in('id', ids).eq('user_id', user.id).then(({ error }) => {
          if (error) console.warn('Supabase bulk delete failed:', error.message);
        });
      }
    },
    [setTasks, user],
  );

  const setTaskStatus = useCallback(
    (id, status) => {
      let updated = null;
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          updated = withStatus(t, status);
          return updated;
        }),
      );
      if (isCloudUser && updated) {
        supabase
          .from('tasks')
          .update({ status: updated.status, completed_at: updated.completedAt, updated_at: updated.updatedAt })
          .eq('id', id)
          .eq('user_id', user.id)
          .then(({ error }) => {
            if (error) console.warn('Supabase status update failed:', error.message);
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
      let nextList = null;
      setTasks((prev) => {
        const current = prev.find((t) => t.id === id);
        if (!current) return prev;
        const moved = current.status === status ? current : withStatus(current, status);
        const rest = prev.filter((t) => t.id !== id);
        const idx = beforeId ? rest.findIndex((t) => t.id === beforeId) : -1;
        nextList = idx === -1 ? [...rest, moved] : [...rest.slice(0, idx), moved, ...rest.slice(idx)];
        return nextList;
      });
      if (user && supabase && nextList) {
        const movedTask = nextList.find((t) => t.id === id);
        if (movedTask) {
          supabase
            .from('tasks')
            .update({ status: movedTask.status, completed_at: movedTask.completedAt, updated_at: movedTask.updatedAt, position: nextList.indexOf(movedTask) })
            .eq('id', id)
            .eq('user_id', user.id)
            .then(({ error }) => {
              if (error) console.warn('Supabase move failed:', error.message);
            });
        }
      }
    },
    [setTasks, user],
  );

  const getTask = useCallback((id) => tasks.find((t) => t.id === id), [tasks]);

  /* ---------------- Bulk / data ---------------- */
  const clearCompleted = useCallback(() => {
    setTasks((prev) => prev.filter((t) => t.status !== 'Completed'));
    if (isCloudUser) {
      supabase.from('tasks').delete().eq('user_id', user.id).eq('status', 'Completed').then(({ error }) => {
        if (error) console.warn('Supabase clearCompleted failed:', error.message);
      });
    }
  }, [setTasks, user, isCloudUser]);

  const addDemoTasks = useCallback(
    (n = 100) => {
      const demo = generateDemoTasks(n);
      setTasks((prev) => [...demo, ...prev]);
      if (user && supabase) {
        supabase.from('tasks').insert(demo.map((t, i) => mapTaskToRow(t, user.id, i))).then(({ error }) => {
          if (error) console.warn('Supabase demo insert failed:', error.message);
        });
      }
    },
    [setTasks, user],
  );

  const importTasks = useCallback(
    (list) => {
      setTasks(list);
      if (user && supabase) {
        supabase
          .from('tasks')
          .delete()
          .eq('user_id', user.id)
          .then(() => supabase.from('tasks').insert(list.map((t, i) => mapTaskToRow(t, user.id, i))))
          .then((res) => {
            if (res?.error) console.warn('Supabase import failed:', res.error.message);
          });
      }
    },
    [setTasks, user],
  );

  const resetAll = useCallback(() => {
    const seed = getSeedTasks();
    setTasks(seed);
    setProfile(DEFAULT_PROFILE);
    setSettings(DEFAULT_SETTINGS);
    if (user && supabase) {
      supabase
        .from('tasks')
        .delete()
        .eq('user_id', user.id)
        .then(() => supabase.from('tasks').insert(seed.map((t, i) => mapTaskToRow(t, user.id, i))))
        .catch((err) => console.warn('Supabase reset failed:', err));
    }
  }, [setTasks, setProfile, setSettings, user]);

  const clearAllTasks = useCallback(() => {
    setTasks([]);
    if (isCloudUser) {
      supabase.from('tasks').delete().eq('user_id', user.id).then(({ error }) => {
        if (error) console.warn('Supabase clearAll failed:', error.message);
      });
    }
  }, [setTasks, user, isCloudUser]);

  /* ---------------- Profile ---------------- */
  const updateProfile = useCallback(
    (patch) => {
      setProfile((p) => {
        const next = { ...p, ...patch };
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
              if (error) console.warn('Supabase profile upsert failed:', error.message);
            });
        }
        return next;
      });
    },
    [setProfile, user, isCloudUser],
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
