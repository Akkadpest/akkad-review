// Personal login links. The link carries the technician's id, name and role,
// so it works on any phone straight away (even for someone added today).
const enc = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dec = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));

export const makeLink = (t, origin = location.origin) =>
  `${origin}/join?d=${enc(JSON.stringify({ v: 1, i: t.id, n: t.name, r: t.role || 'Technician', l: t.lv || 0 }))}`;

export function readLink(d) {
  try {
    const o = JSON.parse(dec(d || ''));
    if (o.v !== 1 || !o.i || !o.n) return null;
    return { id: String(o.i), name: String(o.n).slice(0, 60), role: String(o.r || 'Technician').slice(0, 40), lv: Number(o.l) || 0 };
  } catch { return null; }
}

export const linkMessage = (t, link) =>
  `Hi ${t.name}, this is your Akkad field review login link. Open it on your phone, then tap Install / Add to Home Screen:\n${link}`;

// A link is old when the team list holds a newer link version for that technician
export const linkIsOld = (profile, listed) => !!listed && (listed.lv || 0) > (profile.lv || 0);
