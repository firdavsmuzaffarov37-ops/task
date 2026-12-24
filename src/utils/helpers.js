/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

export const CATEGORIES = ['Education', 'Personal', 'Work', 'Projects', 'Other'];
export const PRIORITIES = ['Low', 'Medium', 'High'];
export const STATUSES = ['To Do', 'In Progress', 'Completed'];

export const CATEGORY_STYLES = {
  Education: 'bg-[#EEF3F8] text-[#234E70] ring-[#D5E2EE] dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-400/20',
  Personal: 'bg-[#FAF0EE] text-[#8E3B2E] ring-[#EED7D2] dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-400/20',
  Work: 'bg-[#FAF3E6] text-[#85520E] ring-[#EDE0C4] dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/20',
  Projects: 'bg-[#ECF4F0] text-[#23533D] ring-[#CFE3D8] dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/20',
  Other: 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-white/[0.06] dark:text-slate-300 dark:ring-white/10',
};

export const CATEGORY_DOT = {
  Education: 'bg-[#2B6CB0]',
  Personal: 'bg-[#BE4E26]',
  Work: 'bg-[#B45309]',
  Projects: 'bg-[#2D6A4F]',
  Other: 'bg-slate-400',
};

export const PRIORITY_STYLES = {
  Low: 'bg-[#ECF4F0] text-[#23533D] ring-[#CFE3D8] dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/20',
  Medium: 'bg-[#FAF3E6] text-[#85520E] ring-[#EDE0C4] dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/20',
  High: 'bg-[#FCEEEB] text-[#9E2A22] ring-[#F3D1CC] dark:bg-red-500/10 dark:text-red-300 dark:ring-red-400/20',
};

export const PRIORITY_COLORS = { Low: '#2D6A4F', Medium: '#B45309', High: '#C1352B' };

export const STATUS_STYLES = {
  'To Do': 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-white/[0.06] dark:text-slate-300 dark:ring-white/10',
  'In Progress': 'bg-primary-50 text-primary-600 ring-primary-200 dark:bg-primary-500/10 dark:text-primary-300 dark:ring-primary-400/20',
  Completed: 'bg-[#ECF4F0] text-[#23533D] ring-[#CFE3D8] dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/20',
};

export const STATUS_DOT = {
  'To Do': 'bg-slate-400',
  'In Progress': 'bg-primary-500',
  Completed: 'bg-success',
};

/* ------------------------------------------------------------------ */
/*  Generic helpers                                                    */
/* ------------------------------------------------------------------ */

export const generateId = () =>
  (typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

export const cn = (...classes) => classes.filter(Boolean).join(' ');

/* ------------------------------------------------------------------ */
/*  Date helpers (due dates are stored as local "YYYY-MM-DD")          */
/* ------------------------------------------------------------------ */

export const toISODate = (date) => {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const todayISO = () => toISODate(new Date());

export const addDays = (date, days) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

/** Parse "YYYY-MM-DD" as a local date (not UTC). */
export const parseLocalDate = (str) => {
  if (!str) return null;
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const daysUntil = (dueDate) => {
  const due = parseLocalDate(dueDate);
  if (!due) return null;
  const today = parseLocalDate(todayISO());
  return Math.round((due - today) / 86400000);
};

export const isOverdue = (task) =>
  task.status !== 'Completed' && task.dueDate && task.dueDate < todayISO();

export const formatDate = (value, opts = { month: 'short', day: 'numeric', year: 'numeric' }) => {
  if (!value) return '—';
  const d = value.length === 10 ? parseLocalDate(value) : new Date(value);
  return d.toLocaleDateString('en-US', opts);
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const formatLongDate = (date = new Date()) =>
  date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

/** Human label + tone for a task's due date. */
export const getDueInfo = (task) => {
  const diff = daysUntil(task.dueDate);
  if (diff === null) return { label: 'No date', tone: 'muted' };
  if (task.status === 'Completed') return { label: formatDate(task.dueDate, { month: 'short', day: 'numeric' }), tone: 'muted' };
  if (diff < 0) return { label: `${Math.abs(diff)}d overdue`, tone: 'danger' };
  if (diff === 0) return { label: 'Due today', tone: 'warning' };
  if (diff === 1) return { label: 'Due tomorrow', tone: 'warning' };
  if (diff <= 7) return { label: `In ${diff} days`, tone: 'primary' };
  return { label: formatDate(task.dueDate, { month: 'short', day: 'numeric' }), tone: 'muted' };
};

export const getGreeting = (date = new Date()) => {
  const h = date.getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
};

/* ------------------------------------------------------------------ */
/*  Statistics                                                         */
/* ------------------------------------------------------------------ */

export const computeStats = (tasks) => {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === 'Completed').length;
  const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
  const overdue = tasks.filter(isOverdue).length;
  const pending = total - completed;
  const productivity = total ? Math.round((completed / total) * 100) : 0;
  return { total, completed, pending, inProgress, overdue, productivity };
};

/** Completed vs created per day for the last 7 days. */
export const getWeeklyData = (tasks) => {
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = addDays(new Date(), -i);
    days.push({ iso: toISODate(d), day: d.toLocaleDateString('en-US', { weekday: 'short' }) });
  }
  return days.map(({ iso, day }) => ({
    day,
    date: iso,
    completed: tasks.filter((t) => t.completedAt && toISODate(t.completedAt) === iso).length,
    created: tasks.filter((t) => t.createdAt && toISODate(t.createdAt) === iso).length,
  }));
};

export const getPriorityData = (tasks) =>
  PRIORITIES.map((p) => ({
    name: p,
    total: tasks.filter((t) => t.priority === p).length,
    completed: tasks.filter((t) => t.priority === p && t.status === 'Completed').length,
    fill: PRIORITY_COLORS[p],
  }));

export const getCategoryData = (tasks) =>
  CATEGORIES.map((c) => ({
    name: c,
    total: tasks.filter((t) => t.category === c).length,
    completed: tasks.filter((t) => t.category === c && t.status === 'Completed').length,
  }));

/** Tasks that need attention: overdue or due within `windowDays`. */
export const getReminders = (tasks, windowDays = 2) =>
  tasks
    .filter((t) => t.status !== 'Completed' && t.dueDate && daysUntil(t.dueDate) <= windowDays)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

/* ------------------------------------------------------------------ */
/*  Filtering / sorting                                                */
/* ------------------------------------------------------------------ */

const PRIORITY_RANK = { High: 0, Medium: 1, Low: 2 };

/** Filter only (keeps original order). */
export const filterTasks = (tasks, { query = '', category = 'All', priority = 'All', status = 'All' }) => {
  const q = query.trim().toLowerCase();
  return tasks.filter(
    (t) =>
      (!q || t.title.toLowerCase().includes(q)) &&
      (category === 'All' || t.category === category) &&
      (priority === 'All' || t.priority === priority) &&
      (status === 'All' ||
        (status === 'pending' ? t.status !== 'Completed' : status === 'overdue' ? isOverdue(t) : t.status === status)),
  );
};

export const filterAndSortTasks = (tasks, filters) => {
  const { sort = 'deadline-asc' } = filters;
  const list = filterTasks(tasks, filters);
  const sorters = {
    'deadline-asc': (a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'),
    'deadline-desc': (a, b) => (b.dueDate || '').localeCompare(a.dueDate || ''),
    'created-desc': (a, b) => b.createdAt.localeCompare(a.createdAt),
    'created-asc': (a, b) => a.createdAt.localeCompare(b.createdAt),
    priority: (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority],
    title: (a, b) => a.title.localeCompare(b.title),
  };
  return [...list].sort(sorters[sort] || sorters['deadline-asc']);
};

/* ------------------------------------------------------------------ */
/*  Images                                                             */
/* ------------------------------------------------------------------ */

/** Resize an uploaded image to a square data URL to keep LocalStorage small. */
export const resizeImage = (file, size = 256) =>
  new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not load the image.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const min = Math.min(img.width, img.height);
        const sx = (img.width - min) / 2;
        const sy = (img.height - min) / 2;
        ctx.drawImage(img, sx, sy, min, min, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

export const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || 'U';

/* ------------------------------------------------------------------ */
/*  Seed / demo data                                                   */
/* ------------------------------------------------------------------ */

const makeTask = ({ title, description, category, priority, status, due, createdAgo, completedAgo }) => {
  const now = new Date();
  const created = addDays(now, -createdAgo);
  created.setHours(9 + (createdAgo % 8), (createdAgo * 7) % 60);
  let completedAt = null;
  if (status === 'Completed') {
    const c = addDays(now, -(completedAgo ?? 0));
    c.setHours(14, 30);
    completedAt = c.toISOString();
  }
  return {
    id: generateId(),
    title,
    description,
    category,
    priority,
    status,
    dueDate: toISODate(addDays(now, due)),
    createdAt: created.toISOString(),
    updatedAt: created.toISOString(),
    completedAt,
  };
};

export const getSeedTasks = () =>
  [
    { title: 'Finish calculus problem set #5', description: 'Complete exercises 4.1 – 4.6 on integration by parts and submit through the portal.', category: 'Education', priority: 'High', status: 'In Progress', due: 1, createdAgo: 4 },
    { title: 'Read chapter 7 of Biology textbook', description: 'Cell respiration and photosynthesis. Take summary notes for the upcoming quiz.', category: 'Education', priority: 'Medium', status: 'To Do', due: 3, createdAgo: 2 },
    { title: 'Prepare presentation slides', description: 'Group project on renewable energy – design 10 slides and rehearse the intro section.', category: 'Projects', priority: 'High', status: 'To Do', due: 5, createdAgo: 1 },
    { title: 'Submit history essay draft', description: 'First draft of the essay on the Industrial Revolution, 1500 words minimum.', category: 'Education', priority: 'High', status: 'To Do', due: -1, createdAgo: 6 },
    { title: 'Weekly grocery shopping', description: 'Buy fruits, vegetables, rice, eggs and coffee for the week.', category: 'Personal', priority: 'Low', status: 'Completed', due: -2, createdAgo: 5, completedAgo: 2 },
    { title: 'Update portfolio website', description: 'Add the latest React project, refresh screenshots and fix the contact form.', category: 'Projects', priority: 'Medium', status: 'In Progress', due: 7, createdAgo: 3 },
    { title: 'Part-time shift at the library', description: 'Evening shift 5 PM – 9 PM. Bring student ID card.', category: 'Work', priority: 'Medium', status: 'Completed', due: -1, createdAgo: 4, completedAgo: 1 },
    { title: 'Gym workout – leg day', description: '45 minutes strength training plus 15 minutes of cardio.', category: 'Personal', priority: 'Low', status: 'Completed', due: 0, createdAgo: 1, completedAgo: 0 },
    { title: 'Physics lab report', description: 'Write the report for the pendulum experiment including graphs and error analysis.', category: 'Education', priority: 'High', status: 'Completed', due: -3, createdAgo: 6, completedAgo: 3 },
    { title: 'Email internship coordinator', description: 'Ask about summer internship openings and attach the updated CV.', category: 'Work', priority: 'Medium', status: 'To Do', due: 2, createdAgo: 0 },
    { title: 'Plan weekend trip with friends', description: 'Compare train tickets and book accommodation for Saturday.', category: 'Other', priority: 'Low', status: 'To Do', due: 10, createdAgo: 2 },
    { title: 'Practice Spanish vocabulary', description: 'Review 50 flashcards on Anki and complete one Duolingo unit.', category: 'Personal', priority: 'Low', status: 'Completed', due: -4, createdAgo: 6, completedAgo: 4 },
    { title: 'Database design assignment', description: 'Create an ER diagram for the university library system and normalise to 3NF.', category: 'Education', priority: 'Medium', status: 'Completed', due: -5, createdAgo: 6, completedAgo: 5 },
    { title: 'Team meeting for hackathon', description: 'Discuss the idea, split responsibilities and set up the GitHub repository.', category: 'Projects', priority: 'Medium', status: 'In Progress', due: 0, createdAgo: 2 },
  ].map(makeTask);

const DEMO_VERBS = ['Review', 'Write', 'Prepare', 'Research', 'Organize', 'Finish', 'Plan', 'Study', 'Design', 'Update'];
const DEMO_NOUNS = ['lecture notes', 'lab report', 'project proposal', 'reading list', 'study schedule', 'budget sheet', 'team tasks', 'presentation', 'quiz material', 'portfolio'];

export const generateDemoTasks = (count = 100) =>
  Array.from({ length: count }, (_, i) => {
    const status = STATUSES[i % 3];
    return makeTask({
      title: `${DEMO_VERBS[i % DEMO_VERBS.length]} ${DEMO_NOUNS[(i * 3) % DEMO_NOUNS.length]} #${i + 1}`,
      description: 'Auto-generated demo task to showcase TaskFlow handling a large number of tasks.',
      category: CATEGORIES[i % CATEGORIES.length],
      priority: PRIORITIES[(i * 7) % 3],
      status,
      due: (i % 30) - 8,
      createdAgo: i % 7,
      completedAgo: i % 7,
    });
  });
