import { useState } from 'react';
import { api, errorText } from '../api.js';
import { confirmDialog } from '../dialogs.jsx';
import { TRACKING_LENGTH } from '../adminUtils.js';
import NumberInput from './NumberInput.jsx';

const fa = (n) => Number(n).toLocaleString('fa-IR');

// Admin tool for the postal tracking number (شماره مرسوله پست).
//   mode "deliver": the order is Paid. The admin hands it to the post and enters the number.
//   mode "edit":    the order is already Delivered. The admin may correct the number.
export default function TrackingBox({ orderId, current = '', mode, onDone }) {
  const [value, setValue] = useState(current);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const ready = value.length === TRACKING_LENGTH && value !== current;

  const submit = async () => {
    const message =
      mode === 'deliver'
        ? `سفارش شماره ${fa(orderId)} تحویل پست ثبت شود؟\nشماره مرسوله: ${value}`
        : `شماره مرسوله سفارش ${fa(orderId)} به ${value} تغییر کند؟`;
    if (!(await confirmDialog(message))) return;
    setBusy(true);
    setError('');
    try {
      if (mode === 'deliver') {
        await api(`/api/admin/orders/${orderId}/status`, {
          method: 'PUT',
          body: { status: 'Delivered', trackingNumber: value },
        });
      } else {
        await api(`/api/admin/orders/${orderId}/tracking-number`, {
          method: 'PUT',
          body: { trackingNumber: value },
        });
      }
      await onDone?.();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="row">
        <NumberInput
          style={{ width: 280 }}
          maxLength={TRACKING_LENGTH}
          placeholder={`شماره مرسوله پست (${fa(TRACKING_LENGTH)} رقم)`}
          value={value}
          onChange={setValue}
        />
        <span className="muted">
          {fa(value.length)} / {fa(TRACKING_LENGTH)}
        </span>
        <button disabled={busy || !ready} onClick={submit}>
          {mode === 'deliver' ? 'ثبت تحویل به پست' : 'ویرایش شماره مرسوله'}
        </button>
      </div>
      {error && <div className="error">{error}</div>}
    </div>
  );
}
