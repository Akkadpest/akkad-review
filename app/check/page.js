'use client';
import { Fragment, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Shell from '@/components/Shell';
import { useApp } from '@/components/AppProvider';
import Icon, { ProductPic } from '@/components/Icon';
import BugIcon from '@/components/BugIcon';
import { db } from '@/lib/db';
import { syncPending } from '@/lib/sync';
import { AFTER, AFTER_EAT, AFTER_SPRAY, isEaten, SMELL, DEFAULT_PESTS, NOW, PAIRS, PEST_AR, PROBLEMS, RESULTS, UNITS, unitFor } from '@/lib/constants';
import { amountText, photoReason, shareReviews, today, uid, verdict } from '@/lib/util';

const clock = () => new Date().toTimeString().slice(0, 5);
const blank = c => ({ area: '', time: clock(), chemicalId: c.id, chemical: c.name, unit: unitFor(c), insects: [], amount: '', after: '', now: '', problems: null, photo: '' });

const Q = ({ en, ar }) => <><p className="q">{en}</p><p className="qa">{ar}</p></>;
const Opt = ({ on, onClick, children, cls = '', disabled }) => <button type="button" className={`opt ${cls}${on ? ' on' : ''}`} aria-pressed={!!on} disabled={disabled} onClick={onClick}>{children}</button>;
const Dot = ({ c, children }) => <span className={`c ${c}-bg`}>{children}</span>;

export default function Review() {
  const { tech, chemicals, toast } = useApp();
  const router = useRouter();
  const [stage, setStage] = useState('pick');     // pick → q → photo → end
  const [a, setA] = useState(null);               // answers for the chemical being reviewed
  const [step, setStep] = useState(0);            // 0 = area and time, then question 1..5
  const [job, setJob] = useState(null);           // the scheduled job being reviewed (from Home)
  const [areas, setAreas] = useState([]);         // areas this technician typed before
  const [other, setOther] = useState(false);
  const [mine, setMine] = useState([]);           // my reviews saved today
  const key = tech ? 'review-draft-' + tech.id : null;

  const loadToday = () => tech && db.reviewsFor(tech.id).then(l => setMine(l.filter(r => r.date === today()).sort((x, y) => x.created - y.created))).catch(() => {});
  useEffect(() => { loadToday(); }, [tech]); // eslint-disable-line

  useEffect(() => { try { setJob(JSON.parse(sessionStorage.getItem('akkad-job') || 'null')); } catch {} }, []);

  // bring back an unfinished review
  useEffect(() => {
    if (!key) return;
    db.get(key).then(d => { if (d?.a?.chemicalId) { setA(d.a); setStep(d.step); setStage(d.stage); toast('Unfinished review restored'); } }).catch(() => {});
  }, [key]); // eslint-disable-line
  useEffect(() => {
    if (!key || stage === 'end') return;
    const t = setTimeout(() => db.set(key, stage === 'pick' ? null : { a, step, stage }).catch(() => {}), 300);
    return () => clearTimeout(t);
  }, [key, a, step, stage]);

  useEffect(() => { if (tech) db.get('areas-' + tech.id).then(l => setAreas(l || [])).catch(() => {}); }, [tech]); // eslint-disable-line
  const chem = chemicals.find(c => c.id === a?.chemicalId);
  const set = (k, v) => setA(x => ({ ...x, [k]: v }));
  // problems stays empty (not answered) until one side of every pair is picked
  const setPair = (k, v) => setA(x => {
    const pp = { ...(x.pp || {}), [k]: v };
    const done = !!SMELL[pp.smell] && typeof pp.stain === 'boolean' && typeof pp.irritation === 'boolean';
    return { ...x, pp, smell: SMELL[pp.smell] ? pp.smell : '', problems: done ? [pp.smell === 'strong' && 'smell', pp.stain && 'stain', pp.irritation && 'irritation'].filter(Boolean) : null };
  });
  const top = () => scrollTo({ top: 0 });

  const start = c => { setA(job ? { ...blank(c), area: job.area, time: job.time, job: job.id } : { ...blank(c), area: mine.length ? mine[mine.length - 1].area || '' : '' }); setStep(job ? 1 : 0); setOther(false); setStage('q'); top(); };
  // several insects can be chosen; "Other" always stands alone
  const tapInsect = p => set('insects', p === 'Other' ? (a.insects.includes('Other') ? [] : ['Other'])
    : a.insects.includes(p) ? a.insects.filter(x => x !== p) : [...a.insects.filter(x => x !== 'Other'), p]);

  const answered = a && { 0: a.area?.trim() && a.time, 1: a.insects?.length, 2: a.amount, 3: a.after, 4: a.now, 5: a.problems, 6: true }[step];
  const save = async () => {
    const now = Date.now();
    const area = (a.area || '').trim().slice(0, 60);
    const rec = { ...a, comment: (a.comment || '').trim().slice(0, 300), area, insect: a.insects.join(', '), problems: a.problems || [], result: verdict(a), id: uid('r'), created: now, date: today(), techId: tech.id, techName: tech.name };
    try {
      await db.putReview(rec); await db.set(key, null);
      const list = a.job ? areas : [area, ...areas.filter(x => x.toLowerCase() !== area.toLowerCase())].slice(0, 6);
      setAreas(list); db.set('areas-' + tech.id, list).catch(() => {});
      await loadToday(); setStage('end'); top();
      syncPending().then(loadToday);
    } catch { toast('Could not save – phone storage is full or blocked'); }
  };
  const next = () => {
    if (!answered) return toast(step === 0 ? 'Type the area first' : 'Tap an answer first');
    setOther(false); top();
    if (step < 6) return setStep(step + 1);
    setStage('photo');
  };
  const back = () => {
    setOther(false); top();
    if (stage === 'photo') return setStage('q');
    if (step > (a?.job ? 1 : 0)) return setStep(step - 1);
    setStage('pick');
  };

  async function photo(e) {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    try {
      const img = await createImageBitmap(file);
      const k = Math.min(1, 1000 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      set('photo', c.toDataURL('image/jpeg', 0.72));
    } catch { toast('Could not read that photo'); }
  }

  const Pill = () => (
    <div className="pill">
      <button className="pback" onClick={back} aria-label="Back"><Icon n="back" size={20} /></button>
      <ProductPic c={chem} w={20} />
      <div><small>Chemical review</small><b>{chem?.name}</b></div>
    </div>
  );

  // ---------- choose one chemical ----------
  if (stage === 'pick') return (
    <Shell>
      {job ? <div className="jobbar"><span className="grow"><b>{job.area || 'Job ' + job.id}</b><small>{job.time} · Job {job.id}</small></span>
        <button className="btn sm o" onClick={() => { try { sessionStorage.removeItem('akkad-job'); } catch {} router.replace('/'); }}>Change</button></div>
        : <p className="note" style={{ marginBottom: 10 }}>No job chosen. <button className="lnk" onClick={() => router.replace('/')}>Choose from my schedule</button></p>}
      <Q en="Which chemical do you want to review?" ar="اختر المبيد للتقييم" />
      <div className="g3">
        {chemicals.map(c => {
          const times = mine.filter(r => r.chemicalId === c.id).length;
          return (
            <Opt key={c.id} onClick={() => start(c)}>
              {times > 0 && <span className="tick">{times}</span>}
              <ProductPic c={c} w={34} />{c.name}{times > 0 && <em className="was">Today: {times}</em>}
            </Opt>
          );
        })}
      </div>
      {!chemicals.length && <div className="empty"><b>No chemicals yet</b>The admin adds products.</div>}
      <p className="note" style={{ textAlign: 'center', marginTop: 14 }}>Tap one chemical. You can review the same chemical again for the next customer.</p>
    </Shell>
  );

  // ---------- photo: needed after a bad answer, free choice when all is good ----------
  if (stage === 'photo') return (
    <Shell>
      <Pill />
      {photoReason(a)
        ? <div className="warn"><Dot c="x">!</Dot><div><b>You said: {photoReason(a)}</b>Show us with a photo<em>التقط صورة لتوضيح المشكلة</em></div></div>
        : <div className="warn ok"><Dot c="g">✓</Dot><div><b>Add a photo</b>You can show us the result – or skip<em>يمكنك إضافة صورة أو التخطي</em></div></div>}
      {a.photo ? <>
        <img className="photo-big" src={a.photo} alt="Your photo" style={{ marginTop: 0 }} />
        <label className="opt row" style={{ marginTop: 10 }}><Icon n="camera" />Take another photo<input type="file" accept="image/*" capture="environment" hidden onChange={photo} /></label>
      </> : <>
        <label className="cam"><BugIcon n="camera" size={64} /><b>Take photo</b><em>التقط صورة</em><input type="file" accept="image/*" capture="environment" hidden onChange={photo} /></label>
        <label className="opt row"><Icon n="share" />Choose from phone <em>من الهاتف</em><input type="file" accept="image/*" hidden onChange={photo} /></label>
        {photoReason(a) && <p className="note" style={{ textAlign: 'center' }}>The Finish button opens after the photo is added.</p>}
      </>}
      <div className="bar"><button className="btn g" disabled={!a.photo && !!photoReason(a)} onClick={save}>{a.photo ? 'Finish' : photoReason(a) ? 'Finish' : 'Finish without photo'}</button></div>
    </Shell>
  );

  // ---------- finished: my feedback ----------
  if (stage === 'end') {
    return (
      <Shell>
        <div className="donebox" style={{ paddingTop: 10 }}><Dot c="g">✓</Dot><b>{chem?.name} is done</b><em>تم</em></div>
        <Q en="My feedback today" ar="تقييمي اليوم" />
        {mine.map(r => (
          <div key={r.id} className="fb"><Dot c={RESULTS[r.result].c}>{RESULTS[r.result].icon}</Dot>
            <div><b>{r.chemical}</b>{RESULTS[r.result].label} · {r.insect}{amountText(r) && ' · ' + amountText(r)}{r.photo && ' · photo added'}<br /><span className={r.synced ? 'sent' : 'wait'}>{r.synced ? 'Sent to office ✓' : 'Waiting to send'}</span></div></div>
        ))}
        <button className="btn g full" style={{ marginTop: 6 }} onClick={() => { setA(null); setStage('pick'); top(); }}><Icon n="plus" size={20} />Review another chemical</button>
        <div className="bar">
          <button className="btn o" onClick={() => { try { sessionStorage.removeItem('akkad-job'); } catch {} router.replace('/'); }}>Done</button>
          <button className="btn" onClick={async () => { const s = await shareReviews(mine, tech.name); if (s === 'copied') toast('Copied – paste it in WhatsApp'); }}><Icon n="share" size={18} />Share</button>
        </div>
      </Shell>
    );
  }

  // ---------- the five questions ----------
  if (!a || !chem) return <Shell />;
  const pests = [...(chem.pests?.length ? chem.pests.slice(0, 5) : DEFAULT_PESTS), 'Other'];
  const unit = UNITS[a.unit] || UNITS.ml;
  return (
    <Shell>
      <Pill />
      <div className="steps">{(a.job ? [1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4, 5, 6]).map(n => <i key={n} className={n <= step ? 'on' : ''} />)}</div>

      {step === 0 && <>
        <Q en="Where and what time?" ar="أين ومتى؟" />
        <label className="fl" htmlFor="area">Area <em>المنطقة</em></label>
        <input id="area" value={a.area} maxLength={60} autoComplete="off" onChange={e => set('area', e.target.value)} placeholder="Example: Al Barsha 1" />
        {!!areas.length && <div className="chips">{areas.map(x => <button key={x} type="button" className={'chip' + (a.area === x ? ' on' : '')} onClick={() => set('area', x)}>{x}</button>)}</div>}
        <label className="fl" htmlFor="time" style={{ marginTop: 16 }}>Time of service <em>وقت الخدمة</em></label>
        <input id="time" type="time" value={a.time} onChange={e => set('time', e.target.value)} />
      </>}

      {step === 1 && <>
        <Q en="Which insects?" ar="أي حشرات؟" />
        <p className="mut" style={{ margin: '-8px 0 12px' }}>You can tap more than one</p>
        <div className="g3 bugs">{pests.map(p => <Opt key={p} on={a.insects.includes(p)} onClick={() => tapInsect(p)}>{a.insects.includes(p) && <span className="tick">✓</span>}<BugIcon n={p} />{p}<em>{PEST_AR[p]}</em></Opt>)}</div>
      </>}

      {step === 2 && <>
        <Q en="How much did you use?" ar="كم استخدمت؟" />
        <div className="g3">{unit.steps.map(n => <Opt key={n} cls="ml" on={!other && +a.amount === n} onClick={() => { setOther(false); set('amount', n); }}>{n}<small>{unit.label}</small></Opt>)}</div>
        <Opt cls="row" on={other} onClick={() => { setOther(true); set('amount', ''); }}>Other amount <em>كمية أخرى</em></Opt>
        {other && <input id="amount" type="number" inputMode="decimal" min="0" autoFocus value={a.amount} onChange={e => set('amount', e.target.value)} placeholder={`How many ${unit.label}?`} />}
      </>}

      {step === 3 && <>
        {isEaten(chem)
          ? <Q en={`Did the insects eat the ${chem.type.toLowerCase()}?`} ar={chem.type === 'Gel' ? 'هل أكلت الحشرات الجل؟' : 'هل أكلت الحشرات الطعم؟'} />
          : <Q en="Right after, what did the insects do?" ar="ماذا فعلت الحشرات مباشرة؟" />}
        {(isEaten(chem) ? AFTER_EAT : AFTER_SPRAY).map(k => { const o = AFTER[k]; return <Opt key={k} cls="row" on={a.after === k} onClick={() => set('after', k)}><Dot c={o.c}>{o.icon}</Dot><span>{o.label}<em>{o.ar}</em></span></Opt>; })}
      </>}

      {step === 4 && <>
        <Q en="Infestation now" ar="الإصابة الآن" />
        <div className="g2">{Object.entries(NOW).map(([k, o]) => <Opt key={k} on={a.now === k} onClick={() => set('now', k)}><Dot c={o.c}>{o.icon}</Dot>{o.label}<em>{o.ar}</em></Opt>)}</div>
      </>}

      {step === 5 && <>
        <Q en="After using the chemical" ar="بعد استخدام المبيد" />
        <p className="rowt">Smell <em>الرائحة</em></p>
        <div className="g3 pair">
          {Object.entries(SMELL).map(([k, o]) => <Opt key={k} on={a.pp?.smell === k} onClick={() => setPair('smell', k)}><Dot c={o.c}>{o.icon}</Dot>{o.label}<em>{o.ar}</em></Opt>)}
        </div>
        {PAIRS.filter(x => x[0] !== 'smell').map(([k, bad, badAr, good, goodAr]) => <Fragment key={k}>
          <p className="rowt">{k === 'stain' ? 'Stain' : 'Skin / eye'} <em>{k === 'stain' ? 'البقع' : 'الجلد / العين'}</em></p>
          <div className="g2 pair">
            <Opt on={a.pp?.[k] === true} onClick={() => setPair(k, true)}><Dot c="x">!</Dot>{bad}<em>{badAr}</em></Opt>
            <Opt on={a.pp?.[k] === false} onClick={() => setPair(k, false)}><Dot c="g">✓</Dot>{good}<em>{goodAr}</em></Opt>
          </div>
        </Fragment>)}
      </>}

      {step === 6 && <>
        <Q en="Any comment?" ar="هل لديك تعليق؟" />
        <p className="mut" style={{ margin: '-8px 0 12px' }}>Write anything the office should know. You can leave it empty.</p>
        <textarea id="comment" rows={5} maxLength={300} value={a.comment || ''} onChange={e => set('comment', e.target.value)} placeholder="Write your comment here · اكتب تعليقك هنا" aria-label="Comment" />
      </>}

      <div className="bar"><button className="btn g" disabled={!answered} onClick={next}>{step === 6 && !(a.comment || '').trim() ? 'Next without comment' : 'Next'}</button></div>
    </Shell>
  );
}
