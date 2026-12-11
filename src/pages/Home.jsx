import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../api.js';
import { formatPrice } from '../format.js';
import NumberInput from '../components/NumberInput.jsx';
import ItemImage from '../components/ItemImage.jsx';

const SORTS = [
  { value: '', label: 'پیش‌فرض' },
  { value: 'price_asc', label: 'ارزان‌ترین' },
  { value: 'price_desc', label: 'گران‌ترین' },
  { value: 'newest', label: 'جدیدترین' },
  { value: 'popular', label: 'محبوب‌ترین' },
  { value: 'best_selling', label: 'پرفروش‌ترین' },
];
const PAGE_SIZES = [10, 25, 50];

export default function Home() {
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [minPrice, setMin] = useState('');
  const [maxPrice, setMax] = useState('');
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [categories, setCategories] = useState([]);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Wait 400 ms after typing stops before searching.
  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  // Category menu (fetch up to 50, sorted in the browser because the API order is by character code).
  useEffect(() => {
    api('/api/CustomerCategories', { params: { page: 1, pageSize: 50 }, auth: false })
      .then((r) =>
        setCategories([...(r.items || [])].sort((a, b) => a.name.localeCompare(b.name, 'fa')))
      )
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api('/api/customers/items', {
      auth: false,
      params: {
        search: debounced,
        categoryIds: categoryId,
        minPrice,
        maxPrice,
        inStock: inStock ? 'true' : '',
        sort,
        page,
        pageSize,
      },
    })
      .then((r) => !cancelled && setData(r))
      .catch((e) => !cancelled && setError(errorText(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [debounced, categoryId, minPrice, maxPrice, inStock, sort, page, pageSize]);

  // Any filter change goes back to page 1.
  const reset = (setter) => (e) => {
    setter(e.target.type === 'checkbox' ? e.target.checked : e.target.value);
    setPage(1);
  };

  return (
    <>
      <h1>محصولات</h1>

      <div className="filters">
        <input
          className="wide"
          placeholder="جستجو..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <select value={categoryId} onChange={reset(setCategoryId)}>
          <option value="">همه دسته‌ها</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select value={sort} onChange={reset(setSort)}>
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <NumberInput placeholder="حداقل قیمت" value={minPrice} onChange={(v) => { setMin(v); setPage(1); }} />
        <NumberInput placeholder="حداکثر قیمت" value={maxPrice} onChange={(v) => { setMax(v); setPage(1); }} />
        <label className="checkline">
          <input type="checkbox" checked={inStock} onChange={reset(setInStock)} />
          فقط موجود
        </label>
      </div>

      {error && <div className="error">{error}</div>}
      {loading && !data && <p className="muted">در حال بارگذاری...</p>}

      {data && data.items.length === 0 && <p className="muted">محصولی پیدا نشد.</p>}

      {data && (
        <div className="grid" style={{ opacity: loading ? 0.5 : 1 }}>
          {data.items.map((it) => (
            <Link className="card" key={it.id} to={`/product/${it.id}`}>
              <div className="img">
                <ItemImage src={it.imageUrl} alt={it.name} fallback={<span>بدون تصویر</span>} />
              </div>
              <div className="body">
                <div className="name">{it.name}</div>
                <div>{formatPrice(it.price)}</div>
                {!it.inStock && <div className="badge">ناموجود</div>}
                {it.inStock && it.stockLeft != null && (
                  <div className="badge">فقط {it.stockLeft.toLocaleString('fa-IR')} عدد باقی مانده</div>
                )}
                {it.averageRating != null && (
                  <div className="muted">★ {Number(it.averageRating).toLocaleString('fa-IR', { maximumFractionDigits: 1 })}</div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}

      {data && (
        <div className="pager">
          <button className="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            قبلی
          </button>
          <span>
            صفحه {data.page.toLocaleString('fa-IR')} از {Math.max(data.totalPages, 1).toLocaleString('fa-IR')}
          </span>
          <button className="secondary" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>
            بعدی
          </button>
          <select
            style={{ width: 'auto' }}
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
          >
            {PAGE_SIZES.map((n) => (
              <option key={n} value={n}>
                {n.toLocaleString('fa-IR')} در هر صفحه
              </option>
            ))}
          </select>
        </div>
      )}
    </>
  );
}
