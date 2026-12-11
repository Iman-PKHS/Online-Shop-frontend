import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorText } from '../api.js';
import { formatPrice } from '../format.js';
import NumberInput from '../components/NumberInput.jsx';

const fa = (n) => Number(n).toLocaleString('fa-IR');
const hasAddress = (m) => m?.hasAddress ?? !!(m?.address && m?.postalCode);

export default function Checkout() {
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [me, setMe] = useState(null);
  const [error, setError] = useState('');
  const [problems, setProblems] = useState([]);
  const [busy, setBusy] = useState(false);

  // The shipping address is entered here, in the order phase.
  const [editAddr, setEditAddr] = useState(false);
  const [postalCode, setPostalCode] = useState('');
  const [address, setAddress] = useState('');
  const [addrError, setAddrError] = useState('');
  const [addrBusy, setAddrBusy] = useState(false);

  const applyMe = (m) => {
    setMe(m);
    setPostalCode(m.postalCode || '');
    setAddress(m.address || '');
    setEditAddr(!hasAddress(m)); // no address yet: open the form straight away
  };

  useEffect(() => {
    Promise.all([api('/api/cart'), api('/api/me')])
      .then(([c, m]) => {
        setCart(c);
        applyMe(m);
      })
      .catch((e) => setError(errorText(e)));
  }, []);

  const saveAddress = async (e) => {
    e.preventDefault();
    setAddrBusy(true);
    setAddrError('');
    try {
      await api('/api/me/address', { method: 'PUT', body: { postalCode, address } });
      applyMe(await api('/api/me'));
    } catch (err) {
      setAddrError(errorText(err));
    } finally {
      setAddrBusy(false);
    }
  };

  const start = async () => {
    setBusy(true);
    setError('');
    setProblems([]);
    try {
      const r = await api('/api/checkout/initiate', { method: 'POST' });
      // Stock is now reserved for this order. Go to the (simulated) payment screen.
      navigate(`/pay/${r.orderId}`);
    } catch (e) {
      setError(errorText(e));
      if (e.status === 409 && Array.isArray(e.body.problems)) setProblems(e.body.problems);
    } finally {
      setBusy(false);
    }
  };

  if (!cart && !error) return <p className="muted">در حال بارگذاری...</p>;

  const lines = cart?.lines ?? [];
  const addressReady = hasAddress(me) && !editAddr;

  return (
    <>
      <h1>تایید سفارش</h1>

      {lines.length === 0 && cart && (
        <p className="muted">
          سبد خرید خالی است. <Link to="/">مشاهده محصولات</Link>
        </p>
      )}

      {lines.length > 0 && (
        <>
          <ul className="plain">
            {lines.map((l) => (
              <li key={l.itemId} className="row" style={{ justifyContent: 'space-between' }}>
                <span>
                  {l.name} × {fa(l.quantity)}
                  {!l.isAvailable && <span className="badge"> (ناموجود)</span>}
                </span>
                <span>{formatPrice(l.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <div className="total">مجموع: {formatPrice(cart.totalAmount)}</div>

          <h2>آدرس ارسال</h2>
          {me && editAddr && (
            <form className="form" onSubmit={saveAddress}>
              {!hasAddress(me) && <p className="muted">برای ثبت سفارش، آدرس و کد پستی خود را وارد کنید.</p>}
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
              {addrError && <div className="error">{addrError}</div>}
              <div className="row">
                <button disabled={addrBusy}>{addrBusy ? '...' : 'ذخیره آدرس'}</button>
                {hasAddress(me) && (
                  <button type="button" onClick={() => applyMe(me)}>
                    انصراف
                  </button>
                )}
              </div>
            </form>
          )}
          {me && !editAddr && (
            <p>
              {me.address}
              <br />
              <span className="muted">کد پستی: {me.postalCode}</span>{' '}
              <button className="link" onClick={() => setEditAddr(true)}>
                ویرایش
              </button>
            </p>
          )}

          {error && <div className="error">{error}</div>}
          {problems.length > 0 && (
            <ul className="plain">
              {problems.map((p) => (
                <li key={p.itemId} className="error">
                  {p.name}: {p.message}
                  {p.removedFromCart && ' (از سبد حذف شد)'}
                </li>
              ))}
              <li>
                <Link to="/cart">بازگشت به سبد خرید</Link>
              </li>
            </ul>
          )}

          <p className="muted">با ادامه، موجودی این محصولات برای ۷۲ ساعت برای شما نگه داشته می‌شود.</p>
          <div className="row">
            <button disabled={busy || !addressReady} onClick={start}>
              {busy ? '...' : 'ثبت سفارش و پرداخت'}
            </button>
            <Link to="/cart">بازگشت</Link>
          </div>
        </>
      )}
    </>
  );
}
