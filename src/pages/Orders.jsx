import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../api.js';
import { formatPrice, formatDate } from '../format.js';
import Pager from '../components/Pager.jsx';

// The four order statuses. "Delivered" means the admin handed the package to the post.
export const STATUS_LABELS = {
  Pending: 'در انتظار پرداخت',
  Paid: 'پرداخت‌شده',
  Delivered: 'تحویل پست شد',
  Cancelled: 'لغوشده',
};

const fa = (n) => Number(n).toLocaleString('fa-IR');

export default function Orders() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api('/api/orders/my', { params: { status, page, pageSize } })
      .then((r) => !cancelled && setData(r))
      .catch((e) => !cancelled && setError(errorText(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [status, page, pageSize]);

  return (
    <>
      <h1>سفارش‌های من</h1>

      <div className="filters">
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">همه وضعیت‌ها</option>
          {Object.entries(STATUS_LABELS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="error">{error}</div>}
      {loading && !data && <p className="muted">در حال بارگذاری...</p>}
      {data && data.items.length === 0 && <p className="muted">سفارشی وجود ندارد.</p>}

      {data && (
        <ul className="plain" style={{ opacity: loading ? 0.5 : 1 }}>
          {data.items.map((o) => (
            <li key={o.orderId} className="ordercard">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <strong>سفارش شماره {fa(o.orderId)}</strong>
                <span className={`status ${o.status}`}>{STATUS_LABELS[o.status] ?? o.status}</span>
              </div>
              <div className="muted">{formatDate(o.orderDate)}</div>
              {o.preview?.length > 0 && (
                <div className="muted">
                  {o.preview.map((l) => `${l.name}${l.quantity ? ` × ${fa(l.quantity)}` : ''}`).join('، ')}
                  {o.itemCount > o.preview.length && ' ...'}
                </div>
              )}
              {o.status === 'Cancelled' && o.cancelReason && <div className="muted">{o.cancelReason}</div>}
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <strong>{formatPrice(o.totalAmount)}</strong>
                {/* In a right-to-left page the last item sits at the bottom left of the box. */}
                <div className="actions">
                  {o.canPay && (
                    <Link className="btn" to={`/pay/${o.orderId}`}>
                      پرداخت
                    </Link>
                  )}
                  <Link className="btn" to={`/orders/${o.orderId}`}>
                    جزئیات
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Pager data={data} page={page} setPage={setPage} pageSize={pageSize} setPageSize={setPageSize} />
    </>
  );
}
