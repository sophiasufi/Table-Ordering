// app/page.js
import Link from "next/link";
import { Coffee, QrCode, Smartphone, Wallet } from "lucide-react";

const STEPS = [
  {
    icon: QrCode,
    title: "Scan the QR code",
    text: "Find the QR code on your table and scan it with your phone camera.",
  },
  {
    icon: Smartphone,
    title: "Pick your coffee",
    text: "Choose your drinks from the menu and tap Book Order.",
  },
  {
    icon: Wallet,
    title: "Enjoy & pay at the counter",
    text: "We'll bring your order to your table. Pay when you're done.",
  },
];

export default function WelcomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="glass-strong animate-rise w-full max-w-md p-8 text-center sm:p-10">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[1.7rem] bg-gradient-to-b from-amber-400 to-orange-600 text-white shadow-lg shadow-orange-700/30">
          <Coffee className="h-10 w-10" />
        </div>

        <h1 className="mt-6 text-4xl font-semibold tracking-tight text-ink">
          Welcome
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
          Order your coffee straight from your table. No waiting in line.
        </p>

        <div className="divider my-7" />

        <ol className="space-y-3 text-left">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="glass-subtle flex items-start gap-3.5 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-accent">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">
                  {i + 1}. {title}
                </p>
                <p className="mt-0.5 text-sm leading-relaxed text-ink-soft">
                  {text}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <p className="mt-7 text-xs text-ink-faint">
          Please scan the QR code on your table to get started.
        </p>
      </div>

      <Link
        href="/admin"
        className="mt-6 text-xs font-medium text-ink-faint transition hover:text-accent"
      >
        Staff login
      </Link>
    </main>
  );
}