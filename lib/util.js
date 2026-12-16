import { AFTER, NOW, PROBLEMS, RESULTS, UNITS, PAIRS, SMELL, noEffect } from './constants';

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

// The app decides the result from the answers
export function verdict(r) {
  if (r.now === 'more' || (r.now === 'same' && noEffect(r.after))) return 'none';
  if ((r.now === 'none' || r.now === 'less') && !noEffect(r.after)) return 'working';
  return 'partial';
}
// A bad answer needs a photo. Returns the reason, or '' when no photo is needed.
export function photoReason(r) {
  if (r.now === 'more') return 'insects are more';
  if (r.now === 'same') return 'insects are the same';
  if (r.after === 'nothing') return 'nothing happened';
  if (r.after === 'nocome') return 'insects did not come to it';
  if (r.problems?.length) return r.problems.map(p => PROBLEMS[p]?.label.toLowerCase()).join(', ');
  return '';
}
export const amountText = r => (r.amount ? `${r.amount} ${UNITS[r.unit]?.label || ''}`.trim() : '');
export const insectText = r => r.insect || (r.pests || []).join(', ');

export function stats(list) {
  const n = list.length;
  const working = list.filter(r => r.result === 'working').length;
  const partial = list.filter(r => r.result === 'partial').length;
  const none = list.filter(r => r.result === 'none').length;
  return { n, working, partial, none, pWorking: pct(working, n), due: list.filter(isDue).length,
    problems: list.filter(r => r.problems?.length).length };
}

export function groupBy(list, fn) {
  const m = new Map();
  list.forEach(r => [].concat(fn(r)).forEach(k => { if (!k) return; if (!m.has(k)) m.set(k, []); m.get(k).push(r); }));
  return [...m].sort((a, b) => b[1].length - a[1].length);
}

// the answer picked in one pair of question 5, e.g. pairText(r, 'smell') → 'Less smell'
export const pairText = (r, k) => {
  if (k === 'smell' && SMELL[r.smell]) return SMELL[r.smell].label;      // newer reviews: strong / little / no smell
  const x = PAIRS.find(q => q[0] === k); return (r.problems || []).includes(k) ? x[1] : x[3];
};
export const pairsText = r => PAIRS.map(([k]) => pairText(r, k)).join(' · ');
export const whereText = r => [r.time, r.area, r.job && 'Job ' + r.job].filter(Boolean).join(' · ');

const COLS = [
  ['date', 'Date'], ['time', 'Time'], ['area', 'Area'], ['job', 'Job'], ['techName', 'Technician'], ['chemical', 'Chemical'], ['insect', 'Insect'], ['amount', 'Amount'], ['unit', 'Unit'],
  ['after', 'Right after'], ['now', 'Infestation now'], ['smell', 'Smell'], ['stain', 'Stain'], ['irritation', 'Irritation'], ['comment', 'Comment'], ['result', 'Result'], ['photo', 'Photo'],
];
const show = (k, r) => k === 'result' ? RESULTS[r.result]?.label : k === 'after' ? AFTER[r.after]?.label : k === 'now' ? NOW[r.now]?.label
  : k === 'problems' ? (r.problems || []).map(p => PROBLEMS[p]?.label).join('; ') || 'No problem' : k === 'photo' ? (r.photo ? 'Yes' : 'No')
  : k === 'insect' ? insectText(r) : PAIRS.some(x => x[0] === k) ? pairText(r, k) : r[k];
const cell = v => { v = Array.isArray(v) ? v.join('; ') : String(v ?? ''); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
export const toCSV = list => '﻿' + [COLS.map(c => c[1]).join(','),
  ...list.map(r => COLS.map(([k]) => cell(show(k, r))).join(','))].join('\r\n');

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
    `${RESULTS[r.result]?.icon} ${r.chemical}: ${RESULTS[r.result]?.label}`,
    `   Insect: ${insectText(r)}${amountText(r) ? ' · Used: ' + amountText(r) : ''}`,
    whereText(r) && `   ${whereText(r)}`,
    `   Right after: ${AFTER[r.after]?.label || '-'} · Infestation now: ${NOW[r.now]?.label || '-'}`,
    `   ${pairsText(r)}`,
    r.comment && `   Comment: ${r.comment}`,
    `   Problem: ${(r.problems || []).map(p => PROBLEMS[p]?.label).join(', ') || 'No problem'}${r.photo ? ' · photo added' : ''}`,
  ].filter(Boolean).join('\n');
}
export const reportText = (list, techName) =>
  [`Akkad chemical review – ${techName} – ${today()}`, ...list.map(reviewText)].join('\n\n');

// Share the feedback with its photos when the phone allows it, otherwise the text
export async function shareReviews(list, techName) {
  const text = reportText(list, techName);
  try {
    const files = await Promise.all(list.filter(r => r.photo).map(async (r, i) =>
      new File([await (await fetch(r.photo)).blob()], `${r.chemical.replace(/\W+/g, '-')}-${i + 1}.jpg`, { type: 'image/jpeg' })));
    if (files.length && navigator.canShare?.({ files, text })) { await navigator.share({ files, text, title: 'Akkad chemical review' }); return 'shared'; }
  } catch (e) { if (e.name === 'AbortError') return 'cancel'; }
  return shareText(text, 'Akkad chemical review');
}
