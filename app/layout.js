import './globals.css';
import { ThemeProvider } from '@/components/Theme';
import { ToastProvider } from '@/components/Toast';
import AppShell from '@/components/AppShell';

export const metadata = {
  title: 'CloudWise — Cloud Cost Optimization & Auto Scaling Advisor',
  description:
    'Compare AWS, Azure, Google Cloud and DigitalOcean costs, simulate auto scaling, and get transparent IaaS/PaaS/SaaS and deployment-model recommendations.',
};

const themeInitScript = `
try {
  var t = localStorage.getItem('cloudwise-theme');
  if (t !== 'light') t = 'dark';
  document.documentElement.classList.toggle('dark', t === 'dark');
  document.documentElement.style.colorScheme = t;
} catch (e) {}
`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ThemeProvider>
          <ToastProvider>
            <AppShell>{children}</AppShell>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
