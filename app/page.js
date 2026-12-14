'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Shell from '@/components/Shell';
import { useApp } from '@/components/AppProvider';
import ReviewRow from '@/components/ReviewRow';
import Icon, { Logo } from '@/components/Icon';
import { db, sortReviews } from '@/lib/db';
import { greeting, initials, longDate, stats } from '@/lib/util';

export default function Home() {
  const { tech } = useApp();
  const [list, setList] = useState(null);

  useEffect(() => {
    if (tech) db.reviewsFor(tech.id).then(r => setList(sortReviews(r))).catch(() => setList([]));
  }, [tech]);

  const s = stats(list || []);
  return (
    <Shell>
      <div className="hd">
        <Logo />
        <div className="grow"><b>{greeting()}, {tech?.name.split(' ')[0]}</b><small>{longDate()}</small></div>
        <Link href="/me" className="av" aria-label="My profile">{initials(tech?.name)}</Link>
      </div>

      <Link href="/check" className="cta"><span><Icon n="plus" /></span>New chemical check</Link>

      <div className="kp">
        <div><b>{s.n}</b><small>My checks</small></div>
        <div className="gn"><b>{s.n ? s.pWorking + '%' : '–'}</b><small>Working</small></div>
        <div><b>{s.due}</b><small>Follow-ups</small></div>
      </div>

      <h2>Recent checks {list?.length > 0 && <Link href="/reviews">See all</Link>}</h2>
      {list && !list.length && (
        <div className="empty"><b>No checks yet</b>After a treatment, tap “New chemical check” to record if the chemical is working.</div>
      )}
      <div>{(list || []).slice(0, 5).map(r => <ReviewRow key={r.id} r={r} />)}</div>
    </Shell>
  );
}
