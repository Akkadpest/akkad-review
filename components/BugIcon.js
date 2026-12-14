// Simple line pictures for the answer buttons
const legs = y => `<path d="M17 ${y}H7M31 ${y}h10"/>`;
const I = {
  Cockroaches: `<ellipse cx="24" cy="27" rx="8" ry="13" fill="currentColor" fill-opacity=".15"/><circle cx="24" cy="11" r="4"/>${legs(20)}${legs(27)}${legs(34)}<path d="M22 8 15 2M26 8l7-6"/>`,
  Ants: `<circle cx="24" cy="10" r="4"/><circle cx="24" cy="21" r="4.5"/><ellipse cx="24" cy="35" rx="6" ry="8" fill="currentColor" fill-opacity=".15"/><path d="M20 19 9 13M28 19l11-6M19.5 22H8M28.5 22H40M20 25 10 34M28 25l10 9M22 7l-5-5M26 7l5-5"/>`,
  'Bed bugs': `<ellipse cx="24" cy="26" rx="12" ry="13" fill="currentColor" fill-opacity=".15"/><path d="M13 22h22M12.5 28h23M15 34h18"/><circle cx="24" cy="10" r="3.5"/><path d="M13 19 6 14M35 19l7-5M12 27H5M36 27h7M14 35l-6 5M34 35l6 5"/>`,
  Flies: `<ellipse cx="24" cy="27" rx="5.5" ry="10" fill="currentColor" fill-opacity=".15"/><circle cx="24" cy="13" r="4.5"/><path d="M19 22C8 14 4 24 7 30c4 5 10 0 12-4M29 22c11-8 15 2 12 8-4 5-10 0-12-4"/>`,
  Mosquitoes: `<ellipse cx="24" cy="28" rx="3.5" ry="11" fill="currentColor" fill-opacity=".15"/><circle cx="24" cy="13" r="3.5"/><path d="M24 9V2M21 20 8 12M27 20l13-8M21 26 7 28M27 26l14 2M21 32l-9 10M27 32l9 10"/>`,
  Termites: `<circle cx="24" cy="9" r="5" fill="currentColor" fill-opacity=".15"/><ellipse cx="24" cy="21" rx="5" ry="5"/><ellipse cx="24" cy="35" rx="7" ry="9"/><path d="M19 20H9M29 20h10M18 32H8M30 32h10M22 5l-3-3M26 5l3-3"/>`,
  Rodents: `<path d="M8 30c0-9 7-15 16-15s14 5 16 12c1 4-2 7-6 7H14c-3 0-6-1-6-4z" fill="currentColor" fill-opacity=".15"/><circle cx="20" cy="14" r="5"/><circle cx="34" cy="26" r="1.5" fill="currentColor"/><path d="M8 31c-4 2-5 7-1 10M40 28h4"/>`,
  Lizards: `<path d="M24 4c4 6 4 12 0 18s-4 12 0 22"/><path d="M22 14l-9-4M26 14l9-4M22 30l-9 5M26 30l9 5"/><circle cx="24" cy="6" r="3" fill="currentColor" fill-opacity=".15"/>`,
  Snakes: `<path d="M12 40c8 0 8-8 16-8s8 6 8 2-6-10-14-10-10-6-10-10 4-8 12-8"/><circle cx="26" cy="6" r="3" fill="currentColor" fill-opacity=".15"/>`,
  Other: `<circle cx="12" cy="24" r="2.5" fill="currentColor"/><circle cx="24" cy="24" r="2.5" fill="currentColor"/><circle cx="36" cy="24" r="2.5" fill="currentColor"/>`,
  smell: `<path d="M22 6c0 12-9 18-9 25 0 4 3 6 6 6 3 0 3-2 5-2s2 2 5 2 6-2 6-6"/><path d="M38 10c-3 3 3 5 0 8M42 20c-3 3 3 5 0 8"/>`,
  stain: `<path d="M24 6c8 10 12 16 12 22a12 12 0 0 1-24 0c0-6 4-12 12-22z" fill="currentColor" fill-opacity=".15"/>`,
  irritation: `<path d="M16 42V20a3 3 0 0 1 6 0v-8a3 3 0 0 1 6 0v8-5a3 3 0 0 1 6 0v10l2-3a3 3 0 0 1 5 3l-5 10c-2 4-5 7-10 7"/><path d="M6 10l4 4M10 6v5M5 15h5"/>`,
  camera: `<path d="M4 15a3 3 0 0 1 3-3h4l3-4h20l3 4h4a3 3 0 0 1 3 3v20a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><circle cx="24" cy="25" r="7"/>`,
};
export default function BugIcon({ n, size = 44 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" dangerouslySetInnerHTML={{ __html: I[n] || I.Other }} />
  );
}
