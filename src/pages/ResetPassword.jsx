import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, errorText } from '../api.js';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [newPassword, setPw] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/api/auth/reset-password', { method: 'POST', body: { token, newPassword }, auth: false });
      setDone(true);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  if (!token) return <p className="error">لینک نامعتبر است.</p>;
  if (done)
    return (
      <p className="success">
        رمز عبور تغییر کرد. <Link to="/login">ورود</Link>
      </p>
    );

  return (
    <>
      <h1>رمز عبور جدید</h1>
      <form className="form" onSubmit={submit}>
        <label>
          رمز عبور جدید
          <input type="password" value={newPassword} onChange={(e) => setPw(e.target.value)} minLength={8} maxLength={64} required />
          <span className="hint">۸ تا ۶۴ کاراکتر</span>
        </label>
        {error && <div className="error">{error}</div>}
        <button disabled={busy}>{busy ? '...' : 'ذخیره'}</button>
      </form>
    </>
  );
}
