import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="page-enter flex min-h-[60vh] flex-col items-center justify-center text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500/15 to-violet-500/15 text-3xl">🛰️</span>
      <h1 className="mt-4 text-2xl font-extrabold">Lost in the cloud</h1>
      <p className="mt-1.5 max-w-sm text-sm text-slate-400">
        This page or scenario doesn&apos;t exist — it may have been deleted, or the share link is wrong.
      </p>
      <Link href="/" className="btn-primary mt-5">
        Back to dashboard
      </Link>
    </div>
  );
}
