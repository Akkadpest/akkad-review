// Admin only: fetches one review photo from the Google Drive folder through the sheet script,
// so photos stay private (no public Drive links).
export const dynamic = 'force-dynamic';

export async function GET(req) {
  const pin = process.env.ADMIN_PIN || '';
  if (!/^\d{4}$/.test(pin) || req.headers.get('x-admin-pin') !== pin) return new Response('no', { status: 401 });
  const url = process.env.SHEETS_URL || process.env.SHEET_URL;
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!url || !/^[\w-]{10,80}$/.test(id)) return new Response('bad', { status: 400 });
  try {
    const res = await fetch(url, {
      method: 'POST', redirect: 'follow', cache: 'no-store', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ secret: process.env.SHEET_SECRET || '', action: 'photo', id }),
    });
    const d = await res.json();
    if (!d.ok || !d.data) return new Response('none', { status: 404 });
    return new Response(Buffer.from(d.data, 'base64'), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=86400' } });
  } catch { return new Response('fail', { status: 502 }); }
}
