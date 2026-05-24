import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'Prowider Mini — Intelligent Lead Distribution System',
  description:
    'A real-time, concurrency-safe lead generation and fair distribution system with automated allocation, database constraints, and payment webhooks.',
  keywords: ['lead distribution', 'round-robin', 'concurrency', 'real-time', 'nextjs', 'mongodb'],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <header className="navbar">
          <Link href="/" className="logo">
            <span style={{ fontSize: '1.8rem' }}>⚡</span>
            <span>PROWIDER MINI</span>
          </Link>
          <nav className="nav-links">
            <Link href="/request-service" className="nav-link">
              Request Service
            </Link>
            <Link href="/dashboard" className="nav-link">
              Provider Dashboard
            </Link>
            <Link href="/test-tools" className="nav-link">
              Testing Panel
            </Link>
          </nav>
        </header>

        <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {children}
        </main>

        <footer className="footer">
          <p>© {new Date().getFullYear()} Prowider Mini Lead Distribution System. Built for Engineering Correctness.</p>
        </footer>
      </body>
    </html>
  );
}
