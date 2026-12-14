import { LEVELS, RESULTS } from './constants';

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const fmtDate = s => {
  if (!s) return '';
  if (s === today()) return 'Today';
  return new Date(s + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};
export const longDate = () => new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
export const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const initials = n => (n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
export const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);
export const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
export const isDue = r => /^yes$/i.test(r.followUp || '') && !r.followDone;

// How many activity levels the pests dropped (e.g. High -> Low = 2)
export const drop = r => {
  const b = LEVELS.indexOf(r.before), a = LEVELS.indexOf(r.after);
  return b < 0 || a < 0 ? null : b - a;
};

export function stats(list) {
  const n = list.length;
  const working = list.filter(r => r.result === 'working').length;
  const partial = list.filter(r => r.result === 'partial').length;
  const none = list.filter(r => r.result === 'none').length;
  const drops = list.map(drop).filter(x => x != null);
  return { n, working, partial, none, pWorking: pct(working, n), due: list.filter(isDue).length,
    avgDrop: drops.length ? (drops.reduce((s, x) => s + x, 0) / drops.length).toFixed(1) : '–' };
}

export function groupBy(list, fn) {
  const m = new Map();
  list.forEach(r => [].concat(fn(r)).forEach(k => { if (!k) return; if (!m.has(k)) m.set(k, []); m.get(k).push(r); }));
  return [...m].sort((a, b) => b[1].length - a[1].length);
}

const COLS = [
  ['date', 'Date'], ['techName', 'Technician'], ['customer', 'Customer'], ['phone', 'Mobile'], ['location', 'Location'],
  ['property', 'Property'], ['pests', 'Pest problem'], ['chemical', 'Chemical'], ['method', 'Method'], ['dose', 'Dose'],
  ['days', 'Days since treatment'], ['before', 'Activity before'], ['after', 'Activity now'], ['result', 'Is it working'],
  ['speed', 'How fast'], ['dead', 'Dead pests found'], ['reuse', 'Use again'], ['notes', 'Technician notes'],
  ['followUp', 'Follow-up'], ['followDate', 'Follow-up date'],
];
const cell = v => { v = Array.isArray(v) ? v.join('; ') : String(v ?? ''); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
export const toCSV = list => '﻿' + [COLS.map(c => c[1]).join(','),
  ...list.map(r => COLS.map(([k]) => cell(k === 'result' ? RESULTS[r[k]]?.label : r[k])).join(','))].join('\r\n');

export function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function shareFile(name, text, type) {
  const file = new File([text], name, { type });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancel'; }
  }
  download(name, text, type); return 'downloaded';
}

export async function shareText(text, title) {
  if (navigator.share) { try { await navigator.share({ title, text }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancel'; } }
  try { await navigator.clipboard.writeText(text); return 'copied'; } catch { window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank'); return 'wa'; }
}

export function reviewText(r) {
  return [
    `Akkad chemical check – ${r.date}`,
    `Chemical: ${r.chemical}${r.method ? ' (' + r.method + ')' : ''}${r.dose ? ' – ' + r.dose : ''}`,
    `Problem: ${(r.pests || []).join(', ')} at ${r.property || ''} ${r.location || ''}`.trim(),
    `Activity: ${r.before} → ${r.after}${r.days !== '' && r.days != null ? ` after ${r.days} days` : ''}`,
    `Result: ${RESULTS[r.result]?.label}${r.speed ? ' – ' + r.speed : ''}`,
    r.dead && `Dead pests found: ${r.dead}`,
    r.reuse && `Use again for this problem: ${r.reuse}`,
    r.notes && `Notes: ${r.notes}`,
    `Customer: ${r.customer}${r.phone ? ' ' + r.phone : ''}`,
    `Technician: ${r.techName}`,
  ].filter(Boolean).join('\n');
}
