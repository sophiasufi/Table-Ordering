// app/api/admin/session/route.js
import { NextResponse } from "next/server";
import { isAdminAuthenticated, isAuthConfigured } from "@/lib/auth";

export async function GET() {
  return NextResponse.json(
    {
      authenticated: await isAdminAuthenticated(),
      configured: isAuthConfigured(),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
