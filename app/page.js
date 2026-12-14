'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Shell from '@/components/Shell';
import { useApp } from '@/components/AppProvider';
import ReviewRow from '@/components/ReviewRow';
import Icon, { Logo } from '@/components/Icon';
import { db, sortReviews } from '@/lib/db';
import { loadSchedule } from '@/lib/schedule';
import { greeting, initials, longDate, stats, today } from '@/lib/util';

const dayAfter = d => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + 1); return x.toISOString().slice(0, 10); };

export default function Home() {
  const { tech, signOut } = useApp();
  const router = useRouter();
  const [list, setList] = useState(null);
  const [day, setDay] = useState(today());
  const [sch, setSch] = useState(null);       // { jobs } or { error }

  useEffect(() => {
    if (tech) db.reviewsFor(tech.id).then(r => setList(sortReviews(r))).catch(() => setList([]));
  }, [tech]);
  useEffect(() => {
    if (!tech) return;
    let stop = false; setSch(null);
    loadSchedule(tech, day).then(r => { if (!stop) setSch(r); });
    return () => { stop = true; };
  }, [tech?.id, day]); // eslint-disable-line

  const open = j => { try { sessionStorage.setItem('akkad-job', JSON.stringify({ ...j, date: day })); } catch {} router.push('/check'); };
  const done = id => (list || []).filter(r => r.job === id).length;
  const s = stats(list || []);
  const jobs = sch?.jobs || [];
  return (
    <Shell>
      <div className="hd">
        <Logo />
        <div className="grow"><b>{greeting()}, {tech?.name.split(' ')[0]}</b><small>{longDate()}</small></div>
        <Link href="/me" className="av" aria-label="My profile">{initials(tech?.name)}</Link>
      </div>

      <h2>My schedule <span lang="ar" className="h2ar">جدولي</span></h2>
      <div className="chips" style={{ marginBottom: 10 }}>
        <button className={'chip' + (day === today() ? ' on' : '')} onClick={() => setDay(today())}>Today</button>
        <button className={'chip' + (day !== today() ? ' on' : '')} onClick={() => setDay(dayAfter(today()))}>Tomorrow</button>
        {sch?.jobs && <span className="count">{jobs.filter(j => done(j.id)).length} of {jobs.length} reviewed</span>}
      </div>
      {!sch && <p className="note">Loading…</p>}
      {sch?.error === 'signin' && <div className="empty"><b>Sign in again to see your schedule</b><button className="btn g" style={{ marginTop: 10 }} onClick={signOut}>Sign in</button></div>}
      {sch?.error === 'offline' && <div className="empty"><b>Could not load the schedule</b>Check the internet and open the app again.</div>}
      {sch?.jobs && !jobs.length && <div className="empty"><b>No jobs in the schedule for this day</b>The office adds the schedule.</div>}
      {sch?.offline && <p className="note">No internet – showing the saved schedule.</p>}
      <div className="jobs">
        {jobs.map(j => { const n = day === today() || done(j.id) ? done(j.id) : 0; return (
          <button key={j.id} className={'job' + (n ? ' ok' : '')} onClick={() => open(j)}>
            <span className="t">{j.time.replace(/ ?([AP]M)/i, '')}<small>{/pm/i.test(j.time) ? 'PM' : 'AM'}</small></span>
            <span className="grow"><b>{j.area || 'Area not set'}</b><small>Job {j.id}</small></span>
            {n ? <span className="st ok">✓ Reviewed{n > 1 ? ' ' + n : ''}</span> : <span className="st">Review<Icon n="chev" size={16} /></span>}
          </button>); })}
      </div>

      <div className="kp" style={{ marginTop: 18 }}>
        <div><b>{s.n}</b><small>My reviews</small></div>
        <div className="gn"><b>{s.n ? s.pWorking + '%' : '–'}</b><small>Working</small></div>
        <div><b>{s.problems}</b><small>Problems</small></div>
      </div>

      <h2>Recent reviews {list?.length > 0 && <Link href="/reviews">See all</Link>}</h2>
      {list && !list.length && <div className="empty"><b>No reviews yet</b>Tap a job in your schedule to review the chemical you used.</div>}
      <div>{(list || []).slice(0, 5).map(r => <ReviewRow key={r.id} r={r} />)}</div>
    </Shell>
  );
}
