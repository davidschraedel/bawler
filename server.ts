import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ---------------------------------------------------------------------------
// SQLite Relational Database (Zero Firebase, Supabase/Postgres-portable schema)
// ---------------------------------------------------------------------------
const dataDir = path.resolve(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });
const dbPath = path.join(dataDir, 'bawler.sqlite');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS cries (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    occurred_at TEXT NOT NULL,
    occurred_at_ms INTEGER NOT NULL,
    fuzzy_time_label TEXT,
    cry_type TEXT,
    intensity INTEGER,
    trigger TEXT,
    location TEXT,
    media_kind TEXT,
    media_title TEXT,
    context_tags TEXT NOT NULL DEFAULT '[]',
    note TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_cries_user_time ON cries(user_id, occurred_at_ms DESC);

  CREATE TABLE IF NOT EXISTS comfort_vault (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    link TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_vault_user ON comfort_vault(user_id, created_at DESC);
`);

// Safe, idempotent migrations for existing SQLite databases
const cryColumns = new Set(
  (db.prepare(`PRAGMA table_info(cries)`).all() as { name: string }[]).map((c) => c.name)
);
if (!cryColumns.has('cry_types')) {
  db.exec(`ALTER TABLE cries ADD COLUMN cry_types TEXT NOT NULL DEFAULT '[]'`);
}
if (!cryColumns.has('triggers')) {
  db.exec(`ALTER TABLE cries ADD COLUMN triggers TEXT NOT NULL DEFAULT '[]'`);
}

const userColumns = new Set(
  (db.prepare(`PRAGMA table_info(users)`).all() as { name: string }[]).map((c) => c.name)
);
if (!userColumns.has('preferences')) {
  db.exec(`ALTER TABLE users ADD COLUMN preferences TEXT NOT NULL DEFAULT '{}'`);
}

// ---------------------------------------------------------------------------
// Security & Validation Helpers
// ---------------------------------------------------------------------------
const SESSION_COOKIE = 'bawler_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const ALLOWED_CRY_TYPES = new Set([
  'happy',
  'relief',
  'overwhelmed',
  'frustrated',
  'grief',
  'tender',
  'just_needed',
]);

const ALLOWED_MEDIA_KINDS = new Set(['song', 'movie', 'show', 'book']);
const ALLOWED_CONTEXT_TAGS = new Set(['cycle', 'low_sleep', 'missed_meds', 'drained']);
const ALLOWED_VAULT_KINDS = new Set(['quote', 'reminder', 'song', 'text_from_friend']);
const ALLOWED_DEFAULT_TIMES = new Set(['now', 'earlier_today', 'this_morning', 'last_night']);
const ALLOWED_DEFAULT_ZOOMS = new Set(['weeks', 'months', 'year', 'compare']);

interface UserPreferencesPayload {
  defaultFuzzyTime: 'now' | 'earlier_today' | 'this_morning' | 'last_night';
  defaultTrendZoom: 'weeks' | 'months' | 'year' | 'compare';
  showPostCryGlow: boolean;
}

const DEFAULT_USER_PREFERENCES: UserPreferencesPayload = {
  defaultFuzzyTime: 'now',
  defaultTrendZoom: 'weeks',
  showPostCryGlow: true,
};

function sanitizeUserPreferences(raw: unknown): UserPreferencesPayload {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const defaultFuzzyTime =
    typeof obj.defaultFuzzyTime === 'string' && ALLOWED_DEFAULT_TIMES.has(obj.defaultFuzzyTime)
      ? (obj.defaultFuzzyTime as UserPreferencesPayload['defaultFuzzyTime'])
      : DEFAULT_USER_PREFERENCES.defaultFuzzyTime;
  const defaultTrendZoom =
    typeof obj.defaultTrendZoom === 'string' && ALLOWED_DEFAULT_ZOOMS.has(obj.defaultTrendZoom)
      ? (obj.defaultTrendZoom as UserPreferencesPayload['defaultTrendZoom'])
      : DEFAULT_USER_PREFERENCES.defaultTrendZoom;
  const showPostCryGlow =
    typeof obj.showPostCryGlow === 'boolean'
      ? obj.showPostCryGlow
      : DEFAULT_USER_PREFERENCES.showPostCryGlow;
  return { defaultFuzzyTime, defaultTrendZoom, showPostCryGlow };
}

function parseStoredPreferences(raw: string | null | undefined): UserPreferencesPayload {
  if (!raw) return { ...DEFAULT_USER_PREFERENCES };
  try {
    return sanitizeUserPreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_USER_PREFERENCES };
  }
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) result[k] = decodeURIComponent(v);
  }
  return result;
}

function isRequestSecure(req: Request): boolean {
  if (req.secure) return true;
  const protoHeader = req.headers['x-forwarded-proto'];
  if (typeof protoHeader === 'string') {
    const first = protoHeader.split(',')[0].trim().toLowerCase();
    if (first === 'https') return true;
  }
  return false;
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isSecure = isRequestSecure(req);
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  if (isSecure) {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${maxAgeSec}`
    );
  } else {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}`
    );
  }
}

function clearSessionCookie(req: Request, res: Response): void {
  const isSecure = isRequestSecure(req);
  if (isSecure) {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`
    );
  } else {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
    );
  }
}

function cleanText(val: unknown, maxLen: number): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

function sanitizeUrl(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.toString().slice(0, 240);
  } catch {
    return null;
  }
}

function sanitizeContextTags(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of val) {
    if (typeof item === 'string' && ALLOWED_CONTEXT_TAGS.has(item) && !seen.has(item)) {
      seen.add(item);
      out.push(item);
      if (out.length >= 6) break;
    }
  }
  return out;
}

function sanitizeCryTypes(cryTypesVal: unknown, legacyCryTypeVal: unknown): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  if (Array.isArray(cryTypesVal)) {
    for (const item of cryTypesVal) {
      if (typeof item === 'string' && ALLOWED_CRY_TYPES.has(item) && !seen.has(item)) {
        seen.add(item);
        out.push(item);
        if (out.length >= 7) break;
      }
    }
  }
  if (out.length === 0 && typeof legacyCryTypeVal === 'string' && ALLOWED_CRY_TYPES.has(legacyCryTypeVal)) {
    out.push(legacyCryTypeVal);
  }
  return out;
}

function sanitizeTriggers(triggersVal: unknown, legacyTriggerVal: unknown): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  if (Array.isArray(triggersVal)) {
    for (const item of triggersVal) {
      const cleaned = cleanText(item, 60);
      if (cleaned) {
        const key = cleaned.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          out.push(cleaned);
          if (out.length >= 8) break;
        }
      }
    }
  }
  if (out.length === 0) {
    const legacy = cleanText(legacyTriggerVal, 60);
    if (legacy) out.push(legacy);
  }
  return out;
}

interface ValidatedCryPayload {
  occurredAt: string;
  occurredAtMs: number;
  fuzzyTimeLabel: string | null;
  cryTypes: string[];
  cryType: string | null;
  intensity: number | null;
  triggers: string[];
  trigger: string | null;
  location: string | null;
  mediaKind: string | null;
  mediaTitle: string | null;
  contextTags: string[];
  note: string | null;
}

function validateCryPayload(body: Record<string, unknown>): ValidatedCryPayload {
  const rawDate = typeof body.occurredAt === 'string' ? new Date(body.occurredAt) : new Date();
  const safeDate = Number.isNaN(rawDate.getTime()) ? new Date() : rawDate;
  const occurredAt = safeDate.toISOString();
  const occurredAtMs = safeDate.getTime();

  const cryTypes = sanitizeCryTypes(body.cryTypes, body.cryType);
  const triggers = sanitizeTriggers(body.triggers, body.trigger);

  const rawIntensity =
    typeof body.intensity === 'number' && Number.isInteger(body.intensity) && body.intensity >= 1 && body.intensity <= 4
      ? body.intensity
      : null;
  const rawMediaKind =
    typeof body.mediaKind === 'string' && ALLOWED_MEDIA_KINDS.has(body.mediaKind) ? body.mediaKind : null;
  const mediaTitle = cleanText(body.mediaTitle, 100);

  return {
    occurredAt,
    occurredAtMs,
    fuzzyTimeLabel: cleanText(body.fuzzyTimeLabel, 40),
    cryTypes,
    cryType: cryTypes[0] ?? null,
    intensity: rawIntensity,
    triggers,
    trigger: triggers[0] ?? null,
    location: cleanText(body.location, 60),
    mediaKind: mediaTitle ? rawMediaKind || 'song' : rawMediaKind,
    mediaTitle,
    contextTags: sanitizeContextTags(body.contextTags),
    note: cleanText(body.note, 600),
  };
}

interface CryRow {
  id: string;
  user_id: string;
  occurred_at: string;
  occurred_at_ms: number;
  fuzzy_time_label: string | null;
  cry_type: string | null;
  cry_types?: string | null;
  intensity: number | null;
  trigger: string | null;
  triggers?: string | null;
  location: string | null;
  media_kind: string | null;
  media_title: string | null;
  context_tags: string;
  note: string | null;
  created_at: string;
  updated_at: string;
}

function mapCryRow(row: CryRow) {
  let parsedTags: string[] = [];
  try {
    const raw = JSON.parse(row.context_tags);
    if (Array.isArray(raw)) parsedTags = raw.filter((t) => typeof t === 'string');
  } catch {
    parsedTags = [];
  }

  let parsedCryTypes: string[] = [];
  if (row.cry_types) {
    try {
      const raw = JSON.parse(row.cry_types);
      parsedCryTypes = sanitizeCryTypes(raw, row.cry_type);
    } catch {
      parsedCryTypes = sanitizeCryTypes([], row.cry_type);
    }
  } else {
    parsedCryTypes = sanitizeCryTypes([], row.cry_type);
  }

  let parsedTriggers: string[] = [];
  if (row.triggers) {
    try {
      const raw = JSON.parse(row.triggers);
      parsedTriggers = sanitizeTriggers(raw, row.trigger);
    } catch {
      parsedTriggers = sanitizeTriggers([], row.trigger);
    }
  } else {
    parsedTriggers = sanitizeTriggers([], row.trigger);
  }

  return {
    id: row.id,
    occurredAt: row.occurred_at,
    occurredAtMs: row.occurred_at_ms,
    fuzzyTimeLabel: row.fuzzy_time_label,
    cryTypes: parsedCryTypes,
    cryType: parsedCryTypes[0] ?? null,
    intensity: row.intensity,
    triggers: parsedTriggers,
    trigger: parsedTriggers[0] ?? null,
    location: row.location,
    mediaKind: row.media_kind,
    mediaTitle: row.media_title,
    contextTags: parsedTags,
    note: row.note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

interface VaultRow {
  id: string;
  user_id: string;
  kind: string;
  title: string;
  body: string;
  link: string | null;
  created_at: string;
}

function mapVaultRow(row: VaultRow) {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    body: row.body,
    link: row.link,
    createdAt: row.created_at,
  };
}

interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
  preferences: UserPreferencesPayload;
}

interface AuthedRequest extends Request {
  authUser?: AuthUser;
  authTokenHash?: string;
}

const stmtFindSession = db.prepare(`
  SELECT s.token_hash, s.expires_at, u.id, u.email, u.display_name, u.created_at, u.preferences
  FROM sessions s
  JOIN users u ON u.id = s.user_id
  WHERE s.token_hash = ?
`);

const stmtDeleteExpiredSession = db.prepare(`DELETE FROM sessions WHERE token_hash = ?`);

function extractSessionToken(req: Request): { token: string | null; viaCookie: boolean } {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return { token, viaCookie: false };
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[SESSION_COOKIE]) {
    return { token: cookies[SESSION_COOKIE], viaCookie: true };
  }
  return { token: null, viaCookie: false };
}

function verifyCsrfForCookieMutation(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  if (req.headers['x-requested-with'] === 'bawler-app') return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      return originHost === host;
    } catch {
      return false;
    }
  }
  return false;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const { token, viaCookie } = extractSessionToken(req);
  if (!token) {
    res.status(401).json({ error: 'Please sign in to access your diary.' });
    return;
  }
  if (viaCookie && !verifyCsrfForCookieMutation(req)) {
    res.status(403).json({ error: 'Request origin could not be verified.' });
    return;
  }
  const tokenHash = hashToken(token);
  const row = stmtFindSession.get(tokenHash) as
    | {
        token_hash: string;
        expires_at: number;
        id: string;
        email: string;
        display_name: string;
        created_at: string;
        preferences: string | null;
      }
    | undefined;

  if (!row) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  if (row.expires_at < Date.now()) {
    stmtDeleteExpiredSession.run(tokenHash);
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }

  req.authUser = {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    createdAt: row.created_at,
    preferences: parseStoredPreferences(row.preferences),
  };
  req.authTokenHash = tokenHash;
  next();
}

function createSessionForUser(userId: string): string {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const now = new Date().toISOString();
  const expiresAt = Date.now() + SESSION_TTL_MS;
  db.prepare(`INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)`).run(
    tokenHash,
    userId,
    expiresAt,
    now
  );
  return rawToken;
}

// ---------------------------------------------------------------------------
// Express App & API Routes
// ---------------------------------------------------------------------------
async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Auth: Sign up
  app.post('/api/auth/signup', (req: Request, res: Response) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const displayName = cleanText(req.body?.displayName, 40) || email.split('@')[0] || 'Friend';

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (password.length < 8 || password.length > 128) {
        res.status(400).json({ error: 'Password must be at least 8 characters long.' });
        return;
      }

      const existing = db.prepare(`SELECT id FROM users WHERE email = ?`).get(email);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists. Try signing in instead.' });
        return;
      }

      const userId = crypto.randomUUID();
      const passwordHash = hashPassword(password);
      const now = new Date().toISOString();
      const prefs = { ...DEFAULT_USER_PREFERENCES };

      db.prepare(
        `INSERT INTO users (id, email, display_name, password_hash, created_at, preferences) VALUES (?, ?, ?, ?, ?, ?)`
      ).run(userId, email, displayName, passwordHash, now, JSON.stringify(prefs));

      const token = createSessionForUser(userId);
      setSessionCookie(req, res, token);

      res.status(201).json({
        user: { id: userId, email, displayName, createdAt: now, preferences: prefs },
        token,
      });
    } catch (err) {
      console.error('Signup failed:', err);
      res.status(500).json({ error: 'Could not create your account right now.' });
    }
  });

  // Auth: Sign in
  app.post('/api/auth/login', (req: Request, res: Response) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!email || !password) {
        res.status(400).json({ error: 'Please enter your email and password.' });
        return;
      }

      const user = db
        .prepare(`SELECT id, email, display_name, password_hash, created_at, preferences FROM users WHERE email = ?`)
        .get(email) as
        | {
            id: string;
            email: string;
            display_name: string;
            password_hash: string;
            created_at: string;
            preferences: string | null;
          }
        | undefined;

      if (!user || !verifyPassword(password, user.password_hash)) {
        res.status(401).json({
          error: 'Incorrect email or password. Double-check your details or create a new account if needed.',
        });
        return;
      }

      const token = createSessionForUser(user.id);
      setSessionCookie(req, res, token);

      res.json({
        user: {
          id: user.id,
          email: user.email,
          displayName: user.display_name,
          createdAt: user.created_at,
          preferences: parseStoredPreferences(user.preferences),
        },
        token,
      });
    } catch (err) {
      console.error('Login failed:', err);
      res.status(500).json({ error: 'Could not sign in right now.' });
    }
  });

  // Auth: Current session
  app.get('/api/auth/me', (req: Request, res: Response) => {
    const { token } = extractSessionToken(req);
    if (!token) {
      res.json({ user: null });
      return;
    }
    const tokenHash = hashToken(token);
    const row = stmtFindSession.get(tokenHash) as
      | {
          token_hash: string;
          expires_at: number;
          id: string;
          email: string;
          display_name: string;
          created_at: string;
          preferences: string | null;
        }
      | undefined;

    if (!row || row.expires_at < Date.now()) {
      if (row) stmtDeleteExpiredSession.run(tokenHash);
      res.json({ user: null });
      return;
    }

    res.json({
      user: {
        id: row.id,
        email: row.email,
        displayName: row.display_name,
        createdAt: row.created_at,
        preferences: parseStoredPreferences(row.preferences),
      },
    });
  });

  // Auth: Update display name & user preferences
  app.patch('/api/auth/profile', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const nextDisplayName =
        body.displayName !== undefined
          ? cleanText(body.displayName, 40)
          : req.authUser!.displayName;

      if (!nextDisplayName) {
        res.status(400).json({ error: 'Display name cannot be empty.' });
        return;
      }

      const mergedPrefs =
        body.preferences !== undefined
          ? sanitizeUserPreferences({ ...req.authUser!.preferences, ...(body.preferences as Record<string, unknown>) })
          : req.authUser!.preferences;

      db.prepare(`UPDATE users SET display_name = ?, preferences = ? WHERE id = ?`).run(
        nextDisplayName,
        JSON.stringify(mergedPrefs),
        req.authUser!.id
      );

      res.json({
        user: {
          id: req.authUser!.id,
          email: req.authUser!.email,
          displayName: nextDisplayName,
          createdAt: req.authUser!.createdAt,
          preferences: mergedPrefs,
        },
      });
    } catch (err) {
      console.error('Update profile failed:', err);
      res.status(500).json({ error: 'Could not update your profile right now.' });
    }
  });

  // Auth: Sign out
  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const { token, viaCookie } = extractSessionToken(req);
    if (viaCookie && !verifyCsrfForCookieMutation(req)) {
      res.status(403).json({ error: 'Request origin could not be verified.' });
      return;
    }
    if (token) {
      stmtDeleteExpiredSession.run(hashToken(token));
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Cries: List all for signed-in user
  app.get('/api/cries', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const rows = db
        .prepare(`SELECT * FROM cries WHERE user_id = ? ORDER BY occurred_at_ms DESC LIMIT 2000`)
        .all(req.authUser!.id) as CryRow[];
      res.json({ cries: rows.map(mapCryRow) });
    } catch (err) {
      console.error('Failed to list cries:', err);
      res.status(500).json({ error: 'Could not load your diary entries.' });
    }
  });

  // Cries: Create
  app.post('/api/cries', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const payload = validateCryPayload((req.body || {}) as Record<string, unknown>);
      const id = crypto.randomUUID();
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO cries (
          id, user_id, occurred_at, occurred_at_ms, fuzzy_time_label,
          cry_type, cry_types, intensity, trigger, triggers, location, media_kind, media_title,
          context_tags, note, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        req.authUser!.id,
        payload.occurredAt,
        payload.occurredAtMs,
        payload.fuzzyTimeLabel,
        payload.cryType,
        JSON.stringify(payload.cryTypes),
        payload.intensity,
        payload.trigger,
        JSON.stringify(payload.triggers),
        payload.location,
        payload.mediaKind,
        payload.mediaTitle,
        JSON.stringify(payload.contextTags),
        payload.note,
        now,
        now
      );

      const created = db
        .prepare(`SELECT * FROM cries WHERE id = ? AND user_id = ?`)
        .get(id, req.authUser!.id) as CryRow;
      res.status(201).json({ cry: mapCryRow(created) });
    } catch (err) {
      console.error('Failed to create cry:', err);
      res.status(500).json({ error: 'Could not save this entry.' });
    }
  });

  // Cries: Batch import (local -> account migration)
  app.post('/api/cries/import', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const items = Array.isArray(req.body?.cries) ? req.body.cries.slice(0, 500) : [];
      const vaultItems = Array.isArray(req.body?.vault) ? req.body.vault.slice(0, 100) : [];
      const userId = req.authUser!.id;
      const now = new Date().toISOString();

      const insertCry = db.prepare(
        `INSERT INTO cries (
          id, user_id, occurred_at, occurred_at_ms, fuzzy_time_label,
          cry_type, cry_types, intensity, trigger, triggers, location, media_kind, media_title,
          context_tags, note, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );

      const insertVault = db.prepare(
        `INSERT INTO comfort_vault (id, user_id, kind, title, body, link, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      );

      const tx = db.transaction(() => {
        for (const raw of items) {
          if (!raw || typeof raw !== 'object') continue;
          const payload = validateCryPayload(raw as Record<string, unknown>);
          insertCry.run(
            crypto.randomUUID(),
            userId,
            payload.occurredAt,
            payload.occurredAtMs,
            payload.fuzzyTimeLabel,
            payload.cryType,
            JSON.stringify(payload.cryTypes),
            payload.intensity,
            payload.trigger,
            JSON.stringify(payload.triggers),
            payload.location,
            payload.mediaKind,
            payload.mediaTitle,
            JSON.stringify(payload.contextTags),
            payload.note,
            now,
            now
          );
        }

        for (const rawV of vaultItems) {
          if (!rawV || typeof rawV !== 'object') continue;
          const obj = rawV as Record<string, unknown>;
          const kind = typeof obj.kind === 'string' && ALLOWED_VAULT_KINDS.has(obj.kind) ? obj.kind : 'reminder';
          const title = cleanText(obj.title, 80);
          const body = cleanText(obj.body, 300);
          if (!title || !body) continue;
          insertVault.run(crypto.randomUUID(), userId, kind, title, body, sanitizeUrl(obj.link), now);
        }
      });

      tx();

      const cries = (
        db.prepare(`SELECT * FROM cries WHERE user_id = ? ORDER BY occurred_at_ms DESC LIMIT 2000`).all(userId) as CryRow[]
      ).map(mapCryRow);
      const vault = (
        db.prepare(`SELECT * FROM comfort_vault WHERE user_id = ? ORDER BY created_at DESC LIMIT 200`).all(userId) as VaultRow[]
      ).map(mapVaultRow);

      res.json({ cries, vault });
    } catch (err) {
      console.error('Import failed:', err);
      res.status(500).json({ error: 'Could not import your local entries.' });
    }
  });

  // Cries: Update
  app.patch('/api/cries/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const id = req.params.id;
      const existing = db
        .prepare(`SELECT * FROM cries WHERE id = ? AND user_id = ?`)
        .get(id, req.authUser!.id) as CryRow | undefined;

      if (!existing) {
        res.status(404).json({ error: 'Entry not found.' });
        return;
      }

      const payload = validateCryPayload((req.body || {}) as Record<string, unknown>);
      const now = new Date().toISOString();

      db.prepare(
        `UPDATE cries SET
          occurred_at = ?, occurred_at_ms = ?, fuzzy_time_label = ?,
          cry_type = ?, cry_types = ?, intensity = ?, trigger = ?, triggers = ?, location = ?,
          media_kind = ?, media_title = ?, context_tags = ?, note = ?,
          updated_at = ?
         WHERE id = ? AND user_id = ?`
      ).run(
        payload.occurredAt,
        payload.occurredAtMs,
        payload.fuzzyTimeLabel,
        payload.cryType,
        JSON.stringify(payload.cryTypes),
        payload.intensity,
        payload.trigger,
        JSON.stringify(payload.triggers),
        payload.location,
        payload.mediaKind,
        payload.mediaTitle,
        JSON.stringify(payload.contextTags),
        payload.note,
        now,
        id,
        req.authUser!.id
      );

      const updated = db
        .prepare(`SELECT * FROM cries WHERE id = ? AND user_id = ?`)
        .get(id, req.authUser!.id) as CryRow;
      res.json({ cry: mapCryRow(updated) });
    } catch (err) {
      console.error('Update cry failed:', err);
      res.status(500).json({ error: 'Could not update this entry.' });
    }
  });

  // Cries: Delete
  app.delete('/api/cries/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const result = db
        .prepare(`DELETE FROM cries WHERE id = ? AND user_id = ?`)
        .run(req.params.id, req.authUser!.id);
      if (result.changes === 0) {
        res.status(404).json({ error: 'Entry not found.' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      console.error('Delete cry failed:', err);
      res.status(500).json({ error: 'Could not delete this entry.' });
    }
  });

  // Comfort Vault: List
  app.get('/api/vault', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const rows = db
        .prepare(`SELECT * FROM comfort_vault WHERE user_id = ? ORDER BY created_at DESC LIMIT 200`)
        .all(req.authUser!.id) as VaultRow[];
      res.json({ vault: rows.map(mapVaultRow) });
    } catch (err) {
      console.error('List vault failed:', err);
      res.status(500).json({ error: 'Could not load your Comfort Vault.' });
    }
  });

  // Comfort Vault: Create
  app.post('/api/vault', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const kind = typeof body.kind === 'string' && ALLOWED_VAULT_KINDS.has(body.kind) ? body.kind : 'reminder';
      const title = cleanText(body.title, 80);
      const textBody = cleanText(body.body, 300);
      const link = sanitizeUrl(body.link);

      if (!title || !textBody) {
        res.status(400).json({ error: 'Please include both a title and a short note.' });
        return;
      }

      const id = crypto.randomUUID();
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO comfort_vault (id, user_id, kind, title, body, link, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(id, req.authUser!.id, kind, title, textBody, link, now);

      const created = db
        .prepare(`SELECT * FROM comfort_vault WHERE id = ? AND user_id = ?`)
        .get(id, req.authUser!.id) as VaultRow;
      res.status(201).json({ item: mapVaultRow(created) });
    } catch (err) {
      console.error('Create vault item failed:', err);
      res.status(500).json({ error: 'Could not save to your Comfort Vault.' });
    }
  });

  // Comfort Vault: Update
  app.patch('/api/vault/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const id = req.params.id;
      const existing = db
        .prepare(`SELECT * FROM comfort_vault WHERE id = ? AND user_id = ?`)
        .get(id, req.authUser!.id) as VaultRow | undefined;

      if (!existing) {
        res.status(404).json({ error: 'Item not found.' });
        return;
      }

      const body = (req.body || {}) as Record<string, unknown>;
      const kind = typeof body.kind === 'string' && ALLOWED_VAULT_KINDS.has(body.kind) ? body.kind : existing.kind;
      const title = cleanText(body.title, 80);
      const textBody = cleanText(body.body, 300);
      const link = sanitizeUrl(body.link);

      if (!title || !textBody) {
        res.status(400).json({ error: 'Please include both a title and a short note.' });
        return;
      }

      db.prepare(
        `UPDATE comfort_vault SET kind = ?, title = ?, body = ?, link = ? WHERE id = ? AND user_id = ?`
      ).run(kind, title, textBody, link, id, req.authUser!.id);

      const updated = db
        .prepare(`SELECT * FROM comfort_vault WHERE id = ? AND user_id = ?`)
        .get(id, req.authUser!.id) as VaultRow;
      res.json({ item: mapVaultRow(updated) });
    } catch (err) {
      console.error('Update vault item failed:', err);
      res.status(500).json({ error: 'Could not update item.' });
    }
  });

  // Comfort Vault: Delete
  app.delete('/api/vault/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    try {
      const result = db
        .prepare(`DELETE FROM comfort_vault WHERE id = ? AND user_id = ?`)
        .run(req.params.id, req.authUser!.id);
      if (result.changes === 0) {
        res.status(404).json({ error: 'Item not found.' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      console.error('Delete vault item failed:', err);
      res.status(500).json({ error: 'Could not delete item.' });
    }
  });

  // -------------------------------------------------------------------------
  // Vite Dev Middleware / Production Static Assets
  // -------------------------------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Bawler running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Bawler server:', err);
  process.exit(1);
});
