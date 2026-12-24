import './globals.css';
import { Fraunces, Nunito } from 'next/font/google';

const display = Fraunces({ subsets: ['latin'], variable: '--font-display', weight: ['600', '700'] });
const body = Nunito({ subsets: ['latin'], variable: '--font-body' });

export const metadata = { title: 'Vinyl Shelf', description: 'A cozy little room for the records we love.' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${display.variable} ${body.variable}`}><body>{children}</body></html>;
}
