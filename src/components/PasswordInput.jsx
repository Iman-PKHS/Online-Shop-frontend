import { useState } from 'react';

// A password box with a button that shows or hides what was typed.
export default function PasswordInput(props) {
  const [show, setShow] = useState(false);
  return (
    <div className="pwrow">
      <input {...props} type={show ? 'text' : 'password'} />
      <button type="button" onClick={() => setShow(!show)}>
        {show ? 'پنهان کردن رمز' : 'نمایش رمز'}
      </button>
    </div>
  );
}
