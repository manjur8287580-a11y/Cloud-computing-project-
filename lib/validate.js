'use strict';

/** Validation helpers shared by the calculation engines and API routes. */

class ValidationError extends Error {
  constructor(message, fields) {
    super(message || 'Invalid input');
    this.name = 'ValidationError';
    this.fields = fields || {};
    this.status = 400;
  }
}

/** Validate a numeric field. Throws ValidationError with a per-field message. */
function num(value, name, opts = {}) {
  const { min = -Infinity, max = Infinity, integer = false, required = true, def } = opts;
  const empty = value === undefined || value === null || value === '';

  if (empty) {
    if (def !== undefined) return def; // default wins when field is absent
    if (!required) return undefined;
    throw new ValidationError(`Missing field "${name}"`, { [name]: 'This field is required' });
  }

  const n = typeof value === 'number' ? value : Number(String(value).trim());
  const fieldErrors = {};
  if (!Number.isFinite(n)) fieldErrors[name] = 'Must be a valid number';
  else if (integer && !Number.isInteger(n)) fieldErrors[name] = 'Must be a whole number';
  else if (n < min) fieldErrors[name] = `Must be at least ${min}`;
  else if (n > max) fieldErrors[name] = `Must be at most ${max}`;

  if (Object.keys(fieldErrors).length) {
    throw new ValidationError(fieldErrors[name], fieldErrors);
  }
  return n;
}

/** Validate a value against an allowed list. */
function oneOf(value, name, allowed, def) {
  if (value === undefined || value === null || value === '') {
    if (def !== undefined) return def;
    throw new ValidationError(`Missing field "${name}"`, { [name]: 'This field is required' });
  }
  if (!allowed.includes(value)) {
    throw new ValidationError(`Invalid value for "${name}"`, {
      [name]: `Must be one of: ${allowed.join(', ')}`,
    });
  }
  return value;
}

/** Validate a plain string. */
function str(value, name, opts = {}) {
  const { min = 1, max = 500, required = true, def = '' } = opts;
  if (value === undefined || value === null || String(value).trim() === '') {
    if (!required) return def;
    throw new ValidationError(`Missing field "${name}"`, { [name]: 'This field is required' });
  }
  const s = String(value).trim();
  if (s.length < min) throw new ValidationError(`Invalid "${name}"`, { [name]: `Must be at least ${min} characters` });
  if (s.length > max) throw new ValidationError(`Invalid "${name}"`, { [name]: `Must be at most ${max} characters` });
  return s;
}

/** Clamp a number into a range (used for auto-correcting UI defaults). */
function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

const round = (n, d = 2) => {
  const f = Math.pow(10, d);
  return Math.round((n + Number.EPSILON) * f) / f;
};

module.exports = { ValidationError, num, oneOf, str, clamp, round };
