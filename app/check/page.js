'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Shell from '@/components/Shell';
import { useApp } from '@/components/AppProvider';
import Icon, { ProductPic } from '@/components/Icon';
import { db } from '@/lib/db';
import { LEVELS, METHODS, PESTS, PROPERTY, RESULTS, SPEED } from '@/lib/constants';
import { today, uid } from '@/lib/util';

const blank = () => ({
  date: today(), customer: '', phone: '', location: '', property: 'Villa', pests: [],
  chemicalId: '', chemical: '', method: 'Spray', dose: '', days: '',
  before: '', after: '', result: '', speed: '', dead: '', reuse: '',
  notes: '', followUp: 'No', followDate: '', photo: '',
});

function Chips({ items, value, onChange, multi, cls }) {
  const has = v => (multi ? value.includes(v) : value === v);
  const tap = v => onChange(multi ? (has(v) ? value.filter(x => x !== v) : [...value, v]) : (value === v ? '' : v));
  return (
    <div className="chips">
      {items.map((v, i) => (
        <button type="button" key={v} className={'chip' + (has(v) ? ' on' : '') + (cls ? ' lv' + i : '')} aria-pressed={has(v)} onClick={() => tap(v)}>{v}</button>
      ))}
    </div>
  );
}

// pick the usual method for the product type (gel → Gel, trap → Trap…)
const methodFor = (c, cur) => ({ Gel: 'Gel', Bait: 'Bait', Trap: 'Trap', Dust: 'Dust', Aerosol: 'Spray' }[c?.type] || (['Gel', 'Bait', 'Trap', 'Dust'].includes(cur) ? 'Spray' : cur));

const L = ({ en, ar }) => <div className="fl"><span>{en}</span>{ar && <span className="ar">{ar}</span>}</div>;

function Form() {
  const { tech, chemicals, toast } = useApp();
  const router = useRouter();
  const editId = useSearchParams().get('id');
  const [f, setF] = useState(null);
  const [step, setStep] = useState(1);
  const original = useRef(null);
  const draftKey = tech ? 'draft-' + tech.id : null;

  useEffect(() => {
    if (!tech) return;
    (async () => {
      if (editId) {
        const r = await db.getReview(editId).catch(() => null);
        if (r && r.techId === tech.id) { original.current = r; setF({ ...blank(), ...r }); return; }
      }
      const d = await db.get(draftKey).catch(() => null);
      setF(d && (d.customer || d.pests?.length) ? d : blank());
      if (d && d.customer) toast('Unsaved check restored');
    })();
  }, [tech, editId]); // eslint-disable-line

  // pick the first chemical by default
  useEffect(() => {
    if (f && !f.chemicalId && chemicals.length) setF(x => ({ ...x, chemicalId: chemicals[0].id, chemical: chemicals[0].name }));
  }, [f, chemicals]);

  // keep a draft so nothing is lost if the app closes
  useEffect(() => {
    if (!f || editId || !draftKey) return;
    const t = setTimeout(() => db.set(draftKey, f).catch(() => {}), 400);
    return () => clearTimeout(t);
  }, [f, editId, draftKey]);

  if (!f) return <Shell title="New chemical check" />;
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const chem = chemicals.find(c => c.id === f.chemicalId);

  const need = {
    1: [[!f.customer.trim(), 'Enter the customer name'], [!f.pests.length, 'Choose the pest problem']],
    2: [[!f.chemicalId, 'Choose the chemical'], [!f.before, 'Choose pest activity before'], [!f.after, 'Choose pest activity now'], [!f.result, 'Is the chemical working?']],
    3: [],
  };
  const next = () => {
    const miss = need[step].find(([bad]) => bad);
    if (miss) { toast(miss[1]); return; }
    if (step < 3) { setStep(step + 1); scrollTo({ top: 0 }); } else save();
  };

  async function save() {
    const now = Date.now();
    const rec = {
      ...f, customer: f.customer.trim(), days: f.days === '' ? '' : +f.days,
      chemical: chem?.name || f.chemical, techId: tech.id, techName: tech.name,
      ...(original.current ? { id: original.current.id, created: original.current.created, updated: now } : { id: uid('r'), created: now }),
    };
    try {
      await db.putReview(rec);
      if (!editId) await db.set(draftKey, null);
      toast(editId ? 'Check updated' : 'Check saved ✓');
      router.replace(editId ? `/review?id=${rec.id}` : '/');
    } catch { toast('Could not save – storage is full or blocked'); }
  }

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

  const titles = { 1: 'Visit and problem', 2: 'Is the chemical working?', 3: 'Notes and photo' };

  return (
    <Shell title={editId ? 'Edit check' : 'New chemical check'} sub={`Step ${step} of 3 · ${titles[step]}`}
      back={!!editId} action={step > 1 && <button className="iconbtn" onClick={() => setStep(step - 1)} aria-label="Previous step"><Icon n="back" /></button>}>
      <div className="steps">{[1, 2, 3].map(i => <i key={i} className={i <= step ? 'on' : ''} />)}</div>

      {step === 1 && <>
        <div className="two">
          <div><L en="Date" ar="التاريخ" /><input id="date" type="date" value={f.date} onChange={e => set('date', e.target.value)} /></div>
          <div><L en="Property" ar="نوع العقار" /><select id="property" value={f.property} onChange={e => set('property', e.target.value)}>{PROPERTY.map(p => <option key={p}>{p}</option>)}</select></div>
        </div>
        <L en="Customer name" ar="العميل" />
        <input id="customer" value={f.customer} onChange={e => set('customer', e.target.value)} placeholder="Name or company" autoComplete="off" />
        <div className="two">
          <div><L en="Mobile number" ar="رقم الهاتف" /><input id="phone" type="tel" inputMode="tel" value={f.phone} onChange={e => set('phone', e.target.value)} placeholder="05X XXX XXXX" /></div>
          <div><L en="Location" ar="الموقع" /><input id="location" value={f.location} onChange={e => set('location', e.target.value)} placeholder="Area, building" /></div>
        </div>
        <L en="Pest problem" ar="المشكلة" />
        <Chips items={PESTS} value={f.pests} onChange={v => set('pests', v)} multi />
      </>}

      {step === 2 && <>
        <L en="Chemical used" ar="المبيد" />
        <select id="chemical" value={f.chemicalId} onChange={e => { const c = chemicals.find(x => x.id === e.target.value); setF(x => ({ ...x, chemicalId: e.target.value, chemical: c?.name || '', method: methodFor(c, x.method) })); }}>
          {chemicals.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {chem && <div className="chemsel"><ProductPic c={chem} w={30} /><div><b>{chem.name}</b><small>{chem.actives}</small>{chem.dose && <small>Dose: {chem.dose}</small>}</div></div>}
        <div className="two">
          <div><L en="Method" /><select id="method" value={f.method} onChange={e => set('method', e.target.value)}>{METHODS.map(m => <option key={m}>{m}</option>)}</select></div>
          <div><L en="Days since treatment" /><input id="days" type="number" inputMode="numeric" min="0" value={f.days} onChange={e => set('days', e.target.value)} placeholder="e.g. 7" /></div>
        </div>
        <L en="Dose / dilution used" />
        <input id="dose" value={f.dose} onChange={e => set('dose', e.target.value)} placeholder={chem?.dose || (chem?.type === 'Trap' ? 'e.g. 4 traps' : chem?.type === 'Gel' ? 'e.g. 20 spots' : 'e.g. 10 ml in 1 L water')} />

        <L en="Pest activity before treatment" ar="النشاط قبل" />
        <Chips items={LEVELS} value={f.before} onChange={v => set('before', v)} cls />
        <L en="Pest activity now" ar="النشاط الآن" />
        <Chips items={LEVELS} value={f.after} onChange={v => set('after', v)} cls />

        <L en="Is the chemical working?" ar="هل المبيد فعال؟" />
        <div className="res">
          {Object.entries(RESULTS).map(([k, r]) => (
            <button type="button" key={k} className={`rb ${r.c}${f.result === k ? ' on' : ''}`} aria-pressed={f.result === k} onClick={() => set('result', k)}>
              <i className={r.c + '-bg'}>{r.icon}</i>{r.label}<span className="ar">{r.ar}</span>
            </button>
          ))}
        </div>
        <L en="How fast did it work?" ar="سرعة التأثير" />
        <Chips items={SPEED} value={f.speed} onChange={v => set('speed', v)} />
        <div className="two">
          <div><L en="Dead pests found?" /><Chips items={['Yes', 'No']} value={f.dead} onChange={v => set('dead', v)} /></div>
          <div><L en="Use it again for this?" /><Chips items={['Yes', 'No', 'Maybe']} value={f.reuse} onChange={v => set('reuse', v)} /></div>
        </div>
      </>}

      {step === 3 && <>
        <L en="Technician notes" ar="ملاحظات" />
        <textarea id="notes" value={f.notes} onChange={e => set('notes', e.target.value)} placeholder="Where you treated, hygiene, why it worked or not…" />
        <div className="two">
          <div><L en="Follow-up visit?" /><Chips items={['Yes', 'No']} value={f.followUp} onChange={v => set('followUp', v || 'No')} /></div>
          <div><L en="Follow-up date" /><input id="followDate" type="date" value={f.followDate} onChange={e => set('followDate', e.target.value)} disabled={f.followUp !== 'Yes'} /></div>
        </div>
        <L en="Photo" ar="صورة" />
        <div className="photo">
          <label className="filebtn"><Icon n="camera" />{f.photo ? 'Change photo' : 'Take photo'}<input type="file" accept="image/*" capture="environment" onChange={photo} /></label>
          {f.photo && <><img src={f.photo} alt="Visit photo" /><button type="button" className="btn sm o" onClick={() => set('photo', '')}>Remove</button></>}
        </div>
      </>}

      <div className="bar">
        {step > 1 && <button className="btn o" onClick={() => setStep(step - 1)}>Back</button>}
        <button className="btn g" onClick={next}>{step < 3 ? 'Next' : editId ? 'Update check' : 'Save check'}</button>
      </div>
    </Shell>
  );
}

export default function Page() {
  return <Suspense fallback={<div className="splash" />}><Form /></Suspense>;
}
