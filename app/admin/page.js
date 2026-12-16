'use client';
import { Fragment, useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
import ChemCard from '@/components/ChemCard';
import Icon, { ProductPic } from '@/components/Icon';
import PinPad from '@/components/PinPad';
import { db, sortReviews } from '@/lib/db';
import { PESTS, RESULTS, TYPES, UNITS, unitFor } from '@/lib/constants';
import FeedbackCard from '@/components/FeedbackCard';
import { removeItem, saveItem, setAdminPin } from '@/lib/settings';
import { parseSchedule } from '@/lib/schedule';
import { fmtDate, groupBy, initials, shareFile, shareText, stats, toCSV, today, uid } from '@/lib/util';
import { linkMessage, makeLink } from '@/lib/link';

const emptyChem = { name: '', actives: '', type: 'SC', size: '', dose: '', use: '', reg: '', image: '', unit: '', pests: [] };
const emptyTech = { name: '', role: 'Technician', active: true };

export default function Admin() {
  const { ready, adminPin, chemicals, team, refresh, toast } = useApp();
  const router = useRouter();
  const [ok, setOk] = useState(false);
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const [tab, setTab] = useState('sch');
  const [edit, setEdit] = useState(null);   // {kind, item}
  const [menu, setMenu] = useState(null);   // technician whose options are open
  const [all, setAll] = useState([]);
  const [sureNew, setSureNew] = useState(false);
  const [shared, setShared] = useState(false);
  const [src, setSrc] = useState('');
  const [day, setDay] = useState('');             // '' = all days

  useEffect(() => { try { setOk(sessionStorage.getItem('akkad-admin') === '1'); } catch {} }, []);
  // One PIN for all phones when ADMIN_PIN is set in Vercel; otherwise the PIN saved on this device.
  useEffect(() => { fetch('/api/admin').then(r => r.json()).then(d => setShared(!!d.shared)).catch(() => {}); }, []);
  useEffect(() => {
    if (pin.length < 4) return;
    let stop = false;
    const pass = () => { setOk(true); try { sessionStorage.setItem('akkad-admin', '1'); sessionStorage.setItem('akkad-admin-pin', pin); } catch {} };
    const fail = m => { setErr(m); setPin(''); };
    (async () => {
      let d = null;
      try { d = await (await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin }) })).json(); } catch {}
      if (stop) return;
      if (d && d.shared) { setShared(true); return d.ok ? pass() : fail('Wrong PIN'); }
      if (!d && shared) return fail('No internet – admin needs internet');
      return pin === adminPin ? pass() : fail('Wrong PIN');
    })();
    return () => { stop = true; };
  }, [pin]); // eslint-disable-line react-hooks/exhaustive-deps
  // Reports: every technician's reviews from the Google Sheet, plus any saved on this device
  const loadAll = useCallback(async () => {
    const local = await db.allReviews().catch(() => []);
    let remote = [], state = 'device';
    try {
      const r = await fetch('/api/feedback', { headers: { 'x-admin-pin': sessionStorage.getItem('akkad-admin-pin') || '' }, cache: 'no-store' });
      const d = await r.json();
      if (d.ok) { remote = d.reviews; state = 'sheet'; } else state = d.error || 'device';
    } catch { state = 'offline'; }
    const ids = new Set(local.map(r => r.id));
    const byName = n => chemicals.find(c => c.name === n)?.id || '';
    setAll(sortReviews([...local, ...remote.filter(r => !ids.has(r.id)).map(r => ({ ...r, chemicalId: byName(r.chemical) }))]));
    setSrc(state);
  }, [chemicals]);
  useEffect(() => { if (ok && ready) loadAll(); }, [ok, ready, loadAll]);

  if (!ready) return <div className="splash" />;

  if (!ok) return (
    <main className="page">
      <div className="ptitle"><button className="iconbtn" onClick={() => router.back()} aria-label="Back"><Icon n="back" /></button>
        <div className="grow"><h1>Admin</h1><p className="mut">Enter the admin PIN</p></div></div>
      <PinPad value={pin} onChange={v => { setPin(v); setErr(''); }} dark />
      <p className="err" style={{ color: 'var(--red)' }}>{err}</p>
      {!shared && adminPin === '1234' && <p className="note" style={{ textAlign: 'center' }}>First time? The PIN is 1234. Change it in Settings.</p>}
    </main>
  );

  const save = async () => {
    const { kind, item } = edit;
    if (!item.name.trim()) return toast('Enter a name');
    const id = item.id || uid(kind === 'chem' ? 'c' : 't');
    await saveItem(kind === 'chem' ? 'chemicals' : 'team', { ...item, name: item.name.trim(), id });
    await refresh(); setEdit(null); toast(kind === 'team' && !item.id ? 'Saved – now send the login link' : 'Saved');
  };
  const remove = async () => {
    const { kind, item } = edit;
    await removeItem(kind === 'chem' ? 'chemicals' : 'team', item.id);
    await refresh(); setEdit(null); toast('Removed');
  };
  const set = (k, v) => setEdit(e => ({ ...e, item: { ...e.item, [k]: v } }));

  const pickPhoto = async (e, done) => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    try {
      const img = await createImageBitmap(file);
      const k = Math.min(1, 480 / img.height);
      const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      done(c.toDataURL('image/webp', 0.8));
    } catch { toast('Could not read that photo'); }
  };
  const sendLink = async t => {
    const link = makeLink(t);
    const r = await shareText(linkMessage(t, link), 'Akkad login link');
    if (r === 'copied') toast('Link copied – paste it in WhatsApp');
  };
  const newLink = async () => {
    if (!sureNew) { setSureNew(true); return; }
    const item = { ...(edit ? edit.item : menu), lv: Date.now() };
    await saveItem('team', item); await refresh();
    if (edit) setEdit({ kind: 'team', item }); else setMenu(item);
    setSureNew(false);
    toast('New link ready – send it to the technician');
  };
  const waLink = t => window.open('https://wa.me/?text=' + encodeURIComponent(linkMessage(t, makeLink(t))), '_blank');
  const closeMenu = () => { setMenu(null); setSureNew(false); };
  const copyLink = async t => {
    try { await navigator.clipboard.writeText(makeLink(t)); toast('Link copied'); } catch { toast('Copy not allowed – use Send link'); }
  };

  // ----- edit form -----
  if (edit) {
    const { kind, item } = edit;
    return (
      <main className="page">
        <div className="ptitle"><button className="iconbtn" onClick={() => { setEdit(null); setSureNew(false); }} aria-label="Back"><Icon n="back" /></button>
          <div className="grow"><h1>{item.id ? 'Edit' : 'Add'} {kind === 'chem' ? 'chemical' : 'technician'}</h1></div></div>
        {kind === 'chem' ? <>
          <div className="fl">Product name</div><input id="c-name" value={item.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Midos Energy Forte" />
          <div className="fl">Active ingredients</div><input id="c-act" value={item.actives} onChange={e => set('actives', e.target.value)} placeholder="e.g. Imidacloprid 24%" />
          <div className="two">
            <div><div className="fl">Formulation</div><select id="c-type" value={item.type} onChange={e => set('type', e.target.value)}>{TYPES.map(t => <option key={t}>{t}</option>)}</select></div>
            <div><div className="fl">Pack size</div><input id="c-size" value={item.size} onChange={e => set('size', e.target.value)} placeholder="e.g. 250 ml" /></div>
          </div>
          <div className="fl">Registration number</div><input id="c-reg" value={item.reg} onChange={e => set('reg', e.target.value)} placeholder="e.g. DXB-AD-140-…" />
          <div className="fl">Product photo</div>
          <div className="photo">
            <ProductPic c={item} w={40} />
            <label className="filebtn"><Icon n="camera" />{item.image ? 'Change photo' : 'Add photo'}<input type="file" accept="image/*" onChange={e => pickPhoto(e, v => set('image', v))} /></label>
            {item.image && <button type="button" className="btn sm o" onClick={() => set('image', '')}>Remove</button>}
          </div>
          <div className="fl">Technicians answer “How much did you use?” in</div>
          <div className="chips">{Object.entries(UNITS).map(([k, u]) => <button key={k} type="button" className={'chip' + (unitFor(item) === k ? ' on' : '')} onClick={() => set('unit', k)}>{u.label} ({u.steps[0]}–{u.steps[5]})</button>)}</div>
          <div className="fl">Dose guide</div><input id="c-dose" value={item.dose} onChange={e => set('dose', e.target.value)} placeholder="e.g. 10 ml in 1 L water" />
          <div className="fl">Description</div><textarea id="c-use" value={item.use} onChange={e => set('use', e.target.value)} placeholder="How it works, where to use" />
          <div className="fl">Insects shown to the technician (first 5)</div>
          <div className="chips">{PESTS.map(p => { const on = item.pests.includes(p); return <button key={p} type="button" className={'chip' + (on ? ' on' : '')} onClick={() => set('pests', on ? item.pests.filter(x => x !== p) : [...item.pests, p])}>{p}</button>; })}</div>
        </> : <>
          <div className="fl">Name</div><input id="t-name" value={item.name} onChange={e => set('name', e.target.value)} placeholder="Technician name" />
          <div className="fl">Role</div><select id="t-role" value={item.role} onChange={e => set('role', e.target.value)}>{['Technician', 'Senior technician', 'Supervisor', 'Engineer', 'Manager'].map(r => <option key={r}>{r}</option>)}</select>
          <div className="fl">Status</div>
          <div className="chips">{[['Active', true], ['Not active', false]].map(([l, v]) => <button key={l} type="button" className={'chip' + (item.active === v ? ' on' : '')} onClick={() => set('active', v)}>{l}</button>)}</div>
          {item.active === false && <p className="note">A technician who is not active is signed out and their link stops working once the team list is updated on GitHub.</p>}
          {item.id && <>
            <div className="fl">Login link</div>
            <div className="linkbox">{makeLink(item)}</div>
            <div className="btns"><button type="button" className="btn g sm" onClick={() => sendLink(item)}><Icon n="share" size={18} />Send link</button><button type="button" className="btn o sm" onClick={() => copyLink(item)}><Icon n="copy" size={18} />Copy link</button><button type="button" className="btn o sm" onClick={newLink}><Icon n="refresh" size={18} />{sureNew ? 'Tap again to make a new link' : 'New link'}</button></div>
            <p className="note">“New link” makes a fresh link for this technician. The old link stops working on every phone after you update the team list on GitHub (Settings → Copy team list).</p>
          </>}
        </>}
        <div className="bar">
          {item.id && <button className="btn r" onClick={remove}>Remove</button>}
          <button className="btn g" onClick={save}>Save</button>
        </div>
      </main>
    );
  }

  // ----- reports -----
  // Reports can show one day or all days
  const days = [...new Set(all.map(r => r.date).filter(Boolean))].sort().reverse();
  const shown = day && days.includes(day) ? all.filter(r => r.date === day) : all;
  const s = stats(shown);
  const byTech = groupBy(shown, r => r.techName);
  const exportAll = async () => {
    if (!all.length) return toast('No reviews on this device');
    const r = await shareFile(`akkad-all-reviews-${today()}.csv`, toCSV(all), 'text/csv');
    if (r === 'downloaded') toast('Excel file downloaded');
  };
  const copyJSON = async (name, data) => {
    try { await navigator.clipboard.writeText(JSON.stringify(data, null, 2)); toast(`Copied – paste into data/${name}.json on GitHub`); }
    catch { toast('Copy not allowed on this browser'); }
  };

  return (
    <main className="page">
      <div className="ptitle"><button className="iconbtn" onClick={() => router.back()} aria-label="Back"><Icon n="back" /></button>
        <div className="grow"><h1>Admin</h1><p className="mut">Manage what technicians see</p></div></div>
      <div className="tabs">
        {[['sch', 'Schedule'], ['rep', 'Reports'], ['team', 'Team'], ['chem', 'Chemicals'], ['set', 'Settings']].map(([k, l]) =>
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
      </div>

      {tab === 'sch' && <Schedule team={team} toast={toast} />}

      {tab === 'chem' && <>
        {chemicals.map(c => (
          <ChemCard key={c.id} c={c} reviews={all.filter(r => r.chemicalId === c.id)}>
            <button className="btn sm o" onClick={() => setEdit({ kind: 'chem', item: { ...emptyChem, ...c } })}>Edit</button>
          </ChemCard>
        ))}
        <button className="btn g full" onClick={() => setEdit({ kind: 'chem', item: { ...emptyChem } })}>+ Add chemical</button>
      </>}

      {tab === 'team' && <>
        <div className="menu">
          {team.map(t => (
            <button key={t.id} className="trow" onClick={() => { setMenu({ ...emptyTech, ...t }); setSureNew(false); }}>
              <span className="av">{initials(t.name)}</span>
              <span className="grow">{t.name}<small>{t.role}{t.active === false ? ' · not active' : ''}</small></span>
              <Icon n="chev" size={20} />
            </button>
          ))}
          {!team.length && <p className="note" style={{ padding: '12px 0' }}>No technicians yet. Add your Akkad team below.</p>}
        </div>
        <button className="btn g full" style={{ marginTop: 12 }} onClick={() => setEdit({ kind: 'team', item: { ...emptyTech } })}>+ Add technician</button>
        <p className="note">Everyone uses the same address: <b>{typeof location !== 'undefined' ? location.origin : ''}</b>. The technician writes their name and the technician password (123 unless you set TECH_PASSWORD in Vercel). You can also tap a name here to send a personal link that signs in without the password.</p>
        {menu && <div className="sheetbg" onClick={closeMenu}>
          <div className="sheet" role="dialog" aria-label={`Options for ${menu.name}`} onClick={e => e.stopPropagation()}>
            <div className="sheethead"><span className="av">{initials(menu.name)}</span><b className="grow">{menu.name}<small>{menu.role}{menu.active === false ? ' · not active' : ''}</small></b>
              <button className="iconbtn" onClick={closeMenu} aria-label="Close">✕</button></div>
            {menu.active !== false && <>
              <button className="sopt" onClick={() => waLink(menu)}><Icon n="share" />Send link by WhatsApp</button>
              <button className="sopt" onClick={() => copyLink(menu)}><Icon n="copy" />Copy link</button>
              <button className="sopt" onClick={() => window.open(makeLink(menu), '_blank')}><Icon n="plus" />Open as {menu.name} (test a review)</button>
              <button className="sopt" onClick={newLink}><Icon n="refresh" />{sureNew ? 'Tap again to make a new link' : 'Make a new link'}</button>
            </>}
            <button className="sopt" onClick={() => { setEdit({ kind: 'team', item: menu }); setMenu(null); }}><Icon n="edit" />Edit name / active</button>
          </div>
        </div>}
      </>}

      {tab === 'rep' && <>
        <a href="/chemicals.html" className="btn g full" style={{ marginBottom: 12, textDecoration: 'none', display: 'block', textAlign: 'center' }}>📊 Chemical results dashboard</a>
        <div className="days" role="group" aria-label="Choose the day">
          <button className={'chip' + (shown === all ? ' on' : '')} onClick={() => setDay('')}>All days<small>{all.length}</small></button>
          {days.map(d => <button key={d} className={'chip' + (shown !== all && day === d ? ' on' : '')} onClick={() => setDay(d)}>{fmtDate(d)}<small>{all.filter(r => r.date === d).length}</small></button>)}
        </div>
        <div className="kp">
          <div><b>{s.n}</b><small>Reviews</small></div>
          <div className="gn"><b>{s.n ? s.pWorking + '%' : '–'}</b><small>Working</small></div>
          <div><b>{s.problems}</b><small>Problems</small></div>
        </div>
        <p className="note">{{
          sheet: 'All technicians – from your Google Sheet.',
          need_pin: 'Showing this device only. To see all technicians here, add ADMIN_PIN in Vercel.',
          wrong_pin: 'Showing this device only. Lock admin (Settings) and enter the PIN again.',
          not_configured: 'Showing this device only. SHEETS_URL is not set in Vercel.',
          old_script: 'Showing this device only. Update the Google Sheet script (paste the new Code.gs and deploy a new version).',
          sheet_unreachable: 'Showing this device only. Could not reach the Google Sheet.',
          offline: 'Showing this device only. No internet.',
        }[src] || 'Loading…'} <button className="lnk" onClick={loadAll}>Refresh</button></p>
        <h2>By technician{shown !== all ? ' · ' + fmtDate(day) : ''}</h2>
        <p className="note" style={{ marginTop: -4 }}>Tap a name to see all their reviews and photos.</p>
        {byTech.map(([n, rs]) => { const t = stats(rs); return (
          <details key={n} className="tech">
            <summary><span className="av">{initials(n)}</span><span className="grow"><b>{n}</b><small>{t.n} {t.n === 1 ? 'review' : 'reviews'} · {t.working} working · {t.partial} partly · {t.none} not working{rs.some(r => r.photo || r.photoUrl) ? ' · ' + rs.filter(r => r.photo || r.photoUrl).length + (rs.filter(r => r.photo || r.photoUrl).length === 1 ? ' photo' : ' photos') : ''}</small></span><b className="pc">{t.pWorking}%</b></summary>
            <TechReviews rs={rs} />
          </details>); })}
        {!byTech.length && <p className="note">No reviews yet.</p>}
        <h2>By chemical</h2>
        {chemicals.map(c => <ChemCard key={c.id} c={c} reviews={shown.filter(r => r.chemicalId === c.id)} />)}
        <h2>By result</h2>
        <div className="menu">
          {Object.entries(RESULTS).map(([k, r]) => <div key={k} className="row"><span className={'dot ' + r.c} /><span className="grow"><b>{r.label}</b></span><span className="r">{shown.filter(x => x.result === k).length}</span></div>)}
        </div>
        <button className="btn g full" style={{ marginTop: 14 }} onClick={exportAll}><Icon n="download" size={18} />Export all to Excel</button>
      </>}

      {tab === 'set' && <AdminSettings shared={shared} toast={toast} refresh={refresh} copyJSON={copyJSON} chemicals={chemicals} team={team}
        lock={() => { try { sessionStorage.removeItem('akkad-admin'); } catch {} setOk(false); setPin(''); }} />}
    </main>
  );
}

function AdminSettings({ shared, toast, refresh, copyJSON, chemicals, team, lock }) {
  const [p1, setP1] = useState('');
  const change = async () => {
    if (!/^\d{4}$/.test(p1)) return toast('PIN must be 4 numbers');
    await setAdminPin(p1); await refresh(); setP1(''); toast('Admin PIN changed');
  };
  return <>
    <h2>Admin PIN</h2>
    {shared ? <p className="note">One PIN is used on every phone. To change it: Vercel → Settings → Environment Variables → <b>ADMIN_PIN</b>, then Redeploy.</p> : <>
    <div className="two">
      <input id="newpin" inputMode="numeric" maxLength={4} value={p1} onChange={e => setP1(e.target.value.replace(/\D/g, ''))} placeholder="New 4-digit PIN" />
      <button className="btn" onClick={change}>Change PIN</button>
    </div>
    <p className="note">This PIN is only for this device. For one PIN on every phone, add <b>ADMIN_PIN</b> (4 numbers) in Vercel.</p></>}

    <Check />

    <h2>Send to every phone</h2>
    <p className="note">Changes here are saved on this device. To give every technician the same chemicals and team, copy the list and paste it into the file on GitHub. Vercel updates the app for everyone.</p>
    <div className="btns" style={{ marginTop: 10 }}>
      <button className="btn o sm" onClick={() => copyJSON('chemicals', chemicals)}>Copy chemicals list</button>
      <button className="btn o sm" onClick={() => copyJSON('team', team)}>Copy team list</button>
    </div>
    <p className="note">Files: <b>data/chemicals.json</b> and <b>data/team.json</b></p>

    <h2>Session</h2>
    <button className="btn r full" onClick={lock}><Icon n="lock" size={18} />Lock admin</button>
  </>;
}

// Shows what the server can see, so setup mistakes are easy to find
const CHECK = {
  sheetsUrl: { title: 'Google Sheet address (SHEETS_URL)', ok: 'Found', missing: 'Not found. In Vercel the key must be exactly SHEETS_URL, saved for Production, then Redeploy.',
    wrong: 'Found, but it is not a Google /exec address. Copy the Web app URL from Apps Script → Deploy → Manage deployments.' },
  adminPin: { title: 'Admin PIN (ADMIN_PIN)', ok: 'Found', missing: 'Not found. In Vercel the key must be exactly ADMIN_PIN, saved for Production, then Redeploy.',
    not4: 'Found, but it must be exactly 4 numbers (no letters, no spaces).' },
  sheet: { title: 'Talking to the Google Sheet', ok: 'Working', skip: 'Waiting for the address above.',
    old: 'Connected, but the script is old. Paste the new Code.gs, then Deploy → Manage deployments → Edit → New version → Deploy.',
    login: 'Google asks for a login. In Apps Script: Deploy → Manage deployments → Edit → Who has access: Anyone → Deploy.',
    notjson: 'The address did not answer correctly. Check it ends with /exec and deploy a new version.',
    password: 'The password in Code.gs and SHEET_SECRET in Vercel are different.',
    error: 'The sheet script gave an error. Run “setup” once in Apps Script and allow the permissions.',
    unreachable: 'Could not reach Google. Try again.' },
};
function Check() {
  const [st, setSt] = useState(null);
  const run = async () => { setSt('wait'); try { setSt(await (await fetch('/api/status', { cache: 'no-store' })).json()); } catch { setSt('off'); } };
  useEffect(() => { run(); }, []);
  return <>
    <h2>Connection check</h2>
    {st === 'wait' || !st ? <p className="note">Checking…</p> : st === 'off' ? <p className="note">No internet.</p> :
      <div className="menu">{Object.entries(CHECK).map(([k, c]) => (
        <div key={k} className="row"><span className={'dot ' + (st[k] === 'ok' ? 'g' : st[k] === 'skip' ? 'a' : 'x')} />
          <span className="grow"><b>{c.title}</b><small>{c[st[k]] || st[k]}{k === 'sheet' && st[k] === 'ok' ? ` – ${st.rows} rows in the sheet` : ''}</small></span></div>))}
      </div>}
    <button className="btn o sm" style={{ marginTop: 8 }} onClick={run}>Check again</button>
  </>;
}

// One technician's reviews, newest day first, grouped by day (drawn only when opened)
function TechReviews({ rs }) {
  const days = groupBy(rs, r => r.date).sort((x, y) => (x[0] < y[0] ? 1 : -1));
  return <div className="techin">{days.map(([d, list]) => <Fragment key={d}>
    <h3>{fmtDate(d)} · {list.length}</h3>
    {list.map(r => <FeedbackCard key={r.id} r={r} big />)}
  </Fragment>)}</div>;
}

// Paste the day page from the booking system; only job number, time and area are kept and sent
function Schedule({ team, toast }) {
  const [date, setDate] = useState(today());
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const { rows, skipped } = parseSchedule(text, team);
  const per = groupBy(rows, r => r.technician);
  const save = async () => {
    setBusy(true); setMsg('');
    try {
      const d = await (await fetch('/api/schedule', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-pin': sessionStorage.getItem('akkad-admin-pin') || '' }, body: JSON.stringify({ date, rows }) })).json();
      if (d.ok) { toast(`Saved ${d.saved} jobs`); setMsg(`Saved ${d.saved} jobs for ${fmtDate(date)}. Technicians see them now.`); setText(''); }
      else setMsg({ need_pin: 'Add ADMIN_PIN in Vercel first.', wrong_pin: 'Lock admin (Settings) and enter the PIN again.', not_configured: 'SHEETS_URL is not set in Vercel.',
        old_script: 'Update the Google Sheet script first (paste the new Code.gs and deploy a new version).' }[d.error] || 'Could not save – try again.');
    } catch { setMsg('No internet – try again.'); }
    setBusy(false);
  };
  return <>
    <h2>Schedule for the day</h2>
    <label className="fl" htmlFor="sdate">Date</label>
    <input id="sdate" type="date" value={date} onChange={e => setDate(e.target.value)} />
    <label className="fl" htmlFor="stext">Paste the schedule page here</label>
    <textarea id="stext" className="schedin" value={text} onChange={e => { setText(e.target.value); setMsg(''); }} placeholder="Open the day in the booking system, select all (Ctrl+A), copy (Ctrl+C), and paste here (Ctrl+V)." />
    <label className="btn o sm" style={{ marginTop: 8, display: 'inline-flex', cursor: 'pointer' }}>Or choose a CSV file
      <input type="file" accept=".csv,.tsv,.txt,text/csv,text/plain" hidden onChange={async e => { const file = e.target.files[0]; e.target.value = ''; if (file) { setText(await file.text()); setMsg(''); } }} /></label>
    <p className="note">CSV format, one job per line: <b>Technician, Time, Job number, Area</b> – for example <b>Hari, 10:00 AM, 573538, Spring</b></p>
    <p className="note">Only the job number, time and area are saved. Customer names, phones and addresses are not kept.</p>
    {!!text.trim() && <>
      <h2>Found {rows.length} jobs</h2>
      <div className="menu">
        {per.map(([n, l]) => <div key={n} className="row"><span className="av">{initials(n)}</span><span className="grow"><b>{n}</b><small>{l.map(r => r.time.replace(':00', '')).join(' · ')}</small></span><span className="r">{l.length}</span></div>)}
        {!rows.length && <p className="note" style={{ padding: '12px 0' }}>No jobs found in this text. Copy the whole page and paste again.</p>}
      </div>
      {!!skipped.length && <p className="note">Not saved (name is not in Team): {skipped.map(([n, c]) => `${n} (${c})`).join(', ')}</p>}
      <button className="btn g full" style={{ marginTop: 12 }} disabled={!rows.length || busy} onClick={save}>{busy ? 'Saving…' : `Save ${rows.length} jobs for ${fmtDate(date)}`}</button>
    </>}
    {msg && <p className="note" role="status"><b>{msg}</b></p>}
    <p className="note">Saving again for the same date replaces that day. You can also edit the <b>Schedule</b> tab in the Google Sheet by hand.</p>
  </>;
}
