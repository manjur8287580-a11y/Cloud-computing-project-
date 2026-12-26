'use strict';

/**
 * CloudWise scenario storage — dual mode.
 *
 * 1. PostgreSQL (production): used when DATABASE_URL is set. See db/schema.sql
 *    and scripts/db-init.js. Schema is auto-provisioned on first use, so the
 *    app also works against a fresh database without manual steps.
 * 2. File store (demo mode): when DATABASE_URL is absent, scenarios persist
 *    to a JSON file so the app is fully functional with zero setup.
 *
 * Both modes expose the identical async interface, so the rest of the app
 * never needs to know which one is active.
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const SECTION_KEYS = ['calculator', 'scaling', 'serviceModel', 'deployment'];

let pgPool = null;
let pgInitPromise = null;
const usePostgres = Boolean(process.env.DATABASE_URL);

if (usePostgres) {
  const { Pool } = require('pg');
  pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    idleTimeoutMillis: 20000,
  });
  pgPool.on('error', (err) => console.error('[db] pg pool error:', err.message));
}

const SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS scenarios (
    id           TEXT PRIMARY KEY,
    name         TEXT        NOT NULL,
    description  TEXT        NOT NULL DEFAULT '',
    share_id     TEXT        NOT NULL UNIQUE,
    data         JSONB       NOT NULL DEFAULT '{}'::jsonb,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS idx_scenarios_updated_at ON scenarios (updated_at DESC);
`;

async function ensurePgSchema() {
  if (!pgInitPromise) {
    pgInitPromise = pgPool.query(SCHEMA_SQL).catch((err) => {
      pgInitPromise = null; // allow retry on next request
      throw err;
    });
  }
  return pgInitPromise;
}

// ------------------------------------------------------------ file store

const FILE_PATH = process.env.SCENARIO_STORE_PATH
  ? path.resolve(process.env.SCENARIO_STORE_PATH)
  : path.join(process.cwd(), '.data', 'scenarios.json');

function fileRead() {
  try {
    return JSON.parse(fs.readFileSync(FILE_PATH, 'utf8'));
  } catch {
    return { scenarios: [] };
  }
}

function fileWrite(db) {
  fs.mkdirSync(path.dirname(FILE_PATH), { recursive: true });
  fs.writeFileSync(FILE_PATH, JSON.stringify(db, null, 2));
}

function newIds() {
  return {
    id: crypto.randomUUID(),
    shareId: crypto.randomBytes(6).toString('base64url'),
  };
}

function sanitizeData(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw Object.assign(new Error('"data" must be an object'), { status: 400 });
  }
  const clean = {};
  for (const key of SECTION_KEYS) {
    if (data[key] !== undefined) {
      if (typeof data[key] !== 'object' || data[key] === null || Array.isArray(data[key])) {
        throw Object.assign(new Error(`data.${key} must be an object`), { status: 400 });
      }
      clean[key] = data[key];
    }
  }
  if (Object.keys(clean).length === 0) {
    throw Object.assign(new Error('data must include at least one of: ' + SECTION_KEYS.join(', ')), { status: 400 });
  }
  return clean;
}

function sectionsOf(data) {
  return SECTION_KEYS.filter((k) => data && data[k] !== undefined);
}

function rowToScenario(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description || '',
    shareId: row.share_id,
    data: typeof row.data === 'string' ? JSON.parse(row.data) : row.data,
    sections: sectionsOf(typeof row.data === 'string' ? JSON.parse(row.data) : row.data),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
  };
}

// ------------------------------------------------------------ public API

async function listScenarios() {
  if (usePostgres) {
    await ensurePgSchema();
    const { rows } = await pgPool.query(
      'SELECT * FROM scenarios ORDER BY updated_at DESC LIMIT 200'
    );
    return rows.map(rowToScenario);
  }
  return fileRead()
    .scenarios.slice()
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
    .map((s) => ({ ...s, sections: sectionsOf(s.data) }));
}

async function getScenario(id) {
  if (usePostgres) {
    await ensurePgSchema();
    const { rows } = await pgPool.query('SELECT * FROM scenarios WHERE id = $1', [id]);
    return rows[0] ? rowToScenario(rows[0]) : null;
  }
  const found = fileRead().scenarios.find((s) => s.id === id);
  return found ? { ...found, sections: sectionsOf(found.data) } : null;
}

async function getScenarioByShareId(shareId) {
  if (usePostgres) {
    await ensurePgSchema();
    const { rows } = await pgPool.query('SELECT * FROM scenarios WHERE share_id = $1', [shareId]);
    return rows[0] ? rowToScenario(rows[0]) : null;
  }
  const found = fileRead().scenarios.find((s) => s.shareId === shareId);
  return found ? { ...found, sections: sectionsOf(found.data) } : null;
}

async function createScenario({ name, description = '', data, shareId }) {
  const ids = newIds();
  const cleanData = sanitizeData(data);
  const now = new Date().toISOString();
  const scenario = {
    id: ids.id,
    name: String(name).trim().slice(0, 120),
    description: String(description || '').trim().slice(0, 500),
    shareId: shareId || ids.shareId,
    data: cleanData,
    createdAt: now,
    updatedAt: now,
  };

  if (usePostgres) {
    await ensurePgSchema();
    // keep share ids unique even if a fixed seed id collides
    let shareIdToUse = scenario.shareId;
    for (let i = 0; i < 5; i++) {
      try {
        await pgPool.query(
          'INSERT INTO scenarios (id, name, description, share_id, data) VALUES ($1,$2,$3,$4,$5)',
          [scenario.id, scenario.name, scenario.description, shareIdToUse, JSON.stringify(cleanData)]
        );
        scenario.shareId = shareIdToUse;
        return { ...scenario, sections: sectionsOf(cleanData) };
      } catch (err) {
        if (err.code === '23505' && i < 4) {
          shareIdToUse = ids.shareId + '-' + i;
          continue;
        }
        throw err;
      }
    }
  }

  const db = fileRead();
  let shareIdToUse = scenario.shareId;
  while (db.scenarios.some((s) => s.shareId === shareIdToUse)) {
    shareIdToUse = ids.shareId + '-' + Math.floor(Math.random() * 1000);
  }
  const record = { ...scenario, shareId: shareIdToUse };
  db.scenarios.push(record);
  fileWrite(db);
  return { ...record, sections: sectionsOf(cleanData) };
}

async function updateScenario(id, { name, description, data }) {
  const existing = await getScenario(id);
  if (!existing) return null;
  const cleanData = data !== undefined ? sanitizeData(data) : existing.data;
  const updated = {
    ...existing,
    name: name !== undefined ? String(name).trim().slice(0, 120) || existing.name : existing.name,
    description: description !== undefined ? String(description).trim().slice(0, 500) : existing.description,
    data: cleanData,
    updatedAt: new Date().toISOString(),
    sections: sectionsOf(cleanData),
  };

  if (usePostgres) {
    await ensurePgSchema();
    await pgPool.query(
      'UPDATE scenarios SET name = $2, description = $3, data = $4, updated_at = now() WHERE id = $1',
      [id, updated.name, updated.description, JSON.stringify(cleanData)]
    );
    return updated;
  }

  const db = fileRead();
  const idx = db.scenarios.findIndex((s) => s.id === id);
  db.scenarios[idx] = updated;
  fileWrite(db);
  return updated;
}

async function deleteScenario(id) {
  if (usePostgres) {
    await ensurePgSchema();
    const { rowCount } = await pgPool.query('DELETE FROM scenarios WHERE id = $1', [id]);
    return rowCount > 0;
  }
  const db = fileRead();
  const before = db.scenarios.length;
  db.scenarios = db.scenarios.filter((s) => s.id !== id);
  fileWrite(db);
  return db.scenarios.length < before;
}

function storageMode() {
  return usePostgres ? 'postgres' : 'file';
}

process.on('exit', () => {
  if (pgPool) pgPool.end();
});

module.exports = {
  listScenarios,
  getScenario,
  getScenarioByShareId,
  createScenario,
  updateScenario,
  deleteScenario,
  storageMode,
  SECTION_KEYS,
};
