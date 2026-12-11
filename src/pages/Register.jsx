import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorText } from '../api.js';
import { messageDialog } from '../dialogs.jsx';
import NumberInput from '../components/NumberInput.jsx';
import { PASSWORD_RULES } from '../passwordRules.js';

const DONE_MESSAGE =
  'لینک تأیید به ایمیل شما ارسال شد. لطفاً با کلیک روی آن لینک، حساب خود را تأیید کنید و سپس وارد سایت شوید.';

// The address is now entered at checkout instead. The code below is kept:
// set this to true to bring the two address boxes back on this page.
const SHOW_ADDRESS_FIELDS = false;

export default function Register() {
  const navigate = useNavigate();
  const [f, setF] = useState({ username: '', email: '', password: '', postalCode: '', address: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const hasPostal = f.postalCode.trim() !== '';
    const hasAddress = f.address.trim() !== '';
    if (hasPostal !== hasAddress) {
      setError('کد پستی و آدرس باید هر دو وارد شوند یا هر دو خالی بماند.');
      return;
    }
    const body = { username: f.username, email: f.email, password: f.password };
    if (hasPostal) {
      body.postalCode = f.postalCode;
      body.address = f.address;
    }
    setBusy(true);
    try {
      await api('/api/auth/register', { method: 'POST', body, auth: false });
      // No token is given here: the user confirms the email, then logs in.
      await messageDialog(DONE_MESSAGE);
      navigate('/login');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1>ثبت‌نام</h1>
      <form className="form" onSubmit={submit}>
        <label>
          نام کاربری
          <input value={f.username} onChange={set('username')} minLength={3} maxLength={50} required />
          <span className="hint">۳ تا ۵۰ حرف، عدد یا زیرخط</span>
        </label>
        <label>
          ایمیل
          <input type="email" className="latin" value={f.email} onChange={set('email')} maxLength={254} required />
        </label>
        <label>
          رمز عبور
          <input type="password" value={f.password} onChange={set('password')} minLength={8} maxLength={64} required />
          {PASSWORD_RULES.map((rule) => (
            <span key={rule} className="hint">
              • {rule}
            </span>
          ))}
        </label>
        {SHOW_ADDRESS_FIELDS && (
          <>
            <label>
              کد پستی (اختیاری)
              <NumberInput value={f.postalCode} onChange={(v) => setF({ ...f, postalCode: v })} maxLength={10} />
            </label>
            <label>
              آدرس (اختیاری)
              <input value={f.address} onChange={set('address')} maxLength={500} />
              <span className="hint">اگر وارد کنید، ۱۰ تا ۵۰۰ کاراکتر</span>
            </label>
          </>
        )}
        {error && <div className="error">{error}</div>}
        <button disabled={busy}>{busy ? '...' : 'ثبت‌نام'}</button>
        <Link to="/login">حساب دارید؟ ورود</Link>
      </form>
    </>
  );
}
