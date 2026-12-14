// Technician password (the same for everyone). Set TECH_PASSWORD in Vercel to change it; it starts as 123.
export async function POST(req) {
  let password = '';
  try { password = String((await req.json()).password || ''); } catch {}
  const ok = password === (process.env.TECH_PASSWORD || '123');
  if (!ok) await new Promise(r => setTimeout(r, 800)); // slow down guessing
  return Response.json({ ok });
}
