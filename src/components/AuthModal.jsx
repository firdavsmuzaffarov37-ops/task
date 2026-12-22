import { useState } from 'react';
import { AlertCircle, Cloud, Lock, Mail, User } from 'lucide-react';
import Modal from './Modal';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from './Toast';
import { Spinner } from './ui';

export default function AuthModal() {
  const { authModalOpen, closeAuthModal, signIn, signUp } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const [mode, setMode] = useState('in'); // 'in' | 'up'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const reset = (nextMode) => {
    setMode(nextMode);
    setError('');
    setInfo('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!email.trim() || !password) {
      setError(t('toasts.validationFailed'));
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'in') {
        await signIn(email.trim(), password);
        toast(t('auth.signedInToast'), 'success');
        closeAuthModal();
      } else {
        const res = await signUp(email.trim(), password, name.trim());
        if (res?.session) {
          toast(t('auth.signedInToast'), 'success');
          closeAuthModal();
        } else {
          setInfo(t('auth.checkEmail'));
        }
      }
    } catch (err) {
      setError(err.message || t('auth.syncError'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={authModalOpen}
      onClose={closeAuthModal}
      size="sm"
      title={
        <span className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-secondary-500 text-white">
            <Cloud size={18} />
          </span>
          {mode === 'in' ? t('auth.signIn') : t('auth.signUp')}
        </span>
      }
      description={mode === 'in' ? t('auth.subtitleIn') : t('auth.subtitleUp')}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'up' && (
          <div>
            <label htmlFor="auth-name" className="label">
              {t('auth.nameLabel')}
            </label>
            <div className="relative">
              <User size={17} className="pointer-events-none absolute left-3.5 top-3 text-slate-400" />
              <input
                id="auth-name"
                className="input pl-10"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('auth.namePlaceholder')}
                required
              />
            </div>
          </div>
        )}
        <div>
          <label htmlFor="auth-email" className="label">
            {t('auth.emailLabel')}
          </label>
          <div className="relative">
            <Mail size={17} className="pointer-events-none absolute left-3.5 top-3 text-slate-400" />
            <input
              id="auth-email"
              type="email"
              className="input pl-10"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('auth.emailPlaceholder')}
              required
            />
          </div>
        </div>
        <div>
          <label htmlFor="auth-password" className="label">
            {t('auth.passwordLabel')}
          </label>
          <div className="relative">
            <Lock size={17} className="pointer-events-none absolute left-3.5 top-3 text-slate-400" />
            <input
              id="auth-password"
              type="password"
              minLength={6}
              className="input pl-10"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('auth.passwordPlaceholder')}
              required
            />
          </div>
        </div>

        {error && (
          <p className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs font-medium text-danger dark:bg-red-500/10">
            <AlertCircle size={15} className="mt-0.5 shrink-0" /> {error}
          </p>
        )}
        {info && (
          <p className="rounded-xl bg-green-50 p-3 text-xs font-medium text-green-700 dark:bg-green-500/10 dark:text-green-300">
            {info}
          </p>
        )}

        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting && <Spinner />}
          {mode === 'in' ? t('auth.signIn') : t('auth.signUp')}
        </button>

        <p className="text-center text-xs text-slate-500">
          {mode === 'in' ? t('auth.noAccount') : t('auth.haveAccount')}{' '}
          <button
            type="button"
            className="font-semibold text-primary-500 hover:underline"
            onClick={() => reset(mode === 'in' ? 'up' : 'in')}
          >
            {mode === 'in' ? t('auth.signUp') : t('auth.signIn')}
          </button>
        </p>
      </form>
    </Modal>
  );
}
