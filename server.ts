import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const IS_PROD = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, '.data');
const STORE_PATH = path.join(DATA_DIR, 'fts-store.json');

// Ephemeral fallback CSPRNG secret when SESSION_SECRET isn't provided in runtime environment
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(48).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

interface StoredAdmin {
  id: string;
  email: string;
  displayName: string;
  role: 'system_admin' | 'admin' | 'editor';
  passwordSalt: string;
  passwordHash: string;
  tokenVersion: number;
  createdAt: string;
}

interface StoredDevTeam {
  claimed: boolean;
  devHeadId: string | null;
  devHeadEmail: string | null;
  devHeadName: string | null;
  claimedAt: string | null;
}

interface StoredAudit {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetPath: string;
  createdAt: string;
}

interface StoreShape {
  version: number;
  admins: StoredAdmin[];
  devTeam: StoredDevTeam;
  settings: Record<string, unknown>;
  horses: Record<string, unknown>[];
  activities: Record<string, unknown>[];
  lessons: Record<string, unknown>[];
  events: Record<string, unknown>[];
  gallery: Record<string, unknown>[];
  testimonials: Record<string, unknown>[];
  articles: Record<string, unknown>[];
  bookings: Record<string, unknown>[];
  inquiries: Record<string, unknown>[];
  auditLogs: StoredAudit[];
}

const DEFAULT_THEME = {
  forestColor: '#102B20',
  midnightColor: '#091B15',
  ivoryColor: '#F5F0E6',
  goldColor: '#C5A46D',
  earthColor: '#72523B',
  charcoalColor: '#171A17',
  heroOverlayOpacity: 0.72,
  fontScale: 1,
  horseCursorEnabled: true,
  horseSoundEnabled: true,
  footerHorse3DEnabled: true,
  footerTagline: 'Where passion meets the saddle.',
  mapQuery: 'Flame Tree Stables, Kijabijo, Gayaza, Uganda',
  customAccentNote: '',
};

const DEFAULT_SITE_SETTINGS = {
  phone: '+256 757 700 699',
  whatsappNumber: '256757700699',
  phoneVerified: false,
  email: '',
  address: 'Kijabijo Village, off Gayaza Road, Wakiso District, Uganda',
  hoursNote: 'Visits and riding sessions by prior appointment. Please confirm current opening hours on enquiry.',
  facebookUrl: 'https://www.facebook.com/search/top/?q=Flametree%20Stables',
  instagramUrl: '',
  tiktokUrl: '',
  heroHeadline: 'Where Passion Meets the Saddle.',
  heroSubheadline:
    'Discover the quiet beauty of horse riding, the bond between horse and rider, and peaceful countryside experiences in Kijabijo, off Gayaza Road.',
  seoTitle: 'Flame Tree Stables — Equestrian Riding in Gayaza, Uganda',
  seoDescription:
    'Countryside horse riding lessons, woodland trails, and equestrian events at Flame Tree Stables in Kijabijo, off Gayaza Road, Wakiso District, Uganda.',
  announcement: '',
  theme: DEFAULT_THEME,
};

function createInitialStore(): StoreShape {
  return {
    version: 1,
    admins: [],
    devTeam: {
      claimed: false,
      devHeadId: null,
      devHeadEmail: null,
      devHeadName: null,
      claimedAt: null,
    },
    settings: { ...DEFAULT_SITE_SETTINGS, theme: { ...DEFAULT_THEME } },
    horses: [],
    activities: [],
    lessons: [],
    events: [],
    gallery: [],
    testimonials: [],
    articles: [],
    bookings: [],
    inquiries: [],
    auditLogs: [],
  };
}

let store: StoreShape = loadStore();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
}

function loadStore(): StoreShape {
  try {
    ensureDataDir();
    if (!fs.existsSync(STORE_PATH)) {
      const fresh = createInitialStore();
      saveStoreSync(fresh);
      return fresh;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreShape>;
    return {
      ...createInitialStore(),
      ...parsed,
      settings: {
        ...DEFAULT_SITE_SETTINGS,
        ...(parsed.settings || {}),
        theme: {
          ...DEFAULT_THEME,
          ...((parsed.settings?.theme as Record<string, unknown>) || {}),
        },
      },
      devTeam: {
        claimed: Boolean(parsed.devTeam?.claimed),
        devHeadId: parsed.devTeam?.devHeadId ?? null,
        devHeadEmail: parsed.devTeam?.devHeadEmail ?? null,
        devHeadName: parsed.devTeam?.devHeadName ?? null,
        claimedAt: parsed.devTeam?.claimedAt ?? null,
      },
    };
  } catch {
    return createInitialStore();
  }
}

function saveStoreSync(data: StoreShape): void {
  ensureDataDir();
  const tmpPath = `${STORE_PATH}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, STORE_PATH);
}

function persistStore(): void {
  saveStoreSync(store);
}

function appendAudit(actorUid: string, actorEmail: string, action: string, targetPath: string): void {
  store.auditLogs.unshift({
    id: `log-${crypto.randomBytes(6).toString('hex')}`,
    actorUid,
    actorEmail,
    action: action.slice(0, 180),
    targetPath: targetPath.slice(0, 200),
    createdAt: new Date().toISOString(),
  });
  if (store.auditLogs.length > 200) {
    store.auditLogs.length = 200;
  }
}

// ---- Crypto & Auth Helpers ----
function hashPassword(password: string, salt?: string): Promise<{ salt: string; hash: string }> {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, actualSalt, 64, { N: 16384, r: 8, p: 1 }, (err, derived) => {
      if (err) reject(err);
      else resolve({ salt: actualSalt, hash: derived.toString('hex') });
    });
  });
}

async function verifyPassword(password: string, salt: string, expectedHex: string): Promise<boolean> {
  const { hash } = await hashPassword(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(expectedHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

interface TokenPayload {
  sub: string;
  email: string;
  role: StoredAdmin['role'];
  tv: number;
  exp: number;
}

function signToken(admin: StoredAdmin): string {
  const payload: TokenPayload = {
    sub: admin.id,
    email: admin.email,
    role: admin.role,
    tv: admin.tokenVersion,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): StoredAdmin | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [body, sig] = parts;
    const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
    const sigBuf = Buffer.from(sig, 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload;
    if (!payload || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }
    const admin = store.admins.find((a) => a.id === payload.sub);
    if (!admin || admin.tokenVersion !== payload.tv) {
      return null;
    }
    return admin;
  } catch {
    return null;
  }
}

// ---- Security Helpers ----
function isSafeUrl(val: string | undefined): boolean {
  if (!val) return true;
  const trimmed = val.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizePlainObject<T extends Record<string, unknown>>(obj: T): T {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      clean[key] = sanitizePlainObject(value as Record<string, unknown>);
    } else {
      clean[key] = value;
    }
  }
  return clean as T;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function isStrongHexColor(val: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(val);
}

// Sliding window rate limiter
interface RateEntry {
  count: number;
  resetAt: number;
}
const rateBuckets = new Map<string, RateEntry>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) {
    return false;
  }
  entry.count += 1;
  return true;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

// Periodically prune stale rate limit buckets
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of rateBuckets.entries()) {
    if (v.resetAt <= now) rateBuckets.delete(k);
  }
}, 1000 * 60 * 10).unref();

// ---- Validation Schemas ----
const strongPasswordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters.')
  .max(128, 'Password is too long.')
  .refine(
    (pw) => /[a-z]/.test(pw) && /[A-Z]/.test(pw) && /[0-9]/.test(pw),
    'Password must include uppercase, lowercase, and a number.'
  );

const emailSchema = z.string().trim().toLowerCase().email().max(160);

const claimSchema = z.object({
  email: emailSchema,
  displayName: z.string().trim().min(2).max(80),
  password: strongPasswordSchema,
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

const credentialUpdateSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newEmail: emailSchema.optional(),
  newDisplayName: z.string().trim().min(2).max(80).optional(),
  newPassword: strongPasswordSchema.optional(),
});

const addAdminSchema = z.object({
  email: emailSchema,
  displayName: z.string().trim().min(2).max(80).optional(),
  password: strongPasswordSchema,
  role: z.enum(['admin', 'editor']).default('admin'),
});

const bookingSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: emailSchema,
  phone: z.string().trim().min(6).max(40),
  activity: z.string().trim().min(2).max(120),
  preferredDate: z.string().trim().min(8).max(20),
  preferredTime: z.string().trim().min(2).max(40),
  participants: z.coerce.number().int().min(1).max(30),
  experienceLevel: z.enum(['first-time', 'beginner', 'intermediate', 'experienced', 'mixed-group']),
  participantAges: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(1200).optional(),
});

const inquirySchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: emailSchema,
  phone: z.string().trim().max(40).optional(),
  subject: z.string().trim().min(2).max(140),
  message: z.string().trim().min(5).max(2000),
});

const themeSchema = z.object({
  forestColor: z.string().refine(isStrongHexColor),
  midnightColor: z.string().refine(isStrongHexColor),
  ivoryColor: z.string().refine(isStrongHexColor),
  goldColor: z.string().refine(isStrongHexColor),
  earthColor: z.string().refine(isStrongHexColor),
  charcoalColor: z.string().refine(isStrongHexColor),
  heroOverlayOpacity: z.number().min(0.25).max(0.95),
  fontScale: z.number().min(0.9).max(1.15),
  horseCursorEnabled: z.boolean(),
  horseSoundEnabled: z.boolean(),
  footerHorse3DEnabled: z.boolean(),
  footerTagline: z.string().trim().max(140),
  mapQuery: z.string().trim().min(2).max(200),
  customAccentNote: z.string().trim().max(240).optional(),
});

const settingsSchema = z.object({
  phone: z.string().trim().max(40),
  whatsappNumber: z.string().trim().max(40),
  phoneVerified: z.boolean(),
  email: z.string().trim().max(160),
  address: z.string().trim().max(260),
  hoursNote: z.string().trim().max(260),
  facebookUrl: z.string().trim().max(300).refine(isSafeUrl),
  instagramUrl: z.string().trim().max(300).refine(isSafeUrl),
  tiktokUrl: z.string().trim().max(300).refine(isSafeUrl),
  heroHeadline: z.string().trim().min(2).max(160),
  heroSubheadline: z.string().trim().max(360),
  seoTitle: z.string().trim().max(120),
  seoDescription: z.string().trim().max(240),
  announcement: z.string().trim().max(240),
  theme: themeSchema.optional(),
});

// ---- Express App ----
interface AuthRequest extends Request {
  admin?: StoredAdmin;
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Hardened security headers
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('X-XSS-Protection', '0');
  next();
});

// Restrict request sizes
app.use('/api/public', express.json({ limit: '64kb' }));
app.use('/api/admin', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  next();
});
app.use('/api/admin', express.json({ limit: '512kb' }));

// Same-origin CSRF/CORS guard for state-changing admin routes
function sameOriginCheck(req: Request, res: Response, next: NextFunction): void {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (!origin || !host) return next();
  try {
    const parsedOrigin = new URL(origin);
    if (parsedOrigin.host !== host) {
      res.status(403).json({ error: 'Cross-origin request denied.' });
      return;
    }
  } catch {
    res.status(403).json({ error: 'Invalid origin header.' });
    return;
  }
  next();
}

app.use('/api/admin', sameOriginCheck);

function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const token = header.slice(7).trim();
  const admin = verifyToken(token);
  if (!admin) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  req.admin = admin;
  next();
}

function requireSystemAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.admin || req.admin.role !== 'system_admin') {
    res.status(403).json({ error: 'System administrator privileges required.' });
    return;
  }
  next();
}

function publicAdminView(admin: StoredAdmin) {
  return {
    id: admin.id,
    email: admin.email,
    displayName: admin.displayName,
    role: admin.role,
    isDevHead: store.devTeam.claimed && store.devTeam.devHeadId === admin.id,
    createdAt: admin.createdAt,
  };
}

// ---- PUBLIC ENDPOINTS (Zero confidential data exposed) ----
app.get('/api/public/site', (_req, res) => {
  const publicSettings = {
    ...DEFAULT_SITE_SETTINGS,
    ...store.settings,
    theme: {
      ...DEFAULT_THEME,
      ...((store.settings.theme as Record<string, unknown>) || {}),
    },
  };
  res.json({
    settings: publicSettings,
    horses: store.horses.filter((h) => h.visible !== false),
    activities: store.activities.filter((a) => a.visible !== false),
    lessons: store.lessons.filter((l) => l.visible !== false),
    events: store.events.filter((e) => e.visible !== false),
    gallery: store.gallery.filter((g) => g.visible !== false),
    testimonials: store.testimonials.filter((t) => t.published === true),
    articles: store.articles.filter((a) => a.published === true),
  });
});

app.post('/api/public/bookings', (req, res) => {
  const ip = getClientIp(req);
  if (!checkRateLimit(`booking:${ip}`, 10, 1000 * 60 * 15)) {
    res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
    return;
  }
  const parsed = bookingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all required booking details.' });
    return;
  }
  const id = `bk-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
  const now = new Date();
  const reference = `FTS-${now.getFullYear().toString().slice(-2)}${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  const record = {
    id,
    reference,
    ...parsed.data,
    status: 'new',
    internalNotes: '',
    createdAt: now.toISOString(),
  };
  store.bookings.unshift(record);
  if (store.bookings.length > 500) store.bookings.length = 500;
  persistStore();
  res.status(201).json({ id, reference });
});

app.post('/api/public/inquiries', (req, res) => {
  const ip = getClientIp(req);
  if (!checkRateLimit(`inquiry:${ip}`, 10, 1000 * 60 * 15)) {
    res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
    return;
  }
  const parsed = inquirySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all required enquiry fields.' });
    return;
  }
  const id = `msg-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
  const reference = `MSG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const record = {
    id,
    reference,
    ...parsed.data,
    status: 'new',
    createdAt: new Date().toISOString(),
  };
  store.inquiries.unshift(record);
  if (store.inquiries.length > 500) store.inquiries.length = 500;
  persistStore();
  res.status(201).json({ id, reference });
});

// ---- CONFIDENTIAL ADMIN AUTH ENDPOINTS ----
app.get('/api/admin/status', (_req, res) => {
  res.json({ initialized: store.admins.length > 0 });
});

let claimLock = false;
app.post('/api/admin/claim', async (req, res) => {
  const ip = getClientIp(req);
  if (!checkRateLimit(`claim:${ip}`, 6, 1000 * 60 * 15)) {
    res.status(429).json({ error: 'Too many attempts.' });
    return;
  }
  if (claimLock || store.admins.length > 0) {
    await sleep(220);
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }
  const parsed = claimSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid details.' });
    return;
  }
  claimLock = true;
  try {
    if (store.admins.length > 0) {
      res.status(403).json({ error: 'Unauthorized' });
      return;
    }
    const { salt, hash } = await hashPassword(parsed.data.password);
    const admin: StoredAdmin = {
      id: `adm-${crypto.randomBytes(8).toString('hex')}`,
      email: parsed.data.email,
      displayName: parsed.data.displayName,
      role: 'system_admin',
      passwordSalt: salt,
      passwordHash: hash,
      tokenVersion: 1,
      createdAt: new Date().toISOString(),
    };
    store.admins.push(admin);
    appendAudit(admin.id, admin.email, 'Claimed System Admin position', 'admins/system_admin');
    persistStore();
    const token = signToken(admin);
    res.status(201).json({ token, user: publicAdminView(admin) });
  } finally {
    claimLock = false;
  }
});

app.post('/api/admin/login', async (req, res) => {
  const ip = getClientIp(req);
  if (!checkRateLimit(`login:${ip}`, 6, 1000 * 60 * 15)) {
    await sleep(280);
    res.status(429).json({ error: 'Access denied.' });
    return;
  }
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    await sleep(220);
    res.status(401).json({ error: 'Access denied.' });
    return;
  }
  const admin = store.admins.find((a) => a.email === parsed.data.email);
  if (!admin) {
    await sleep(220 + Math.floor(Math.random() * 120));
    res.status(401).json({ error: 'Access denied.' });
    return;
  }
  const ok = await verifyPassword(parsed.data.password, admin.passwordSalt, admin.passwordHash);
  if (!ok) {
    appendAudit('anonymous', parsed.data.email, 'Failed sign-in attempt', 'auth/login');
    persistStore();
    await sleep(220 + Math.floor(Math.random() * 120));
    res.status(401).json({ error: 'Access denied.' });
    return;
  }
  const token = signToken(admin);
  appendAudit(admin.id, admin.email, 'Signed into portal', 'auth/login');
  persistStore();
  res.json({ token, user: publicAdminView(admin) });
});

app.post('/api/admin/logout', requireAuth, (req: AuthRequest, res) => {
  if (req.admin) {
    appendAudit(req.admin.id, req.admin.email, 'Signed out', 'auth/logout');
    persistStore();
  }
  res.json({ ok: true });
});

app.get('/api/admin/me', requireAuth, (req: AuthRequest, res) => {
  res.json({
    user: publicAdminView(req.admin!),
    devTeam: {
      ...store.devTeam,
      isCurrentUserDevHead: store.devTeam.claimed && store.devTeam.devHeadId === req.admin!.id,
    },
  });
});

app.post('/api/admin/credentials', requireAuth, async (req: AuthRequest, res) => {
  const parsed = credentialUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials.' });
    return;
  }
  const admin = store.admins.find((a) => a.id === req.admin!.id);
  if (!admin) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const ok = await verifyPassword(parsed.data.currentPassword, admin.passwordSalt, admin.passwordHash);
  if (!ok) {
    res.status(403).json({ error: 'Current password is incorrect.' });
    return;
  }
  if (parsed.data.newEmail && parsed.data.newEmail !== admin.email) {
    if (store.admins.some((a) => a.email === parsed.data.newEmail && a.id !== admin.id)) {
      res.status(409).json({ error: 'That email address is already assigned.' });
      return;
    }
    admin.email = parsed.data.newEmail;
    if (store.devTeam.devHeadId === admin.id) {
      store.devTeam.devHeadEmail = admin.email;
    }
  }
  if (parsed.data.newDisplayName) {
    admin.displayName = parsed.data.newDisplayName;
    if (store.devTeam.devHeadId === admin.id) {
      store.devTeam.devHeadName = admin.displayName;
    }
  }
  if (parsed.data.newPassword) {
    const { salt, hash } = await hashPassword(parsed.data.newPassword);
    admin.passwordSalt = salt;
    admin.passwordHash = hash;
  }
  admin.tokenVersion += 1;
  appendAudit(admin.id, admin.email, 'Updated account credentials', `admins/${admin.id}`);
  persistStore();
  res.json({ token: signToken(admin), user: publicAdminView(admin) });
});

// ---- MULTI-ADMIN MANAGEMENT (System Admin only) ----
app.get('/api/admin/users', requireAuth, requireSystemAdmin, (_req, res) => {
  res.json({ users: store.admins.map(publicAdminView) });
});

app.post('/api/admin/users', requireAuth, requireSystemAdmin, async (req: AuthRequest, res) => {
  const parsed = addAdminSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid admin details.' });
    return;
  }
  if (store.admins.some((a) => a.email === parsed.data.email)) {
    res.status(409).json({ error: 'An administrator with that email already exists.' });
    return;
  }
  const { salt, hash } = await hashPassword(parsed.data.password);
  const newAdmin: StoredAdmin = {
    id: `adm-${crypto.randomBytes(8).toString('hex')}`,
    email: parsed.data.email,
    displayName: parsed.data.displayName || parsed.data.email.split('@')[0],
    role: parsed.data.role,
    passwordSalt: salt,
    passwordHash: hash,
    tokenVersion: 1,
    createdAt: new Date().toISOString(),
  };
  store.admins.push(newAdmin);
  appendAudit(req.admin!.id, req.admin!.email, `Added administrator ${newAdmin.email}`, `admins/${newAdmin.id}`);
  persistStore();
  res.status(201).json({ user: publicAdminView(newAdmin) });
});

app.delete('/api/admin/users/:id', requireAuth, requireSystemAdmin, (req: AuthRequest, res) => {
  const id = String(req.params.id);
  if (id === req.admin!.id) {
    res.status(400).json({ error: 'You cannot remove your own account.' });
    return;
  }
  const idx = store.admins.findIndex((a) => a.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Administrator not found.' });
    return;
  }
  const removed = store.admins.splice(idx, 1)[0];
  appendAudit(req.admin!.id, req.admin!.email, `Removed administrator ${removed.email}`, `admins/${id}`);
  persistStore();
  res.json({ ok: true });
});

// ---- DEVELOPMENT TEAM (First-Claim Development Head + Live Visual Controls) ----
app.get('/api/admin/dev/status', requireAuth, (req: AuthRequest, res) => {
  res.json({
    ...store.devTeam,
    isCurrentUserDevHead: store.devTeam.claimed && store.devTeam.devHeadId === req.admin!.id,
    theme: {
      ...DEFAULT_THEME,
      ...((store.settings.theme as Record<string, unknown>) || {}),
    },
  });
});

let devClaimLock = false;
app.post('/api/admin/dev/claim', requireAuth, (req: AuthRequest, res) => {
  if (devClaimLock || store.devTeam.claimed) {
    res.status(409).json({ error: 'Development Head has already been claimed.' });
    return;
  }
  devClaimLock = true;
  try {
    store.devTeam = {
      claimed: true,
      devHeadId: req.admin!.id,
      devHeadEmail: req.admin!.email,
      devHeadName: req.admin!.displayName,
      claimedAt: new Date().toISOString(),
    };
    appendAudit(req.admin!.id, req.admin!.email, 'Claimed Development Head position', 'devTeam/head');
    persistStore();
    res.json({
      ...store.devTeam,
      isCurrentUserDevHead: true,
    });
  } finally {
    devClaimLock = false;
  }
});

app.put('/api/admin/dev/theme', requireAuth, (req: AuthRequest, res) => {
  const canEdit =
    req.admin!.role === 'system_admin' ||
    (store.devTeam.claimed && store.devTeam.devHeadId === req.admin!.id);
  if (!canEdit) {
    res.status(403).json({ error: 'Only the Development Head or System Admin can update visual settings.' });
    return;
  }
  const parsed = themeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid visual settings.' });
    return;
  }
  store.settings = {
    ...store.settings,
    theme: parsed.data,
  };
  appendAudit(req.admin!.id, req.admin!.email, 'Updated visual theme & experience settings', 'settings/theme');
  persistStore();
  res.json({ theme: parsed.data });
});

// ---- CMS, BOOKINGS, INQUIRIES & SETTINGS ----
const ALLOWED_COLLECTIONS = new Set([
  'horses',
  'activities',
  'lessons',
  'events',
  'gallery',
  'testimonials',
  'articles',
]);

app.get('/api/admin/bootstrap', requireAuth, (_req, res) => {
  res.json({
    settings: {
      ...DEFAULT_SITE_SETTINGS,
      ...store.settings,
      theme: {
        ...DEFAULT_THEME,
        ...((store.settings.theme as Record<string, unknown>) || {}),
      },
    },
    bookings: store.bookings,
    inquiries: store.inquiries,
    horses: store.horses,
    activities: store.activities,
    lessons: store.lessons,
    events: store.events,
    gallery: store.gallery,
    testimonials: store.testimonials,
    articles: store.articles,
    auditLogs: store.auditLogs,
    devTeam: store.devTeam,
  });
});

app.put('/api/admin/settings', requireAuth, (req: AuthRequest, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid site settings.' });
    return;
  }
  store.settings = {
    ...store.settings,
    ...parsed.data,
    theme: parsed.data.theme || store.settings.theme || DEFAULT_THEME,
  };
  appendAudit(req.admin!.id, req.admin!.email, 'Updated site content & SEO settings', 'settings/site');
  persistStore();
  res.json({ settings: store.settings });
});

app.patch('/api/admin/bookings/:id', requireAuth, (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const parsed = z
    .object({
      status: z.enum(['new', 'pending', 'confirmed', 'completed', 'cancelled']),
      internalNotes: z.string().max(1200).default(''),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid booking update.' });
    return;
  }
  const idx = store.bookings.findIndex((b) => b.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Booking not found.' });
    return;
  }
  store.bookings[idx] = {
    ...store.bookings[idx],
    status: parsed.data.status,
    internalNotes: parsed.data.internalNotes,
    updatedAt: new Date().toISOString(),
  };
  appendAudit(req.admin!.id, req.admin!.email, `Updated booking status to ${parsed.data.status}`, `bookings/${id}`);
  persistStore();
  res.json({ booking: store.bookings[idx] });
});

app.delete('/api/admin/bookings/:id', requireAuth, (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const idx = store.bookings.findIndex((b) => b.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Booking not found.' });
    return;
  }
  store.bookings.splice(idx, 1);
  appendAudit(req.admin!.id, req.admin!.email, 'Deleted booking record', `bookings/${id}`);
  persistStore();
  res.json({ ok: true });
});

app.patch('/api/admin/inquiries/:id', requireAuth, (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const parsed = z.object({ status: z.enum(['new', 'replied', 'archived']) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid enquiry status.' });
    return;
  }
  const idx = store.inquiries.findIndex((m) => m.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Enquiry not found.' });
    return;
  }
  store.inquiries[idx] = { ...store.inquiries[idx], status: parsed.data.status };
  appendAudit(req.admin!.id, req.admin!.email, `Marked enquiry ${parsed.data.status}`, `inquiries/${id}`);
  persistStore();
  res.json({ inquiry: store.inquiries[idx] });
});

app.delete('/api/admin/inquiries/:id', requireAuth, (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const idx = store.inquiries.findIndex((m) => m.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Enquiry not found.' });
    return;
  }
  store.inquiries.splice(idx, 1);
  appendAudit(req.admin!.id, req.admin!.email, 'Deleted enquiry record', `inquiries/${id}`);
  persistStore();
  res.json({ ok: true });
});

app.put('/api/admin/content/:collection/:id', requireAuth, (req: AuthRequest, res) => {
  const col = String(req.params.collection);
  const id = String(req.params.id);
  if (!ALLOWED_COLLECTIONS.has(col) || !/^[a-zA-Z0-9_-]{1,80}$/.test(id)) {
    res.status(400).json({ error: 'Invalid collection or record identifier.' });
    return;
  }
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    res.status(400).json({ error: 'Invalid record payload.' });
    return;
  }
  const payload = sanitizePlainObject(req.body as Record<string, unknown>);
  if (typeof payload.imageUrl === 'string' && !isSafeUrl(payload.imageUrl)) {
    res.status(400).json({ error: 'Unsafe image URL.' });
    return;
  }
  const list = store[col as keyof Pick<StoreShape, 'horses' | 'activities' | 'lessons' | 'events' | 'gallery' | 'testimonials' | 'articles'>];
  const record = { ...payload, id, updatedAt: new Date().toISOString() };
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) {
    list.push(record);
  } else {
    list[idx] = record;
  }
  appendAudit(req.admin!.id, req.admin!.email, `Saved ${col} entry`, `${col}/${id}`);
  persistStore();
  res.json({ item: record });
});

app.delete('/api/admin/content/:collection/:id', requireAuth, (req: AuthRequest, res) => {
  const col = String(req.params.collection);
  const id = String(req.params.id);
  if (!ALLOWED_COLLECTIONS.has(col)) {
    res.status(400).json({ error: 'Invalid collection.' });
    return;
  }
  const list = store[col as keyof Pick<StoreShape, 'horses' | 'activities' | 'lessons' | 'events' | 'gallery' | 'testimonials' | 'articles'>];
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Record not found.' });
    return;
  }
  list.splice(idx, 1);
  appendAudit(req.admin!.id, req.admin!.email, `Deleted ${col} entry`, `${col}/${id}`);
  persistStore();
  res.json({ ok: true });
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// ---- Serve Frontend (Vite Middleware in Dev / Static dist in Prod) ----
async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Flame Tree Stables server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
