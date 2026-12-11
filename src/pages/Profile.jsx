import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, errorText } from '../api.js';
import { useAuth } from '../auth.jsx';
import { formatDate } from '../format.js';
import NumberInput from '../components/NumberInput.jsx';

// A small helper so each form tracks its own message and busy state.
function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const run = async (fn, okText) => {
    setBusy(true);
    setError('');
    setOk('');
    try {
      await fn();
      setOk(okText);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, ok, run };
}

export default function Profile() {
  const { user, applyAuthResponse, logout } = useAuth();
  const isAdmin = user?.role === 'Admin';
  const navigate = useNavigate();
  const [me, setMe] = useState(null);
  const [loadError, setLoadError] = useState('');

  const [newUsername, setNewUsername] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [address, setAddress] = useState('');
  const [currentPassword, setCurrent] = useState('');
  const [newPassword, setNew] = useState('');

  const uAct = useAction();
  const aAct = useAction();
  const pAct = useAction();

  const load = () =>
    api('/api/me')
      .then((r) => {
        setMe(r);
        setNewUsername(r.username);
        setPostalCode(r.postalCode || '');
        setAddress(r.address || '');
      })
      .catch((e) => setLoadError(errorText(e)));

  useEffect(() => {
    load();
  }, []);

  const saveUsername = (e) => {
    e.preventDefault();
    uAct.run(async () => {
      const auth = await api('/api/auth/change-username', { method: 'PUT', body: { newUsername } });
      applyAuthResponse(auth); // the server sends a new token
      await load();
    }, 'نام کاربری تغییر کرد.');
  };

  const saveAddress = (e) => {
    e.preventDefault();
    aAct.run(async () => {
      await api('/api/me/address', { method: 'PUT', body: { postalCode, address } });
      await load();
    }, 'آدرس ذخیره شد.');
  };

  const savePassword = (e) => {
    e.preventDefault();
    pAct.run(async () => {
      await api('/api/auth/change-password', {
        method: 'PUT',
        body: { currentPassword, newPassword },
      });
      // Old tokens stop working after a password change: sign out and log in again.
      await logout();
      navigate('/login');
    }, 'رمز عبور تغییر کرد.');
  };

  if (loadError) return <p className="error">{loadError}</p>;
  if (!me) return <p className="muted">در حال بارگذاری...</p>;

  return (
    <>
      <h1>حساب کاربری</h1>
      <p className="muted">
        <span className="latin">{me.email}</span> · عضویت از {formatDate(me.createdAt)}
      </p>

      <h2>نام کاربری</h2>
      <form className="form" onSubmit={saveUsername}>
        <input value={newUsername} onChange={(e) => setNewUsername(e.target.value)} minLength={3} maxLength={50} required />
        {uAct.error && <div className="error">{uAct.error}</div>}
        {uAct.ok && <div className="success">{uAct.ok}</div>}
        <button disabled={uAct.busy || newUsername === me.username}>ذخیره</button>
      </form>

      {/* Addresses belong to customers only. */}
      {!isAdmin && (
        <>
          <h2>آدرس</h2>
          <form className="form" onSubmit={saveAddress}>
            <label>
              کد پستی
              <NumberInput value={postalCode} onChange={setPostalCode} maxLength={10} required />
              <span className="hint">۱۰ رقم</span>
            </label>
            <label>
              آدرس
              <input value={address} onChange={(e) => setAddress(e.target.value)} minLength={10} maxLength={500} required />
              <span className="hint">۱۰ تا ۵۰۰ کاراکتر</span>
            </label>
            {aAct.error && <div className="error">{aAct.error}</div>}
            {aAct.ok && <div className="success">{aAct.ok}</div>}
            <button disabled={aAct.busy}>ذخیره آدرس</button>
          </form>
        </>
      )}

      <h2>تغییر رمز عبور</h2>
      <form className="form" onSubmit={savePassword}>
        <label>
          رمز فعلی
          <input type="password" value={currentPassword} onChange={(e) => setCurrent(e.target.value)} required />
        </label>
        <label>
          رمز جدید
          <input type="password" value={newPassword} onChange={(e) => setNew(e.target.value)} minLength={8} maxLength={64} required />
          <span className="hint">۸ تا ۶۴ کاراکتر. بعد از تغییر باید دوباره وارد شوید.</span>
        </label>
        {pAct.error && <div className="error">{pAct.error}</div>}
        <button disabled={pAct.busy}>تغییر رمز</button>
      </form>
    </>
  );
}
