const P = {
  home: <path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  plus: <><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>,
  list: <path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1" />,
  flask: <path d="M9 3h6M10 3v6L4 19a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2l-6-10V3" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>,
  team: <><circle cx="9" cy="8" r="3.5" /><path d="M2 20c.8-3.5 3.5-5 7-5s6.2 1.5 7 5" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2 .6 3.4 2.2 4 5" /></>,
  lock: <><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  back: <path d="M15 5l-7 7 7 7" />,
  chev: <path d="M9 5l7 7-7 7" />,
  share: <><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" /><path d="M12 3v13M7 8l5-5 5 5" /></>,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />,
  edit: <path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />,
  trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  camera: <><path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><circle cx="12" cy="13" r="3.5" /></>,
  download: <path d="M12 3v13M7 11l5 5 5-5M4 21h16" />,
  logout: <path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l-5-5 5-5M5 12h11" />,
  copy: <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></>,
  refresh: <path d="M20 11a8 8 0 0 0-14.5-4M4 4v4h4M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4" />,
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
};
export default function Icon({ n, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[n]}
    </svg>
  );
}

export function Logo({ size = 36 }) {
  return (
    <span className="logo" style={{ width: size, height: size }}>
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 6 54 16v16c0 13-9 22-22 26C19 54 10 45 10 32V16Z" fill="#fff" />
        <path d="m22 33 7 7 14-15" fill="none" stroke="#1fa64a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function Bottle({ w = 30 }) {
  return (
    <svg width={w} height={w * 1.4} viewBox="0 0 46 64" aria-hidden="true" style={{ flex: 'none' }}>
      <rect x="12" y="2" width="22" height="12" rx="3" fill="#e9ecf3" stroke="#c7ccd9" />
      <rect x="5" y="13" width="36" height="49" rx="8" fill="#fff" stroke="#c7ccd9" />
      <rect x="9" y="31" width="20" height="4" rx="1" fill="#1d2759" />
      <rect x="9" y="38" width="13" height="3" rx="1" fill="#1fa64a" />
      <rect x="5" y="46" width="36" height="4" fill="#1fa64a" />
    </svg>
  );
}

// Product photo if there is one, otherwise a drawn bottle
export function ProductPic({ c, w = 34 }) {
  if (!c?.image) return <Bottle w={w} />;
  return <img src={c.image} alt="" className="pic" style={{ width: w * 1.3, height: w * 1.8 }} />;
}
