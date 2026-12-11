import { useEffect, useState } from 'react';
import { api, errorText } from '../../api.js';
import { withConfirm } from '../../adminUtils.js';
import NumberInput from '../../components/NumberInput.jsx';
import ItemImage from '../../components/ItemImage.jsx';

// Live preview under the picture address box, so the admin can see at once whether the link works.
function ImagePreview({ src }) {
  if (!src.trim()) return null;
  return (
    <div className="imgpreview">
      <ItemImage src={src.trim()} fallback={<span className="error">این آدرس تصویر بارگذاری نشد. آدرس باید مستقیماً به خود عکس برسد.</span>} />
    </div>
  );
}

const fa = (n) => Number(n).toLocaleString('fa-IR');

function CategoryBoxes({ categories, value, onChange }) {
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  if (categories.length === 0) return <p className="muted">دسته‌ای وجود ندارد.</p>;
  return (
    <div className="chks">
      {categories.map((c) => (
        <label key={c.id} className="checkline">
          <input type="checkbox" checked={value.includes(c.id)} onChange={() => toggle(c.id)} />
          {c.name}
        </label>
      ))}
    </div>
  );
}

// itemId === null means "create a new item".
export default function ItemEditor({ itemId, categories, onClose }) {
  const isNew = itemId === null;
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', imageUrl: '', price: '', stockQuantity: '' });
  const [catIds, setCatIds] = useState([]);
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const load = async () => {
    const d = await api(`/api/admin/items/${itemId}`);
    setDetail(d);
    setForm((f) => ({ ...f, name: d.name ?? '', description: d.description ?? '', imageUrl: d.imageUrl ?? '' }));
    setCatIds(d.categoryIds ?? d.categories?.map((c) => c.id) ?? []);
    setPrice(String(d.price ?? ''));
    setStock(String(d.stockQuantity ?? ''));
  };

  useEffect(() => {
    if (!isNew) load().catch((e) => setError(errorText(e)));
  }, [itemId]);

  const run = async (fn, okText) => {
    setBusy(true);
    setError('');
    setInfo('');
    try {
      const r = await fn();
      if (r !== null && okText) setInfo(okText);
      return r;
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const create = async (e) => {
    e.preventDefault();
    const r = await run(
      () =>
        api('/api/admin/items', {
          method: 'POST',
          body: {
            name: form.name,
            description: form.description,
            imageUrl: form.imageUrl,
            price: Number(form.price),
            stockQuantity: Number(form.stockQuantity),
            categoryIds: catIds,
            isActive: true,
          },
        }),
      ''
    );
    if (r) onClose(true);
  };

  // The general PUT ignores price/stock/isActive, but the API still requires them in the body.
  const saveBasics = (e) => {
    e.preventDefault();
    run(async () => {
      await api(`/api/admin/items/${itemId}`, {
        method: 'PUT',
        body: {
          name: form.name,
          description: form.description,
          imageUrl: form.imageUrl,
          price: detail.price,
          stockQuantity: detail.stockQuantity,
          categoryIds: detail.categoryIds ?? detail.categories?.map((c) => c.id) ?? [],
          isActive: detail.isActive,
        },
      });
      await load();
    }, 'مشخصات ذخیره شد.');
  };

  const savePrice = () =>
    run(async () => {
      const r = await withConfirm((confirm) =>
        api(`/api/admin/items/${itemId}/price`, { method: 'PUT', body: { price: Number(price), confirm } })
      );
      if (r !== null) await load();
      return r;
    }, 'قیمت تغییر کرد.');

  const saveStock = () =>
    run(async () => {
      const r = await withConfirm((confirm) =>
        api(`/api/admin/items/${itemId}/stock`, { method: 'PUT', body: { quantity: Number(stock), confirm } })
      );
      if (r !== null) await load();
      return r;
    }, 'موجودی تغییر کرد.');

  const saveCategories = () =>
    run(async () => {
      await api(`/api/admin/items/${itemId}/categories`, { method: 'PUT', body: { categoryIds: catIds } });
      await load();
    }, 'دسته‌ها ذخیره شد.');

  const messages = (
    <>
      {error && <div className="error">{error}</div>}
      {info && <div className="success">{info}</div>}
    </>
  );

  if (isNew) {
    return (
      <>
        <p><button className="link" onClick={() => onClose(false)}>← بازگشت به فهرست</button></p>
        <h1>محصول جدید</h1>
        <form className="form" onSubmit={create}>
          <label>نام<input value={form.name} onChange={set('name')} required /></label>
          <label>توضیحات<textarea value={form.description} onChange={set('description')} rows={4} required /></label>
          <label>آدرس تصویر (http یا https)<input className="latin" value={form.imageUrl} onChange={set('imageUrl')} placeholder="https://..." required /></label>
          <ImagePreview src={form.imageUrl} />
          <label>قیمت (ریال)<NumberInput value={form.price} onChange={(v) => setForm({ ...form, price: v })} required /></label>
          <label>موجودی<NumberInput value={form.stockQuantity} onChange={(v) => setForm({ ...form, stockQuantity: v })} required /></label>
          <div>
            <div className="hint">دسته‌ها</div>
            <CategoryBoxes categories={categories} value={catIds} onChange={setCatIds} />
          </div>
          {messages}
          <button disabled={busy}>ساخت محصول</button>
        </form>
      </>
    );
  }

  if (!detail) return error ? <p className="error">{error}</p> : <p className="muted">در حال بارگذاری...</p>;

  return (
    <>
      <p><button className="link" onClick={() => onClose(true)}>← بازگشت به فهرست</button></p>
      <h1>ویرایش: {detail.name}</h1>
      {detail.isActive === false && (
        <p className="badge">این محصول مخفی است. برای ویرایش مشخصات ابتدا آن را بازگردانی کنید.</p>
      )}
      {messages}

      <h2>مشخصات</h2>
      <form className="form" onSubmit={saveBasics}>
        <label>نام<input value={form.name} onChange={set('name')} required /></label>
        <label>توضیحات<textarea value={form.description} onChange={set('description')} rows={4} required /></label>
        <label>آدرس تصویر<input className="latin" value={form.imageUrl} onChange={set('imageUrl')} required /></label>
        <ImagePreview src={form.imageUrl} />
        <button disabled={busy || detail.isActive === false}>ذخیره مشخصات</button>
      </form>

      <h2>قیمت</h2>
      <div className="row">
        <NumberInput style={{ maxWidth: 220 }} value={price} onChange={setPrice} />
        <span className="muted">ریال</span>
        <button disabled={busy || price === '' || Number(price) === detail.price} onClick={savePrice}>ثبت قیمت</button>
      </div>

      <h2>موجودی</h2>
      <p className="muted">
        رزروشده: {fa(detail.reservedQuantity ?? 0)} · قابل فروش: {fa(detail.availableQuantity ?? 0)}
      </p>
      <div className="row">
        <NumberInput style={{ maxWidth: 220 }} value={stock} onChange={setStock} />
        <button disabled={busy || stock === '' || Number(stock) === detail.stockQuantity} onClick={saveStock}>ثبت موجودی</button>
      </div>

      <h2>دسته‌ها</h2>
      <CategoryBoxes categories={categories} value={catIds} onChange={setCatIds} />
      <p><button disabled={busy} onClick={saveCategories}>ذخیره دسته‌ها</button></p>
    </>
  );
}
