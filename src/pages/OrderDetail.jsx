import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, errorText } from '../api.js';
import { useCart } from '../cart.jsx';
import { formatPrice, formatDate, reservationNote } from '../format.js';
import { confirmDialog } from '../dialogs.jsx';
import ItemImage from '../components/ItemImage.jsx';
import { STATUS_LABELS } from './Orders.jsx';

const fa = (n) => Number(n).toLocaleString('fa-IR');

export default function OrderDetail() {
  const { id } = useParams();
  const { refresh: refreshCart } = useCart();
  const [o, setO] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () =>
    api(`/api/orders/${id}`)
      .then(setO)
      .catch((e) => setError(e.status === 404 ? 'سفارش پیدا نشد.' : errorText(e)));

  useEffect(() => {
    load();
  }, [id]);

  const cancel = async () => {
    if (!(await confirmDialog('این سفارش لغو شود؟ موجودی نگه‌داشته‌شده آزاد می‌شود.'))) return;
    setBusy(true);
    setError('');
    try {
      await api(`/api/orders/${id}/cancel`, { method: 'POST' });
      await load();
      refreshCart();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  if (error && !o) return <p className="error">{error}</p>;
  if (!o) return <p className="muted">در حال بارگذاری...</p>;

  const isPending = o.status === 'Pending';
  const canPay = o.canPay ?? (isPending && !!o.referenceId);
  const canCancel = o.canCancel ?? isPending;
  const postal = o.shippingPostalCode ?? o.postalCode;
  const addr = o.shippingAddress ?? o.address;

  return (
    <>
      <p>
        <Link to="/orders">← سفارش‌های من</Link>
      </p>
      <h1>سفارش شماره {fa(o.orderId ?? o.id ?? id)}</h1>
      <p>
        <span className={`status ${o.status}`}>{STATUS_LABELS[o.status] ?? o.status}</span>{' '}
        <span className="muted">{formatDate(o.orderDate ?? o.createdAt)}</span>
      </p>

      {o.trackingNumber && (
        <p>
          شماره مرسوله پست: <strong>{o.trackingNumber}</strong>
        </p>
      )}

      {isPending && (
        <p>
          <strong>{reservationNote(o.expiresAt)}</strong>
        </p>
      )}

      <ul className="plain">
        {(o.lines ?? []).map((l, i) => (
          <li key={l.itemId ?? i} className="cartline">
            <div className="thumb"><ItemImage src={l.imageUrl} /></div>
            <div className="grow">
              {l.itemId ? <Link to={`/product/${l.itemId}`}>{l.name}</Link> : l.name}
              <div className="muted">
                {formatPrice(l.unitPrice)} × {fa(l.quantity)}
              </div>
            </div>
            <div className="linetotal">{formatPrice(l.lineTotal)}</div>
          </li>
        ))}
      </ul>
      <div className="total">مجموع: {formatPrice(o.totalAmount)}</div>

      {(addr || postal) && (
        <>
          <h2>آدرس ارسال</h2>
          <p>
            {addr}
            {postal && (
              <>
                <br />
                <span className="muted">کد پستی: {postal}</span>
              </>
            )}
          </p>
        </>
      )}

      <h2>زمان‌ها</h2>
      <ul className="plain muted">
        {o.paidAt && <li>پرداخت: {formatDate(o.paidAt)}</li>}
        {o.deliveredAt && <li>تحویل به پست: {formatDate(o.deliveredAt)}</li>}
        {o.cancelledAt && (
          <li>
            لغو: {formatDate(o.cancelledAt)}
            {o.cancelReason && ` (${o.cancelReason})`}
          </li>
        )}
        {isPending && o.expiresAt && <li>مهلت پرداخت: {formatDate(o.expiresAt)}</li>}
      </ul>

      {error && <div className="error">{error}</div>}
      <div className="row">
        {canPay && (
          <Link className="btn" to={`/pay/${id}`}>
            پرداخت
          </Link>
        )}
        {canCancel && (
          <button disabled={busy} onClick={cancel}>
            لغو سفارش
          </button>
        )}
      </div>
    </>
  );
}
