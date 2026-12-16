// Receives reviews from the phones and writes them to the Google Sheet
// (through the Apps Script in /google-sheet). The sheet address and password
// stay on the server: set SHEETS_URL in Vercel (same name as the pestcontrol.ae
// website uses). SHEET_SECRET is an optional extra password.
import { AFTER, NOW, PROBLEMS, RESULTS, SMELL, UNITS } from '@/lib/constants';
import { pairText } from '@/lib/util';

const str = (v, n = 120) => String(v ?? '').slice(0, n);
// typed text must never be read by the sheet as a formula
const typed = (v, n) => str(v, n).replace(/[\r\n]+/g, ' ').replace(/^([=+\-@])/, "'$1");

export async function POST(req) {
  const url = process.env.SHEETS_URL || process.env.SHEET_URL;
  if (!url) return Response.json({ ok: false, error: 'not_configured' }, { status: 503 });

  let body;
  try { body = await req.json(); } catch { return Response.json({ ok: false, error: 'bad_request' }, { status: 400 }); }
  const reviews = (Array.isArray(body.reviews) ? body.reviews : []).slice(0, 5).filter(r => r && r.id && r.chemical).map(r => ({
    id: str(r.id, 40),
    date: str(r.date, 10),
    time: /^\d{1,2}:\d\d( [AP]M)?$/.test(r.time || '') ? r.time : '',
    job: /^\d{1,12}$/.test(String(r.job || '')) ? String(r.job) : '',
    area: typed(r.area, 60),
    comment: typed(r.comment, 300),
    technician: str(r.techName, 60),
    chemical: str(r.chemical),
    result: RESULTS[r.result]?.label || '',
    insects: str(r.insect || (r.insects || []).join(', ')),
    amount: str(r.amount, 10),
    unit: UNITS[r.unit]?.label || '',
    after: AFTER[r.after]?.label || '',
    now: NOW[r.now]?.label || '',
    problems: (r.problems || []).map(p => PROBLEMS[p]?.label).filter(Boolean).join(', ') || 'No problem',
    smell: pairText(r, 'smell'), stain: pairText(r, 'stain'), irritation: pairText(r, 'irritation'),
    photo: typeof r.photo === 'string' && r.photo.startsWith('data:image/') && r.photo.length < 2_000_000 ? r.photo : '',
  }));
  if (!reviews.length) return Response.json({ ok: false, error: 'empty' }, { status: 400 });

  try {
    const res = await fetch(url, {
      method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ secret: process.env.SHEET_SECRET || '', reviews }),
    });
    const out = await res.json();
    return Response.json(out, { status: out.ok ? 200 : 502 });
  } catch {
    return Response.json({ ok: false, error: 'sheet_unreachable' }, { status: 502 });
  }
}

// Admin Reports: read every technician's reviews back from the sheet.
// Only with the shared admin PIN (ADMIN_PIN in Vercel).
const keyOf = (map, label) => Object.keys(map).find(k => map[k].label === label) || '';

export async function GET(req) {
  const pin = process.env.ADMIN_PIN || '';
  if (!/^\d{4}$/.test(pin)) return Response.json({ ok: false, error: 'need_pin' }, { status: 403 });
  if (req.headers.get('x-admin-pin') !== pin) return Response.json({ ok: false, error: 'wrong_pin' }, { status: 401 });
  const url = process.env.SHEETS_URL || process.env.SHEET_URL;
  if (!url) return Response.json({ ok: false, error: 'not_configured' }, { status: 503 });
  try {
    const res = await fetch(url, {
      method: 'POST', redirect: 'follow', cache: 'no-store', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ secret: process.env.SHEET_SECRET || '', action: 'list' }),
    });
    const out = await res.json();
    if (!out.ok || !Array.isArray(out.rows)) return Response.json({ ok: false, error: 'old_script' }, { status: 502 });
    const reviews = out.rows.filter(r => r.id).map(r => ({
      id: r.id, date: r.date, time: r.time || '', area: r.area || '', job: r.job || '', comment: r.comment || '', smell: keyOf(SMELL, r.smell || ''), created: r.received || 0, techName: r.technician, chemical: r.chemical,
      result: keyOf(RESULTS, r.result), insect: r.insects, insects: r.insects ? r.insects.split(', ') : [],
      amount: r.amount, unit: keyOf(UNITS, r.unit), after: keyOf(AFTER, r.after), now: keyOf(NOW, r.now),
      problems: r.problems.split(', ').map(l => keyOf(PROBLEMS, l)).filter(Boolean),
      photoUrl: /^https:\/\//.test(r.photo) ? r.photo : '', synced: true,
    }));
    return Response.json({ ok: true, reviews }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ ok: false, error: 'sheet_unreachable' }, { status: 502 });
  }
}
