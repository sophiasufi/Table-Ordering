// components/QrCodeModal.js
"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { QRCodeSVG } from "qrcode.react";
import { ChevronLeft, ChevronRight, Printer, X } from "lucide-react";

const noopSubscribe = () => () => {};
// Optional fixed public URL (e.g. https://cafe.example.com). When set, QR codes
// always use it, no matter which address the admin opened the dashboard from.
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/+$/, "");
const getOrigin = () => SITE_URL || window.location.origin;
const getServerOrigin = () => SITE_URL;

export default function QrCodeModal({ tableId, tableIds = [], onChange, onClose }) {
  // Hydration-safe access to window.location.origin (no setState-in-effect).
  const origin = useSyncExternalStore(noopSubscribe, getOrigin, getServerOrigin);

  const index = tableIds.indexOf(tableId);
  const prevId = index > 0 ? tableIds[index - 1] : null;
  const nextId = index >= 0 && index < tableIds.length - 1 ? tableIds[index + 1] : null;

  useEffect(() => {
    if (!tableId) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && prevId) onChange?.(prevId);
      if (e.key === "ArrowRight" && nextId) onChange?.(nextId);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tableId, prevId, nextId, onChange, onClose]);

  if (!tableId) return null;

  const orderUrl = `${origin}/order/${tableId}`;

  return (
    <>
    {createPortal(
      <div className="print-sheet" aria-hidden="true">
        <p style={{ fontSize: "20pt", letterSpacing: "0.12em", textTransform: "uppercase", color: "#555" }}>
          Scan to order
        </p>
        <h1 style={{ fontSize: "64pt", fontWeight: 700, margin: "8pt 0 28pt", lineHeight: 1 }}>
          Table {tableId}
        </h1>
        <QRCodeSVG value={orderUrl} size={420} bgColor="#ffffff" fgColor="#000000" level="M" />
        <p style={{ marginTop: "24pt", fontSize: "13pt", color: "#444", wordBreak: "break-all" }}>
          {orderUrl}
        </p>
      </div>,
      document.body
    )}
    <div
      className="animate-fade fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`QR code for table ${tableId}`}
    >
      <div
        className="glass-strong animate-rise w-full max-w-sm p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              Table QR Pass
            </p>
            <h2 className="text-xl font-semibold text-ink">Table {tableId}</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR modal"
            className="btn-icon"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex flex-col items-center rounded-3xl bg-white/90 p-6 shadow-inner">
          <QRCodeSVG
            value={orderUrl}
            size={196}
            bgColor="#ffffff"
            fgColor="#1c1917"
            level="M"
          />
          <p className="mt-3 text-center text-xs font-medium text-stone-700">
            Scan to order coffee for{" "}
            <span className="font-bold">Table {tableId}</span>
          </p>
          <p className="mt-1 break-all text-center text-[11px] text-stone-500">
            {orderUrl}
          </p>
        </div>

        <div className="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => prevId && onChange?.(prevId)}
            disabled={!prevId}
            aria-label="Previous table"
            className="btn-icon"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => nextId && onChange?.(nextId)}
            disabled={!nextId}
            aria-label="Next table"
            className="btn-icon"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="btn btn-primary flex-1"
          >
            <Printer className="h-4 w-4" />
            Print QR
          </button>
          <button type="button" onClick={onClose} className="btn btn-glass">
            Done
          </button>
        </div>
      </div>
    </div>
    </>
  );
}
