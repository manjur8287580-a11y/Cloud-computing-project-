'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme, ThemeToggle } from './Theme';
import {
  IconDashboard,
  IconCalculator,
  IconActivity,
  IconLayers,
  IconGlobe,
  IconSave,
  IconGitBranch,
  IconX,
  IconCloud,
} from './icons';

export const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: IconDashboard },
  { href: '/calculator', label: 'Cost Calculator', icon: IconCalculator },
  { href: '/scaling', label: 'Scaling Simulator', icon: IconActivity },
  { href: '/service-model', label: 'Service Model Advisor', icon: IconLayers },
  { href: '/deployment', label: 'Deployment Advisor', icon: IconGlobe },
  { href: '/scenarios', label: 'Scenarios', icon: IconSave },
  { href: '/architecture', label: 'Architecture', icon: IconGitBranch },
];

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 px-1 py-1">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 text-white shadow-glow">
        <IconCloud width={20} height={20} />
      </span>
      <span className="text-lg font-extrabold tracking-tight">
        Cloud<span className="text-gradient">Wise</span>
      </span>
    </Link>
  );
}

export default function Sidebar({ open, onClose, storageMode }) {
  const pathname = usePathname();
  const { theme } = useTheme();

  const content = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 pt-5">
        <Logo />
        <button
          className="btn-ghost !rounded-full !p-2 lg:hidden"
          onClick={onClose}
          aria-label="Close navigation"
        >
          <IconX width={16} height={16} />
        </button>
      </div>

      <nav className="mt-6 flex-1 space-y-1 overflow-y-auto px-3">
        {NAV_ITEMS.map((item, i) => {
          const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              style={{ animationDelay: `${i * 40}ms` }}
              className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 animate-fade-up ${
                active
                  ? 'bg-gradient-to-r from-blue-600/15 to-violet-600/15 text-blue-600 shadow-sm dark:text-violet-300'
                  : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-slate-100'
              }`}
            >
              <Icon
                width={17}
                height={17}
                className={active ? 'text-blue-600 dark:text-violet-300' : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200'}
              />
              {item.label}
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-gradient-to-r from-blue-500 to-violet-500" />}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-slate-200/70 p-4 dark:border-white/[0.06]">
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {theme === 'dark' ? 'Dark mode' : 'Light mode'}
          </span>
        </div>
        {storageMode && (
          <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-[11px] font-medium text-slate-500 dark:bg-white/[0.04] dark:text-slate-400">
            <span
              className={`h-2 w-2 rounded-full ${storageMode === 'postgres' ? 'bg-emerald-500' : 'bg-amber-500'} animate-pulse-soft`}
            />
            {storageMode === 'postgres' ? 'PostgreSQL connected' : 'Demo store (JSON file) — set DATABASE_URL for PostgreSQL'}
          </div>
        )}
        <p className="px-1 text-[10px] leading-relaxed text-slate-400 dark:text-slate-500">
          CloudWise v1.0 · Hackathon build
          <br />
          Estimates only — not billing data.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200/70 bg-white/70 backdrop-blur-xl dark:border-white/[0.06] dark:bg-night-900/70 lg:block">
        {content}
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm animate-fade-in" onClick={onClose} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-white shadow-2xl dark:bg-night-900 animate-fade-up">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
