"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { clearOrganiserSession } from "../lib/api";
import { useOrganiserSession } from "../lib/use-organiser-session";
import SiteHeader from "./site-header";
import SiteFooter from "./site-footer";
import PageHero from "./page-hero";
import OrganiserAuth from "./organiser-auth";

/** Page frame for the organiser area. Shows the sign-in / sign-up form until an organiser is signed in. */
export default function OrganiserShell({ title, children }: { title: string; children: ReactNode }) {
  const { ready, user } = useOrganiserSession();
  return (
    <div className="min-h-screen bg-[#f4f7f8] text-[#102331]">
      <SiteHeader />
      <main>
        <PageHero kicker="For organisers" title={user ? title : "List your event"}>
          {user && (
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>{user.organisation}</span>
              <button onClick={clearOrganiserSession} className="text-sm font-bold underline underline-offset-4">Sign out</button>
            </p>
          )}
        </PageHero>
        <section className={`relative z-10 mx-auto -mt-12 px-4 pb-16 sm:-mt-16 sm:px-9 ${user ? "max-w-4xl" : "max-w-xl"}`}>
          {!ready ? <p className="rounded-2xl bg-white p-7 text-slate-500 shadow-xl" aria-busy="true">Loading…</p> : user ? children : <OrganiserAuth />}
          {ready && !user && (
            <p className="mt-5 text-center text-sm text-slate-600">Looking for tickets instead? <Link href="/events" className="font-bold text-[#007cc2] hover:underline">Browse events</Link></p>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
