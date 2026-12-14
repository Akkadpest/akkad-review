'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
import { Logo } from '@/components/Icon';
import { initials } from '@/lib/util';

// One address for everyone: choose your name, type the technician password.
export default function Login() {
  const { ready, tech, team, signIn } = useApp();
  const router = useRouter();
  const [who, setWho] = useState(null);
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (ready && tech) router.replace('/'); }, [ready, tech, router]);

  const people = team.filter(t => t.active !== false);
  const enter = async e => {
    e.preventDefault();
    if (!pw || busy) return;
    setBusy(true); setErr('');
    try {
      const d = await (await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) })).json();
      if (d.ok) return signIn({ id: who.id, name: who.name, role: who.role, lv: who.lv });
      setErr('Wrong password'); setPw('');
    } catch { setErr('No internet – try again'); }
    setBusy(false);
  };

  return (
    <div className="login">
      <div className="in">
        <Logo size={44} />
        {!who ? <>
          <h1>Who are you?</h1>
          <p className="mut">Tap your name <span lang="ar">· اضغط على اسمك</span></p>
          <div className="names">
            {people.map(p => <button key={p.id} onClick={() => { setWho(p); setPw(''); setErr(''); }}><span className="av">{initials(p.name)}</span>{p.name}</button>)}
          </div>
        </> : <form onSubmit={enter}>
          <h1>Hello, {who.name}</h1>
          <p className="mut">Type the password <span lang="ar">· اكتب كلمة المرور</span></p>
          <input id="pw" type="password" inputMode="numeric" autoFocus autoComplete="off" value={pw} onChange={e => setPw(e.target.value)} placeholder="Password" aria-label="Password" />
          <p className="err">{err}</p>
          <button className="btn g full" disabled={!pw || busy}>{busy ? 'Checking…' : 'Sign in'}</button>
          <button type="button" className="link" style={{ marginTop: 14 }} onClick={() => setWho(null)}>Not {who.name}? Go back</button>
        </form>}
        <div className="foot">
          <button className="link" onClick={() => router.push('/admin')}>Admin</button>
        </div>
      </div>
    </div>
  );
}
