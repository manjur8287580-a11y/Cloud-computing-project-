'use client';

import { useEffect } from 'react';
import { IconX } from './icons';

/** Accessible modal dialog. */
export default function Modal({ open, onClose, title, children, maxWidth = 'max-w-md' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`glass-card relative w-full ${maxWidth} p-5 shadow-2xl animate-scale-in`}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-bold">{title}</h3>
          <button onClick={onClose} className="btn-ghost !rounded-full !p-1.5" aria-label="Close dialog">
            <IconX width={14} height={14} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
