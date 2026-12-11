// components/CoffeeCard.js
"use client";

import { Coffee, Minus, Plus } from "lucide-react";

export const MAX_QTY = 20;

export default function CoffeeCard({
  item,
  quantity,
  onIncrement,
  onDecrement,
  disabled,
}) {
  const selected = quantity > 0;

  return (
    <div
      className={`glass glass-hover flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 ${
        selected ? "ring-2 ring-[color:var(--accent-hi)]/60" : ""
      }`}
    >
      <div className="flex min-w-0 gap-3.5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl sm:h-14 sm:w-14 bg-gradient-to-br from-amber-300/70 to-orange-500/60 text-white shadow-inner">
          <Coffee className="h-6 w-6 drop-shadow" />
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-ink">{item.name}</h3>
            {item.tag && <span className="chip chip-neutral">{item.tag}</span>}
          </div>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">
            {item.description}
          </p>
          <p className="mt-1.5 text-sm font-semibold text-accent">
            Rs. {item.price.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
        <button
          type="button"
          onClick={() => onDecrement(item.id)}
          disabled={disabled || quantity <= 0}
          aria-label={`Decrease quantity of ${item.name}`}
          className="btn-icon"
        >
          <Minus className="h-4 w-4" />
        </button>

        <span
          className="w-6 text-center text-sm font-semibold tabular-nums text-ink"
          aria-live="polite"
        >
          {quantity}
        </span>

        <button
          type="button"
          onClick={() => onIncrement(item.id)}
          disabled={disabled || quantity >= MAX_QTY}
          aria-label={`Increase quantity of ${item.name}`}
          className="btn-icon btn-icon-primary"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
