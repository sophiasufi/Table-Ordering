// app/api/admin/login/route.js
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  checkRateLimit,
  clearFailures,
  createSessionToken,
  isAuthConfigured,
  recordFailure,
  sessionCookieOptions,
  verifyPassword,
} from "@/lib/auth";

export async function POST(request) {
  if (!isAuthConfigured()) {
    return NextResponse.json(
      { error: "Admin password is not configured. Set ADMIN_PASSWORD on the server." },
      { status: 503 }
    );
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

  const limit = checkRateLimit(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${Math.ceil(limit.retryAfter / 60)} min.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  let password = "";
  try {
    ({ password } = await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!(await verifyPassword(password))) {
    recordFailure(ip);
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  }

  clearFailures(ip);
  const store = await cookies();
  store.set(SESSION_COOKIE, await createSessionToken(), sessionCookieOptions());
  return NextResponse.json({ ok: true });
}
