import { useEffect, useState } from 'react';
import { api, errorText } from '../../api.js';
import { formatPrice, formatDate } from '../../format.js';
import { confirmDialog } from '../../dialogs.jsx';
import KeyValues from '../../components/KeyValues.jsx';
import NumberInput from '../../components/NumberInput.jsx';
import JalaliDateInput from '../../components/JalaliDateInput.jsx';
import TrackingBox from '../../components/TrackingBox.jsx';
import Pager from '../../components/Pager.jsx';
import { STATUS_LABELS } from '../Orders.jsx';

const fa = (n) => Number(n).toLocaleString('fa-IR');

// A day picked by the admin is a Tehran day (UTC+3:30, no daylight saving).
// The API wants UTC, so convert the start and end of that Tehran day.
const dayStartUtc = (d) => (d ? new Date(`${d}T00:00:00+03:30`).toISOString() : '');
const dayEndUtc = (d) => (d ? new Date(`${d}T23:59:59.999+03:30`).toISOString() : '');

export default function AdminOrders() {
  const [status, setStatus] = useState('');
  const [userId, setUserId] = useState('');
  const [fromDay, setFromDay] = useState('');
  const [toDay, setToDay] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () =>
    api('/api/admin/orders', {
      params: { status, userId, from: dayStartUtc(fromDay), to: dayEndUtc(toDay), page, pageSize },
    })
      .then((r) => {
        if (r.items.length === 0 && page > 1) setPage(page - 1);
        else setData(r);
      })
      .catch((e) => setError(errorText(e)));
  useEffect(() => {
    load();
  }, [status, userId, fromDay, toDay, page, pageSize]);

  const loadDetail = (id) =>
    api(`/api/admin/orders/${id}`)
      .then(setDetail)
      .catch((e) => setError(errorText(e)));

  const toggle = (id) => {
    if (openId === id) {
      setOpenId(null);
      setDetail(null);
    } else {
      setOpenId(id);
      setDetail(null);
      loadDetail(id);
    }
  };

  // Called after the tracking number was saved: reload the list and the open details.
  const refreshAll = async () => {
    await load();
    if (openId) await loadDetail(openId);
  };

  const cancelOrder = async (id) => {
    if (!(await confirmDialog(`سفارش شماره ${fa(id)} لغو شود؟`))) return;
    setBusy(true);
    setError('');
    try {
      await api(`/api/admin/orders/${id}/status`, { method: 'PUT', body: { status: 'Cancelled' } });
    } catch (e) {
      setError(errorText(e)); // e.g. 409: the order is no longer in the status the page showed
    } finally {
      await refreshAll();
      setBusy(false);
    }
  };

  const reset = (setter) => (v) => {
    setter(v);
    setPage(1);
  };

  const customerOf = (o) =>
    typeof o.customer === 'string' ? o.customer : o.customer?.username ?? o.username ?? o.customerName ?? '';

  return (
    <>
      <h1>سفارش‌ها</h1>

      <div className="filters">
        <select value={status} onChange={(e) => reset(setStatus)(e.target.value)}>
          <option value="">همه وضعیت‌ها</option>
          {Object.entries(STATUS_LABELS).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
        <NumberInput placeholder="شناسه کاربر" value={userId} onChange={reset(setUserId)} />
        <JalaliDateInput placeholder="از تاریخ" value={fromDay} onChange={reset(setFromDay)} />
        <JalaliDateInput placeholder="تا تاریخ" value={toDay} onChange={reset(setToDay)} />
      </div>

      {error && <div className="error">{error}</div>}
      {data && data.items.length === 0 && <p className="muted">سفارشی پیدا نشد.</p>}

      <ul className="plain">
        {data?.items.map((o) => {
          const id = o.orderId ?? o.id;
          return (
            <li key={id} className="ordercard">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <strong>سفارش شماره {fa(id)}</strong>
                <span className={`status ${o.status}`}>{STATUS_LABELS[o.status] ?? o.status}</span>
              </div>
              <div className="muted">
                {customerOf(o)} {o.userId != null && `(کاربر ${fa(o.userId)})`} · {formatDate(o.orderDate ?? o.createdAt)}
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <strong>{formatPrice(o.totalAmount)}</strong>
                <div className="row">
                  {o.status === 'Pending' && (
                    <button disabled={busy} onClick={() => cancelOrder(id)}>
                      لغو سفارش
                    </button>
                  )}
                  <button onClick={() => toggle(id)}>{openId === id ? 'بستن' : 'جزئیات'}</button>
                </div>
              </div>

              {/* Paid order: hand it to the post and enter the 20-digit tracking number. */}
              {o.status === 'Paid' && <TrackingBox mode="deliver" orderId={id} onDone={refreshAll} />}

              {openId === id && (
                <div className="subbox">
                  {detail ? (
                    <>
                      {detail.status === 'Delivered' && (
                        <div style={{ marginBottom: 8 }}>
                          <TrackingBox
                            key={detail.trackingNumber ?? 'none'}
                            mode="edit"
                            orderId={id}
                            current={detail.trackingNumber ?? ''}
                            onDone={refreshAll}
                          />
                        </div>
                      )}
                      <KeyValues obj={detail} />
                    </>
                  ) : (
                    <span className="muted">در حال بارگذاری...</span>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <Pager data={data} page={page} setPage={setPage} pageSize={pageSize} setPageSize={setPageSize} />
    </>
  );
}
