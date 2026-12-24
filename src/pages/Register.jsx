import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { formatAuthError, useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../components/Toast';
import { Spinner } from '../components/ui';
import { AuthShell } from './Login';

export default function Register() {
  const { signUp } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!name.trim() || !email.trim() || password.length < 6) {
      setError(t('toasts.validationFailed'));
      return;
    }

    setSubmitting(true);
    try {
      const res = await signUp(email.trim(), password, name.trim());
      if (res?.session) {
        toast(t('auth.signedInToast'), 'success');
        navigate('/');
      } else {
        setInfo(t('auth.checkEmail'));
      }
    } catch (err) {
      setError(formatAuthError(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title={t('auth.signUp')}
      subtitle={t('auth.subtitleUp')}
      footer={
        <>
          {t('auth.haveAccount')}{' '}
          <Link to="/login" className="font-semibold text-primary-500 hover:underline">
            {t('auth.signIn')}
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="reg-name" className="label">
            {t('auth.nameLabel')}
          </label>
          <div className="relative">
            <User size={16} className="pointer-events-none absolute left-3.5 top-2.5 text-slate-400" />
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              className="input pl-10"
              placeholder={t('auth.namePlaceholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="reg-email" className="label">
            {t('auth.emailLabel')}
          </label>
          <div className="relative">
            <Mail size={16} className="pointer-events-none absolute left-3.5 top-2.5 text-slate-400" />
            <input
              id="reg-email"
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
          <label htmlFor="reg-password" className="label">
            {t('auth.passwordLabel')}
          </label>
          <div className="relative">
            <Lock size={16} className="pointer-events-none absolute left-3.5 top-2.5 text-slate-400" />
            <input
              id="reg-password"
              type={showPw ? 'text' : 'password'}
              autoComplete="new-password"
              minLength={6}
              className="input pl-10 pr-10"
              placeholder={t('auth.passwordPlaceholder')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPw((s) => !s)}
              className="absolute right-2.5 top-2 rounded-md p-1 text-slate-400 hover:text-ink dark:hover:text-slate-200"
              aria-label={showPw ? 'Hide password' : 'Show password'}
            >
              {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        {error && (
          <p className="flex items-start gap-2 rounded-lg border border-[#F3D1CC] bg-[#FCEEEB] p-3 text-xs font-medium text-danger dark:border-red-500/20 dark:bg-red-500/10">
            <AlertCircle size={15} className="mt-0.5 shrink-0" /> {error}
          </p>
        )}
        {info && (
          <p className="flex items-start gap-2 rounded-lg border border-[#CFE3D8] bg-[#ECF4F0] p-3 text-xs font-medium text-[#23533D] dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
            <CheckCircle2 size={15} className="mt-0.5 shrink-0" /> {info}
          </p>
        )}

        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting && <Spinner />}
          {t('auth.signUp')}
        </button>
      </form>
    </AuthShell>
  );
}
