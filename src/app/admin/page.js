// app/admin/page.js
"use client";

import { useEffect, useState, useCallback } from "react";
import {
  AlertCircle,
  Banknote,
  Coffee,
  Loader2,
  LogOut,
  QrCode,
  Receipt,
  RefreshCw,
  Utensils,
} from "lucide-react";
import TableOrderCard from "@/components/TableOrderCard";
import QrCodeModal from "@/components/QrCodeModal";
import AdminLogin from "@/components/AdminLogin";

async function requestOrders() {
  try {
    const res = await fetch("/api/orders", { cache: "no-store" });
    if (res.status === 401) return { unauthorized: true };
    if (!res.ok) return {};
    return { data: await res.json() };
  } catch {
    return {};
  }
}

function StatCard({ label, icon: Icon, tone = "amber", children, footer }) {
  const iconTone =
    tone === "green" ? "bg-emerald-500/20 text-success" : "bg-amber-500/20 text-accent";
  return (
    <div className="glass animate-rise p-5">
      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-ink-faint">
        <span>{label}</span>
        <span className={`flex h-8 w-8 items-center justify-center rounded-full ${iconTone}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 text-3xl font-semibold tabular-nums tracking-tight text-ink">
        {children}
      </p>
      {footer && <p className="mt-1 text-xs text-ink-soft">{footer}</p>}
    </div>
  );
}

export default function AdminPage() {
  // "checking" | "out" | "in"
  const [auth, setAuth] = useState("checking");
  const [configured, setConfigured] = useState(true);

  const [tables, setTables] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingId, setProcessingId] = useState(null);
  const [selectedQrTable, setSelectedQrTable] = useState(null);
  const [banner, setBanner] = useState(null); // { type: "success" | "error", text }

  // ---- Session check -----------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/session", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setConfigured(data.configured !== false);
        setAuth(data.authenticated ? "in" : "out");
      })
      .catch(() => {
        if (!cancelled) setAuth("out");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // ---- Data --------------------------------------------------------------
  const applyOrders = useCallback((result) => {
    if (result.unauthorized) {
      setAuth("out"); // session expired
    } else if (result.data) {
      if (Array.isArray(result.data.tables)) setTables(result.data.tables);
      if (Array.isArray(result.data.payments)) setPayments(result.data.payments);
    }
    // On transient network errors keep the current state.
    setLoading(false);
  }, []);

  const fetchTables = useCallback(
    async (isManual = false) => {
      if (isManual) setRefreshing(true);
      applyOrders(await requestOrders());
      setRefreshing(false);
    },
    [applyOrders]
  );

  useEffect(() => {
    if (auth !== "in") return;
    let cancelled = false;
    const tick = async () => {
      const result = await requestOrders();
      if (!cancelled) applyOrders(result);
    };
    tick();
    const interval = setInterval(tick, 4000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [auth, applyOrders]);

  const handlePaymentReceived = async (tableId, paymentMethod = "Cash") => {
    setProcessingId(tableId);
    setBanner(null);

    try {
      const res = await fetch(`/api/tables/${tableId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentMethod }),
      });

      if (res.status === 401) {
        setAuth("out");
        return;
      }

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.table) {
        setTables((prev) => prev.map((t) => (t.id === tableId ? data.table : t)));
        if (data.payment) setPayments((prev) => [data.payment, ...prev]);
        setBanner({
          type: "success",
          text: `Saved Rs. ${data.payment?.total.toLocaleString()} (${paymentMethod}) for Table ${tableId}. Table is now available.`,
        });
      } else {
        setBanner({
          type: "error",
          text: data.error || `Could not save payment for Table ${tableId}.`,
        });
        fetchTables(false); // resync in case the table state changed
      }
    } catch {
      setBanner({ type: "error", text: "Network error while saving payment." });
    } finally {
      setProcessingId(null);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      setTables([]);
      setPayments([]);
      setLoading(true);
      setAuth("out");
    }
  };

  // ---- Render ------------------------------------------------------------
  if (auth === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-accent" />
      </div>
    );
  }

  if (auth === "out") {
    return (
      <AdminLogin
        configured={configured}
        onSuccess={() => {
          setLoading(true);
          setAuth("in");
        }}
      />
    );
  }

  const occupiedCount = tables.filter((t) => t.status === "occupied").length;
  const openBillTotal = tables.reduce(
    (sum, t) => sum + (t.status === "occupied" && t.order ? t.order.total : 0),
    0
  );
  const totalCollected = payments.reduce((sum, p) => sum + p.total, 0);

  return (
    <div className="min-h-screen pb-16">
      <header className="mx-auto max-w-6xl px-4 pt-6">
        <div className="glass-strong flex flex-col justify-between gap-4 px-6 py-5 sm:flex-row sm:items-center">
          <div>
            <span className="chip chip-amber">
              <Coffee className="h-3.5 w-3.5" />
              Cafe Admin Console
            </span>
            <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-ink">
              Table Orders &amp; Payments (PKR)
            </h1>
            <p className="mt-0.5 text-sm text-ink-soft">
              Tables 01–09 · One active order per table until payment is received.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSelectedQrTable("01")}
              className="btn btn-glass"
            >
              <QrCode className="h-4 w-4" />
              QR codes
            </button>

            <button
              type="button"
              onClick={() => fetchTables(true)}
              disabled={refreshing}
              className="btn btn-primary"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
              className="btn-icon h-10 w-10"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6">
        {/* Summary stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Active Tables" icon={Utensils}>
            {occupiedCount} / {tables.length || 9}
          </StatCard>
          <StatCard label="Open Table Bills" icon={Coffee}>
            Rs. {openBillTotal.toLocaleString()}
          </StatCard>
          <StatCard
            label="Total Paid & Saved"
            icon={Banknote}
            tone="green"
            footer={`${payments.length} completed ${payments.length === 1 ? "order" : "orders"}`}
          >
            Rs. {totalCollected.toLocaleString()}
          </StatCard>
        </div>

        {/* Status banner */}
        {banner && (
          <div
            role="status"
            className={`glass-subtle animate-fade mt-5 flex items-center justify-between gap-3 px-4 py-3 text-sm font-medium ${
              banner.type === "error" ? "text-danger" : "text-success"
            }`}
          >
            <span className="flex items-center gap-2">
              {banner.type === "error" && <AlertCircle className="h-4 w-4 shrink-0" />}
              {banner.text}
            </span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-xs font-semibold underline underline-offset-2"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Quick QR switcher */}
        <div className="glass-subtle mt-6 flex flex-wrap items-center gap-2 p-3.5">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-ink-faint">
            Quick QR
          </span>
          {tables.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedQrTable(t.id)}
              className="chip chip-neutral cursor-pointer transition hover:text-accent"
            >
              Table {t.id}
            </button>
          ))}
        </div>

        {/* Tables grid */}
        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 9 }).map((_, idx) => (
              <div key={idx} className="glass h-60 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tables.map((table) => (
              <TableOrderCard
                key={table.id}
                table={table}
                onPaymentReceived={handlePaymentReceived}
                onOpenQr={(id) => setSelectedQrTable(id)}
                processingId={processingId}
              />
            ))}
          </div>
        )}

        {/* Payment history */}
        <section className="glass mt-10 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/20 text-success">
                <Receipt className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-ink">
                  Saved Payment History
                </h2>
                <p className="text-xs text-ink-soft">
                  All settled table bills recorded in PKR
                </p>
              </div>
            </div>
            <span className="chip chip-neutral">
              {payments.length} {payments.length === 1 ? "Record" : "Records"}
            </span>
          </div>

          {payments.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-[color:var(--glass-edge)] py-8 text-center">
              <p className="text-sm font-medium text-ink-soft">
                No payments recorded yet
              </p>
              <p className="mt-1 text-xs text-ink-faint">
                Click &ldquo;Payment Received&rdquo; on an occupied table to save its bill here.
              </p>
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[color:var(--glass-edge)] text-xs font-semibold uppercase tracking-wider text-ink-faint">
                    <th className="py-3 pr-4">Receipt ID</th>
                    <th className="py-3 pr-4">Table</th>
                    <th className="py-3 pr-4">Items Ordered</th>
                    <th className="py-3 pr-4">Mode</th>
                    <th className="py-3 pr-4">Paid At</th>
                    <th className="py-3 text-right">Amount (PKR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[color:var(--glass-edge)]">
                  {payments.map((pay) => (
                    <tr key={pay.id} className="transition hover:bg-white/20">
                      <td className="py-3 pr-4 font-mono text-xs text-ink-faint">
                        {pay.id}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-ink">
                        {pay.tableName}
                      </td>
                      <td className="py-3 pr-4 text-ink-soft">
                        {pay.items.map((i) => `${i.quantity}x ${i.name}`).join(", ")}
                      </td>
                      <td className="py-3 pr-4">
                        <span className="chip chip-neutral">{pay.paymentMethod}</span>
                      </td>
                      <td className="whitespace-nowrap py-3 pr-4 text-xs text-ink-soft">
                        {new Date(pay.paidAt).toLocaleString([], {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="py-3 text-right font-semibold tabular-nums text-success">
                        Rs. {pay.total.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <QrCodeModal
        tableId={selectedQrTable}
        tableIds={tables.map((t) => t.id)}
        onChange={setSelectedQrTable}
        onClose={() => setSelectedQrTable(null)}
      />
    </div>
  );
}
