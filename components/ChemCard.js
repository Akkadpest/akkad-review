import { ProductPic } from './Icon';
import { stats } from '@/lib/util';

export default function ChemCard({ c, reviews, children }) {
  const s = stats(reviews || []);
  return (
    <div className="card">
      <div className="prod">
        <ProductPic c={c} w={44} />
        <div className="grow">
          <h3>{c.name}</h3>
          {c.actives && <small>{c.actives}</small>}
          <small>{[c.type, c.size].filter(Boolean).join(' · ')}</small>
          {c.dose && <small>Dose: {c.dose}</small>}
          {c.use && <small>{c.use}</small>}
          {c.reg && <small>Reg. no. {c.reg}</small>}
          {c.pests?.length > 0 && <div className="tags">{c.pests.map(p => <span className="tag" key={p}>{p}</span>)}</div>}
        </div>
        {children}
      </div>
      {reviews && (s.n ? <>
        <div className="meter" title={`${s.working} working, ${s.partial} partly, ${s.none} not working`}>
          <i className="g-bg" style={{ width: (s.working / s.n) * 100 + '%' }} />
          <i className="a-bg" style={{ width: (s.partial / s.n) * 100 + '%' }} />
          <i className="x-bg" style={{ width: (s.none / s.n) * 100 + '%' }} />
        </div>
        <div className="split"><span><b>{s.pWorking}%</b> working</span><span>{s.n} {s.n === 1 ? 'check' : 'checks'}</span><span>Activity down <b>{s.avgDrop}</b> levels</span></div>
      </> : <p className="note">No field checks yet.</p>)}
    </div>
  );
}
