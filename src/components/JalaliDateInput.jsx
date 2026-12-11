import DatePicker from 'react-multi-date-picker';
import DateObject from 'react-date-object';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import gregorian from 'react-date-object/calendars/gregorian';
import gregorian_en from 'react-date-object/locales/gregorian_en';

// A Jalali (Persian) date picker.
// `value` and `onChange` use a Gregorian "YYYY-MM-DD" string (or ''), so the rest of the code does not change.
export default function JalaliDateInput({ value, onChange, placeholder }) {
  const current = value
    ? new DateObject({ date: value, format: 'YYYY-MM-DD', calendar: gregorian, locale: gregorian_en })
    : null;

  return (
    <div className="row" style={{ flexWrap: 'nowrap' }}>
      <DatePicker
        value={current}
        calendar={persian}
        locale={persian_fa}
        calendarPosition="bottom-right"
        placeholder={placeholder}
        containerStyle={{ width: '100%' }}
        inputClass="dateinput"
        onChange={(d) => onChange(d ? d.convert(gregorian, gregorian_en).format('YYYY-MM-DD') : '')}
      />
      {value && (
        <button type="button" className="link" onClick={() => onChange('')}>
          پاک‌کردن
        </button>
      )}
    </div>
  );
}
