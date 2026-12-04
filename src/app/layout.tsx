import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Tripganizer — Sunlit Wanderlust Travel Itinerary Studio',
  description:
    'Interactive day-by-day travel itinerary builder with multi-plan versioning, option brainstorming, one-tap finalization, booking attachments, mobile travel companion, and PDF export.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin=""
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-surface text-text-espresso antialiased">
        {children}
      </body>
    </html>
  );
}
