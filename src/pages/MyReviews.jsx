import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../api.js';
import { formatDate } from '../format.js';
import { confirmDialog } from '../dialogs.jsx';
import Pager from '../components/Pager.jsx';

const fa = (n) => Number(n).toLocaleString('fa-IR');

function MyRatings() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = () =>
    api('/api/ratings/my', { params: { page, pageSize } })
      .then((r) => {
        if (r.items.length === 0 && page > 1) setPage(page - 1);
        else setData(r);
      })
      .catch((e) => setError(errorText(e)));
  useEffect(() => {
    load();
  }, [page, pageSize]);

  const remove = async (r) => {
    try {
      await api(`/api/items/${r.itemId}/ratings`, { method: 'DELETE' });
      await load();
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <>
      {error && <div className="error">{error}</div>}
      {data && data.items.length === 0 && <p className="muted">هنوز امتیازی ثبت نکرده‌اید.</p>}
      <ul className="plain">
        {data?.items.map((r) => (
          <li key={r.id ?? r.itemId} className="ordercard">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <Link to={`/product/${r.itemId}`}>{r.itemName ?? `محصول ${fa(r.itemId)}`}</Link>
              <span>★ {fa(r.stars)}</span>
            </div>
            <div className="muted">{formatDate(r.updatedAt ?? r.createdAt)}</div>
            <div>
              <button className="link" onClick={() => remove(r)}>
                حذف امتیاز
              </button>
            </div>
          </li>
        ))}
      </ul>
      <Pager data={data} page={page} setPage={setPage} pageSize={pageSize} setPageSize={setPageSize} />
    </>
  );
}

function MyComments() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () =>
    api('/api/comments/my', { params: { page, pageSize } })
      .then((r) => {
        if (r.items.length === 0 && page > 1) setPage(page - 1);
        else setData(r);
      })
      .catch((e) => setError(errorText(e)));
  useEffect(() => {
    load();
  }, [page, pageSize]);

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      await fn();
      await load();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const save = () =>
    run(async () => {
      await api(`/api/comments/${editing.id}`, { method: 'PUT', body: { text: editing.text } });
      setEditing(null);
    });
  const remove = async (c) => {
    if (!(await confirmDialog('این نظر حذف شود؟'))) return;
    run(() => api(`/api/comments/${c.id}`, { method: 'DELETE' }));
  };

  return (
    <>
      {error && <div className="error">{error}</div>}
      {data && data.items.length === 0 && <p className="muted">هنوز نظری ثبت نکرده‌اید.</p>}
      <ul className="plain">
        {data?.items.map((c) => (
          <li key={c.id} className="comment">
            <div className="muted">
              <Link to={`/product/${c.itemId}`}>{c.itemName ?? `محصول ${fa(c.itemId)}`}</Link> ·{' '}
              {formatDate(c.createdAt)}
              {c.isEdited && ' · ویرایش‌شده'}
              {c.isHidden && ' · پنهان توسط فروشگاه'}
            </div>
            {editing?.id === c.id ? (
              <div className="form" style={{ maxWidth: 'none' }}>
                <textarea
                  value={editing.text}
                  onChange={(e) => setEditing({ ...editing, text: e.target.value })}
                  maxLength={2000}
                  rows={3}
                />
                <div className="row">
                  <button disabled={busy || !editing.text.trim()} onClick={save}>
                    ذخیره
                  </button>
                  <button onClick={() => setEditing(null)}>
                    انصراف
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ whiteSpace: 'pre-wrap' }}>{c.text}</div>
            )}
            {c.replies?.map((r, i) => (
              <div className="reply" key={r.id ?? i}>
                <div className="muted">
                  {r.author} · {formatDate(r.createdAt)}
                </div>
                <div style={{ whiteSpace: 'pre-wrap' }}>{r.text}</div>
              </div>
            ))}
            {editing?.id !== c.id && (
              <div className="row">
                <button className="link" onClick={() => setEditing({ id: c.id, text: c.text })}>
                  ویرایش
                </button>
                <button className="link" disabled={busy} onClick={() => remove(c)}>
                  حذف
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <Pager data={data} page={page} setPage={setPage} pageSize={pageSize} setPageSize={setPageSize} />
    </>
  );
}

export default function MyReviews() {
  const [tab, setTab] = useState('comments');
  return (
    <>
      <h1>نظرات و امتیازهای من</h1>
      <div className="row" style={{ marginBottom: 16 }}>
        <button className={tab === 'comments' ? 'on' : ''} onClick={() => setTab('comments')}>
          نظرات
        </button>
        <button className={tab === 'ratings' ? 'on' : ''} onClick={() => setTab('ratings')}>
          امتیازها
        </button>
      </div>
      {tab === 'comments' ? <MyComments /> : <MyRatings />}
    </>
  );
}
