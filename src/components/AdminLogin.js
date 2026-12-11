// components/AdminLogin.js
"use client";

import { useState } from "react";
import { AlertCircle, Eye, EyeOff, Loader2, Lock } from "lucide-react";

export default function AdminLogin({ configured = true, onSuccess }) {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!password || submitting) return;

    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setPassword("");
        onSuccess();
      } else {
        setError(data.error || "Unable to sign in.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <form
        onSubmit={handleSubmit}
        className="glass-strong animate-rise w-full max-w-sm p-8"
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[1.4rem] bg-gradient-to-b from-amber-400 to-orange-600 text-white shadow-lg shadow-orange-700/30">
          <Lock className="h-7 w-7" />
        </div>

        <h1 className="mt-5 text-center text-2xl font-semibold tracking-tight text-ink">
          Admin sign in
        </h1>
        <p className="mt-1.5 text-center text-sm text-ink-soft">
          Enter the admin password to manage orders and payments.
        </p>

        {!configured && (
          <div
            role="alert"
            className="glass-subtle mt-5 flex gap-2 px-3.5 py-3 text-xs text-danger"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              No password is set on the server. Add{" "}
              <code className="font-mono font-semibold">ADMIN_PASSWORD</code> to
              your environment and restart.
            </span>
          </div>
        )}

        <label htmlFor="admin-password" className="sr-only">
          Password
        </label>
        <div className="relative mt-6">
          <input
            id="admin-password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            disabled={submitting || !configured}
            className="field pr-12"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint transition hover:text-ink"
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-3 text-center text-sm font-medium text-danger">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={!password || submitting || !configured}
          className="btn btn-primary mt-5 w-full py-3"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
