import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'WEBSTUDIO AI — Build beautiful websites with AI',
  description: 'Generate and manage website projects with an AI-powered studio.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
