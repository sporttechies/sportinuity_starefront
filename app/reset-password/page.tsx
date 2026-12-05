"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import AuthCard from "../components/auth-card";
import { resetTeamPassword } from "../lib/api";

const input = "h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-base text-[#102331] outline-none transition focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15";
const button = "inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#007cc2] font-bold text-white transition hover:bg-[#006ba8] disabled:cursor-not-allowed disabled:opacity-60";

function Form() {
  const token = useSearchParams().get("token") ?? "";
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const pw = String(f.get("pw") || "");
    if (pw !== String(f.get("pw2") || "")) return setError("The two passwords don't match");
    setBusy(true); setError("");
    try { await resetTeamPassword(token, pw); setDone(true); }
    catch (err) { setError(err instanceof Error ? err.message : "Something went wrong"); }
    finally { setBusy(false); }
  }
  if (!token) return <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">This link is incomplete. <Link href="/forgot-password" className="font-bold underline">Request a new one</Link>.</p>;
  if (done) return (
    <div className="text-center">
      <p className="text-slate-600">Your password has been changed. Any other signed-in devices were signed out.</p>
      <Link href="/team-login" className={`${button} mt-5`}>Sign in</Link>
    </div>
  );
  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block text-sm font-bold">New password<input name="pw" type="password" required minLength={8} autoComplete="new-password" className={`${input} mt-1.5`} /><span className="mt-1 block text-xs font-normal text-slate-500">At least 8 characters.</span></label>
      <label className="block text-sm font-bold">Repeat it<input name="pw2" type="password" required minLength={8} autoComplete="new-password" className={`${input} mt-1.5`} /></label>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-700">{error} {/expired|invalid/.test(error) && <Link href="/forgot-password" className="underline">Get a new link</Link>}</p>}
      <button disabled={busy} className={button}>{busy ? "Saving…" : "Change password"}</button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return <AuthCard title="Choose a new password"><Suspense fallback={null}><Form /></Suspense></AuthCard>;
}
