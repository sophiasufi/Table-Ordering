// app/order/[tableId]/OrderClient.js
"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, Lock, Coffee, Loader2, AlertCircle } from "lucide-react";
import CoffeeCard from "@/components/CoffeeCard";

function Shell({ children }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      {children}
    </div>
  );
}

async function requestTable(tableId) {
  try {
    const res = await fetch(`/api/tables/${encodeURIComponent(tableId)}`, {
      cache: "no-store",
    });
    const data = await res.json();
    if (!res.ok) {
      return { error: data.error || "Unable to load table information." };
    }
    return { table: data.table, menu: data.menu || [] };
  } catch {
    return { error: "Network error while loading the ordering menu." };
  }
}

function OrderSummary({ order }) {
  return (
    <div className="glass-subtle mt-6 px-4 py-2">
      <ul className="divide-y divide-[color:var(--glass-edge)]">
        {order.items.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between py-3 text-sm"
          >
            <span className="font-medium text-ink">
              {item.quantity}x {item.name}
            </span>
            <span className="font-semibold text-ink">
              Rs. {item.subtotal.toLocaleString()}
            </span>
          </li>
        ))}
      </ul>
      <div className="divider" />
      <div className="flex items-center justify-between py-3 text-base font-semibold text-ink">
        <span>Total (PKR)</span>
        <span className="text-accent">Rs. {order.total.toLocaleString()}</span>
      </div>
    </div>
  );
}

export default function OrderClient() {
  const params = useParams();
  const tableId = String(params?.tableId || "");

  const [table, setTable] = useState(null);
  const [menu, setMenu] = useState([]);
  const [quantities, setQuantities] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [bookedOrder, setBookedOrder] = useState(null);

  const applyResult = useCallback((result) => {
    if (result.error) {
      setErrorMsg(result.error);
      setTable(null);
    } else {
      setErrorMsg("");
      setTable(result.table);
      setMenu(result.menu);
    }
    setLoading(false);
  }, []);

  // Manual refresh (button / after a failed booking)
  const loadTableData = useCallback(async () => {
    if (!tableId) return;
    setLoading(true);
    applyResult(await requestTable(tableId));
  }, [tableId, applyResult]);

  // Initial load
  useEffect(() => {
    if (!tableId) return;
    let cancelled = false;
    requestTable(tableId).then((result) => {
      if (!cancelled) applyResult(result);
    });
    return () => {
      cancelled = true;
    };
  }, [tableId, applyResult]);

  const handleIncrement = (itemId) => {
    setQuantities((prev) => ({
      ...prev,
      [itemId]: Math.min((prev[itemId] || 0) + 1, 20),
    }));
  };

  const handleDecrement = (itemId) => {
    setQuantities((prev) => ({
      ...prev,
      [itemId]: Math.max((prev[itemId] || 0) - 1, 0),
    }));
  };

  const totalCount = Object.values(quantities).reduce((sum, q) => sum + q, 0);

  const totalPrice = menu.reduce((sum, item) => {
    const qty = quantities[item.id] || 0;
    return sum + item.price * qty;
  }, 0);

  const handleBookOrder = async () => {
    if (totalCount === 0 || submitting) return;

    setSubmitting(true);
    setErrorMsg("");

    const selectedItems = Object.entries(quantities)
      .filter(([, quantity]) => quantity > 0)
      .map(([id, quantity]) => ({ id, quantity }));

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId, items: selectedItems }),
      });

      const data = await res.json();

      if (!res.ok) {
        // Reload first (it clears the message), then surface the real reason.
        await loadTableData();
        setErrorMsg(data.error || "Could not book your order.");
      } else {
        setBookedOrder(data.table.order);
        setTable(data.table);
        setQuantities({});
      }
    } catch {
      setErrorMsg("Network error while booking order.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Shell>
        <div className="glass flex items-center gap-3 px-6 py-4 text-ink-soft">
          <Loader2 className="h-5 w-5 animate-spin text-accent" />
          <span className="text-sm font-medium">Loading Table {tableId}…</span>
        </div>
      </Shell>
    );
  }

  if (!table) {
    return (
      <Shell>
        <div className="glass-strong animate-rise w-full max-w-md p-7 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-500/15 text-danger">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-xl font-semibold text-ink">Table not found</h1>
          <p className="mt-1.5 text-sm text-ink-soft">
            {errorMsg || "Please scan a valid QR code from Table 01 to Table 09."}
          </p>
          <button
            type="button"
            onClick={loadTableData}
            className="btn btn-glass mt-5"
          >
            Try again
          </button>
        </div>
      </Shell>
    );
  }

  if (bookedOrder) {
    return (
      <Shell>
        <div className="glass-strong animate-rise w-full max-w-md p-7">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-lg shadow-emerald-600/30">
            <CheckCircle2 className="h-8 w-8" />
          </div>

          <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-success">
            {table.name} · Order booked
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink">
            Your coffee is on the way
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Your order has been sent to the counter. Only one active order is
            allowed per table until payment is completed.
          </p>

          <OrderSummary order={bookedOrder} />
        </div>
      </Shell>
    );
  }

  if (table.status === "occupied") {
    return (
      <Shell>
        <div className="glass-strong animate-rise w-full max-w-md p-7">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/20 text-accent">
            <Lock className="h-6 w-6" />
          </div>

          <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-accent">
            {table.name} · Locked
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink">
            Order already in progress
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            This table already has an active order. New orders can be placed
            after the current order is completed and marked as payment received.
          </p>

          {table.order && <OrderSummary order={table.order} />}

          <button
            type="button"
            onClick={loadTableData}
            className="btn btn-glass mt-6 w-full"
          >
            Refresh table status
          </button>
        </div>
      </Shell>
    );
  }

  return (
    <div className="min-h-screen pb-36">
      <header className="mx-auto max-w-xl px-4 pt-8">
        <span className="chip chip-amber">
          <Coffee className="h-3.5 w-3.5" />
          {table.name}
        </span>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-ink">
          Select your coffee
        </h1>
        <p className="mt-1.5 text-sm text-ink-soft">
          Choose your drinks and tap Book Order to send to the counter.
        </p>
      </header>

      <main className="mx-auto mt-6 max-w-xl space-y-3 px-4">
        {errorMsg && (
          <div
            role="alert"
            className="glass-subtle flex items-center gap-2 border-red-400/40 px-4 py-3 text-sm text-danger"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {menu.map((item, i) => (
          <div
            key={item.id}
            className="animate-rise"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <CoffeeCard
              item={item}
              quantity={quantities[item.id] || 0}
              onIncrement={handleIncrement}
              onDecrement={handleDecrement}
              disabled={submitting}
            />
          </div>
        ))}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="glass-strong mx-auto flex max-w-xl items-center justify-between gap-4 px-5 py-3.5">
          <div>
            <p className="text-xs font-medium text-ink-soft">
              {totalCount} {totalCount === 1 ? "item" : "items"} selected
            </p>
            <p className="text-xl font-semibold tabular-nums text-ink">
              Rs. {totalPrice.toLocaleString()}
            </p>
          </div>

          <button
            type="button"
            onClick={handleBookOrder}
            disabled={totalCount === 0 || submitting}
            className="btn btn-primary px-7 py-3"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? "Booking…" : "Book Order"}
          </button>
        </div>
      </div>
    </div>
  );
}
