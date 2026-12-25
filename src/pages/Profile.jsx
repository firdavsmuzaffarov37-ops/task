import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Camera, CheckCircle2, GraduationCap, Mail, Save, Trash2, Upload, User, BookOpen, ListChecks, Clock } from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../components/Toast';
import { useConfirm } from '../components/ConfirmDialog';
import CameraModal from '../components/CameraModal';
import { Avatar, Spinner } from '../components/ui';
import { cn, resizeImage } from '../utils/helpers';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(v, t) {
  const e = {};
  if (!v.name.trim()) e.name = t('profilePage.errNameReq');
  else if (v.name.trim().length < 2) e.name = t('profilePage.errNameMin');
  if (!v.email.trim()) e.email = t('profilePage.errEmailReq');
  else if (!EMAIL_RE.test(v.email.trim())) e.email = t('profilePage.errEmailInvalid');
  if (v.bio.length > 200) e.bio = t('profilePage.errBioMax');
  return e;
}

function Field({ id, label, icon: Icon, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        {Icon && <Icon size={17} className="pointer-events-none absolute left-3.5 top-3 text-slate-400" />}
        {children}
      </div>
      {error && (
        <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-danger">
          <AlertCircle size={13} /> {error}
        </p>
      )}
    </div>
  );
}

export default function Profile() {
  const { profile, updateProfile, stats } = useTasks();
  const { t } = useLanguage();
  const { toast } = useToast();
  const confirm = useConfirm();
  const fileRef = useRef(null);
  const [form, setForm] = useState({
    name: profile.name || '',
    email: profile.email || '',
    university: profile.university || '',
    major: profile.major || '',
    bio: profile.bio || '',
  });
  const [errorKeys, setErrorKeys] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);

  useEffect(() => {
    setForm({
      name: profile.name || '',
      email: profile.email || '',
      university: profile.university || '',
      major: profile.major || '',
      bio: profile.bio || '',
    });
    setErrorKeys(false);
  }, [profile.name, profile.email, profile.university, profile.major, profile.bio]);

  const dirty = ['name', 'email', 'university', 'major', 'bio'].some((k) => (profile[k] || '') !== form[k]);
  const errors = errorKeys ? validate(form, t) : {};

  const set = (k, v) => {
    setForm((prev) => ({ ...prev, [k]: v }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const errs = validate(form, t);
    setErrorKeys(Object.keys(errs).length > 0);
    if (Object.keys(errs).length) {
      toast(t('toasts.validationFailed'), 'error', { title: t('toasts.validationFailedTitle') });
      return;
    }
    setSaving(true);
    await new Promise((r) => setTimeout(r, 500));
    updateProfile({
      name: form.name.trim(),
      email: form.email.trim(),
      university: form.university.trim(),
      major: form.major.trim(),
      bio: form.bio.trim(),
    });
    setSaving(false);
    setErrorKeys(false);
    toast(t('toasts.profileSaved'), 'success', { title: t('toasts.profileSavedTitle') });
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast(t('toasts.imageTooLarge'), 'error', { title: t('toasts.uploadFailedTitle') });
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await resizeImage(file, 256);
      updateProfile({ avatar: dataUrl });
      toast(t('toasts.avatarUpdated'), 'success');
    } catch (err) {
      toast(err.message, 'error', { title: t('toasts.uploadFailedTitle') });
    } finally {
      setUploading(false);
    }
  };

  const removeAvatar = async () => {
    const ok = await confirm({
      title: t('confirms.removeAvatarTitle'),
      message: t('confirms.removeAvatarMsg'),
      confirmText: t('common.remove'),
    });
    if (ok) {
      updateProfile({ avatar: '' });
      toast(t('toasts.avatarRemoved'), 'info');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">{t('profilePage.title')}</h1>
        <p className="page-subtitle">{t('profilePage.subtitle')}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profile card */}
        <div className="card overflow-hidden">
          <div
            className="relative h-28 border-b border-slate-200/80 bg-[#EAE6DD] dark:border-white/[0.07] dark:bg-[#22211E]"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(24,24,22,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(24,24,22,0.04) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />
          <div className="-mt-14 px-6 pb-6 text-center">
            <div className="relative mx-auto w-fit">
              <Avatar src={profile.avatar} name={profile.name} size={104} className="ring-4 ring-white dark:ring-slate-900" />
              <button
                onClick={() => setCameraOpen(true)}
                disabled={uploading}
                className="absolute bottom-0.5 right-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-ink text-[#FAF9F6] shadow-soft ring-4 ring-white transition-colors hover:bg-slate-800 dark:bg-[#F3F1EC] dark:text-ink dark:ring-slate-900"
                aria-label={t('profilePage.cameraTitle')}
                title={t('profilePage.takePhoto')}
              >
                {uploading ? <Spinner /> : <Camera size={15} />}
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
            </div>
            <h2 className="mt-4 font-display text-xl font-semibold text-ink dark:text-[#F3F1EC]">{profile.name}</h2>
            <p className="text-sm text-slate-500">{profile.email}</p>
            {(profile.major || profile.university) && (
              <p className="mt-1 text-xs text-slate-400">
                {[profile.major, profile.university].filter(Boolean).join(' · ')}
              </p>
            )}
            {profile.bio && <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">{profile.bio}</p>}

            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button onClick={() => setCameraOpen(true)} className="btn-primary py-2" disabled={uploading}>
                <Camera size={15} /> {t('profilePage.takePhoto')}
              </button>
              <button onClick={() => fileRef.current?.click()} className="btn-secondary py-2" disabled={uploading}>
                <Upload size={15} /> {t('profilePage.changePhoto')}
              </button>
              {profile.avatar && (
                <button onClick={removeAvatar} className="btn-ghost py-2 text-danger hover:bg-red-50 dark:hover:bg-red-500/10" aria-label={t('profilePage.removePhotoAria')}>
                  <Trash2 size={15} />
                </button>
              )}
            </div>

            <div className="mt-6 grid grid-cols-3 gap-2 border-t border-slate-100 pt-5 dark:border-slate-800">
              {[
                { label: t('common.total'), value: stats.total, icon: ListChecks, cls: 'text-primary-500' },
                { label: t('common.done'), value: stats.completed, icon: CheckCircle2, cls: 'text-success' },
                { label: t('common.pending'), value: stats.pending, icon: Clock, cls: 'text-warning' },
              ].map(({ label, value, icon: Icon, cls }) => (
                <div key={label} className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 dark:border-white/[0.06] dark:bg-white/[0.03]">
                  <Icon size={15} className={cn('mx-auto', cls)} />
                  <p className="mt-1.5 font-mono text-lg font-semibold tabular-nums text-ink dark:text-[#F3F1EC]">{value}</p>
                  <p className="truncate text-[11px] text-slate-500">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Edit form */}
        <form onSubmit={handleSave} noValidate className="card space-y-5 p-5 sm:p-7 lg:col-span-2">
          <div>
            <h2 className="font-bold text-ink dark:text-white">{t('profilePage.infoTitle')}</h2>
            <p className="text-xs text-slate-500">{t('profilePage.infoSubtitle')}</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="name" label={t('profilePage.fullName')} icon={User} error={errors.name}>
              <input id="name" className={cn('input pl-10', errors.name && 'input-error')} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder={t('profilePage.fullNamePh')} />
            </Field>
            <Field id="email" label={t('profilePage.email')} icon={Mail} error={errors.email}>
              <input id="email" type="email" className={cn('input pl-10', errors.email && 'input-error')} value={form.email} onChange={(e) => set('email', e.target.value)} placeholder={t('profilePage.emailPh')} />
            </Field>
            <Field id="university" label={t('profilePage.university')} icon={GraduationCap}>
              <input id="university" className="input pl-10" value={form.university} onChange={(e) => set('university', e.target.value)} placeholder={t('profilePage.universityPh')} />
            </Field>
            <Field id="major" label={t('profilePage.major')} icon={BookOpen}>
              <input id="major" className="input pl-10" value={form.major} onChange={(e) => set('major', e.target.value)} placeholder={t('profilePage.majorPh')} />
            </Field>
          </div>
          <Field id="bio" label={t('profilePage.bio')} error={errors.bio}>
            <textarea id="bio" rows={4} className={cn('input resize-none', errors.bio && 'input-error')} value={form.bio} onChange={(e) => set('bio', e.target.value)} placeholder={t('profilePage.bioPh')} />
            <span className={cn('absolute bottom-2 right-3 text-xs', form.bio.length > 200 ? 'text-danger' : 'text-slate-400')}>{form.bio.length}/200</span>
          </Field>
          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-end">
            {dirty && <span className="text-xs text-amber-600 dark:text-amber-400 sm:mr-auto">{t('profilePage.unsaved')}</span>}
            <button
              type="button"
              className="btn-secondary"
              disabled={!dirty || saving}
              onClick={() => {
                setForm({ name: profile.name || '', email: profile.email || '', university: profile.university || '', major: profile.major || '', bio: profile.bio || '' });
                setErrorKeys(false);
              }}
            >
              {t('common.discard')}
            </button>
            <button type="submit" className="btn-primary min-w-[160px]" disabled={!dirty || saving}>
              {saving ? <Spinner /> : <Save size={17} />} {saving ? t('common.saving') : t('profilePage.saveChanges')}
            </button>
          </div>
        </form>
      </div>

      <CameraModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(dataUrl) => {
          updateProfile({ avatar: dataUrl });
          toast(t('toasts.avatarUpdated'), 'success');
        }}
        onUploadFallback={() => fileRef.current?.click()}
      />
    </div>
  );
}
