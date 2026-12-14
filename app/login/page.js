'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/components/AppProvider';
import { Logo } from '@/components/Icon';

export default function Login() {
  const { ready, tech } = useApp();
  const router = useRouter();
  useEffect(() => { if (ready && tech) router.replace('/'); }, [ready, tech, router]);

  return (
    <div className="login">
      <div className="in">
        <Logo size={44} />
        <h1>Open your login link</h1>
        <p className="mut">Each technician gets a personal link from the admin, by WhatsApp. Open it on your phone and you are in. After that the app remembers you.</p>
        <ol className="how">
          <li>Ask your admin for your link</li>
          <li>Open it on your phone</li>
          <li>Tap <b>Install</b> or <b>Share → Add to Home Screen</b></li>
        </ol>
        <div className="foot">
          <button className="link" onClick={() => router.push('/admin')}>Admin</button>
        </div>
      </div>
    </div>
  );
}
