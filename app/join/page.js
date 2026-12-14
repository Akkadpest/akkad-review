'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
import { Logo } from '@/components/Icon';
import { linkIsOld, readLink } from '@/lib/link';

function Join() {
  const { ready, team, signIn } = useApp();
  const d = useSearchParams().get('d');
  const router = useRouter();
  const [bad, setBad] = useState(false);

  useEffect(() => {
    if (!ready) return;
    const p = readLink(d);
    const listed = p && team.find(t => t.id === p.id);
    if (!p || listed?.active === false || linkIsOld(p, listed)) { setBad(true); return; }
    signIn(p);
    router.replace('/');
  }, [ready, d]); // eslint-disable-line

  return (
    <div className="login"><div className="in">
      <Logo size={44} />
      <h1>{bad ? 'This link does not work' : 'Signing you in…'}</h1>
      {bad && <p className="mut">Ask your admin to send you a new login link.</p>}
    </div></div>
  );
}

export default function Page() {
  return <Suspense fallback={<div className="splash" />}><Join /></Suspense>;
}
