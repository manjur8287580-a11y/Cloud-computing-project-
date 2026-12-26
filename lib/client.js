'use client';

/** Small fetch wrapper that normalizes API errors (incl. field errors). */
export async function apiFetch(url, options = {}) {
  const { method = 'GET', body, ...rest } = options;
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      ...rest,
    });
  } catch {
    const err = new Error('Network error — is the server running?');
    err.fields = {};
    throw err;
  }

  let payload = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const err = new Error(payload?.error || `Request failed (${res.status})`);
    err.fields = payload?.fields || {};
    err.status = res.status;
    throw err;
  }
  return payload;
}

/** Read a query param from the URL (client-side, avoids Suspense requirements). */
export function queryParam(name) {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(name);
}
