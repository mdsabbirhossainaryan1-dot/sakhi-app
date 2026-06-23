// Global CSS import.
import './globals.css';

// Metadata shown in browser tab.
export const metadata = {
  title: 'Shakhi',
  description: 'Husband Wife Task and Love Dashboard'
};

// Root layout wraps every page.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn">
      <body>{children}</body>
    </html>
  );
}
