import { useEffect, useState } from 'react';
import { api, errorText } from '../../api.js';
import { confirmDialog } from '../../dialogs.jsx';
import Pager from '../../components/Pager.jsx';

export default function AdminCategories() {
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [isActive, setIsActive] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const [newName, setNewName] = useState('');
  const [inactiveId, setInactiveId] = useState(null); // an existing hidden category with the same name
  const [editing, setEditing] = useState(null); // { id, name }

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = () =>
    api('/api/admin/categories', { params: { search: debounced, isActive, page, pageSize } })
      .then((r) => {
        if (r.items.length === 0 && page > 1) setPage(page - 1);
        else setData(r);
      })
      .catch((e) => setError(errorText(e)));
  useEffect(() => {
    load();
  }, [debounced, isActive, page, pageSize]);

  const run = async (fn, okText = '') => {
    setBusy(true);
    setError('');
    setInfo('');
    try {
      await fn();
      if (okText) setInfo(okText);
      await load();
    } catch (e) {
      setError(errorText(e));
      if (e.body?.inactiveCategoryId) setInactiveId(e.body.inactiveCategoryId);
    } finally {
      setBusy(false);
    }
  };

  const create = (e) => {
    e.preventDefault();
    setInactiveId(null);
    run(async () => {
      await api('/api/admin/categories', { method: 'POST', body: { name: newName } });
      setNewName('');
    }, 'دسته ساخته شد.');
  };
  const restore = (id) =>
    run(async () => {
      await api(`/api/admin/categories/${id}/restore`, { method: 'PUT' });
      setInactiveId(null);
    }, 'دسته بازگردانی شد.');
  const hide = async (c) => {
    if (!(await confirmDialog(`دسته «${c.name}» مخفی شود؟`))) return;
    run(() => api(`/api/admin/categories/${c.id}`, { method: 'DELETE' }), 'دسته مخفی شد.');
  };
  const saveName = () =>
    run(async () => {
      await api(`/api/admin/categories/${editing.id}`, { method: 'PUT', body: { name: editing.name } });
      setEditing(null);
    }, 'نام دسته تغییر کرد.');

  return (
    <>
      <h1>دسته‌ها</h1>

      <form className="row" onSubmit={create} style={{ marginBottom: 16 }}>
        <input style={{ maxWidth: 260 }} placeholder="نام دسته جدید" value={newName} onChange={(e) => setNewName(e.target.value)} required />
        <button disabled={busy || !newName.trim()}>افزودن</button>
      </form>

      {error && <div className="error">{error}</div>}
      {inactiveId && (
        <p>
          <button className="secondary" disabled={busy} onClick={() => restore(inactiveId)}>
            بازگردانی دسته مخفی با همین نام
          </button>
        </p>
      )}
      {info && <div className="success">{info}</div>}

      <div className="filters">
        <input placeholder="جستجو..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select value={isActive} onChange={(e) => { setIsActive(e.target.value); setPage(1); }}>
          <option value="">همه</option>
          <option value="true">فعال</option>
          <option value="false">مخفی</option>
        </select>
      </div>

      {data && data.items.length === 0 && <p className="muted">دسته‌ای پیدا نشد.</p>}
      <ul className="plain">
        {data?.items.map((c) => (
          <li key={c.id} className="cartline">
            <div className="grow">
              {editing?.id === c.id ? (
                <div className="row">
                  <input style={{ maxWidth: 240 }} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
                  <button disabled={busy || !editing.name.trim()} onClick={saveName}>ذخیره</button>
                  <button className="secondary" onClick={() => setEditing(null)}>انصراف</button>
                </div>
              ) : (
                <>
                  <strong>{c.name}</strong>
                  {c.isActive === false && <span className="badge"> (مخفی)</span>}
                </>
              )}
            </div>
            {editing?.id !== c.id && (
              <div className="row">
                {c.isActive !== false && (
                  <button className="secondary" disabled={busy} onClick={() => setEditing({ id: c.id, name: c.name })}>
                    تغییر نام
                  </button>
                )}
                {c.isActive === false ? (
                  <button className="secondary" disabled={busy} onClick={() => restore(c.id)}>بازگردانی</button>
                ) : (
                  <button className="secondary" disabled={busy} onClick={() => hide(c)}>مخفی کردن</button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      <Pager data={data} page={page} setPage={setPage} pageSize={pageSize} setPageSize={setPageSize} />
    </>
  );
}
