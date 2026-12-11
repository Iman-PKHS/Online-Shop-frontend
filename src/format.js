// Prices are whole IRR numbers. Show with thousands separators in Persian digits.
export const formatPrice = (n) =>
  `${new Intl.NumberFormat('fa-IR').format(n ?? 0)} ریال`;

// Server dates are UTC ISO strings. Show them as Jalali date in Tehran time.
export const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleString('fa-IR-u-ca-persian', { timeZone: 'Asia/Tehran' })
    : '';

const FA = '۰۱۲۳۴۵۶۷۸۹';
const AR = '٠١٢٣٤٥٦٧٨٩';

// English digits -> Persian digits (for text that is built in JavaScript).
export const toFaDigits = (s) => String(s ?? '').replace(/\d/g, (d) => FA[d]);

// Persian / Arabic digits -> English digits (before sending anything to the API).
export const toEnDigits = (s) =>
  String(s ?? '')
    .replace(/[۰-۹]/g, (d) => FA.indexOf(d))
    .replace(/[٠-٩]/g, (d) => AR.indexOf(d));

// 270 seconds -> "۴ دقیقه و ۳۰ ثانیه"
export const formatCountdown = (sec) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  const fa = (n) => n.toLocaleString('fa-IR');
  if (m === 0) return `${fa(s)} ثانیه`;
  return s === 0 ? `${fa(m)} دقیقه` : `${fa(m)} دقیقه و ${fa(s)} ثانیه`;
};

// The text shown next to "pay later" and on pending orders.
export const reservationNote = (expiresAt) =>
  `موجودی این سفارش تا ۷۲ ساعت برای شما رزرو شده است.${expiresAt ? ` (تا ${formatDate(expiresAt)})` : ''}`;

export const SURE = 'این عمل را تایید می‌کنید؟';
