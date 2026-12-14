// Day schedule kept in the "Schedule" tab of the Google Sheet.
// Technicians read their own day (with the technician password); admin saves a day (with the admin PIN).
export const dynamic = 'force-dynamic';

const sheet = async body => {
  const url = process.env.SHEETS_URL || process.env.SHEET_URL;
  if (!url) return { ok: false, error: 'not_configured' };
  const res = await fetch(url, {
    method: 'POST', redirect: 'follow', cache: 'no-store', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ secret: process.env.SHEET_SECRET || '', ...body }),
  });
  return res.json();
};
const isDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '');
const str = (v, n) => String(v ?? '').slice(0, n);

export async function GET(req) {
  if (req.headers.get('x-tech-pass') !== (process.env.TECH_PASSWORD || '123')) return Response.json({ ok: false, error: 'signin' }, { status: 401 });
  const q = new URL(req.url).searchParams;
  const date = q.get('date'), name = str(q.get('name'), 60);
  if (!isDate(date) || !name) return Response.json({ ok: false, error: 'bad_request' }, { status: 400 });
  try {
    const d = await sheet({ action: 'schedule', date, technician: name });
    if (!d.ok || !Array.isArray(d.jobs)) return Response.json({ ok: false, error: d.error || 'old_script' }, { status: 502 });
    return Response.json({ ok: true, jobs: d.jobs.map(j => ({ id: str(j.id, 12), time: str(j.time, 10), area: str(j.area, 60) })) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch { return Response.json({ ok: false, error: 'sheet_unreachable' }, { status: 502 }); }
}

export async function POST(req) {
  const pin = process.env.ADMIN_PIN || '';
  if (!/^\d{4}$/.test(pin)) return Response.json({ ok: false, error: 'need_pin' }, { status: 403 });
  if (req.headers.get('x-admin-pin') !== pin) return Response.json({ ok: false, error: 'wrong_pin' }, { status: 401 });
  let b; try { b = await req.json(); } catch { return Response.json({ ok: false, error: 'bad_request' }, { status: 400 }); }
  if (!isDate(b.date) || !Array.isArray(b.rows)) return Response.json({ ok: false, error: 'bad_request' }, { status: 400 });
  const rows = b.rows.slice(0, 600).map(r => ({ technician: str(r.technician, 60), id: str(r.id, 12), time: str(r.time, 10), area: str(r.area, 60) })).filter(r => r.technician && r.id);
  try {
    const d = await sheet({ action: 'setSchedule', date: b.date, rows });
    if (!d.ok || typeof d.saved !== 'number') return Response.json({ ok: false, error: d.error || 'old_script' }, { status: 502 });
    return Response.json({ ok: true, saved: d.saved });
  } catch { return Response.json({ ok: false, error: 'sheet_unreachable' }, { status: 502 }); }
}
