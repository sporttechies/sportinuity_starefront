"use client";

import { useEffect, useState } from "react";
import { getUnreadMessages, type TeamUser } from "./api";

const POLL_MS = 60_000;

/** Unread replies from Sportinuity for the signed-in team: a total and a count per request. */
export function useUnreadMessages(user: TeamUser | null) {
  const [state, setState] = useState<{ total: number; byRef: Record<string, number> }>({ total: 0, byRef: {} });
  const signedIn = Boolean(user);
  useEffect(() => {
    if (!signedIn) return setState({ total: 0, byRef: {} });
    let cancelled = false;
    const load = () => {
      if (document.visibilityState === "hidden") return;
      getUnreadMessages()
        .then((r) => !cancelled && setState({ total: r.total, byRef: Object.fromEntries(r.data.map((x) => [x.reference, x.count])) }))
        .catch(() => {}); // a badge is never worth an error
    };
    load();
    const timer = setInterval(load, POLL_MS);
    document.addEventListener("visibilitychange", load);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, [signedIn]);
  return state;
}
