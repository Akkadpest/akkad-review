'use client';
import { useEffect, useState } from 'react';
import Shell from '@/components/Shell';
import { useApp } from '@/components/AppProvider';
import ReviewRow from '@/components/ReviewRow';
import { db, sortReviews } from '@/lib/db';
import { insectText } from '@/lib/util';

const FILTERS = [['', 'All'], ['working', 'Working'], ['partial', 'Partly'], ['none', 'Not working'], ['photo', 'With photo']];

export default function Reviews() {
  const { tech } = useApp();
  const [list, setList] = useState(null);
  const [q, setQ] = useState('');
  const [fr, setFr] = useState('');

  useEffect(() => { if (tech) db.reviewsFor(tech.id).then(r => setList(sortReviews(r))).catch(() => setList([])); }, [tech]);

  const s = q.toLowerCase().trim();
  const rows = (list || []).filter(r =>
    (!s || [r.chemical, insectText(r), r.date].join(' ').toLowerCase().includes(s)) &&
    (!fr || (fr === 'photo' ? !!r.photo : r.result === fr)));

  return (
    <Shell title="My reviews" sub="Saved on this phone, only for you">
      <input id="search" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search chemical or insect…" />
      <div className="tabs" style={{ marginTop: 10 }}>
        {FILTERS.map(([k, l]) => <button key={k} className={fr === k ? 'on' : ''} onClick={() => setFr(k)}>{l}</button>)}
      </div>
      {list && !rows.length && <div className="empty"><b>{list.length ? 'Nothing found' : 'No reviews yet'}</b>{list.length ? 'Try another search.' : 'Your saved reviews will show here.'}</div>}
      <div>{rows.map(r => <ReviewRow key={r.id} r={r} />)}</div>
    </Shell>
  );
}
