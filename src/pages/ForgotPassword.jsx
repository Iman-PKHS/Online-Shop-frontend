import { useState } from 'react';
import { api, errorText } from '../api.js';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMsg('');
    try {
      const r = await api('/api/auth/forgot-password', { method: 'POST', body: { email }, auth: false });
      setMsg(r?.message || 'اگر ایمیل ثبت شده باشد، لینک بازیابی ارسال شد.');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1>فراموشی رمز عبور</h1>
      <form className="form" onSubmit={submit}>
        <label>
          ایمیل
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        {error && <div className="error">{error}</div>}
        {msg && <div className="success">{msg}</div>}
        <button disabled={busy}>{busy ? '...' : 'ارسال لینک'}</button>
      </form>
    </>
  );
}
