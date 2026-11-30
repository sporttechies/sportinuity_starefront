"use client";

import { useState, type FormEvent } from "react";
import { organiserApi, saveOrganiserSession } from "../lib/api";
import PhoneField from "./phone-field";

const field =
  "mt-1.5 h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-base outline-none transition focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15";

export default function OrganiserAuth() {
  const [mode, setMode] = useState<"login" | "register">("register");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) || "").trim();
    setBusy(true);
    setError("");
    try {
      const r =
        mode === "login"
          ? await organiserApi.login({ email: s("email"), password: String(f.get("password") || "") })
          : await organiserApi.register({ name: s("name"), organisation: s("organisation"), email: s("email"), phone: s("phone") || null, password: String(f.get("password") || "") });
      saveOrganiserSession(r.token, r.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white p-6 shadow-xl sm:p-8">
      <div className="flex gap-2" role="tablist">
        {(["register", "login"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError(""); }}
            className={`rounded-full px-4 py-1.5 text-sm font-bold ${mode === m ? "bg-[#007cc2] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
            {m === "register" ? "Create account" : "Sign in"}
          </button>
        ))}
      </div>
      <h2 className="text-2xl font-black">{mode === "register" ? "List your event on Sportinuity" : "Welcome back"}</h2>
      {mode === "register" && (
        <p className="text-slate-600">Create a free organiser account, add your event and submit it. Once our team approves it, it goes live and fans can buy tickets.</p>
      )}
      {mode === "register" && (
        <>
          <label className="block text-sm font-bold">Your name<input name="name" required minLength={2} maxLength={120} autoComplete="name" className={field} /></label>
          <label className="block text-sm font-bold">Organisation or club<input name="organisation" required minLength={2} maxLength={160} autoComplete="organization" className={field} /></label>
          <div className="text-sm font-bold"><span className="block">Phone <span className="font-normal text-slate-400">(optional)</span></span><div className="mt-1.5"><PhoneField name="phone" /></div></div>
        </>
      )}
      <label className="block text-sm font-bold">Email<input name="email" type="email" required maxLength={254} autoComplete="email" className={field} /></label>
      <label className="block text-sm font-bold">
        Password
        <input name="password" type="password" required minLength={8} maxLength={128} autoComplete={mode === "login" ? "current-password" : "new-password"} className={field} />
        {mode === "register" && <span className="mt-1 block text-xs font-normal text-slate-500">At least 8 characters.</span>}
      </label>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
      <button disabled={busy} className="w-full rounded-xl bg-[#d0ee27] px-6 py-3.5 text-base font-black uppercase tracking-wide text-[#102331] hover:bg-[#c1df1b] disabled:opacity-60">
        {busy ? "Please wait…" : mode === "register" ? "Create account" : "Sign in"}
      </button>
    </form>
  );
}
