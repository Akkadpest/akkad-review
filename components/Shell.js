'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useApp } from './AppProvider';
import Icon from './Icon';

const NAV = [
  ['/', 'home', 'Home'],
  ['/check', 'plus', 'New check'],
  ['/reviews', 'list', 'My checks'],
  ['/chemicals', 'flask', 'Chemicals'],
  ['/me', 'user', 'Me'],
];

// Wraps every technician page: sends to sign-in if nobody is signed in,
// shows the offline badge and the bottom menu.
export default function Shell({ children, title, sub, back, action }) {
  const { ready, tech } = useApp();
  const path = usePathname();
  const router = useRouter();
  const [online, setOnline] = useState(true);

  useEffect(() => { if (ready && !tech) router.replace('/login'); }, [ready, tech, router]);
  useEffect(() => {
    const f = () => setOnline(navigator.onLine);
    f(); addEventListener('online', f); addEventListener('offline', f);
    return () => { removeEventListener('online', f); removeEventListener('offline', f); };
  }, []);

  if (!ready || !tech) return <div className="splash" />;

  return (
    <>
      <main className="page">
        {!online && <div className="offline">Offline – checks are saved on this phone</div>}
        {(title || back) && (
          <div className="ptitle">
            {back && <button className="iconbtn" onClick={() => router.back()} aria-label="Back"><Icon n="back" /></button>}
            <div className="grow">
              {title && <h1>{title}</h1>}
              {sub && <p className="mut">{sub}</p>}
            </div>
            {action}
          </div>
        )}
        {children}
      </main>
      <nav className="nav">
        {NAV.map(([href, ic, label]) => {
          const on = href === '/' ? path === '/' : path.startsWith(href) || (href === '/reviews' && path.startsWith('/review'));
          return (
            <Link key={href} href={href} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined}>
              <Icon n={ic} />{label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
