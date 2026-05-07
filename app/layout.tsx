import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import BlobBackground from '@/components/BlobBackground';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'Aura — AI Assistant',
  description: 'A sleek RAG-powered AI chat interface',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" style={{ height: '100%' }}>
      <body
        className={`${inter.variable} font-sans antialiased`}
        style={{ backgroundColor: '#09080f', height: '100%', margin: 0, padding: 0 }}
      >
        <BlobBackground />
        {/* Height must be explicit all the way down so flex children resolve h-full */}
        <div style={{ position: 'relative', zIndex: 10, height: '100%' }}>
          {children}
        </div>
      </body>
    </html>
  );
}
