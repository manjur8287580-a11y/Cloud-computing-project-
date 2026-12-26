'use strict';

/** Shared formatting helpers (used client-side and server-side). */

function currency(n, opts = {}) {
  const { compact = false, decimals } = opts;
  const value = Number(n) || 0;
  if (compact && Math.abs(value) >= 1000) {
    return `$${new Intl.NumberFormat('en-US', { maximumFractionDigits: 1, notation: 'compact' }).format(value)}`;
  }
  const d = decimals !== undefined ? decimals : Math.abs(value) >= 100000 ? 0 : 2;
  return `$${new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).format(value)}`;
}

function pct(n, decimals = 1) {
  return `${(Number(n) || 0).toFixed(decimals)}%`;
}

function compactNumber(n) {
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(n) || 0);
}

function relativeTime(iso) {
  if (!iso) return '';
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

module.exports = { currency, pct, compactNumber, relativeTime };
