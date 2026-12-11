import { toEnDigits } from '../format.js';

// A text box for whole numbers. The user may type Persian, Arabic or English digits;
// onChange always receives a string of English digits (the font shows them as Persian).
export default function NumberInput({ value, onChange, ...rest }) {
  return (
    <input
      {...rest}
      inputMode="numeric"
      value={value ?? ''}
      onChange={(e) => onChange(toEnDigits(e.target.value).replace(/\D/g, ''))}
    />
  );
}
