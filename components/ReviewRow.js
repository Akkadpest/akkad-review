import Link from 'next/link';
import { RESULTS } from '@/lib/constants';
import { fmtDate, isDue } from '@/lib/util';

export default function ReviewRow({ r, showTech }) {
  return (
    <Link href={`/review?id=${encodeURIComponent(r.id)}`} className="row">
      <span className={'dot ' + (RESULTS[r.result]?.c || '')} />
      <span className="grow">
        <b>{r.customer}</b>
        <small>{(r.pests || []).join(', ')} · {r.chemical}</small>
      </span>
      <span className="r">
        {fmtDate(r.date)}
        {showTech && <><br />{r.techName}</>}
        {isDue(r) && <><br /><em className="fu">Follow-up</em></>}
      </span>
    </Link>
  );
}
