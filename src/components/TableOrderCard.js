// components/TableOrderCard.js
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Coffee,
  ExternalLink,
  Loader2,
  QrCode,
  Utensils,
} from "lucide-react";

export default function TableOrderCard({
  table,
  onPaymentReceived,
  onOpenQr,
  processingId,
}) {
  const [paymentMethod, setPaymentMethod] = useState("Cash");

  const isOccupied = table.status === "occupied" && table.order;
  const isProcessing = processingId === table.id;

  const formattedTime = table.order?.createdAt
    ? new Date(table.order.createdAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div
      className={`glass glass-hover flex flex-col justify-between p-5 ${
        isOccupied ? "ring-2 ring-[color:var(--accent-hi)]/55" : ""
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-semibold text-ink">{table.name}</h3>
              {isOccupied ? (
                <span className="chip chip-amber">
                  <Utensils className="h-3 w-3" />
                  Occupied
                </span>
              ) : (
                <span className="chip chip-green">
                  <CheckCircle2 className="h-3 w-3" />
                  Available
                </span>
              )}
            </div>

            {formattedTime && (
              <p className="mt-1.5 flex items-center gap-1 text-xs text-ink-faint">
                <Clock className="h-3.5 w-3.5" />
                Booked at {formattedTime}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => onOpenQr(table.id)}
            title={`Show QR code for ${table.name}`}
            aria-label={`Show QR code for ${table.name}`}
            className="btn-icon"
          >
            <QrCode className="h-4 w-4" />
          </button>
        </div>

        {isOccupied ? (
          <div className="glass-subtle mt-4 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
              Ordered Coffees
            </p>
            <ul className="mt-2.5 space-y-2">
              {table.order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <span className="flex items-center gap-2 font-medium text-ink">
                    <Coffee className="h-3.5 w-3.5 shrink-0 text-accent" />
                    {item.quantity}x {item.name}
                  </span>
                  <span className="font-semibold text-ink">
                    Rs. {item.subtotal.toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>

            <div className="divider my-3" />
            <div className="flex items-center justify-between text-sm font-semibold text-ink">
              <span>Order Total</span>
              <span className="text-base text-accent">
                Rs. {table.order.total.toLocaleString()}
              </span>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex min-h-28 flex-col items-center justify-center rounded-2xl border border-dashed border-[color:var(--glass-edge)] p-4 text-center">
            <p className="text-sm font-medium text-ink-soft">No active order</p>
            <p className="mt-0.5 text-xs text-ink-faint">
              Ready for next customer via QR scan
            </p>
          </div>
        )}
      </div>

      <div className="mt-4 space-y-2.5 pt-1">
        {isOccupied ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={`pay-method-${table.id}`}
                className="text-xs font-semibold text-ink-soft"
              >
                Payment mode
              </label>
              <select
                id={`pay-method-${table.id}`}
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                disabled={isProcessing}
                className="field field-select"
              >
                <option value="Cash">Cash</option>
                <option value="Card">Card</option>
                <option value="Online Transfer">Online Transfer</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => onPaymentReceived(table.id, paymentMethod)}
              disabled={isProcessing}
              className="btn btn-success w-full"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving payment…
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Payment Received · Rs. {table.order.total.toLocaleString()}
                </>
              )}
            </button>
          </>
        ) : (
          <Link
            href={`/order/${table.id}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-glass w-full text-xs"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open customer page
          </Link>
        )}
      </div>
    </div>
  );
}
