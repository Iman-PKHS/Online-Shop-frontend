import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, errorText } from '../api.js';
import { useCart } from '../cart.jsx';
import { formatPrice, reservationNote, SURE } from '../format.js';
import { confirmDialog } from '../dialogs.jsx';

// Simulated payment gateway: the backend has no real gateway page,
// so these two buttons call the payment callback just like a real gateway would.
export default function Pay() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { refresh: refreshCart } = useCart();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [sent, setSent] = useState(''); // which button was pressed: 'success' or 'failed'
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api(`/api/orders/${orderId}`)
      .then(setOrder)
      .catch((e) => setError(errorText(e)));
  }, [orderId]);

  const send = async (status) => {
    if (!(await confirmDialog(SURE))) return;
    setSent(status);
    setBusy(true);
    setError('');
    try {
      const r = await api('/api/payments/callback', {
        method: 'POST',
        body: { referenceId: order.referenceId, status },
        auth: false,
      });
      setResult(r);
      refreshCart();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const payLater = async () => {
    if (await confirmDialog(SURE)) navigate(`/orders/${orderId}`);
  };

  if (error && !order) return <p className="error">{error}</p>;
  if (!order) return <p className="muted">در حال بارگذاری...</p>;

  if (result) {
    const ok = result.orderStatus === 'Paid';
    return (
      <>
        <h1>{ok ? 'پرداخت موفق' : 'نتیجه پرداخت'}</h1>
        <p className={ok ? 'success' : 'error'}>{result.message}</p>
        {sent === 'failed' && (
          <p className="notice">
            در صورت برداشت از حساب شما، تا ۷۲ ساعت آینده، مبلغ به حساب شما بازگردانده می‌شود.
          </p>
        )}
        <div className="row">
          <Link to={`/orders/${order.orderId ?? order.id ?? orderId}`}>مشاهده سفارش</Link>
          <Link to="/orders">همه سفارش‌ها</Link>
          <Link to="/">ادامه خرید</Link>
        </div>
      </>
    );
  }

  const canPay = order.status === 'Pending' && order.referenceId;
  if (!canPay) {
    return (
      <>
        <h1>پرداخت</h1>
        <p className="muted">این سفارش در انتظار پرداخت نیست.</p>
        <Link to={`/orders/${orderId}`}>مشاهده سفارش</Link>
      </>
    );
  }

  return (
    <>
      <h1>پرداخت</h1>
      <div className="gateway">
        <div className="muted">درگاه پرداخت آزمایشی</div>
        <div className="total">{formatPrice(order.totalAmount)}</div>
        {error && <div className="error">{error}</div>}
        <div className="row">
          <button disabled={busy} onClick={() => send('success')}>
            پرداخت موفق
          </button>
          <button disabled={busy} onClick={() => send('failed')}>
            پرداخت ناموفق
          </button>
        </div>
      </div>
      <div className="row" style={{ marginTop: 16 }}>
        <button disabled={busy} onClick={payLater}>
          بعداً پرداخت می‌کنم
        </button>
        <strong>{reservationNote(order.expiresAt)}</strong>
      </div>
    </>
  );
}
