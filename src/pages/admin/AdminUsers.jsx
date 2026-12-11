import { useEffect, useState } from 'react';
import { api, errorText } from '../../api.js';
import { useAuth } from '../../auth.jsx';
import { formatDate } from '../../format.js';
import { withConfirm } from '../../adminUtils.js';
import { confirmDialog } from '../../dialogs.jsx';
import KeyValues from '../../components/KeyValues.jsx';
import Pager from '../../components/Pager.jsx';

const fa = (n) => Number(n).toLocaleString('fa-IR');

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [role, setRole] = useState('');
  const [isActive, setIsActive] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const [showNewAdmin, setShowNewAdmin] = useState(false);
  const [nu, setNu] = useState({ username: '', email: '', password: '' });

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = () =>
    api('/api/admin/users', { params: { search: debounced, role, isActive, page, pageSize } })
      .then((r) => {
        if (r.items.length === 0 && page > 1) setPage(page - 1);
        else setData(r);
      })
      .catch((e) => setError(errorText(e)));
  useEffect(() => {
    load();
  }, [debounced, role, isActive, page, pageSize]);

  const loadDetail = (id) =>
    api(`/api/admin/users/${id}`)
      .then(setDetail)
      .catch((e) => setError(errorText(e)));

  const toggleDetail = (id) => {
    if (openId === id) {
      setOpenId(null);
      setDetail(null);
    } else {
      setOpenId(id);
      setDetail(null);
      loadDetail(id);
    }
  };

  const run = async (fn, okText = '') => {
    setBusy(true);
    setError('');
    setInfo('');
    try {
      const r = await fn();
      if (r !== null && okText) setInfo(okText);
      await load();
      if (openId) await loadDetail(openId);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  // Disabling a user who has paid or shipped orders needs a second confirmation.
  const disable = (u) =>
    run(
      () =>
        withConfirm((confirm) =>
          api(`/api/admin/users/${u.id}/disable`, { method: 'PUT', body: { confirm } })
        ),
      'کاربر غیرفعال شد.'
    );
  const enable = (u) => run(() => api(`/api/admin/users/${u.id}/enable`, { method: 'PUT' }), 'کاربر فعال شد.');
  const unlock = (u) => run(() => api(`/api/admin/users/${u.id}/unlock`, { method: 'PUT' }), 'قفل ورود برداشته شد.');
  const promote = async (u) => {
    if (!(await confirmDialog(`«${u.username}» مدیر شود؟`))) return;
    run(() => api(`/api/admin/admins/${u.id}/promote`, { method: 'PUT' }), 'کاربر مدیر شد.');
  };
  const demote = async (u) => {
    if (!(await confirmDialog(`«${u.username}» از مدیریت برداشته شود؟`))) return;
    run(() => api(`/api/admin/admins/${u.id}/demote`, { method: 'PUT' }), 'کاربر مشتری شد.');
  };

  const createAdmin = (e) => {
    e.preventDefault();
    run(async () => {
      await api('/api/admin/admins', { method: 'POST', body: nu });
      setNu({ username: '', email: '', password: '' });
      setShowNewAdmin(false);
    }, 'مدیر جدید ساخته شد.');
  };

  const reset = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  return (
    <>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h1>کاربران</h1>
        <button className="secondary" onClick={() => setShowNewAdmin(!showNewAdmin)}>
          {showNewAdmin ? 'بستن' : '+ مدیر جدید'}
        </button>
      </div>

      {showNewAdmin && (
        <form className="form reviewbox" onSubmit={createAdmin}>
          <label>نام کاربری<input value={nu.username} onChange={(e) => setNu({ ...nu, username: e.target.value })} required /></label>
          <label>ایمیل<input type="email" value={nu.email} onChange={(e) => setNu({ ...nu, email: e.target.value })} required /></label>
          <label>
            رمز عبور
            <input type="password" minLength={8} maxLength={64} value={nu.password} onChange={(e) => setNu({ ...nu, password: e.target.value })} required />
            <span className="hint">ایمیل این مدیر بدون نیاز به تایید، تاییدشده ثبت می‌شود.</span>
          </label>
          <button disabled={busy}>ساخت مدیر</button>
        </form>
      )}

      <div className="filters">
        <input className="wide" placeholder="جستجوی نام کاربری یا ایمیل..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select value={role} onChange={reset(setRole)}>
          <option value="">همه نقش‌ها</option>
          <option value="Admin">مدیر</option>
          <option value="Customer">مشتری</option>
        </select>
        <select value={isActive} onChange={reset(setIsActive)}>
          <option value="">فعال و غیرفعال</option>
          <option value="true">فقط فعال</option>
          <option value="false">فقط غیرفعال</option>
        </select>
      </div>

      {error && <div className="error">{error}</div>}
      {info && <div className="success">{info}</div>}
      {data && data.items.length === 0 && <p className="muted">کاربری پیدا نشد.</p>}

      <ul className="plain">
        {data?.items.map((u) => {
          const self = me?.userId === u.id;
          const inactive = u.isActive === false;
          return (
            <li key={u.id} className="ordercard" style={{ opacity: inactive ? 0.7 : 1 }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <strong>
                  {u.username} <span className="muted">(شناسه {fa(u.id)})</span>
                </strong>
                <span>
                  <span className="status">{u.role === 'Admin' ? 'مدیر' : 'مشتری'}</span>
                  {inactive && <span className="badge"> غیرفعال</span>}
                </span>
              </div>
              <div className="muted">
                {u.email} {u.createdAt && `· عضویت ${formatDate(u.createdAt)}`}
              </div>
              <div className="row">
                <button className="secondary" onClick={() => toggleDetail(u.id)}>
                  {openId === u.id ? 'بستن' : 'جزئیات'}
                </button>
                {inactive ? (
                  <button className="secondary" disabled={busy} onClick={() => enable(u)}>فعال‌سازی</button>
                ) : (
                  <button className="secondary" disabled={busy || self} onClick={() => disable(u)}>غیرفعال‌سازی</button>
                )}
                <button className="secondary" disabled={busy} onClick={() => unlock(u)}>رفع قفل ورود</button>
                {u.role === 'Admin' ? (
                  <button className="secondary" disabled={busy || self} onClick={() => demote(u)}>برکناری از مدیریت</button>
                ) : (
                  <button className="secondary" disabled={busy} onClick={() => promote(u)}>ارتقا به مدیر</button>
                )}
              </div>
              {openId === u.id && (
                <div className="subbox">
                  {detail ? <KeyValues obj={detail} /> : <span className="muted">در حال بارگذاری...</span>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <Pager data={data} page={page} setPage={setPage} pageSize={pageSize} setPageSize={setPageSize} />
    </>
  );
}
