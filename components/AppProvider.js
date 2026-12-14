'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { loadSettings } from '@/lib/settings';
import { linkIsOld } from '@/lib/link';
import { syncPending } from '@/lib/sync';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export default function AppProvider({ children }) {
  const [settings, setSettings] = useState({ chemicals: [], team: [], adminPin: '1234' });
  const [profile, setProfile] = useState(null);
  const [ready, setReady] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const timer = useRef();

  const refresh = useCallback(async () => {
    try { setSettings(await loadSettings()); } catch { /* storage blocked: keep defaults */ }
  }, []);

  useEffect(() => {
    (async () => {
      await refresh();
      try { setProfile(JSON.parse(localStorage.getItem('akkad-profile') || 'null')); } catch {}
      setReady(true);
    })();
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
    navigator.storage?.persist?.().catch(() => {});
    // send any waiting reviews to the office sheet now, and whenever internet comes back
    const send = () => syncPending();
    send(); addEventListener('online', send);
    return () => removeEventListener('online', send);
  }, [refresh]);

  // signed in through the admin's login link; the profile is kept on this phone
  const signIn = p => { try { localStorage.setItem('akkad-profile', JSON.stringify(p)); } catch {} setProfile(p); };
  const signOut = () => { try { localStorage.removeItem('akkad-profile'); } catch {} setProfile(null); };
  const toast = msg => { setToastMsg(msg); clearTimeout(timer.current); timer.current = setTimeout(() => setToastMsg(''), 2600); };

  // the team list has the latest name; a technician marked "not active" is signed out
  const listed = profile && settings.team.find(t => t.id === profile.id);
  const tech = !profile || listed?.active === false || linkIsOld(profile, listed) ? null : { ...profile, ...(listed || {}) };

  return (
    <Ctx.Provider value={{ ...settings, ready, tech, signIn, signOut, refresh, toast }}>
      {children}
      <div className={'toast' + (toastMsg ? ' on' : '')} role="status">{toastMsg}</div>
    </Ctx.Provider>
  );
}
