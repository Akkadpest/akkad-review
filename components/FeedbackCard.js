'use client';
import { useEffect, useState } from 'react';
import { AFTER, NOW, RESULTS } from '@/lib/constants';
import { amountText, fmtDate, insectText, pairsText, whereText } from '@/lib/util';

// A photo kept in the office Google Drive, loaded through the app (admin only)
function DrivePhoto({ url }) {
  const [src, setSrc] = useState('');
  const [bad, setBad] = useState(false);
  const id = (url.match(/\/d\/([\w-]+)/) || url.match(/[?&]id=([\w-]+)/) || [])[1];
  useEffect(() => {
    if (!id) { setBad(true); return; }
    let made = '', stop = false;
    fetch('/api/photo?id=' + id, { headers: { 'x-admin-pin': sessionStorage.getItem('akkad-admin-pin') || '' } })
      .then(r => { if (!r.ok) throw 0; return r.blob(); })
      .then(b => { if (stop) return; made = URL.createObjectURL(b); setSrc(made); })
      .catch(() => setBad(true));
    return () => { stop = true; if (made) URL.revokeObjectURL(made); };
  }, [id]);
  if (bad) return <a className="btn sm o" href={url} target="_blank" rel="noopener">Photo</a>;
  if (!src) return <span className="ph" aria-label="Loading photo" />;
  return <a href={src} target="_blank" rel="noopener"><img src={src} alt="Photo from technician" /></a>;
}

// One review with all its answers (used in admin reports)
export default function FeedbackCard({ r, big }) {
  const res = RESULTS[r.result] || {};
  return (
    <div className={'fb' + (big ? ' big' : '')}>
      <span className={`c ${res.c}-bg`}>{res.icon}</span>
      <div className="grow">
        <b>{r.chemical}</b>
        {[r.techName, fmtDate(r.date), whereText(r)].filter(Boolean).join(' · ')}<br />
        {[insectText(r), amountText(r), AFTER[r.after]?.label, NOW[r.now] && 'Now: ' + NOW[r.now].label].filter(Boolean).join(' · ')}<br />
        {pairsText(r)}
        {r.comment && <span className="cm">“{r.comment}”</span>}
      </div>
      {r.photo ? <a href={r.photo} target="_blank" rel="noopener"><img src={r.photo} alt="Photo from technician" /></a>
        : r.photoUrl ? <DrivePhoto url={r.photoUrl} /> : null}
    </div>
  );
}
