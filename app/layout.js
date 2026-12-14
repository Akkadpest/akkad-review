import { Archivo, Noto_Kufi_Arabic } from 'next/font/google';
import AppProvider from '@/components/AppProvider';
import './globals.css';

const archivo = Archivo({ subsets: ['latin'], weight: ['500', '600', '700', '800'], variable: '--f-main' });
const kufi = Noto_Kufi_Arabic({ subsets: ['arabic'], weight: ['500', '700'], variable: '--f-ar' });

export const metadata = {
  title: 'Akkad field review',
  description: 'Technicians check on site whether each pest control chemical is working.',
  applicationName: 'Akkad Review',
  appleWebApp: { capable: true, title: 'Akkad Review', statusBarStyle: 'default' },
  icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#1d2759',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${archivo.variable} ${kufi.variable}`}>
      <body>
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
