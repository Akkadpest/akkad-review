'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Shell from '@/components/Shell';
import { useApp } from '@/components/AppProvider';
import Icon from '@/components/Icon';
import { db } from '@/lib/db';
import { syncPending } from '@/lib/sync';
import { initials, shareFile, stats, toCSV, today, download } from '@/lib/util';

export default function Me() {
  const { tech, signOut, toast } = useApp();
  const router = useRouter();
  const [list, setList] = useState([]);
  const [install, setInstall] = useState(null);
  const [confirmOut, setConfirmOut] = useState(false);
  const fileRef = useRef();

  const load = () => tech && db.reviewsFor(tech.id).then(setList).catch(() => {});
  useEffect(() => { load(); }, [tech]); // eslint-disable-line
  useEffect(() => {
    const f = e => { e.preventDefault(); setInstall(e); };
    addEventListener('beforeinstallprompt', f);
    return () => removeEventListener('beforeinstallprompt', f);
  }, []);

  const s = stats(list);
  const waiting = list.filter(r => !r.synced).length;
  const sendNow = async () => {
    const r = await syncPending(); await load();
    toast(r.off ? 'The office sheet is not connected yet' : r.sent ? `Sent ${r.sent} to office` : navigator.onLine ? 'Could not send – try again later' : 'No internet – will send later');
  };
  const name = tech ? tech.name.replace(/\s+/g, '-').toLowerCase() : 'me';

  const csv = async () => {
    if (!list.length) return toast('No reviews to export');
    const r = await shareFile(`akkad-reviews-${name}-${today()}.csv`, toCSV(list), 'text/csv');
    if (r === 'downloaded') toast('Excel file downloaded');
  };
  const backup = () => { download(`akkad-backup-${name}-${today()}.json`, JSON.stringify({ app: 'akkad-review', techId: tech.id, reviews: list }), 'application/json'); toast('Backup saved'); };
  const restore = async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!Array.isArray(d.reviews)) throw 0;
      let n = 0;
      for (const r of d.reviews) if (r?.id && r.chemical) { await db.putReview({ ...r, techId: tech.id, techName: tech.name }); n++; }
      await load(); toast(`Restored ${n} reviews`);
    } catch { toast('Not a valid backup file'); }
  };

  return (
    <Shell>
      <div className="hd" style={{ marginTop: 14 }}>
        <span className="av lg">{initials(tech?.name)}</span>
        <div className="grow"><b style={{ fontSize: 24 }}>{tech?.name}</b><small>{tech?.role}</small></div>
      </div>
      <div className="kp">
        <div><b>{s.n}</b><small>Reviews</small></div>
        <div className="gn"><b>{s.n ? s.pWorking + '%' : '–'}</b><small>Working</small></div>
        <div><b>{s.problems}</b><small>Problems</small></div>
      </div>

      <h2>My data</h2>
      <div className="menu">
        <button onClick={sendNow} disabled={!waiting}><Icon n="share" />{waiting ? `Send ${waiting} waiting ${waiting === 1 ? 'review' : 'reviews'} to office` : 'All reviews are sent to office ✓'}<Icon n="chev" /></button>
        <button onClick={csv}><Icon n="download" />Send my reviews to office (Excel)<Icon n="chev" /></button>
        <button onClick={backup}><Icon n="download" />Save backup file<Icon n="chev" /></button>
        <button onClick={() => fileRef.current.click()}><Icon n="share" />Restore from backup<Icon n="chev" /></button>
        <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={restore} />
      </div>
      <p className="note">Reviews are saved on this phone and sent to the office automatically when there is internet.</p>

      <h2>More</h2>
      <div className="menu">
        <Link href="/team"><Icon n="team" />Our team<Icon n="chev" /></Link>
        <Link href="/admin"><Icon n="lock" />Admin<Icon n="chev" /></Link>
        {install && <button onClick={async () => { install.prompt(); await install.userChoice; setInstall(null); }}><Icon n="download" />Install app on this phone<Icon n="chev" /></button>}
        <button onClick={() => { if (confirmOut) { signOut(); router.replace('/login'); } else setConfirmOut(true); }}><Icon n="logout" />{confirmOut ? 'Tap again – you will need your link to sign in' : 'Sign out'}<Icon n="chev" /></button>
      </div>
    </Shell>
  );
}
