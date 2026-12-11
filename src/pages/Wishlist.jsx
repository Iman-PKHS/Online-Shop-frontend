import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../api.js';
import { formatPrice, formatDate } from '../format.js';
import { useCart } from '../cart.jsx';
import { confirmDialog } from '../dialogs.jsx';
import ItemImage from '../components/ItemImage.jsx';
import Pager from '../components/Pager.jsx';

const fa = (n) => Number(n).toLocaleString('fa-IR');

export default function Wishlist() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState('');
  const { refresh } = useCart();

  const load = () =>
    api('/api/wishlist', { params: { page, pageSize } })
      .then((r) => {
        // If the last item of a later page was removed, step back one page.
        if (r.items.length === 0 && page > 1) setPage(page - 1);
        else setData(r);
      })
      .catch((e) => setError(errorText(e)));

  useEffect(() => {
    load();
  }, [page, pageSize]);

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
    } finally {
      setBusy(false);
    }
  };

  // Adds one piece to the cart. The item stays in the wishlist (the backend's "move-to-cart" route would remove it).
  const addToCart = async (l, increase = false) => {
    setBusy(true);
    setError('');
    setInfo('');
    try {
      await api('/api/cart/items', {
        method: 'POST',
        body: { itemId: l.itemId, quantity: 1, increaseIfExists: increase },
      });
      setInfo('به سبد خرید اضافه شد. این محصول در لیست علاقه‌مندی‌ها باقی می‌ماند.');
      refresh();
    } catch (e) {
      if (e.status === 409 && e.body.cartItemId !== undefined && !increase) {
        // Already in the cart: ask whether to add one more piece.
        const ok = await confirmDialog(
          `این محصول با تعداد ${e.body.currentQuantity.toLocaleString('fa-IR')} در سبد شما وجود دارد. یک عدد به آن اضافه شود؟`
        );
        if (ok) await addToCart(l, true);
      } else {
        setError(errorText(e));
      }
    } finally {
      setBusy(false);
    }
  };
  const remove = (l) => run(() => api(`/api/wishlist/items/${l.itemId}`, { method: 'DELETE' }));
  const setPurchased = (l, purchased) =>
    run(() => api(`/api/wishlist/items/${l.itemId}/purchased`, { method: 'PUT', body: { purchased } }));
  const clear = async () => {
    if (!(await confirmDialog('همه محصولات از لیست علاقه‌مندی حذف شوند؟'))) return;
    run(() => api('/api/wishlist', { method: 'DELETE' }));
  };

  if (!data && !error) return <p className="muted">در حال بارگذاری...</p>;

  return (
    <>
      <h1>علاقه‌مندی‌ها</h1>
      {error && <div className="error">{error}</div>}
      {info && (
        <div className="success">
          {info} <Link to="/cart">مشاهده سبد</Link>
        </div>
      )}

      {data && data.items.length === 0 && (
        <p className="muted">
          لیست خالی است. <Link to="/">مشاهده محصولات</Link>
        </p>
      )}

      {data && data.items.length > 0 && (
        <>
          <ul className="plain">
            {data.items.map((l) => (
              <li key={l.itemId} className="cartline">
                <div className="thumb"><ItemImage src={l.imageUrl} /></div>
                <div className="grow">
                  <Link to={`/product/${l.itemId}`}>{l.name}</Link>
                  <div>{formatPrice(l.price)}</div>
                  {!l.isAvailable && <div className="badge">{l.message || 'ناموجود'}</div>}
                  {l.isAvailable && l.stockLeft != null && (
                    <div className="badge">فقط {fa(l.stockLeft)} عدد باقی مانده</div>
                  )}
                  <div className="muted">افزوده‌شده: {formatDate(l.addedAt)}</div>
                  <label className="checkline">
                    <input
                      type="checkbox"
                      checked={!!l.purchased}
                      disabled={busy}
                      onChange={() => setPurchased(l, !l.purchased)}
                    />
                    خریداری شده
                    {l.purchased && l.purchasedAt && (
                      <span className="muted"> ({formatDate(l.purchasedAt)})</span>
                    )}
                  </label>
                  {l.purchasedManually && (
                    <button className="link" disabled={busy} onClick={() => setPurchased(l, null)}>
                      بازگشت به تشخیص خودکار
                    </button>
                  )}
                </div>
                <div className="row">
                  <button disabled={busy || !l.isAvailable} onClick={() => addToCart(l)}>
                    افزودن به سبد
                  </button>
                  <button disabled={busy} onClick={() => remove(l)}>
                    حذف
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <p>
            <button disabled={busy} onClick={clear}>
              خالی کردن لیست
            </button>
          </p>
        </>
      )}

      <Pager data={data} page={page} setPage={setPage} pageSize={pageSize} setPageSize={setPageSize} />
    </>
  );
}
