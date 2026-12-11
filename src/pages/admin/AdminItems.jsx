import { useEffect, useState } from 'react';
import { api, errorText } from '../../api.js';
import { formatPrice } from '../../format.js';
import { confirmDialog } from '../../dialogs.jsx';
import Pager from '../../components/Pager.jsx';
import ItemEditor from './ItemEditor.jsx';
import ItemImage from '../../components/ItemImage.jsx';

const fa = (n) => Number(n).toLocaleString('fa-IR');

export default function AdminItems() {
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [isActive, setIsActive] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(undefined); // undefined = list, null = new item, number = edit that id
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    api('/api/admin/categories', { params: { isActive: 'true', page: 1, pageSize: 50 } })
      .then((r) => setCategories([...(r.items || [])].sort((a, b) => a.name.localeCompare(b.name, 'fa'))))
      .catch(() => {});
  }, []);

  const load = () =>
    api('/api/admin/items', { params: { search: debounced, isActive, categoryId, page, pageSize } })
      .then((r) => {
        if (r.items.length === 0 && page > 1) setPage(page - 1);
        else setData(r);
      })
      .catch((e) => setError(errorText(e)));
  useEffect(() => {
    if (editing === undefined) load();
  }, [debounced, isActive, categoryId, page, pageSize, editing]);

  const toggle = async (it) => {
    if (it.isActive && !(await confirmDialog(`«${it.name}» مخفی شود؟`))) return;
    setBusy(true);
    setError('');
    try {
      if (it.isActive) await api(`/api/admin/items/${it.id}`, { method: 'DELETE' });
      else await api(`/api/admin/items/${it.id}/restore`, { method: 'PUT' });
      await load();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  if (editing !== undefined) {
    return <ItemEditor itemId={editing} categories={categories} onClose={() => setEditing(undefined)} />;
  }

  const reset = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  return (
    <>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h1>محصولات</h1>
        <button onClick={() => setEditing(null)}>+ محصول جدید</button>
      </div>

      <div className="filters">
        <input className="wide" placeholder="جستجو..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select value={isActive} onChange={reset(setIsActive)}>
          <option value="">همه (فعال و مخفی)</option>
          <option value="true">فقط فعال</option>
          <option value="false">فقط مخفی</option>
        </select>
        <select value={categoryId} onChange={reset(setCategoryId)}>
          <option value="">همه دسته‌ها</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {error && <div className="error">{error}</div>}
      {data && data.items.length === 0 && <p className="muted">محصولی پیدا نشد.</p>}

      <ul className="plain">
        {data?.items.map((it) => (
          <li key={it.id} className="cartline" style={{ opacity: it.isActive === false ? 0.6 : 1 }}>
            <div className="thumb"><ItemImage src={it.imageUrl} /></div>
            <div className="grow">
              <strong>{it.name}</strong>
              {it.isActive === false && <span className="badge"> (مخفی)</span>}
              <div>{formatPrice(it.price)}</div>
              <div className="muted">
                موجودی: {fa(it.stockQuantity ?? 0)} · رزرو: {fa(it.reservedQuantity ?? 0)} · قابل فروش: {fa(it.availableQuantity ?? 0)}
              </div>
            </div>
            <div className="row">
              <button className="secondary" onClick={() => setEditing(it.id)}>ویرایش</button>
              <button className="secondary" disabled={busy} onClick={() => toggle(it)}>
                {it.isActive === false ? 'بازگردانی' : 'مخفی کردن'}
              </button>
            </div>
          </li>
        ))}
      </ul>
      <Pager data={data} page={page} setPage={setPage} pageSize={pageSize} setPageSize={setPageSize} />
    </>
  );
}
