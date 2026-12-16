'use client';
import { Fragment, Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import Shell from '@/components/Shell';
import { useApp } from '@/components/AppProvider';
import Icon from '@/components/Icon';
import { db } from '@/lib/db';
import { AFTER, NOW, PROBLEMS, RESULTS } from '@/lib/constants';
import { amountText, insectText, pairText, shareReviews } from '@/lib/util';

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
  if (!r) return <Shell back title="Not found"><div className="empty"><b>This review is not on this phone</b><Link href="/reviews">Back to my reviews</Link></div></Shell>;

  const res = RESULTS[r.result] || {};
  const info = [
    ['Date', r.date && new Date(r.date + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })],
    ['Job', r.job], ['Time', r.time], ['Area', r.area],
    ['Insect', insectText(r)], ['Amount used', amountText(r)], ['Right after', AFTER[r.after]?.label], ['Infestation now', NOW[r.now]?.label],
    ['Smell', pairText(r, 'smell')], ['Stain', pairText(r, 'stain')], ['Irritation', pairText(r, 'irritation')], ['Comment', r.comment],
  ].filter(([, v]) => v);

  const del = async () => {
    if (!sure) { setSure(true); return; }
    await db.delReview(r.id); toast('Review deleted'); router.replace('/reviews');
  };
  const share = async () => { const s = await shareReviews([r], tech.name); if (s === 'copied') toast('Copied – paste in WhatsApp'); };

  return (
    <Shell back title={r.chemical}>
      <div className={`big ${res.c} ${res.c}-bg`}><i>{res.icon}</i><div><b>{res.label}</b><span className="ar" style={{ color: 'inherit' }}>{res.ar}</span></div></div>
      <div className="card"><dl className="info">{info.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}</dl></div>
      <p className="note"><span className={r.synced ? 'sent' : 'wait'}>{r.synced ? 'Sent to office ✓' : 'Waiting to send to office'}</span></p>
      {r.photo && <img className="photo-big" src={r.photo} alt="Photo" />}
      <div className="btns" style={{ marginTop: 14 }}>
        <button className="btn g sm" onClick={share}><Icon n="share" size={18} />Share</button>
        <button className="btn r sm" onClick={del}><Icon n="trash" size={18} />{sure ? 'Tap again to delete' : 'Delete'}</button>
      </div>
    </Shell>
  );
}

export default function Page() {
  return <Suspense fallback={<div className="splash" />}><Detail /></Suspense>;
}
