import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { formatAuthError, useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../components/Toast';
import { Logo, Spinner } from '../components/ui';
import { cn } from '../utils/helpers';

export function AuthShell({ title, subtitle, children, footer }) {
  const { lang, languages, setLanguage, t } = useLanguage();
  const { user } = useAuth();

  return (
    <div className="relative flex min-h-screen flex-col bg-canvas dark:bg-slate-950 lg:flex-row">
      {/* Left editorial studio poster (desktop) */}
      <div className="editorial-grid relative hidden border-r border-white/[0.08] bg-[#151413] p-12 text-[#F3F1EC] lg:flex lg:w-1/2 lg:flex-col lg:justify-between">
        <div className="relative z-10">
          <Logo inverted />
        </div>

        <div className="relative z-10 max-w-md space-y-8">
          <h2 className="font-display text-[38px] font-normal leading-[1.15] tracking-[-0.02em] text-[#F3F1EC]">
            {t('auth.subtitleIn')}
          </h2>
          <ol className="space-y-4">
            {[t('addPage.tip1'), t('addPage.tip2'), t('settingsPage.remindersDesc')].map((item, i) => (
              <li key={i} className="flex items-baseline gap-4 border-t border-white/10 pt-3.5 text-sm text-slate-300">
                <span className="font-mono text-xs font-medium text-primary-400">0{i + 1}</span>
                <span className="leading-relaxed">{item}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="relative z-10 flex items-center gap-2.5 font-mono text-xs text-slate-400">
          <span className="h-2 w-2 rounded-full bg-[#52B788]" />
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
          <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white p-0.5 dark:border-white/10 dark:bg-slate-900">
            {languages.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLanguage(l.code)}
                className={cn(
                  'rounded-md px-2.5 py-1 font-mono text-xs font-semibold transition-colors',
                  lang === l.code
                    ? 'bg-ink text-[#FAF9F6] dark:bg-[#F3F1EC] dark:text-ink'
                    : 'text-slate-500 hover:text-ink dark:text-slate-400 dark:hover:text-white',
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
          <div className="card animate-fade-up p-7 sm:p-8">
            <div className="mb-6">
              <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink dark:text-[#F3F1EC]">{title}</h1>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
            </div>
            {children}
            {footer && <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-500 dark:border-white/[0.06]">{footer}</div>}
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
      setError(formatAuthError(err, t));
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
            <Mail size={16} className="pointer-events-none absolute left-3.5 top-2.5 text-slate-400" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              className="input pl-10"
              placeholder={t('auth.emailPlaceholder')}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="login-password" className="label">
            {t('auth.passwordLabel')}
          </label>
          <div className="relative">
            <Lock size={16} className="pointer-events-none absolute left-3.5 top-2.5 text-slate-400" />
            <input
              id="login-password"
              type={showPw ? 'text' : 'password'}
              autoComplete="current-password"
              className="input pl-10 pr-10"
              placeholder={t('auth.passwordPlaceholder')}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
              required
            />
            <button
              type="button"
              onClick={() => setShowPw((s) => !s)}
              className="absolute right-2.5 top-2 rounded-md p-1 text-slate-400 hover:text-ink dark:hover:text-slate-200"
              aria-label={showPw ? 'Hide password' : 'Show password'}
            >
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {error && (
          <p className="flex items-start gap-2 rounded-lg border border-[#F3D1CC] bg-[#FCEEEB] p-3 text-xs font-medium text-danger dark:border-red-500/20 dark:bg-red-500/10">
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
