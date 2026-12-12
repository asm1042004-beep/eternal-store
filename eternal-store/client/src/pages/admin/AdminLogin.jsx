import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAdmin } from '../../context/AdminContext';
import { useLang } from '../../context/LangContext';
import { useDocumentTitle } from '../../hooks/useApi';
import Wordmark from '../../components/ui/Wordmark';
import { TextField } from '../../components/admin/Fields';

const EMAIL = /^\S+@\S+\.\S+$/;

export default function AdminLogin() {
  const { t } = useLang();
  const { status, login } = useAdmin();
  const nav = useNavigate();
  const location = useLocation();
  useDocumentTitle(`${t('admin.login.title')} — Eternal`);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  if (status === 'in') return <Navigate to="/admin/products" replace />;

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!EMAIL.test(email.trim())) errs.email = t('admin.login.emailInvalid');
    if (!password) errs.password = t('admin.login.passwordRequired');
    setErrors(errs);
    setFormError('');
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await login(email.trim(), password);
      nav(location.state?.from?.startsWith('/admin') ? location.state.from : '/admin/products', { replace: true });
    } catch (err) {
      setFormError(err.status === 429 ? t('admin.login.rate') : err.status === 401 ? t('admin.login.invalid') : t('admin.login.error'));
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm px-4 pt-16">
      <div className="text-olive-deep"><Wordmark height={40} /></div>
      <h1 className="mt-6 text-2xl font-bold text-olive-deep">{t('admin.login.title')}</h1>
      <form onSubmit={submit} noValidate className="mt-6 space-y-4">
        <TextField id="login-email" label={t('admin.login.email')} type="email" autoComplete="username" dir="ltr" value={email} onChange={setEmail} error={errors.email} />
        <TextField id="login-password" label={t('admin.login.password')} type="password" autoComplete="current-password" dir="ltr" value={password} onChange={setPassword} error={errors.password} />
        {formError && <p role="alert" className="border border-ink bg-beige p-3 font-semibold">{formError}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? t('admin.login.submitting') : t('admin.login.submit')}</button>
      </form>
    </div>
  );
}
