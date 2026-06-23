import './globals.css';

export const metadata = {
  title: 'Shakhi',
  description: 'Private husband wife task, profile and chat app',
  icons: { icon: '/favicon.svg' }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="bn"><body>{children}</body></html>;
}
