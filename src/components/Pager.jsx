// Page sizes supported by the backend.
const PAGE_SIZES = [10, 25, 50];
const fa = (n) => Number(n).toLocaleString('fa-IR');

// Previous / next buttons plus a page size selector for any paged list.
export default function Pager({ data, page, setPage, pageSize, setPageSize }) {
  if (!data) return null;
  return (
    <div className="pager">
      <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
        قبلی
      </button>
      <span>
        صفحه {fa(data.page)} از {fa(Math.max(data.totalPages, 1))}
      </span>
      <button disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>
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
            {fa(n)} در هر صفحه
          </option>
        ))}
      </select>
    </div>
  );
}
