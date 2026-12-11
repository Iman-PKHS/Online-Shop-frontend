// The browser's built-in form warnings ("Please fill out this field") use the browser's own language.
// This replaces them with Persian text on every form of the site.
const fa = (n) => Number(n).toLocaleString('fa-IR');

function messageFor(el) {
  const v = el.validity;
  if (v.valueMissing) {
    if (el.type === 'checkbox') return 'لطفاً این گزینه را علامت بزنید.';
    if (el.tagName === 'SELECT') return 'لطفاً یک گزینه را انتخاب کنید.';
    return 'لطفاً این قسمت را پر کنید.';
  }
  if (v.typeMismatch) return el.type === 'email' ? 'لطفاً یک ایمیل معتبر وارد کنید.' : 'مقدار واردشده معتبر نیست.';
  if (v.tooShort) return `این قسمت باید حداقل ${fa(el.minLength)} کاراکتر باشد (اکنون ${fa(el.value.length)} کاراکتر است).`;
  if (v.tooLong) return `این قسمت نباید بیشتر از ${fa(el.maxLength)} کاراکتر باشد.`;
  if (v.rangeUnderflow) return `مقدار باید حداقل ${fa(el.min)} باشد.`;
  if (v.rangeOverflow) return `مقدار باید حداکثر ${fa(el.max)} باشد.`;
  if (v.patternMismatch) return 'قالب واردشده درست نیست.';
  return 'مقدار واردشده معتبر نیست.';
}

// "invalid" does not bubble, so listen in the capture phase.
document.addEventListener(
  'invalid',
  (e) => {
    const el = e.target;
    if (!el || typeof el.setCustomValidity !== 'function') return;
    el.setCustomValidity(''); // so the flags below describe the real problem
    el.setCustomValidity(messageFor(el));
  },
  true
);

// As soon as the user edits the field, forget the old message.
const clear = (e) => {
  if (e.target && typeof e.target.setCustomValidity === 'function') e.target.setCustomValidity('');
};
document.addEventListener('input', clear, true);
document.addEventListener('change', clear, true);
