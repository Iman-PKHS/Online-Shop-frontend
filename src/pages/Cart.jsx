import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../api.js';
import { formatPrice } from '../format.js';
import { useCart } from '../cart.jsx';
import { confirmDialog } from '../dialogs.jsx';
import ItemImage from '../components/ItemImage.jsx';

const fa = (n) => Number(n).toLocaleString('fa-IR');

export default function Cart() {
  const [cart, setCart] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { refresh } = useCart();

  useEffect(() => {
    api('/api/cart')
      .then(setCart)
      .catch((e) => setError(errorText(e)));
  }, []);

  // Run a cart change; every change endpoint returns the whole updated cart.
  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      const r = await fn();
      if (r) {
        setCart(r);
        refresh();
      }
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const setQty = (line, quantity) =>
    run(() => api(`/api/cart/items/${line.itemId}`, { method: 'PUT', body: { quantity } }));
  const remove = (line) => run(() => api(`/api/cart/items/${line.itemId}`, { method: 'DELETE' }));
  const clear = async () => {
    if (!(await confirmDialog('همه محصولات از سبد حذف شوند؟'))) return;
    run(async () => {
      await api('/api/cart', { method: 'DELETE' });
      return { lines: [], itemCount: 0, totalAmount: 0, hasUnavailableItems: false };
    });
  };

  if (!cart && !error) return <p className="muted">در حال بارگذاری...</p>;

  return (
    <>
      <h1>سبد خرید</h1>
      {error && <div className="error">{error}</div>}

      {cart && cart.lines.length === 0 && (
        <p className="muted">
          سبد خرید خالی است. <Link to="/">مشاهده محصولات</Link>
        </p>
      )}

      {cart && cart.lines.length > 0 && (
        <>
          <ul className="plain">
            {cart.lines.map((l) => (
              <li key={l.itemId} className="cartline" style={{ opacity: l.isAvailable ? 1 : 0.6 }}>
                <div className="thumb">
                  <ItemImage src={l.imageUrl} />
                </div>
                <div className="grow">
                  <Link to={`/product/${l.itemId}`}>{l.name}</Link>
                  <div>{formatPrice(l.unitPrice)}</div>
                  {l.priceChanged && (
                    <div className="badge">قیمت از {formatPrice(l.priceAtAdd)} تغییر کرده است</div>
                  )}
                  {l.message && <div className="badge">{l.message}</div>}
                </div>
                <div className="row">
                  <button
                    disabled={busy || l.quantity <= 1}
                    onClick={() => setQty(l, l.quantity - 1)}
                  >
                    −
                  </button>
                  <span>{fa(l.quantity)}</span>
                  <button
                    className="secondary"
                    disabled={busy || l.quantity >= 99}
                    onClick={() => setQty(l, l.quantity + 1)}
                  >
                    +
                  </button>
                </div>
                <div className="linetotal">{formatPrice(l.lineTotal)}</div>
                <button className="link" disabled={busy} onClick={() => remove(l)}>
                  حذف
                </button>
              </li>
            ))}
          </ul>

          {cart.hasUnavailableItems && (
            <div className="error">برخی محصولات ناموجود هستند و در مجموع حساب نمی‌شوند.</div>
          )}
          <div className="total">مجموع: {formatPrice(cart.totalAmount)}</div>
          <div className="row">
            <Link className="btn" to="/checkout">
              ادامه و پرداخت
            </Link>
            <button className="secondary" disabled={busy} onClick={clear}>
              خالی کردن سبد
            </button>
          </div>
        </>
      )}
    </>
  );
}
