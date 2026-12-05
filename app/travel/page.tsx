"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { listTrips, type PublicTrip } from "../lib/api";
import SiteHeader from "../components/site-header";
import SiteFooter from "../components/site-footer";
import ShopAdverts from "../components/shop-adverts";
import PageHero from "../components/page-hero";
import TripCard from "../components/trip-card";

const AUDIENCES = [
  { key: "", label: "All trips" },
  { key: "fans", label: "Fans" },
  { key: "groups", label: "Groups" },
  { key: "organisers", label: "Organisers" },
];

export default function TravelPage() {
  const [audience, setAudience] = useState("");
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [trips, setTrips] = useState<PublicTrip[]>([]);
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
    listTrips({ audience, q })
      .then((data) => {
        if (id !== loadId.current) return;
        setTrips(data);
        setError("");
      })
      .catch((e) => id === loadId.current && setError(e instanceof Error ? e.message : "Could not load trips."))
      .finally(() => id === loadId.current && setLoading(false));
  }, [audience, q]);

  return (
    <div className="min-h-screen bg-[#f4f7f8] text-[#102331]">
      <SiteHeader />
      <main>
        <PageHero kicker="Sports travel" title="Trips to the events you love">
          <p>Packaged journeys for fans, groups and organisers: travel, stay and match-day arrangements handled for you.</p>
        </PageHero>

        <section className="relative z-10 mx-auto -mt-12 max-w-6xl px-4 pb-16 sm:-mt-16 sm:px-9">
          <div className="rounded-2xl bg-white p-5 shadow-xl sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Who is travelling">
                {AUDIENCES.map((a) => (
                  <button
                    key={a.key}
                    type="button"
                    role="tab"
                    aria-selected={audience === a.key}
                    onClick={() => setAudience(a.key)}
                    className={`rounded-full px-4 py-1.5 text-sm font-bold transition ${
                      audience === a.key ? "bg-[#007cc2] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search trips"
                  placeholder="Event or destination"
                  className="h-12 w-full rounded-xl border border-slate-200 pl-11 pr-3 outline-none focus:border-[#007cc2] focus:ring-4 focus:ring-[#007cc2]/15"
                />
              </div>
            </div>

            {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}

            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {trips.map((t) => <TripCard key={t.slug} trip={t} />)}
            </div>
            {loading && <p className="py-8 text-center text-slate-500" aria-busy="true">Loading trips…</p>}
            {!loading && !error && trips.length === 0 && (
              <p className="py-10 text-center text-slate-600">
                {audience || q ? "No trips match your search." : "No trips are open right now. Check back soon."}
              </p>
            )}
          </div>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already booked? <Link href="/travel/booking" className="font-bold text-[#007cc2] hover:underline">View your booking</Link>
          </p>
        </section>
        <div className="pb-16"><ShopAdverts limit={4} title="Pack the right kit" /></div>
      </main>
      <SiteFooter />
    </div>
  );
}
