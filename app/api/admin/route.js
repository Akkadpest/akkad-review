// One admin PIN for every phone: set ADMIN_PIN (4 numbers) in Vercel.
// While it is not set, each device keeps its own PIN (old behaviour).
export const dynamic = 'force-dynamic';

const pinSet = () => /^\d{4}$/.test(process.env.ADMIN_PIN || '');

export async function GET() {
  return Response.json({ shared: pinSet() }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req) {
  if (!pinSet()) return Response.json({ shared: false });
  let pin = '';
  try { pin = String((await req.json()).pin || ''); } catch {}
  const ok = pin === process.env.ADMIN_PIN;
  if (!ok) await new Promise(r => setTimeout(r, 800)); // slow down guessing
  return Response.json({ shared: true, ok });
}
