/**
 * BEST-EFFORT login throttle (in memory).
 *
 * Limits wrong passwords per IP + e-mail (5 tries / 10 minutes) and per IP
 * overall (20 tries / 10 minutes). It lives in the memory of one server
 * process: it resets on restart and is not shared between serverless
 * instances, so it only slows down casual guessing. The real protection is
 * Supabase Auth's own rate limits (Dashboard → Authentication → Rate Limits)
 * plus a long password.
 */
type Bucket = { count: number; resetAt: number };

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_KEY = 5;
const MAX_PER_IP = 20;
const MAX_ENTRIES = 5000;

const buckets = new Map<string, Bucket>();

function bucket(key: string, now: number): Bucket {
  const existing = buckets.get(key);
  if (existing && existing.resetAt > now) return existing;
  const fresh = { count: 0, resetAt: now + WINDOW_MS };
  if (buckets.size >= MAX_ENTRIES) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
    if (buckets.size >= MAX_ENTRIES) buckets.clear();
  }
  buckets.set(key, fresh);
  return fresh;
}

export function loginKeys(ip: string, email: string) {
  return { pair: `login:${ip}|${email}`, ip: `login-ip:${ip}` };
}

/** true when another try is allowed right now. */
export function canTryLogin(ip: string, email: string, now = Date.now()): boolean {
  const k = loginKeys(ip, email);
  return bucket(k.pair, now).count < MAX_PER_KEY && bucket(k.ip, now).count < MAX_PER_IP;
}

export function recordFailedLogin(ip: string, email: string, now = Date.now()): void {
  const k = loginKeys(ip, email);
  bucket(k.pair, now).count += 1;
  bucket(k.ip, now).count += 1;
}

export function clearLoginFailures(ip: string, email: string): void {
  buckets.delete(loginKeys(ip, email).pair);
}

/** Generic small throttle for other forms (password reset e-mails). */
export function hit(key: string, max: number, now = Date.now()): boolean {
  const b = bucket(key, now);
  if (b.count >= max) return false;
  b.count += 1;
  return true;
}

/** Small random pause after a failed login (slows down scripted guessing). */
export function failureDelay(): Promise<void> {
  const ms = 400 + Math.floor(Math.random() * 400);
  return new Promise((r) => setTimeout(r, ms));
}

/** For tests. */
export function __resetRateLimits() {
  buckets.clear();
}
