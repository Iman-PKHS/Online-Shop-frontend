import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../../api.js';
import { formatPrice, formatDate } from '../../format.js';
import { asList } from '../../adminUtils.js';
import Pager from '../../components/Pager.jsx';
import TrackingBox from '../../components/TrackingBox.jsx';

const fa = (n) => Number(n).toLocaleString('fa-IR');
const stockOf = (it) => it.stockQuantity ?? it.stock ?? it.quantity;

function StockGroup({ title, items }) {
  const list = asList(items);
  return (
    <div className="reviewbox">
      <strong>
        {title} ({fa(list.length)})
      </strong>
      {list.length === 0 ? (
        <div className="muted">موردی نیست.</div>
      ) : (
        <ul className="plain" style={{ marginTop: 8, gap: 4 }}>
          {list.map((it, i) => (
            <li key={it.id ?? it.itemId ?? i} className="row" style={{ justifyContent: 'space-between' }}>
              <span>{it.name ?? it.itemName}</span>
              {stockOf(it) != null && <span className="muted">موجودی: {fa(stockOf(it))}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Dashboard() {
  const [low, setLow] = useState(null);
  const [lowError, setLowError] = useState('');
  const [paid, setPaid] = useState(null);
  const [paidError, setPaidError] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    api('/api/admin/reports/low-stock')
      .then(setLow)
      .catch((e) => setLowError(errorText(e)));
  }, []);

  const loadPaid = () =>
    api('/api/admin/reports/paid-orders', { params: { page, pageSize } })
      .then(setPaid)
      .catch((e) => setPaidError(errorText(e)));
  useEffect(() => {
    loadPaid();
  }, [page, pageSize]);

  const orders = asList(paid);

  return (
    <>
      <h1>داشبورد</h1>

      <h2>موجودی کم</h2>
      {lowError && <div className="error">{lowError}</div>}
      {low && (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
          <StockGroup title="تمام‌شده" items={low.outOfStock} />
          <StockGroup title="بحرانی (۱ تا ۱۰)" items={low.critical} />
          <StockGroup title="کم (۱۱ تا ۲۰)" items={low.low} />
        </div>
      )}
      <p>
        <Link to="/admin/items">مدیریت محصولات و موجودی</Link>
      </p>

      <h2>سفارش‌های پرداخت‌شده، در انتظار تحویل به پست</h2>
      {paidError && <div className="error">{paidError}</div>}
      {paid && orders.length === 0 && <p className="muted">سفارشی در انتظار تحویل به پست نیست.</p>}
      <ul className="plain">
        {orders.map((o, i) => {
          const id = o.orderId ?? o.id;
          const customer =
            typeof o.customer === 'string'
              ? o.customer
              : o.customer?.username ?? o.username ?? o.customerName ?? '';
          const postal = o.shippingPostalCode ?? o.postalCode;
          const addr = o.shippingAddress ?? o.address;
          return (
            <li key={id ?? i} className="ordercard">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <strong>سفارش شماره {fa(id)}</strong>
                <span className="muted">
                  {customer} · {formatDate(o.paidAt)}
                </span>
              </div>
              {o.lines?.length > 0 && (
                <div className="muted">{o.lines.map((l) => `${l.name} × ${fa(l.quantity)}`).join('، ')}</div>
              )}
              <div>
                {addr}
                {postal && <span className="muted"> · کد پستی: {postal}</span>}
                {o.addressChanged && <span className="badge"> (آدرس بعد از پرداخت تغییر کرده است)</span>}
              </div>
              <strong>{formatPrice(o.totalAmount ?? o.total)}</strong>
              <TrackingBox mode="deliver" orderId={id} onDone={loadPaid} />
            </li>
          );
        })}
      </ul>
      {paid && paid.totalPages !== undefined && (
        <Pager data={paid} page={page} setPage={setPage} pageSize={pageSize} setPageSize={setPageSize} />
      )}
    </>
  );
}
