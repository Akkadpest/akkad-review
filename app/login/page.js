'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
import { Logo } from '@/components/Icon';

const clean = s => s.toLowerCase().replace(/\s+/g, ' ').trim();

// One address for everyone: type your name and the technician password.
export default function Login() {
  const { ready, tech, team, signIn } = useApp();
  const router = useRouter();
  const [name, setName] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (ready && tech) router.replace('/'); }, [ready, tech, router]);

  const enter = async e => {
    e.preventDefault();
    if (!name.trim() || !pw || busy) return;
    const people = team.filter(t => t.active !== false);
    const n = clean(name);
    // the full name, or the start of it when only one technician matches ("ragu" → Ragunath)
    const starts = people.filter(t => clean(t.name).startsWith(n));
    const who = people.find(t => clean(t.name) === n) || (starts.length === 1 ? starts[0] : null);
    if (!who) return setErr(starts.length > 1 ? 'Write your full name' : 'Name not found – ask the office');
    setBusy(true); setErr('');
    try {
      const d = await (await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw.trim() }) })).json();
      if (d.ok) return signIn({ id: who.id, name: who.name, role: who.role, lv: who.lv });
      setErr('Wrong password'); setPw('');
    } catch { setErr('No internet – try again'); }
    setBusy(false);
  };

  return (
    <div className="login">
      <div className="in">
        <Logo size={44} />
        <form onSubmit={enter}>
          <h1>Sign in</h1>
          <p className="mut">Write your name and the password <span lang="ar">· اكتب اسمك وكلمة المرور</span></p>
          <label htmlFor="name">Your name <span lang="ar">اسمك</span></label>
          <input id="name" autoFocus autoComplete="off" autoCapitalize="words" value={name} onChange={e => { setName(e.target.value); setErr(''); }} placeholder="Name" />
          <label htmlFor="pw">Password <span lang="ar">كلمة المرور</span></label>
          <input id="pw" type="text" inputMode="numeric" autoComplete="off" value={pw} onChange={e => { setPw(e.target.value); setErr(''); }} placeholder="Password" />
          <p className="err" role="alert">{err}</p>
          <button className="btn g full" disabled={!name.trim() || !pw || busy}>{busy ? 'Checking…' : 'Sign in'}</button>
        </form>
        <div className="foot">
          <button className="link" onClick={() => router.push('/admin')}>Admin</button>
        </div>
      </div>
    </div>
  );
}
