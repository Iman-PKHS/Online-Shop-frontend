import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { api, errorText, ApiError } from '../api.js';
import { formatCountdown } from '../format.js';
import PasswordInput from '../components/PasswordInput.jsx';

// After a 429 (locked or rate limited) the button stays disabled until the wait is over.
// The end time is kept in the browser, so reloading the page does not unlock the button.
const LOCK_KEY = 'shop_login_lock';
const norm = (s) => s.trim().toLowerCase();
const readLock = () => {
  try {
    return JSON.parse(localStorage.getItem(LOCK_KEY));
  } catch {
    return null;
  }
};

// Used when the server's answer has no Persian text of its own.
const LOGIN_TEXTS = { 401: 'نام کاربری یا رمز عبور اشتباه است.' };

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [usernameOrEmail, setU] = useState('');
  const [password, setP] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lock, setLock] = useState(readLock());
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!lock) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [lock]);

  // Forget the lock once its time has passed.
  useEffect(() => {
    if (lock && now >= lock.until) {
      localStorage.removeItem(LOCK_KEY);
      setLock(null);
    }
  }, [now, lock]);

  // The lock belongs to the account that was typed when it started.
  const remaining =
    lock && norm(usernameOrEmail) === lock.id ? Math.max(0, Math.ceil((lock.until - now) / 1000)) : 0;

  const submit = async (e) => {
    e.preventDefault();
    if (remaining > 0) return;
    setBusy(true);
    setError('');
    setInfo('');
    setNeedsConfirm(false);
    try {
      const auth = await login(usernameOrEmail, password);
      localStorage.removeItem(LOCK_KEY);
      navigate(auth.role === 'Admin' ? '/admin' : '/');
    } catch (err) {
      setError(errorText(err, LOGIN_TEXTS));
      if (err instanceof ApiError && err.status === 403 && err.code === 'email_not_confirmed') {
        setNeedsConfirm(true);
      }
      if (err instanceof ApiError && err.status === 429) {
        const seconds = err.retryAfter || 60;
        const next = { id: norm(usernameOrEmail), until: Date.now() + seconds * 1000 };
        localStorage.setItem(LOCK_KEY, JSON.stringify(next));
        setLock(next);
        setNow(Date.now());
      }
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    const email = prompt('ایمیل خود را وارد کنید:');
    if (!email) return;
    try {
      const r = await api('/api/auth/resend-confirmation', {
        method: 'POST',
        body: { email },
        auth: false,
      });
      setInfo(r?.message || 'در صورت وجود حساب، ایمیل تایید ارسال شد.');
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <>
      <h1>ورود</h1>
      <form className="form" onSubmit={submit}>
        <label>
          نام کاربری یا ایمیل
          <input value={usernameOrEmail} onChange={(e) => setU(e.target.value)} required autoFocus />
        </label>
        <label>
          رمز عبور
          <PasswordInput value={password} onChange={(e) => setP(e.target.value)} required />
        </label>
        {error && <div className="error">{error}</div>}
        {remaining > 0 && (
          <div className="error">ورود موقتاً بسته است. لطفاً {formatCountdown(remaining)} دیگر دوباره تلاش کنید.</div>
        )}
        {info && <div className="success">{info}</div>}
        {needsConfirm && (
          <button type="button" onClick={resend}>
            ارسال مجدد ایمیل تایید
          </button>
        )}
        <button disabled={busy || remaining > 0}>{busy ? '...' : 'ورود'}</button>
        <div className="row">
          <Link to="/forgot-password">فراموشی رمز عبور</Link>
          <Link to="/register">ثبت‌نام</Link>
        </div>
      </form>
    </>
  );
}
