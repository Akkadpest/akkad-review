import Link from 'next/link';
import { RESULTS } from '@/lib/constants';
import { amountText, fmtDate, insectText } from '@/lib/util';

export default function ReviewRow({ r, showTech }) {
  return (
    <Link href={`/review?id=${encodeURIComponent(r.id)}`} className="row">
      <span className={'dot ' + (RESULTS[r.result]?.c || '')} />
      <span className="grow">
        <b>{r.chemical}</b>
        <small>{[RESULTS[r.result]?.label, insectText(r), amountText(r)].filter(Boolean).join(' · ')}</small>
      </span>
      <span className="r">
        {fmtDate(r.date)}
        {showTech && <><br />{r.techName}</>}
        {r.photo && <><br /><em className="fu">Photo</em></>}
        <br /><span className={r.synced ? 'sent' : 'wait'}>{r.synced ? 'Sent ✓' : 'Waiting'}</span>
      </span>
    </Link>
  );
}
