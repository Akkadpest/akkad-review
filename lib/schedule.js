// Day schedule: which jobs each technician has. Only the job number, time and
// area are kept – customer names, phones and addresses are never stored.
import { db } from './db';

const clean = s => String(s).toLowerCase().replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim();
const ROW = /^\D{0,4}(\d{5,7})\s+(\d{1,2}:\d{2}\s?[AP]M)\b/i;   // "✏️  573987  10:00 AM"
const PHONE = /^[+\d][\d\s-]{6,}$/;

// minutes from midnight, to sort "08:00 AM" style times
export const minutes = t => { const m = /(\d{1,2}):(\d{2})\s?([AP]M)/i.exec(t || ''); return m ? ((+m[1] % 12) + (/p/i.test(m[3]) ? 12 : 0)) * 60 + +m[2] : 0; };

// Reads the text copied from the booking system's day page.
export function parseSchedule(text, team) {
  const lines = String(text).split(/\r?\n/).map(l => l.replace(/\u00a0/g, ' '));
  const rows = [], skipped = new Map();
  let who = null, raw = '';
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trim();
    if (/^\d+\s+paid\s+·\s+\d+\s+unpaid/i.test(l)) {              // the line above this one is the technician
      let j = i - 1; while (j >= 0 && !lines[j].trim()) j--;
      raw = j >= 0 ? lines[j].trim() : '';
      who = team.find(t => t.active !== false && clean(t.name) === clean(raw)) || null;
      continue;
    }
    // simple list, one job per line: "Abu Baker, 10:00 AM, 573987, Deira" (a date in front is fine)
    // columns can be split by tab (copied from Excel), " | " or comma (CSV file)
    const cut = l.includes('\t') ? /\t/ : / \| /.test(l) ? /\s\|\s/ : /,/;
    let f = l.split(cut).map(x => x.trim().replace(/^"(.*)"$/, '$1')).filter(x => x && !/^\d{4}-\d{2}-\d{2}$/.test(x) && !/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(x));
    if (f.length > 4) f = [f[0], f[1], f[2], f.slice(3).join(', ')];
    if (f.length >= 3 && /^\d{1,2}:\d{2}\s?[AP]M$/i.test(f[1]) && /^\d{5,7}$/.test(f[2])) {
      const t = team.find(x => x.active !== false && clean(x.name) === clean(f[0]));
      if (t) rows.push({ technician: t.name, id: f[2], time: f[1].toUpperCase().replace(/\s?([AP]M)/, ' $1'), area: (f[3] || '').replace(/"/g, '').trim().slice(0, 60) });
      else skipped.set(f[0], (skipped.get(f[0]) || 0) + 1);
      continue;
    }
    const m = ROW.exec(l);
    if (!m) continue;
    if (!who) { skipped.set(raw || '?', (skipped.get(raw || '?') || 0) + 1); continue; }
    // the area is the start of the first following line that has the job text (skips client name and phone)
    let area = '', cancelled = false;
    for (let j = i + 1; j < Math.min(i + 5, lines.length); j++) {
      const n = lines[j];
      if (ROW.test(n.trim())) break;
      if (/(❌|\t)\s*Cancel/i.test(n)) cancelled = true;        // cancelled jobs are left out
      if (n.includes('\t')) { area = n.split('\t')[0]; break; }
      const dot = /^(.{2,40}? · [A-Za-z ]{3,12}?)(?=\s[A-Z0-9/*]|\s*$)/.exec(n.trim());
      if (dot && !PHONE.test(n.trim())) { area = dot[1]; break; }
    }
    if (cancelled) { skipped.set('Cancelled jobs', (skipped.get('Cancelled jobs') || 0) + 1); continue; }
    rows.push({ technician: who.name, id: m[1], time: m[2].toUpperCase().replace(/\s?([AP]M)/, ' $1'), area: area.replace(/\s+/g, ' ').trim().slice(0, 60) });
  }
  return { rows, skipped: [...skipped] };
}

// Technician's jobs for one day; keeps the last copy on the phone for offline use.
export async function loadSchedule(tech, date) {
  const key = `schedule-${tech.id}-${date}`;
  try {
    const r = await fetch(`/api/schedule?date=${date}&name=${encodeURIComponent(tech.name)}`, { headers: { 'x-tech-pass': tech.k || '' }, cache: 'no-store' });
    if (r.status === 401) return { error: 'signin' };
    const d = await r.json();
    if (!d.ok) throw 0;
    const jobs = d.jobs.sort((a, b) => minutes(a.time) - minutes(b.time));
    db.set(key, jobs).catch(() => {});
    return { jobs };
  } catch {
    const saved = await db.get(key).catch(() => null);
    return saved ? { jobs: saved, offline: true } : { error: 'offline' };
  }
}
