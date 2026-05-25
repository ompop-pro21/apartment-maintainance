import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: 'Society Portal',
  description: 'Mathematically verifiable society portal',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-[#f4f0ec] text-black selection:bg-pink-300 antialiased relative">
        <div className="fixed inset-0 pointer-events-none z-0" 
             style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '20px 20px', opacity: 0.05 }} />
        <div className="relative z-10">
          {children}
        </div>
      </body>
    </html>
  );
}
