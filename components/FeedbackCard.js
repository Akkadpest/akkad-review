import { AFTER, NOW, PROBLEMS, RESULTS } from '@/lib/constants';
import { amountText, fmtDate, insectText } from '@/lib/util';

// One review with all its answers (used in admin reports)
export default function FeedbackCard({ r }) {
  const res = RESULTS[r.result] || {};
  return (
    <div className="fb">
      <span className={`c ${res.c}-bg`}>{res.icon}</span>
      <div className="grow">
        <b>{r.chemical}</b>
        {r.techName} · {fmtDate(r.date)}<br />
        {[insectText(r), amountText(r), AFTER[r.after]?.label, NOW[r.now] && 'Now: ' + NOW[r.now].label].filter(Boolean).join(' · ')}<br />
        {(r.problems || []).map(p => PROBLEMS[p]?.label).join(', ') || 'No problem'}
      </div>
      {r.photo && <a href={r.photo} target="_blank" rel="noopener"><img src={r.photo} alt="Photo from technician" /></a>}
      {!r.photo && r.photoUrl && <a className="btn sm o" href={r.photoUrl} target="_blank" rel="noopener">Photo</a>}
    </div>
  );
}
