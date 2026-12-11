import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, errorText } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useCart } from '../cart.jsx';
import { formatPrice } from '../format.js';
import { confirmDialog } from '../dialogs.jsx';
import NumberInput from '../components/NumberInput.jsx';
import Reviews from '../components/Reviews.jsx';
import ItemImage from '../components/ItemImage.jsx';

const fa = (n) => Number(n).toLocaleString('fa-IR', { maximumFractionDigits: 1 });

export default function Product() {
  const { id } = useParams();
  const { user } = useAuth();
  const { refresh: refreshCart } = useCart();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'Admin';

  const [item, setItem] = useState(null);
  const [error, setError] = useState('');
  const [qty, setQty] = useState('1');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [cartError, setCartError] = useState('');
  const [wishMsg, setWishMsg] = useState('');

  const loadItem = () =>
    api(`/api/customers/items/${id}`, { auth: false })
      .then(setItem)
      .catch((e) => setError(e.status === 404 ? 'این محصول پیدا نشد.' : errorText(e)));

  useEffect(() => {
    setItem(null);
    setError('');
    loadItem();
  }, [id]);

  const quantity = Math.min(99, Math.max(1, Number(qty) || 1));

  const addToCart = async (increase = false) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setBusy(true);
    setMsg('');
    setCartError('');
    try {
      await api('/api/cart/items', {
        method: 'POST',
        body: { itemId: item.id, quantity, increaseIfExists: increase },
      });
      setMsg('به سبد خرید اضافه شد.');
      refreshCart();
    } catch (e) {
      if (e.status === 409 && e.body.cartItemId !== undefined && !increase) {
        // Already in the cart: ask whether to add to the existing quantity.
        const ok = await confirmDialog(
          `این محصول با تعداد ${e.body.currentQuantity.toLocaleString('fa-IR')} در سبد شما وجود دارد. به تعداد آن اضافه شود؟`
        );
        if (ok) await addToCart(true);
      } else {
        setCartError(errorText(e));
      }
    } finally {
      setBusy(false);
    }
  };

  const addToWishlist = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setWishMsg('');
    try {
      await api('/api/wishlist/items', { method: 'POST', body: { itemId: item.id } });
      setWishMsg('به علاقه‌مندی‌ها اضافه شد.');
    } catch (e) {
      setWishMsg(errorText(e));
    }
  };

  if (error) return <p className="error">{error}</p>;
  if (!item) return <p className="muted">در حال بارگذاری...</p>;

  return (
    <>
      <p>
        <Link to="/">← بازگشت به محصولات</Link>
      </p>

      <div className="detail">
        <div className="img big">
          <ItemImage src={item.imageUrl} alt={item.name} fallback={<span>بدون تصویر</span>} />
        </div>
        <div className="info">
          <h1>{item.name}</h1>
          <div className="price">{formatPrice(item.price)}</div>
          {item.categories?.length > 0 && (
            <div className="muted">{item.categories.map((c) => c.name).join('، ')}</div>
          )}
          {item.averageRating != null && (
            <div className="muted">
              ★ {fa(item.averageRating)} ({fa(item.ratingCount ?? 0)} امتیاز)
            </div>
          )}
          {!item.inStock && <div className="badge">ناموجود</div>}
          {item.inStock && item.stockLeft != null && (
            <div className="badge">فقط {fa(item.stockLeft)} عدد باقی مانده</div>
          )}
          <p style={{ whiteSpace: 'pre-wrap' }}>{item.description}</p>

          {/* Administrators only look at the shop: no buying and no wishlist. */}
          {!isAdmin && (
            <div className="row">
              {item.inStock && (
                <>
                  <NumberInput
                    style={{ width: 80 }}
                    maxLength={2}
                    value={qty}
                    onChange={setQty}
                    onBlur={() => setQty(String(quantity))}
                  />
                  <button disabled={busy} onClick={() => addToCart(false)}>
                    {busy ? '...' : 'افزودن به سبد'}
                  </button>
                </>
              )}
              <button onClick={addToWishlist}>♡ علاقه‌مندی</button>
            </div>
          )}
          {msg && (
            <div className="success">
              {msg} <Link to="/cart">مشاهده سبد</Link>
            </div>
          )}
          {cartError && <div className="error">{cartError}</div>}
          {wishMsg && (
            <div className="muted">
              {wishMsg} <Link to="/wishlist">مشاهده لیست</Link>
            </div>
          )}
        </div>
      </div>

      <Reviews itemId={id} onChange={loadItem} />
    </>
  );
}
