import { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import { computeStats, generateDemoTasks, generateId, getSeedTasks } from '../utils/helpers';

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

export function TaskProvider({ children }) {
  const [tasks, setTasks] = useLocalStorage('taskflow_tasks', getSeedTasks);
  const [profile, setProfile] = useLocalStorage('taskflow_profile', DEFAULT_PROFILE);
  const [settingsRaw, setSettings] = useLocalStorage('taskflow_settings', DEFAULT_SETTINGS);
  const settings = useMemo(() => ({ ...DEFAULT_SETTINGS, ...settingsRaw }), [settingsRaw]);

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
      return task;
    },
    [setTasks],
  );

  const updateTask = useCallback(
    (id, data) => {
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          const merged = {
            ...t,
            ...data,
            title: (data.title ?? t.title).trim(),
            description: (data.description ?? t.description).trim(),
          };
          return withStatus(merged, merged.status);
        }),
      );
    },
    [setTasks],
  );

  const deleteTask = useCallback((id) => setTasks((prev) => prev.filter((t) => t.id !== id)), [setTasks]);

  const deleteTasks = useCallback(
    (ids) => {
      const set = new Set(ids);
      setTasks((prev) => prev.filter((t) => !set.has(t.id)));
    },
    [setTasks],
  );

  const setTaskStatus = useCallback(
    (id, status) => setTasks((prev) => prev.map((t) => (t.id === id ? withStatus(t, status) : t))),
    [setTasks],
  );

  const toggleComplete = useCallback(
    (id) =>
      setTasks((prev) =>
        prev.map((t) => (t.id === id ? withStatus(t, t.status === 'Completed' ? 'To Do' : 'Completed') : t)),
      ),
    [setTasks],
  );

  /** Drag & drop: move a task to a status column, optionally before another task. */
  const moveTask = useCallback(
    (id, status, beforeId = null) => {
      setTasks((prev) => {
        const current = prev.find((t) => t.id === id);
        if (!current) return prev;
        const moved = current.status === status ? current : withStatus(current, status);
        const rest = prev.filter((t) => t.id !== id);
        const idx = beforeId ? rest.findIndex((t) => t.id === beforeId) : -1;
        if (idx === -1) return [...rest, moved];
        return [...rest.slice(0, idx), moved, ...rest.slice(idx)];
      });
    },
    [setTasks],
  );

  const getTask = useCallback((id) => tasks.find((t) => t.id === id), [tasks]);

  /* ---------------- Bulk / data ---------------- */
  const clearCompleted = useCallback(() => setTasks((prev) => prev.filter((t) => t.status !== 'Completed')), [setTasks]);
  const addDemoTasks = useCallback((n = 100) => setTasks((prev) => [...generateDemoTasks(n), ...prev]), [setTasks]);
  const importTasks = useCallback((list) => setTasks(list), [setTasks]);
  const resetAll = useCallback(() => {
    setTasks(getSeedTasks());
    setProfile(DEFAULT_PROFILE);
    setSettings(DEFAULT_SETTINGS);
  }, [setTasks, setProfile, setSettings]);
  const clearAllTasks = useCallback(() => setTasks([]), [setTasks]);

  /* ---------------- Profile ---------------- */
  const updateProfile = useCallback((patch) => setProfile((p) => ({ ...p, ...patch })), [setProfile]);

  const stats = useMemo(() => computeStats(tasks), [tasks]);

  const value = useMemo(
    () => ({
      tasks,
      stats,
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
    [tasks, stats, addTask, updateTask, deleteTask, deleteTasks, setTaskStatus, toggleComplete, moveTask, getTask, clearCompleted, addDemoTasks, importTasks, clearAllTasks, resetAll, profile, updateProfile, settings, updateSettings, isDark, toggleTheme],
  );

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}

export function useTasks() {
  const ctx = useContext(TaskContext);
  if (!ctx) throw new Error('useTasks must be used within a TaskProvider');
  return ctx;
}
