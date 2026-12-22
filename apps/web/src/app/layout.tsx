import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'OBSERVER — Reality Is a Consequence of Observation',
  description:
    'An experimental 3D computational universe where space, matter, probability, and history materialize, decay, and fracture through observation.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#020204] text-[#F1F5F9] overflow-hidden">
        {children}
      </body>
    </html>
  );
}
