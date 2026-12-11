// app/page.js
import Link from "next/link";
import { Coffee, LayoutDashboard, QrCode } from "lucide-react";

const TABLE_NUMBERS = ["01", "02", "03", "04", "05", "06", "07", "08", "09"];

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="glass-strong animate-rise w-full max-w-3xl p-8 sm:p-10">
        <span className="chip chip-amber">
          <Coffee className="h-3.5 w-3.5" />
          Table QR Ordering
        </span>

        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
          Coffee Shop
          <br />
          Order Management
        </h1>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-soft">
          Customers scan a table QR code to book one active coffee order at a
          time. The admin dashboard tracks live orders by table and unlocks the
          table once payment is received.
        </p>

        <div className="mt-7">
          <Link href="/admin" className="btn btn-primary px-6 py-3">
            <LayoutDashboard className="h-4 w-4" />
            Open Admin Dashboard
          </Link>
        </div>

        <div className="divider mt-9" />

        <div className="mt-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-faint">
            <QrCode className="h-4 w-4" />
            Test customer pages · Tables 01–09
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-9">
            {TABLE_NUMBERS.map((num) => (
              <Link
                key={num}
                href={`/order/${num}`}
                className="glass-subtle glass-hover py-3 text-center text-sm font-semibold text-ink transition hover:text-accent"
              >
                T-{num}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
