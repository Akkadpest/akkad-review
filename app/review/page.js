'use client';
import { Fragment, Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import Shell from '@/components/Shell';
import { useApp } from '@/components/AppProvider';
import Icon from '@/components/Icon';
import { db } from '@/lib/db';
import { RESULTS } from '@/lib/constants';
import { isDue, reviewText, shareText } from '@/lib/util';

function Detail() {
  const { tech, toast } = useApp();
  const id = useSearchParams().get('id');
  const router = useRouter();
  const [r, setR] = useState(undefined);
  const [sure, setSure] = useState(false);

  useEffect(() => {
    if (tech && id) db.getReview(id).then(x => setR(x && x.techId === tech.id ? x : null)).catch(() => setR(null));
  }, [tech, id]);

  if (r === undefined) return <Shell back />;
  if (!r) return <Shell back title="Not found"><div className="empty"><b>This check is not on this phone</b><Link href="/reviews">Back to my checks</Link></div></Shell>;

  const res = RESULTS[r.result] || {};
  const info = [
    ['Date', r.date && new Date(r.date + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })], ['Customer', r.customer], ['Mobile', r.phone], ['Location', r.location], ['Property', r.property],
    ['Pest problem', (r.pests || []).join(', ')], ['Chemical', r.chemical], ['Method', r.method], ['Dose', r.dose],
    ['Days after', r.days], ['Activity', r.before && `${r.before} → ${r.after}`], ['How fast', r.speed],
    ['Dead pests', r.dead], ['Use again', r.reuse], ['Notes', r.notes],
    ['Follow-up', /^yes$/i.test(r.followUp || '') ? (r.followDate || 'Yes') + (r.followDone ? ' – done' : '') : 'No'],
  ].filter(([, v]) => v !== '' && v != null);

  const del = async () => {
    if (!sure) { setSure(true); return; }
    await db.delReview(r.id); toast('Check deleted'); router.replace('/reviews');
  };
  const done = async () => { const x = { ...r, followDone: true }; await db.putReview(x); setR(x); toast('Follow-up done'); };
  const share = async () => { const s = await shareText(reviewText(r), 'Chemical check'); if (s === 'copied') toast('Copied – paste in WhatsApp'); };
  const tel = (r.phone || '').replace(/[^\d+]/g, '');

  return (
    <Shell back title={r.customer} sub={`${r.chemical} · ${(r.pests || []).join(', ')}`}>
      <div className={`big ${res.c} ${res.c}-bg`}><i>{res.icon}</i><div><b>{res.label}</b>{r.speed && <span>{r.speed}</span>}</div></div>
      <div className="card"><dl className="info">{info.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}</dl></div>
      {r.photo && <img className="photo-big" src={r.photo} alt="Visit photo" />}
      <div className="btns" style={{ marginTop: 14 }}>
        <button className="btn g sm" onClick={share}><Icon n="share" size={18} />Share</button>
        {tel && <a className="btn o sm" href={`tel:${tel}`}><Icon n="phone" size={18} />Call</a>}
        {isDue(r) && <button className="btn o sm" onClick={done}>Follow-up done</button>}
        <Link className="btn sm" href={`/check?id=${encodeURIComponent(r.id)}`}><Icon n="edit" size={18} />Edit</Link>
        <button className="btn r sm" onClick={del}><Icon n="trash" size={18} />{sure ? 'Tap again to delete' : 'Delete'}</button>
      </div>
    </Shell>
  );
}

export default function Page() {
  return <Suspense fallback={<div className="splash" />}><Detail /></Suspense>;
}
