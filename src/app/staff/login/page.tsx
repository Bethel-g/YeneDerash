"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function StaffLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/staff/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.message || "Login failed.");
        return;
      }
      router.push("/staff/dashboard");
      router.refresh();
    } catch {
      setError("Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[520px] mx-auto space-y-4">
      <Link href="/" className="btn btn-ghost pl-0 no-underline text-[#5B3B6B]">← Back</Link>
      <p className="text-sm font-bold uppercase tracking-wide text-primary">Staff access</p>
      <h1 className="text-[32px] leading-tight font-bold text-ink">Staff sign-in</h1>
      <p className="text-base text-[#5B3B6B]">Prototype sign-in for verified institution staff. Use the demo accounts from the README.</p>

      <form onSubmit={submit} className="card p-5 sm:p-6 space-y-4">
        <div>
          <label htmlFor="email" className="field-label">Email</label>
          <input id="email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
        </div>
        <div>
          <label htmlFor="password" className="field-label">Password</label>
          <input id="password" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </div>
        {error && <div className="rounded-card border border-[#F2B8B5] bg-emergency-soft p-4 text-sm text-[#7A1F1A]" role="alert">{error}</div>}
        <button type="submit" className="btn btn-primary w-full" disabled={loading}>
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <div className="rounded-card border border-[#C9DEEC] bg-info-soft p-4 text-sm text-ink">
        <p className="font-semibold mb-1">Demo accounts (invented data)</p>
        <p>One-Stop Center: <span className="font-mono">osc.staff@safeher.demo</span> / <span className="font-mono">SafeHerDemo123!</span></p>
        <p>Police: <span className="font-mono">police.staff@safeher.demo</span> / <span className="font-mono">SafeHerDemo123!</span></p>
        <p>Education admin: <span className="font-mono">admin@safeher.demo</span> / <span className="font-mono">SafeHerDemo123!</span></p>
      </div>
    </div>
  );
}
