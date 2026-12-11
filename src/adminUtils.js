import { confirmDialog } from './dialogs.jsx';

// The postal tracking number has exactly this many digits.
export const TRACKING_LENGTH = 10;

// Price and stock changes can return 409 + requiresConfirm when pending orders contain the item.
// Ask the admin, then send the same request again with confirm: true.
// `send(confirm)` must perform the request and return its result.
export async function withConfirm(send) {
  try {
    return await send(false);
  } catch (e) {
    if (e.status === 409 && e.body?.requiresConfirm) {
      const n = e.body.pendingOrdersCount;
      const ok = await confirmDialog(
        `${e.message}${n != null ? `\n\nتعداد سفارش‌های در انتظار پرداخت: ${n.toLocaleString('fa-IR')}` : ''}\n\nادامه می‌دهید؟`
      );
      if (!ok) return null;
      return await send(true);
    }
    throw e;
  }
}

// Report lists may arrive as a plain array or wrapped in { items: [...] }.
export const asList = (x) => (Array.isArray(x) ? x : x?.items ?? x?.orders ?? []);
