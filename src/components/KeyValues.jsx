import { formatPrice, formatDate } from '../format.js';

const LABELS = {
  id: 'شناسه',
  orderId: 'شماره سفارش',
  userId: 'شناسه کاربر',
  username: 'نام کاربری',
  email: 'ایمیل',
  role: 'نقش',
  status: 'وضعیت',
  paymentStatus: 'وضعیت پرداخت',
  paymentId: 'شناسه پرداخت',
  totalAmount: 'مبلغ کل',
  amount: 'مبلغ',
  orderDate: 'تاریخ سفارش',
  createdAt: 'تاریخ ثبت',
  paidAt: 'زمان پرداخت',
  deliveredAt: 'زمان تحویل به پست',
  cancelledAt: 'زمان لغو',
  cancelReason: 'دلیل لغو',
  expiresAt: 'مهلت پرداخت',
  trackingNumber: 'شماره مرسوله پست',
  referenceId: 'شناسه پیگیری',
  failureReason: 'دلیل ناموفق بودن',
  isActive: 'فعال',
  postalCode: 'کد پستی',
  address: 'آدرس',
  addressChanged: 'آدرس تغییر کرده است',
  addressChangedAt: 'زمان تغییر آدرس',
  addressUpdatedAt: 'زمان به‌روزرسانی آدرس',
  shippingPostalCode: 'کد پستی ارسال',
  shippingAddress: 'آدرس ارسال',
  itemCount: 'تعداد اقلام',
  itemId: 'شناسه محصول',
  imageUrl: 'آدرس تصویر',
  unitPrice: 'قیمت واحد',
  lineTotal: 'جمع ردیف',
  quantity: 'تعداد',
  name: 'نام',
  customer: 'مشتری',
  lines: 'اقلام',
  payments: 'پرداخت‌ها',
  ordersCount: 'تعداد سفارش‌ها',
  paidOrdersCount: 'تعداد سفارش‌های پرداخت‌شده',
  pendingOrdersCount: 'تعداد سفارش‌های در انتظار پرداخت',
  commentsCount: 'تعداد نظرها',
  ratingsCount: 'تعداد امتیازها',
  totalSpent: 'مجموع خرید',
  lastOrderDate: 'تاریخ آخرین سفارش',
  lockedUntil: 'قفل ورود تا',
  isLocked: 'قفل ورود',
};

const VALUES = {
  Pending: 'در انتظار پرداخت',
  Paid: 'پرداخت‌شده',
  Delivered: 'تحویل پست شد',
  Cancelled: 'لغوشده',
  Failed: 'ناموفق',
  Success: 'موفق',
  Succeeded: 'موفق',
  Admin: 'مدیر',
  Customer: 'مشتری',
};

const isDateKey = (k) => /(Date|At)$/.test(k);
const isMoneyKey = (k) => /(amount|total|price|spent)/i.test(k) && !/count/i.test(k);
// Values that must stay in plain Latin letters and digits, left to right.
const LATIN_KEYS = ['referenceId', 'email', 'imageUrl'];
const BOLD_KEYS = ['trackingNumber'];

function Val({ k, v }) {
  if (Array.isArray(v)) {
    return (
      <ul className="plain" style={{ gap: 6 }}>
        {v.map((x, i) => (
          <li key={i} className="subbox">
            {x !== null && typeof x === 'object' ? <KeyValues obj={x} /> : String(x)}
          </li>
        ))}
      </ul>
    );
  }
  if (v !== null && typeof v === 'object') return <KeyValues obj={v} />;
  if (typeof v === 'boolean') return v ? 'بله' : 'خیر';
  if (typeof v === 'number' && isMoneyKey(k)) return formatPrice(v);
  if (typeof v === 'number') return v.toLocaleString('fa-IR');
  if (typeof v === 'string' && isDateKey(k)) return formatDate(v);
  if (typeof v === 'string' && VALUES[v]) return VALUES[v];
  if (LATIN_KEYS.includes(k)) return <span className="latin">{String(v)}</span>;
  if (BOLD_KEYS.includes(k)) return <strong>{String(v)}</strong>;
  return String(v);
}

// Shows any object as a labelled list. Used where the exact fields are not fixed in advance.
export default function KeyValues({ obj, skip = [] }) {
  const entries = Object.entries(obj || {}).filter(
    ([k, v]) => !skip.includes(k) && v !== null && v !== undefined && v !== ''
  );
  return (
    <dl className="kv">
      {entries.map(([k, v]) => (
        <div key={k}>
          <dt>{LABELS[k] ?? k}</dt>
          <dd>
            <Val k={k} v={v} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
