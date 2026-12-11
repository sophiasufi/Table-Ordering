// app/api/tables/[tableId]/route.js
import { NextResponse, connection } from "next/server";
import {
  getTableById,
  getMenu,
  completeTablePayment,
} from "@/lib/store";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET(request, { params }) {
  await connection(); // always live data, never prerendered
  const { tableId } = await params;
  const table = getTableById(tableId);

  if (!table) {
    return NextResponse.json({ error: "Table not found." }, { status: 404 });
  }

  return NextResponse.json({
    table,
    menu: getMenu(),
  });
}

export async function PATCH(request, { params }) {
  // Marking a bill as paid is admin-only.
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { tableId } = await params;

  let paymentMethod = "Cash";
  try {
    const body = await request.json();
    if (body?.paymentMethod) {
      paymentMethod = body.paymentMethod;
    }
  } catch {
    // Default to Cash if no body sent
  }

  const result = completeTablePayment(tableId, paymentMethod);

  if (result.error) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json({
    message: `Payment saved for Table ${tableId} and table is now available.`,
    table: result.table,
    payment: result.payment,
  });
}