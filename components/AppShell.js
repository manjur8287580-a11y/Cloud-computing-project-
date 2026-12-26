'use client';

import { useEffect, useState } from 'react';
import Sidebar, { NAV_ITEMS } from './Sidebar';
import { usePathname } from 'next/navigation';
import { ThemeToggle } from './Theme';
import { IconMenu } from './icons';
import { IconGithub } from './icons-extra';

export default function AppShell({ children }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [storageMode, setStorageMode] = useState(null);
  const pathname = usePathname();
  const current = NAV_ITEMS.find((i) => i.href === pathname) || NAV_ITEMS.find((i) => i.href !== '/' && pathname?.startsWith(i.href));

  useEffect(() => {
    let alive = true;
    fetch('/api/scenarios')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive && d) setStorageMode(d.storage);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [pathname]);

  // close drawer on navigation
  useEffect(() => setDrawerOpen(false), [pathname]);

  return (
    <div className="min-h-screen">
      {/* ambient background */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl animate-float-slow" />
        <div className="absolute right-0 top-1/3 h-80 w-80 rounded-full bg-violet-500/10 blur-3xl animate-float-slow" style={{ animationDelay: '2.5s' }} />
        <div className="absolute bottom-0 left-0 h-72 w-72 rounded-full bg-indigo-500/5 blur-3xl" />
        <div className="absolute inset-0 bg-grid-faint bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_60%,transparent_100%)] opacity-40" />
      </div>

      <Sidebar open={drawerOpen} onClose={() => setDrawerOpen(false)} storageMode={storageMode} />

      <div className="lg:pl-64">
        {/* topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/70 bg-white/70 px-4 backdrop-blur-xl dark:border-white/[0.06] dark:bg-night-950/70 sm:px-6">
          <button className="btn-ghost !rounded-xl !p-2.5 lg:hidden" onClick={() => setDrawerOpen(true)} aria-label="Open navigation">
            <IconMenu width={17} height={17} />
          </button>
          <div>
            <h1 className="text-sm font-bold sm:text-base">{current ? current.label : 'CloudWise'}</h1>
            <p className="hidden text-[11px] text-slate-400 dark:text-slate-500 sm:block">
              Intelligent Cloud Cost Optimization &amp; Auto Scaling Advisor
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <a
              href="https://github.com/your-username/cloudwise"
              target="_blank"
              rel="noreferrer"
              className="btn-ghost !rounded-full !p-2.5"
              aria-label="GitHub repository"
              title="GitHub repository"
            >
              <IconGithub width={16} height={16} />
            </a>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">{children}</main>

        <footer className="border-t border-slate-200/70 py-6 text-center text-xs text-slate-400 dark:border-white/[0.06] dark:text-slate-500">
          CloudWise — built for a college hackathon · Next.js · PostgreSQL · Recharts · All costs are configurable estimates
        </footer>
      </div>
    </div>
  );
}
