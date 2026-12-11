// lib/auth.js
// Minimal password auth for the admin console.
//  - Password comes from the ADMIN_PASSWORD env var (never hard-coded).
//  - A successful login sets an HttpOnly, SameSite=Strict cookie containing an
//    HMAC-signed expiry timestamp. Nothing sensitive is stored in the cookie.
//  - Uses only Web Crypto so it works in any Next.js runtime.

import { cookies } from "next/headers";

export const SESSION_COOKIE = "admin_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12; // 12 hours

const encoder = new TextEncoder();

function getPassword() {
  return process.env.ADMIN_PASSWORD || "";
}

function getSecret() {
  // Dedicated secret if provided, otherwise derive from the password so a
  // password change also invalidates every existing session.
  return process.env.ADMIN_SESSION_SECRET || `session::${getPassword()}`;
}

export function isAuthConfigured() {
  return getPassword().length > 0;
}

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hmac(message) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return toHex(await crypto.subtle.sign("HMAC", key, encoder.encode(message)));
}

// Constant-time string comparison (both inputs are hashed to equal length first
// by callers, but we still guard against length differences).
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyPassword(candidate) {
  if (!isAuthConfigured() || typeof candidate !== "string") return false;
  // Compare HMACs of both values: equal length, and no early-exit on mismatch.
  const [a, b] = await Promise.all([hmac(`pw:${candidate}`), hmac(`pw:${getPassword()}`)]);
  return safeEqual(a, b);
}

export async function createSessionToken() {
  const expires = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;
  const signature = await hmac(`session:${expires}`);
  return `${expires}.${signature}`;
}

export async function verifySessionToken(token) {
  if (!isAuthConfigured() || typeof token !== "string") return false;
  const [expiresStr, signature] = token.split(".");
  const expires = Number(expiresStr);
  if (!signature || !Number.isFinite(expires) || expires < Date.now()) {
    return false;
  }
  const expected = await hmac(`session:${expires}`);
  return safeEqual(expected, signature);
}

export async function isAdminAuthenticated() {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

export function sessionCookieOptions(maxAge = SESSION_MAX_AGE_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

// --- Brute-force throttle (in-memory, per client IP) -----------------------
const attempts = globalThis.__adminLoginAttempts || new Map();
globalThis.__adminLoginAttempts = attempts;

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export function checkRateLimit(key) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) return { allowed: true };
  if (entry.count >= MAX_ATTEMPTS) {
    return { allowed: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true };
}

export function recordFailure(key) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export function clearFailures(key) {
  attempts.delete(key);
}
