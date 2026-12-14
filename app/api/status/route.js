// Connection check for Admin → Settings. Shows only yes/no, never the values.
export const dynamic = 'force-dynamic';

export async function GET() {
  const url = process.env.SHEETS_URL || process.env.SHEET_URL || '';
  const pin = process.env.ADMIN_PIN || '';
  const out = {
    sheetsUrl: !url ? 'missing' : /^https:\/\/script\.google\.com\/.+\/exec$/.test(url.trim()) ? 'ok' : 'wrong',
    adminPin: !pin ? 'missing' : /^\d{4}$/.test(pin) ? 'ok' : 'not4',
    sheet: 'skip',
    where: process.env.VERCEL_ENV || 'local',
  };
  if (url) {
    try {
      const res = await fetch(url, {
        method: 'POST', redirect: 'follow', cache: 'no-store', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ secret: process.env.SHEET_SECRET || '', action: 'list' }),
      });
      const text = await res.text();
      let d = null; try { d = JSON.parse(text); } catch {}
      if (!d) out.sheet = /accounts\.google\.com|Sign in/i.test(text) ? 'login' : 'notjson';
      else if (d.ok && Array.isArray(d.rows)) { out.sheet = 'ok'; out.rows = d.rows.length; }
      else if (d.ok) out.sheet = 'old';
      else if (d.error === 'wrong_password') out.sheet = 'password';
      else out.sheet = 'error';
    } catch { out.sheet = 'unreachable'; }
  }
  return Response.json(out, { headers: { 'Cache-Control': 'no-store' } });
}
