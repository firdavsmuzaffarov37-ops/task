import { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import {
  LANGUAGES,
  LOCALE_MAP,
  formatLocalizedDate,
  formatLocalizedDateTime,
  translations,
} from '../i18n/translations';
import { daysUntil } from '../utils/helpers';

const LanguageContext = createContext(null);

function resolveKey(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function LanguageProvider({ children }) {
  const [language, setLanguageRaw] = useLocalStorage('taskflow_language', 'en');

  const lang = translations[language] ? language : 'en';

  const setLanguage = useCallback(
    (code) => {
      if (translations[code]) setLanguageRaw(code);
    },
    [setLanguageRaw],
  );

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const t = useCallback(
    (key, vars) => {
      const value = resolveKey(translations[lang], key) ?? resolveKey(translations.en, key) ?? key;
      if (!vars || typeof value !== 'string') return value;
      return value.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
    },
    [lang],
  );

  const tCategory = useCallback((cat) => t(`categories.${cat}`) || cat, [t]);
  const tPriority = useCallback((prio) => t(`priorities.${prio}`) || prio, [t]);
  const tStatus = useCallback((status) => t(`statuses.${status}`) || status, [t]);

  const formatDate = useCallback(
    (value, opts) => formatLocalizedDate(value, lang, opts),
    [lang],
  );

  const formatDateTime = useCallback(
    (value) => formatLocalizedDateTime(value, lang),
    [lang],
  );

  const getGreeting = useCallback(
    (date = new Date()) => {
      const h = date.getHours();
      if (h < 5) return t('greetings.night');
      if (h < 12) return t('greetings.morning');
      if (h < 18) return t('greetings.afternoon');
      return t('greetings.evening');
    },
    [t],
  );

  const getDueInfo = useCallback(
    (task) => {
      const diff = daysUntil(task.dueDate);
      if (diff === null) return { label: t('common.noDate'), tone: 'muted' };
      if (task.status === 'Completed') {
        return { label: formatDate(task.dueDate, { month: 'short', day: 'numeric' }), tone: 'muted' };
      }
      if (diff < 0) return { label: t('common.overdueDays', { days: Math.abs(diff) }), tone: 'danger' };
      if (diff === 0) return { label: t('common.dueToday'), tone: 'warning' };
      if (diff === 1) return { label: t('common.dueTomorrow'), tone: 'warning' };
      if (diff <= 7) return { label: t('common.inDays', { days: diff }), tone: 'primary' };
      return { label: formatDate(task.dueDate, { month: 'short', day: 'numeric' }), tone: 'muted' };
    },
    [t, formatDate],
  );

  const getWeekdayShort = useCallback(
    (iso) => formatLocalizedDate(iso, lang, { weekday: 'short' }),
    [lang],
  );

  const value = useMemo(
    () => ({
      lang,
      locale: LOCALE_MAP[lang] || 'en-US',
      languages: LANGUAGES,
      setLanguage,
      t,
      tCategory,
      tPriority,
      tStatus,
      formatDate,
      formatDateTime,
      getGreeting,
      getDueInfo,
      getWeekdayShort,
    }),
    [lang, setLanguage, t, tCategory, tPriority, tStatus, formatDate, formatDateTime, getGreeting, getDueInfo, getWeekdayShort],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within a LanguageProvider');
  return ctx;
}
