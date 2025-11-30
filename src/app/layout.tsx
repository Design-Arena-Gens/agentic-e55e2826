import './globals.css';
import Link from 'next/link';
import type { Metadata } from 'next';
import ServiceWorkerClient from '@/components/ServiceWorkerClient';

export const metadata: Metadata = {
  title: 'Lekya Logistics',
  description: 'Delivery Management System - Admin and Driver',
  manifest: '/manifest.webmanifest',
  themeColor: '#0b1220'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ServiceWorkerClient />
        <nav className="nav">
          <Link href="/">Lekya Logistics</Link>
          <Link href="/admin">Admin</Link>
          <Link href="/driver">Driver</Link>
        </nav>
        <main className="container">{children}</main>
        <footer className="footer">
          ? {new Date().getFullYear()} Lekya Logistics
        </footer>
      </body>
    </html>
  );
}
