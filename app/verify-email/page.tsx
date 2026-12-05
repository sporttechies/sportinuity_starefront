"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import AuthCard from "../components/auth-card";
import { getTeamSession, getTeamToken, verifyTeamEmail } from "../lib/api";

// The link works once; don't let React's dev double-run use it up.
const used = new Set<string>();

function Check() {
  const token = useSearchParams().get("token") ?? "";
  const [state, setState] = useState<"working" | "ok" | "bad">(token ? "working" : "bad");
  const [error, setError] = useState(token ? "" : "This link is incomplete.");
  const started = useRef(false);
  useEffect(() => {
    if (!token || started.current || used.has(token)) return;
    started.current = true; used.add(token);
    verifyTeamEmail(token)
      .then(async () => { setState("ok"); if (getTeamToken()) await getTeamSession().catch(() => {}); })
      .catch((e) => { setError(e instanceof Error ? e.message : "Something went wrong"); setState("bad"); });
  }, [token]);
  const btn = "mt-5 inline-flex h-12 items-center justify-center rounded-xl bg-[#007cc2] px-8 font-bold text-white hover:bg-[#006ba8]";
  return (
    <div className="text-center">
      {state === "working" && <p role="status" className="text-slate-600">Confirming your email…</p>}
      {state === "ok" && <><p className="font-bold text-[#102331]">Email confirmed</p><p className="mt-1 text-sm text-slate-600">Thank you. You can now submit requests.</p><Link href="/team-login" className={btn}>Go to your team account</Link></>}
      {state === "bad" && <><p className="font-bold text-[#102331]">We couldn&apos;t confirm that link</p><p role="alert" className="mt-1 text-sm text-slate-600">{error}</p><Link href="/team-login" className={btn}>Sign in to get a new link</Link></>}
    </div>
  );
}

export default function VerifyEmailPage() {
  return <AuthCard title="Confirm your email"><Suspense fallback={null}><Check /></Suspense></AuthCard>;
}
