// app/api/orders/route.js
import { NextResponse } from "next/server";
import {
  getAllTables,
  getMenu,
  getPaymentHistory,
  placeTableOrder,
} from "@/lib/store";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  // Full table list + payment history is admin-only.
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  return NextResponse.json({
    tables: getAllTables(),
    menu: getMenu(),
    payments: getPaymentHistory(),
  });
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { tableId, items } = body ?? {};

    if (typeof tableId !== "string" || !Array.isArray(items)) {
      return NextResponse.json(
        { error: "Table ID and items are required." },
        { status: 400 }
      );
    }

    const result = placeTableOrder(tableId, items);

    if (result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(
      { message: "Order booked successfully!", table: result.table },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to process order." },
      { status: 500 }
    );
  }
}