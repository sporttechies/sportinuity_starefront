"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AUTH_EVENT, getTeamSession, getTeamToken, getTeamUser, resendTeamVerification } from "../lib/api";

/** Soft reminder for signed-in teams whose email isn't confirmed yet. Renders nothing for everyone else. */
export default function TeamVerifyBanner() {
  const path = usePathname();
  const [email, setEmail] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const read = () => {
      const u = getTeamUser();
      setEmail(u && getTeamToken() && u.emailVerified === false ? u.email : null);
    };
    read();
    window.addEventListener(AUTH_EVENT, read);
    // The email may have been confirmed in another tab or on a phone: ask the server once.
    if (getTeamToken() && getTeamUser()?.emailVerified === false) getTeamSession().catch(() => {});
    return () => window.removeEventListener(AUTH_EVENT, read);
  }, []);

  if (!email || path.startsWith("/verify-email")) return null;
  async function resend() {
    setState("sending");
    try { await resendTeamVerification(); setState("sent"); } catch (e) { setState("error"); setMsg(e instanceof Error ? e.message : "Couldn't send"); }
  }
  return (
    <div role="status" className="bg-[#fff6d6] text-sm text-[#5c4300]">
      <div className="mx-auto flex max-w-[1850px] flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-2 sm:px-9">
        <span>Please confirm your email address (<strong>{email}</strong>). You&apos;ll need to before you can submit a request.</span>
        {state === "sent" ? <strong>Sent. Check your inbox.</strong> : state === "error" ? <strong>{msg}</strong>
          : <button onClick={resend} disabled={state === "sending"} className="font-bold underline disabled:opacity-60">{state === "sending" ? "Sending…" : "Send it again"}</button>}
      </div>
    </div>
  );
}
