"use client";

import { useEffect, useState } from "react";
import { getCachedHasSquad, getTeamProfile, type TeamUser } from "./api";

/** True when the signed-in team's sport has a squad (null while unknown). */
export function useHasSquad(user: TeamUser | null): boolean | null {
  const teamId = user?.teamProfileId;
  const [value, setValue] = useState<boolean | null>(null);
  useEffect(() => {
    if (!user) return setValue(null);
    const cached = getCachedHasSquad(teamId);
    if (cached !== null) return setValue(cached);
    let cancelled = false;
    getTeamProfile()
      .then((p) => !cancelled && setValue(p.isTeamSport))
      .catch(() => !cancelled && setValue(false));
    return () => {
      cancelled = true;
    };
  }, [user, teamId]);
  return value;
}
