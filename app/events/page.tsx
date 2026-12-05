"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { listEvents, type PublicEvent } from "../lib/api";
import { EVENT_CATEGORIES } from "../lib/constants";
import SiteHeader from "../components/site-header";
import SiteFooter from "../components/site-footer";
import ShopAdverts from "../components/shop-adverts";
import PageHero from "../components/page-hero";
import EventCard from "../components/event-card";

export default function EventsPage() {
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [events, setEvents] = useState<PublicEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const loadId = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const id = ++loadId.current;
    setLoading(true);
    listEvents({ category, q })
      .then((data) => {
        if (id !== loadId.current) return;
        setEvents(data);
        setError("");
      })
      .catch((e) => id === loadId.current && setError(e instanceof Error ? e.message : "Could not load events."))
      .finally(() => id === loadId.current && setLoading(false));
  }, [category, q]);

  const tabs = [{ key: "", label: "All events" }, ...Object.entries(EVENT_CATEGORIES).map(([key, label]) => ({ key, label }))];

  return (
    <div className="min-h-screen bg-[#f4f7f8] text-[#102331]">
      <SiteHeader />
      <main>
        <PageHero kicker="Events" title="Sports events near you">
          <p>Matches, tournaments, camps and more. Get your tickets, then add travel and services if you need them.</p>
        </PageHero>

        <section className="relative z-10 mx-auto -mt-12 max-w-6xl px-4 pb-16 sm:-mt-16 sm:px-9">
          <div className="rounded-2xl bg-white p-5 shadow-xl sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Event type">
                {tabs.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={category === t.key}
                    onClick={() => setCategory(t.key)}
                    className={`rounded-full px-4 py-1.5 text-sm font-bold transition ${
                      category === t.key ? "bg-[#007cc2] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search events"
                  placeholder="Event, team or city"
                  className="h-12 w-full rounded-xl border border-slate-200 pl-11 pr-3 outline-none focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15"
                />
              </div>
            </div>

            {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}

            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((e) => <EventCard key={e.slug} event={e} />)}
            </div>
            {loading && <p className="py-8 text-center text-slate-500" aria-busy="true">Loading events…</p>}
            {!loading && !error && events.length === 0 && (
              <p className="py-10 text-center text-slate-600">
                {category || q ? "No events match your search." : "No events are listed right now. Check back soon."}
              </p>
            )}
          </div>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already ordered? <Link href="/events/order" className="font-bold text-[#007cc2] hover:underline">View your tickets</Link>
            {" · "}Running an event? <Link href="/organiser" className="font-bold text-[#007cc2] hover:underline">List it here</Link>
          </p>
        </section>
        <div className="pb-16"><ShopAdverts limit={4} title="Fan gear for match day" /></div>
      </main>
      <SiteFooter />
    </div>
  );
}
