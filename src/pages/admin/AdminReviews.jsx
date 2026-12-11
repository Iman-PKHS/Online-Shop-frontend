import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../../api.js';
import { formatDate } from '../../format.js';
import { confirmDialog } from '../../dialogs.jsx';
import NumberInput from '../../components/NumberInput.jsx';
import Pager from '../../components/Pager.jsx';

const fa = (n) => Number(n).toLocaleString('fa-IR');

function CommentRow({ c, busy, run, reload }) {
  const [reply, setReply] = useState('');
  const [editing, setEditing] = useState(null); // { id, text }
  const visible = c.isVisible ?? !c.isHidden;

  return (
    <li className="comment" style={{ opacity: visible ? 1 : 0.7 }}>
      <div className="muted">
        {c.username ?? c.author ?? `کاربر ${c.userId ?? ''}`} · {c.itemName ?? `محصول ${c.itemId ?? ''}`} ·{' '}
        {formatDate(c.createdAt)}
        {!visible && <span className="badge"> (پنهان)</span>}
      </div>
      <div style={{ whiteSpace: 'pre-wrap' }}>{c.text}</div>

      {c.replies?.map((r) => (
        <div className="reply" key={r.id}>
          {editing?.id === r.id ? (
            <div className="form" style={{ maxWidth: 'none' }}>
              <textarea rows={2} value={editing.text} onChange={(e) => setEditing({ ...editing, text: e.target.value })} />
              <div className="row">
                <button
                  disabled={busy || !editing.text.trim()}
                  onClick={() =>
                    run(async () => {
                      await api(`/api/admin/comments/${c.id}/reply/${r.id}`, { method: 'PUT', body: { text: editing.text } });
                      setEditing(null);
                    })
                  }
                >
                  ذخیره
                </button>
                <button className="secondary" onClick={() => setEditing(null)}>انصراف</button>
              </div>
            </div>
          ) : (
            <>
              <div className="muted">پاسخ فروشگاه · {formatDate(r.createdAt)}{r.isEdited && ' · ویرایش‌شده'}</div>
              <div style={{ whiteSpace: 'pre-wrap' }}>{r.text}</div>
              <div className="row">
                <button className="link" onClick={() => setEditing({ id: r.id, text: r.text })}>ویرایش پاسخ</button>
                <button
                  className="link"
                  disabled={busy}
                  onClick={async () => {
                    if (await confirmDialog('این پاسخ حذف شود؟'))
                      run(() => api(`/api/admin/comments/${c.id}/reply/${r.id}`, { method: 'DELETE' }));
                  }}
                >
                  حذف پاسخ
                </button>
              </div>
            </>
          )}
        </div>
      ))}

      <div className="row" style={{ marginTop: 8 }}>
        <input
          style={{ flex: 1, minWidth: 180 }}
          placeholder="پاسخ فروشگاه..."
          value={reply}
          maxLength={2000}
          onChange={(e) => setReply(e.target.value)}
        />
        <button
          disabled={busy || !reply.trim()}
          onClick={() =>
            run(async () => {
              await api(`/api/admin/comments/${c.id}/reply`, { method: 'POST', body: { text: reply } });
              setReply('');
            })
          }
        >
          ارسال پاسخ
        </button>
      </div>
      <div className="row">
        <button
          className="secondary"
          disabled={busy}
          onClick={() =>
            run(() => api(`/api/admin/comments/${c.id}/visibility`, { method: 'PUT', body: { isVisible: !visible } }))
          }
        >
          {visible ? 'پنهان کردن' : 'نمایش دادن'}
        </button>
        <button
          className="secondary"
          disabled={busy}
          onClick={async () => {
            if (await confirmDialog('این نظر برای همیشه حذف شود؟'))
              run(() => api(`/api/admin/comments/${c.id}`, { method: 'DELETE' }));
          }}
        >
          حذف نظر
        </button>
        {c.itemId != null && <Link to={`/product/${c.itemId}`}>مشاهده محصول</Link>}
      </div>
    </li>
  );
}

function Comments() {
  const [itemId, setItemId] = useState('');
  const [userId, setUserId] = useState('');
  const [isVisible, setIsVisible] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () =>
    api('/api/admin/comments', { params: { itemId, userId, isVisible, page, pageSize } })
      .then((r) => {
        if (r.items.length === 0 && page > 1) setPage(page - 1);
        else setData(r);
      })
      .catch((e) => setError(errorText(e)));
  useEffect(() => {
    load();
  }, [itemId, userId, isVisible, page, pageSize]);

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
  const reset = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  return (
    <>
      <div className="filters">
        <NumberInput placeholder="شناسه محصول" value={itemId} onChange={(v) => { setItemId(v); setPage(1); }} />
        <NumberInput placeholder="شناسه کاربر" value={userId} onChange={(v) => { setUserId(v); setPage(1); }} />
        <select value={isVisible} onChange={reset(setIsVisible)}>
          <option value="">همه</option>
          <option value="true">قابل نمایش</option>
          <option value="false">پنهان</option>
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {data && data.items.length === 0 && <p className="muted">نظری پیدا نشد.</p>}
      <ul className="plain">
        {data?.items.map((c) => (
          <CommentRow key={c.id} c={c} busy={busy} run={run} />
        ))}
      </ul>
      <Pager data={data} page={page} setPage={setPage} pageSize={pageSize} setPageSize={setPageSize} />
    </>
  );
}

function Ratings() {
  const [itemId, setItemId] = useState('');
  const [userId, setUserId] = useState('');
  const [stars, setStars] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = () =>
    api('/api/admin/ratings', { params: { itemId, userId, stars, page, pageSize } })
      .then((r) => {
        if (r.items.length === 0 && page > 1) setPage(page - 1);
        else setData(r);
      })
      .catch((e) => setError(errorText(e)));
  useEffect(() => {
    load();
  }, [itemId, userId, stars, page, pageSize]);

  const remove = async (r) => {
    if (!(await confirmDialog('این امتیاز حذف شود؟'))) return;
    setError('');
    try {
      await api(`/api/admin/ratings/${r.id}`, { method: 'DELETE' });
      await load();
    } catch (e) {
      setError(errorText(e));
    }
  };
  const reset = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  return (
    <>
      <div className="filters">
        <NumberInput placeholder="شناسه محصول" value={itemId} onChange={(v) => { setItemId(v); setPage(1); }} />
        <NumberInput placeholder="شناسه کاربر" value={userId} onChange={(v) => { setUserId(v); setPage(1); }} />
        <select value={stars} onChange={reset(setStars)}>
          <option value="">همه ستاره‌ها</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>{fa(n)} ستاره</option>
          ))}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {data && data.items.length === 0 && <p className="muted">امتیازی پیدا نشد.</p>}
      <ul className="plain">
        {data?.items.map((r) => (
          <li key={r.id} className="ordercard">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span>
                ★ {fa(r.stars)} · {r.itemName ?? `محصول ${r.itemId ?? ''}`}
              </span>
              <span className="muted">{r.username ?? `کاربر ${r.userId ?? ''}`} · {formatDate(r.updatedAt ?? r.createdAt)}</span>
            </div>
            <div>
              <button className="link" onClick={() => remove(r)}>حذف امتیاز</button>
            </div>
          </li>
        ))}
      </ul>
      <Pager data={data} page={page} setPage={setPage} pageSize={pageSize} setPageSize={setPageSize} />
    </>
  );
}

export default function AdminReviews() {
  const [tab, setTab] = useState('comments');
  return (
    <>
      <h1>نظرات و امتیازها</h1>
      <div className="row" style={{ marginBottom: 16 }}>
        <button className={tab === 'comments' ? 'on' : ''} onClick={() => setTab('comments')}>نظرات</button>
        <button className={tab === 'ratings' ? 'on' : ''} onClick={() => setTab('ratings')}>امتیازها</button>
      </div>
      {tab === 'comments' ? <Comments /> : <Ratings />}
    </>
  );
}
