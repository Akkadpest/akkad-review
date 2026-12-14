'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Shell from '@/components/Shell';
import { useApp } from '@/components/AppProvider';
import Icon, { ProductPic } from '@/components/Icon';
import BugIcon from '@/components/BugIcon';
import { db } from '@/lib/db';
import { AFTER, DEFAULT_PESTS, NOW, PEST_AR, PROBLEMS, RESULTS, UNITS, unitFor } from '@/lib/constants';
import { amountText, photoReason, shareReviews, today, uid, verdict } from '@/lib/util';

const blank = c => ({ chemicalId: c.id, chemical: c.name, unit: unitFor(c), insect: '', amount: '', after: '', now: '', problems: null, photo: '' });

const Q = ({ en, ar }) => <><p className="q">{en}</p><p className="qa">{ar}</p></>;
const Opt = ({ on, onClick, children, cls = '' }) => <button type="button" className={`opt ${cls}${on ? ' on' : ''}`} aria-pressed={!!on} onClick={onClick}>{children}</button>;
const Dot = ({ c, children }) => <span className={`c ${c}-bg`}>{children}</span>;

export default function Review() {
  const { tech, chemicals, toast } = useApp();
  const router = useRouter();
  const [stage, setStage] = useState('pick');     // pick → q → photo → done → end
  const [picked, setPicked] = useState([]);       // chemical ids, in order
  const [answers, setAnswers] = useState([]);     // one per picked chemical
  const [i, setI] = useState(0);                  // which chemical
  const [step, setStep] = useState(1);            // question 1..5
  const [other, setOther] = useState(false);
  const [saved, setSaved] = useState(null);
  const key = tech ? 'review-draft-' + tech.id : null;

  // bring back an unfinished review
  useEffect(() => {
    if (!key) return;
    db.get(key).then(d => {
      if (d?.picked?.length && d.stage !== 'end') { setPicked(d.picked); setAnswers(d.answers); setI(d.i); setStep(d.step); setStage(d.stage); toast('Unfinished review restored'); }
    }).catch(() => {});
  }, [key]); // eslint-disable-line
  useEffect(() => {
    if (!key || stage === 'end') return;
    const t = setTimeout(() => db.set(key, stage === 'pick' && !picked.length ? null : { picked, answers, i, step, stage }).catch(() => {}), 300);
    return () => clearTimeout(t);
  }, [key, picked, answers, i, step, stage]);

  const a = answers[i];
  const chem = chemicals.find(c => c.id === picked[i]);
  const set = (k, v) => setAnswers(list => list.map((x, n) => (n === i ? { ...x, [k]: v } : x)));
  const top = () => scrollTo({ top: 0 });

  const start = () => {
    const list = chemicals.filter(c => picked.includes(c.id));
    setPicked(list.map(c => c.id)); setAnswers(list.map(blank)); setI(0); setStep(1); setStage('q'); top();
  };
  const answered = a && { 1: a.insect, 2: a.amount, 3: a.after, 4: a.now, 5: a.problems }[step];
  const next = () => {
    if (!answered) return toast('Tap an answer first');
    setOther(false); top();
    if (step < 5) return setStep(step + 1);
    setStage(photoReason(a) && !a.photo ? 'photo' : 'done');
  };
  const back = () => {
    setOther(false); top();
    if (stage === 'photo') return setStage('q');
    if (step > 1) return setStep(step - 1);
    if (i > 0) { setI(i - 1); setStep(5); } else setStage('pick');
  };
  const nextChem = async () => {
    top();
    if (i < picked.length - 1) { setI(i + 1); setStep(1); setStage('q'); return; }
    // all done: save one record per chemical
    const now = Date.now(), date = today();
    const recs = answers.map((x, n) => ({ ...x, problems: x.problems || [], result: verdict(x), id: uid('r') + n, created: now + n, date, techId: tech.id, techName: tech.name }));
    try {
      for (const r of recs) await db.putReview(r);
      await db.set(key, null);
      setSaved(recs); setStage('end');
    } catch { toast('Could not save – phone storage is full or blocked'); }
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
      <div><small>Chemical {i + 1} of {picked.length}</small><b>{chem?.name}</b></div>
    </div>
  );

  // ---------- choose chemicals ----------
  if (stage === 'pick') return (
    <Shell>
      <Q en="Which chemicals do you want to review?" ar="اختر المبيدات للتقييم" />
      <div className="g3">
        {chemicals.map(c => {
          const on = picked.includes(c.id);
          return (
            <Opt key={c.id} on={on} onClick={() => setPicked(on ? picked.filter(x => x !== c.id) : [...picked, c.id])}>
              {on && <span className="tick">✓</span>}
              <ProductPic c={c} w={34} />{c.name}
            </Opt>
          );
        })}
      </div>
      {!chemicals.length && <div className="empty"><b>No chemicals yet</b>The admin adds products.</div>}
      <div className="bar"><button className="btn g" disabled={!picked.length} onClick={start}>
        {picked.length ? `Start review · ${picked.length} ${picked.length === 1 ? 'chemical' : 'chemicals'}` : 'Tap the chemicals first'}</button></div>
    </Shell>
  );

  // ---------- photo after a bad answer ----------
  if (stage === 'photo') return (
    <Shell>
      <Pill />
      <div className="warn"><Dot c="x">!</Dot><div><b>You said: {photoReason(a)}</b>Show us with a photo<em>التقط صورة لتوضيح المشكلة</em></div></div>
      {a.photo ? <>
        <img className="photo-big" src={a.photo} alt="Your photo" style={{ marginTop: 0 }} />
        <label className="opt row" style={{ marginTop: 10 }}><Icon n="camera" />Take another photo<input type="file" accept="image/*" capture="environment" hidden onChange={photo} /></label>
      </> : <>
        <label className="cam"><BugIcon n="camera" size={64} /><b>Take photo</b><em>التقط صورة</em><input type="file" accept="image/*" capture="environment" hidden onChange={photo} /></label>
        <label className="opt row"><Icon n="share" />Choose from phone <em>من الهاتف</em><input type="file" accept="image/*" hidden onChange={photo} /></label>
        <p className="note" style={{ textAlign: 'center' }}>The Next button opens after the photo is added.</p>
      </>}
      <div className="bar"><button className="btn g" disabled={!a.photo} onClick={() => { setStage('done'); top(); }}>Next</button></div>
    </Shell>
  );

  // ---------- one chemical finished ----------
  if (stage === 'done') return (
    <Shell>
      <div className="donebox"><Dot c="g">✓</Dot><b>{chem?.name} is done</b><em>تم</em></div>
      <div className="plist">
        {picked.map((id, n) => {
          const c = chemicals.find(x => x.id === id);
          return <div key={id} className={n === i + 1 ? 'cur' : ''}>{n <= i ? <Dot c="g">✓</Dot> : <span className="c num">{n + 1}</span>}{c?.name}</div>;
        })}
      </div>
      <div className="bar"><button className="btn g" onClick={nextChem}>
        {i < picked.length - 1 ? `Next chemical · ${chemicals.find(c => c.id === picked[i + 1])?.name}` : 'Finish'}</button></div>
    </Shell>
  );

  // ---------- my feedback ----------
  if (stage === 'end') return (
    <Shell>
      <Q en="My feedback" ar="تقييمي" />
      {saved.map(r => (
        <div key={r.id} className="fb"><Dot c={RESULTS[r.result].c}>{RESULTS[r.result].icon}</Dot>
          <div><b>{r.chemical}</b>{RESULTS[r.result].label} · {r.insect}{amountText(r) && ' · ' + amountText(r)}{r.photo && ' · photo added'}</div></div>
      ))}
      <p className="note">Saved on this phone.</p>
      <div className="bar">
        <button className="btn o" onClick={() => router.replace('/')}>Done</button>
        <button className="btn g" onClick={async () => { const s = await shareReviews(saved, tech.name); if (s === 'copied') toast('Copied – paste it in WhatsApp'); }}><Icon n="share" size={18} />Send to office</button>
      </div>
    </Shell>
  );

  // ---------- the five questions ----------
  if (!a || !chem) return <Shell />;
  const pests = [...(chem.pests?.length ? chem.pests.slice(0, 5) : DEFAULT_PESTS), 'Other'];
  const unit = UNITS[a.unit] || UNITS.ml;
  return (
    <Shell>
      <Pill />
      <div className="steps">{[1, 2, 3, 4, 5].map(n => <i key={n} className={n <= step ? 'on' : ''} />)}</div>

      {step === 1 && <>
        <Q en="Which insect?" ar="أي حشرة؟" />
        <div className="g2">{pests.map(p => <Opt key={p} on={a.insect === p} onClick={() => set('insect', p)}><BugIcon n={p} />{p}<em>{PEST_AR[p]}</em></Opt>)}</div>
      </>}

      {step === 2 && <>
        <Q en="How much did you use?" ar="كم استخدمت؟" />
        <div className="g3">{unit.steps.map(n => <Opt key={n} cls="ml" on={!other && +a.amount === n} onClick={() => { setOther(false); set('amount', n); }}>{n}<small>{unit.label}</small></Opt>)}</div>
        <Opt cls="row" on={other} onClick={() => { setOther(true); set('amount', ''); }}>Other amount <em>كمية أخرى</em></Opt>
        {other && <input id="amount" type="number" inputMode="decimal" min="0" autoFocus value={a.amount} onChange={e => set('amount', e.target.value)} placeholder={`How many ${unit.label}?`} />}
      </>}

      {step === 3 && <>
        <Q en="Right after, what did the insects do?" ar="ماذا فعلت الحشرات مباشرة؟" />
        {Object.entries(AFTER).map(([k, o]) => <Opt key={k} cls="row" on={a.after === k} onClick={() => set('after', k)}><Dot c={o.c}>{o.icon}</Dot><span>{o.label}<em>{o.ar}</em></span></Opt>)}
      </>}

      {step === 4 && <>
        <Q en="How many insects now?" ar="كم عدد الحشرات الآن؟" />
        <div className="g2">{Object.entries(NOW).map(([k, o]) => <Opt key={k} on={a.now === k} onClick={() => set('now', k)}><Dot c={o.c}>{o.icon}</Dot>{o.label}<em>{o.ar}</em></Opt>)}</div>
      </>}

      {step === 5 && <>
        <Q en="Any problem with the chemical?" ar="هل توجد مشكلة من المبيد؟" />
        <div className="g2">
          <Opt on={a.problems && !a.problems.length} onClick={() => set('problems', [])}><Dot c="g">✓</Dot>No problem<em>لا مشكلة</em></Opt>
          {Object.entries(PROBLEMS).map(([k, o]) => {
            const on = a.problems?.includes(k);
            return <Opt key={k} on={on} onClick={() => set('problems', on ? a.problems.filter(x => x !== k) : [...(a.problems || []), k])}><BugIcon n={k} />{o.label}<em>{o.ar}</em></Opt>;
          })}
        </div>
      </>}

      <div className="bar"><button className="btn g" disabled={!answered} onClick={next}>Next</button></div>
    </Shell>
  );
}
