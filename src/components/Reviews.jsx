import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../api.js';
import { useAuth } from '../auth.jsx';
import { formatDate } from '../format.js';
import { confirmDialog } from '../dialogs.jsx';
import Pager from './Pager.jsx';

const fa = (n) => Number(n).toLocaleString('fa-IR', { maximumFractionDigits: 1 });

// Ratings + comments for one product, with forms for verified buyers.
export default function Reviews({ itemId, onChange }) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'Admin';
  const [ratings, setRatings] = useState(null);
  const [comments, setComments] = useState(null);
  const [myCommentCount, setMyCommentCount] = useState(0);
  const [cPage, setCPage] = useState(1);
  const [cPageSize, setCPageSize] = useState(10);
  const [stars, setStars] = useState(5);
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(null); // { id, text }
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadRatings = () =>
    api(`/api/items/${itemId}/ratings`, { params: { page: 1, pageSize: 10 } })
      .then(setRatings)
      .catch(() => {});
  const loadComments = () =>
    api(`/api/items/${itemId}/comments`, { params: { page: cPage, pageSize: cPageSize } })
      .then(setComments)
      .catch(() => {});
  // Does this customer already have a comment on the item? (Only one is allowed.)
  const loadMine = () =>
    user && !isAdmin
      ? api('/api/comments/my', { params: { itemId, page: 1, pageSize: 10 } })
          .then((r) => setMyCommentCount(r.totalCount ?? r.items?.length ?? 0))
          .catch(() => {})
      : Promise.resolve();

  useEffect(() => {
    loadRatings();
  }, [itemId]);
  useEffect(() => {
    loadComments();
  }, [itemId, cPage, cPageSize]);
  useEffect(() => {
    loadMine();
  }, [itemId, user?.userId]);

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const saveRating = () =>
    run(async () => {
      await api(`/api/items/${itemId}/ratings`, { method: 'POST', body: { stars } });
      await loadRatings();
      onChange?.();
    });

  const removeRating = () =>
    run(async () => {
      await api(`/api/items/${itemId}/ratings`, { method: 'DELETE' });
      await loadRatings();
      onChange?.();
    });

  const addComment = (e) => {
    e.preventDefault();
    run(async () => {
      await api(`/api/items/${itemId}/comments`, { method: 'POST', body: { text } });
      setText('');
      if (cPage !== 1) setCPage(1);
      else await loadComments();
      await loadMine();
      onChange?.();
    });
  };

  const saveEdit = () =>
    run(async () => {
      await api(`/api/items/${itemId}/comments/${editing.id}`, {
        method: 'PUT',
        body: { text: editing.text },
      });
      setEditing(null);
      await loadComments();
    });

  const removeComment = async (c) => {
    if (!(await confirmDialog('این نظر حذف شود؟'))) return;
    run(async () => {
      await api(`/api/items/${itemId}/comments/${c.id}`, { method: 'DELETE' });
      await loadComments();
      await loadMine();
      onChange?.();
    });
  };

  const ratingList = ratings?.ratings?.items ?? ratings?.items ?? [];
  const avg = ratings?.average ?? ratings?.averageRating;
  const count = ratings?.count ?? ratings?.ratingCount ?? 0;
  const canReview = !!ratings?.canReview && !isAdmin;
  const commentList = comments?.items ?? [];

  return (
    <>
      <h2>امتیازها</h2>
      {avg != null && (
        <p>
          ★ {fa(avg)} <span className="muted">({fa(count)} امتیاز)</span>
        </p>
      )}

      {user && canReview && (
        <div className="reviewbox">
          <div className="row">
            <span>
              امتیاز شما:
              {ratings?.myRatedAt && <span className="muted"> ({formatDate(ratings.myRatedAt)})</span>}
            </span>
            <select style={{ width: 'auto' }} value={ratings?.myStars || stars} onChange={(e) => setStars(Number(e.target.value))}>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {fa(n)} ستاره
                </option>
              ))}
            </select>
            <button disabled={busy} onClick={saveRating}>
              {ratings?.myStars ? 'به‌روزرسانی' : 'ثبت امتیاز'}
            </button>
            {ratings?.myStars ? (
              <button disabled={busy} onClick={removeRating}>
                حذف امتیاز
              </button>
            ) : null}
          </div>
        </div>
      )}
      {user && !isAdmin && ratings && !canReview && (
        <p className="muted">فقط خریدارانی که این محصول را پرداخت کرده‌اند می‌توانند امتیاز و نظر ثبت کنند.</p>
      )}
      {!user && (
        <p className="muted">
          برای ثبت امتیاز و نظر <Link to="/login">وارد شوید</Link>.
        </p>
      )}

      {ratingList.length === 0 ? (
        <p className="muted">هنوز امتیازی ثبت نشده است.</p>
      ) : (
        <ul className="plain">
          {ratingList.map((r, i) => {
            // Names and dates of ratings are private: only the owner and administrators see them.
            const showPrivate = r.isMine || isAdmin;
            return (
              <li key={r.id ?? i}>
                ★ {fa(r.stars)}
                {r.isMine && <span className="muted"> (امتیاز شما)</span>}
                {showPrivate && r.username && <span className="muted"> · {r.username}</span>}
                {showPrivate && r.createdAt && <span className="muted"> · {formatDate(r.createdAt)}</span>}
              </li>
            );
          })}
        </ul>
      )}

      <h2>نظرات</h2>
      {user && canReview && myCommentCount === 0 && (
        <form className="form reviewbox" style={{ maxWidth: 'none' }} onSubmit={addComment}>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={2000}
            rows={3}
            placeholder="نظر خود را بنویسید..."
            required
          />
          <div className="row">
            <button disabled={busy || !text.trim()}>ثبت نظر</button>
            <span className="muted">برای هر محصول فقط یک نظر می‌توانید ثبت کنید.</span>
          </div>
        </form>
      )}
      {user && canReview && myCommentCount > 0 && (
        <p className="muted">
          شما برای این محصول نظر ثبت کرده‌اید. برای افزودن مطلب جدید، نظر قبلی خود را ویرایش کنید.{' '}
          <Link to="/my-reviews">نظرات من</Link>
        </p>
      )}

      {error && <div className="error">{error}</div>}

      {commentList.length === 0 ? (
        <p className="muted">هنوز نظری ثبت نشده است.</p>
      ) : (
        <ul className="plain">
          {commentList.map((c) => (
            <li key={c.id} className="comment">
              <div className="muted">
                {c.username ?? c.author ?? 'کاربر'} · {formatDate(c.createdAt)}
                {c.isEdited && ' · ویرایش‌شده'}
                {c.isHidden && ' · پنهان (فقط شما می‌بینید)'}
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
                    <button disabled={busy || !editing.text.trim()} onClick={saveEdit}>
                      ذخیره
                    </button>
                    <button onClick={() => setEditing(null)}>انصراف</button>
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
              {c.isMine && editing?.id !== c.id && (
                <div className="row">
                  <button className="link" onClick={() => setEditing({ id: c.id, text: c.text })}>
                    ویرایش
                  </button>
                  <button className="link" disabled={busy} onClick={() => removeComment(c)}>
                    حذف
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <Pager data={comments} page={cPage} setPage={setCPage} pageSize={cPageSize} setPageSize={setCPageSize} />
    </>
  );
}
