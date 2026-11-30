"use client";

import { useEffect, useState } from "react";
import { ORG_AUTH_EVENT, getOrganiserToken, getOrganiserUser, type OrganiserUser } from "./api";

/** The signed-in organiser (or null). `ready` is false until the browser has been checked. */
export function useOrganiserSession() {
  const [state, setState] = useState<{ ready: boolean; user: OrganiserUser | null }>({ ready: false, user: null });
  useEffect(() => {
    const sync = () => setState({ ready: true, user: getOrganiserToken() ? getOrganiserUser() : null });
    sync();
    window.addEventListener(ORG_AUTH_EVENT, sync);
    return () => window.removeEventListener(ORG_AUTH_EVENT, sync);
  }, []);
  return state;
}
