// Receives reviews from the phones and writes them to the Google Sheet
// (through the Apps Script in /google-sheet). The sheet address and password
// stay on the server: set SHEETS_URL in Vercel (same name as the pestcontrol.ae
// website uses). SHEET_SECRET is an optional extra password.
import { AFTER, NOW, PROBLEMS, RESULTS, UNITS } from '@/lib/constants';

const str = (v, n = 120) => String(v ?? '').slice(0, n);

export async function POST(req) {
  const url = process.env.SHEETS_URL || process.env.SHEET_URL;
  if (!url) return Response.json({ ok: false, error: 'not_configured' }, { status: 503 });

  let body;
  try { body = await req.json(); } catch { return Response.json({ ok: false, error: 'bad_request' }, { status: 400 }); }
  const reviews = (Array.isArray(body.reviews) ? body.reviews : []).slice(0, 5).filter(r => r && r.id && r.chemical).map(r => ({
    id: str(r.id, 40),
    date: str(r.date, 10),
    technician: str(r.techName, 60),
    chemical: str(r.chemical),
    result: RESULTS[r.result]?.label || '',
    insects: str(r.insect || (r.insects || []).join(', ')),
    amount: str(r.amount, 10),
    unit: UNITS[r.unit]?.label || '',
    after: AFTER[r.after]?.label || '',
    now: NOW[r.now]?.label || '',
    problems: (r.problems || []).map(p => PROBLEMS[p]?.label).filter(Boolean).join(', ') || 'No problem',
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
