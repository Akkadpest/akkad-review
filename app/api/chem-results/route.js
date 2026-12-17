// Chemical results feed for the dashboard (Vercel: reads the Google Sheet).
import { AFTER, NOW, PROBLEMS, RESULTS, UNITS } from '@/lib/constants';
export const dynamic = 'force-dynamic';

const INFO = {
  'Midos Energy Forte': 'Imidacloprid 24% · Deltamethrin 3.2% · SC',
  'Sindoxa Cockroach Gel': 'Indoxacarb 0.6% · Gel',
  'Sharda Lambda Cyhalothrin 10% CS': 'Lambda-cyhalothrin 10% · CS',
  'Sindoxa Ants Gel': 'Gel',
  'Mayaimida 200 SC': 'Imidacloprid 20% · SC',
  'Roach Bait': 'Food-based granular bait',
  'Glue Trap': 'Glue board · no chemical',
};
const RES = { 'Working': 'working', 'Partly': 'partly', 'Not working': 'not' };
function drivePhoto(u) {
  u = String(u || '');
  if (!/^https?:\/\//.test(u)) return '';
  const m = u.match(/\/d\/([\w-]{10,})/) || u.match(/[?&]id=([\w-]{10,})/);
  return m ? ('https://lh3.googleusercontent.com/d/' + m[1] + '=w1000') : u;
}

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
    const rows = out.rows.filter(r => r.id && r.chemical);
    const names = [...new Set(rows.map(r => r.chemical))];
    const chemicals = names.map(n => ({ name: n, info: INFO[n] || '' }));
    const reviews = rows.map(r => ({
      chemical: r.chemical,
      technician: r.technician || '',
      date: r.date || '',
      time: r.time || '',
      area: r.area || '',
      job: r.job || '',
      pests: r.insects ? String(r.insects).split(', ').filter(Boolean) : [],
      dose: [r.amount, r.unit].filter(Boolean).join(' '),
      result: RES[r.result] || 'partly',
      knockdown: r.after || '',
      now: r.now || '',
      effects: [r.smell, r.stain, r.irritation].filter(Boolean),
      photo: drivePhoto(r.photo),
    }));
    return Response.json({ ok: true, chemicals, reviews }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ ok: false, error: 'sheet_unreachable' }, { status: 502 });
  }
}
