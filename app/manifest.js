export default function manifest() {
  return {
    name: 'Akkad Field Review',
    short_name: 'Akkad Review',
    description: 'Technicians check on site whether each chemical is working.',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#1d2759',
    theme_color: '#1d2759',
    categories: ['business', 'productivity'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'New chemical check', url: '/check', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'My checks', url: '/reviews', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
