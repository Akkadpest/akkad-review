// Sends saved reviews to the office sheet. A review stays "waiting" on the
// phone until the sheet confirms it, so nothing is lost without internet.
import { db } from './db';

let running = false;

export async function syncPending() {
  if (running || (typeof navigator !== 'undefined' && !navigator.onLine)) return { sent: 0 };
  running = true;
  let sent = 0;
  try {
    const pending = (await db.allReviews()).filter(r => !r.synced && r.chemical && r.after);
    for (const r of pending) {
      const res = await fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reviews: [r] }) });
      if (res.status === 503) return { sent, off: true };          // sheet not connected yet
      const out = await res.json().catch(() => ({}));
      if (!out.ok) break;
      const cur = await db.getReview(r.id);
      if (cur) await db.putReview({ ...cur, synced: Date.now() });
      sent++;
    }
    return { sent };
  } catch { return { sent }; } finally { running = false; }
}
