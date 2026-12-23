import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Cloud, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../components/Toast';
import { Logo, Spinner } from '../components/ui';
import { cn } from '../utils/helpers';

export function AuthShell({ title, subtitle, children, footer }) {
  const { lang, languages, setLanguage, t } = useLanguage();
  const { user } = useAuth();

  return (
    <div className="relative flex min-h-screen flex-col bg-canvas dark:bg-slate-950 lg:flex-row">
      {/* Left branding panel (desktop) */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-600 via-primary-500 to-purple-600 p-12 text-white lg:flex lg:w-1/2 lg:flex-col lg:justify-between">
        <div className="hero-pattern pointer-events-none absolute inset-0 opacity-25" />
        <div className="orb-float pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-fuchsia-400/30 blur-3xl" />
        <div className="orb-float-delayed pointer-events-none absolute -bottom-24 right-10 h-80 w-80 rounded-full bg-sky-300/25 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </div>
          <span className="text-2xl font-extrabold tracking-tight">TaskFlow</span>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <h2 className="text-4xl font-bold leading-tight tracking-tight">
            {t('auth.subtitleIn')}
          </h2>
          <ul className="space-y-4 text-sm text-white/90">
            {[t('addPage.tip1'), t('addPage.tip2'), t('settingsPage.remindersDesc')].map((item, i) => (
              <li key={i} className="flex items-start gap-3">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-300" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-white/75">
          <Cloud size={15} />
          <span>TaskFlow Cloud · {t('auth.cloudSynced')}</span>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex flex-1 flex-col px-4 py-6 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between">
          {user ? (
            <Link to="/" className="btn-ghost -ml-2 px-3 py-2 text-sm">
              <ArrowLeft size={16} />
              <span className="hidden sm:inline">{t('notFound.back')}</span>
            </Link>
          ) : (
            <div />
          )}
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            {languages.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLanguage(l.code)}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                  lang === l.code
                    ? 'bg-primary-500 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
                )}
              >
                {l.short}
              </button>
            ))}
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo />
          </div>
          <div className="card animate-fade-up p-6 sm:p-8">
            <div className="mb-6">
              <h1 className="text-2xl font-bold tracking-tight text-ink dark:text-white">{title}</h1>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
            </div>
            {children}
            {footer && <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-500 dark:border-slate-800">{footer}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Login() {
  const { signIn } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError(t('toasts.validationFailed'));
      return;
    }
    setSubmitting(true);
    try {
      const res = await signIn(email.trim(), password);
      toast(t('auth.signedInToast'), 'success');
      navigate(res?.isAdmin ? '/admin' : '/');
    } catch (err) {
      setError(err.message || t('auth.syncError'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title={t('auth.signIn')}
      subtitle={t('auth.subtitleIn')}
      footer={
        <>
          {t('auth.noAccount')}{' '}
          <Link to="/register" className="font-semibold text-primary-500 hover:underline">
            {t('auth.signUp')}
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="label">
            {t('auth.emailLabel')}
          </label>
          <div className="relative">
            <Mail size={17} className="pointer-events-none absolute left-3.5 top-3 text-slate-400" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              className="input pl-10"
              placeholder={t('auth.emailPlaceholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="login-password" className="label">
            {t('auth.passwordLabel')}
          </label>
          <div className="relative">
            <Lock size={17} className="pointer-events-none absolute left-3.5 top-3 text-slate-400" />
            <input
              id="login-password"
              type={showPw ? 'text' : 'password'}
              autoComplete="current-password"
              className="input pl-10 pr-10"
              placeholder={t('auth.passwordPlaceholder')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPw((s) => !s)}
              className="absolute right-2.5 top-2.5 rounded-lg p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              aria-label={showPw ? 'Hide password' : 'Show password'}
            >
              {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        {error && (
          <p className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs font-medium text-danger dark:bg-red-500/10">
            <AlertCircle size={15} className="mt-0.5 shrink-0" /> {error}
          </p>
        )}

        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting && <Spinner />}
          {t('auth.signIn')}
        </button>
      </form>
    </AuthShell>
  );
}
