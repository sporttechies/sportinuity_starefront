"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CalendarDays, Check, ChevronLeft, MapPin } from "lucide-react";
import { getTrip, ApiError, type PublicTripDetail } from "../../lib/api";
import { countryName } from "../../lib/constants";
import { formatDate, formatDateRange, formatMoney } from "../../lib/format";
import SiteHeader from "../../components/site-header";
import SiteFooter from "../../components/site-footer";
import PageHero from "../../components/page-hero";
import TripBookingForm from "../../components/trip-booking-form";

const DAY = 86_400_000;
const KINDS: Record<string, string> = {
  flight: "Flight", accommodation: "Stay", transfer: "Transfer", meal: "Meal", activity: "Activity", event: "Event", free_time: "Free time", other: "Other",
};

export default function TripPage() {
  const { slug } = useParams<{ slug: string }>();
  const [trip, setTrip] = useState<PublicTripDetail | null>(null);
  const [error, setError] = useState("");
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    getTrip(slug)
      .then(setTrip)
      .catch((e) => {
        if (e instanceof ApiError && e.status === 404) setMissing(true);
        else setError(e instanceof Error ? e.message : "Could not load this trip.");
      });
  }, [slug]);

  const days = new Map<number, PublicTripDetail["itinerary"]>();
  trip?.itinerary.forEach((i) => days.set(i.dayNumber, [...(days.get(i.dayNumber) ?? []), i]));
  const dayDate = (n: number) => new Date(Date.parse(trip!.startDate) + (n - 1) * DAY).toISOString().slice(0, 10);

  return (
    <div className="min-h-screen bg-[#f4f7f8] text-[#102331]">
      <SiteHeader />
      <main>
        <PageHero kicker={trip?.eventName || "Sports travel"} title={trip?.title || (missing ? "Trip not found" : "Loading…")}>
          {trip && (
            <p className="flex flex-wrap items-center gap-x-6 gap-y-1">
              <span className="inline-flex items-center gap-2"><MapPin className="size-5" />{trip.destination}{trip.country ? `, ${countryName(trip.country)}` : ""}</span>
              <span className="inline-flex items-center gap-2"><CalendarDays className="size-5" />{formatDateRange(trip.startDate, trip.endDate)}</span>
            </p>
          )}
        </PageHero>

        <section className="relative z-10 mx-auto -mt-12 max-w-6xl px-4 pb-16 sm:-mt-16 sm:px-9">
          {missing && (
            <div className="rounded-2xl bg-white p-7 shadow-xl">
              <p className="text-lg font-semibold">This trip isn&apos;t available any more.</p>
              <Link href="/travel" className="mt-4 inline-block rounded-xl bg-[#007cc2] px-6 py-3 font-bold text-white hover:bg-[#006ba8]">See all trips</Link>
            </div>
          )}
          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}

          {trip && (
            <div className="grid gap-6 lg:grid-cols-[1fr_26rem]">
              <div className="space-y-6">
                <Link href="/travel" className="inline-flex items-center gap-1 text-sm font-bold text-[#007cc2] hover:underline"><ChevronLeft className="size-4" />All trips</Link>

                <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-7">
                  {trip.summary && <p className="text-lg font-semibold leading-8">{trip.summary}</p>}
                  {trip.description && <p className="mt-4 whitespace-pre-line leading-7 text-slate-600">{trip.description}</p>}
                  <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">
                    <div><dt className="text-sm text-slate-500">Price per person</dt><dd className="text-xl font-black">{formatMoney(trip.priceCents, trip.currency)}</dd></div>
                    {trip.singleSupplementCents > 0 && <div><dt className="text-sm text-slate-500">Single room extra</dt><dd className="text-xl font-black">{formatMoney(trip.singleSupplementCents, trip.currency)}</dd></div>}
                    {trip.bookingDeadline && <div><dt className="text-sm text-slate-500">Book by</dt><dd className="text-xl font-black">{formatDate(trip.bookingDeadline)}</dd></div>}
                  </dl>
                </div>

                {trip.inclusions.length > 0 && (
                  <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-7">
                    <h2 className="text-xl font-black">What&apos;s included</h2>
                    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                      {trip.inclusions.map((x) => (
                        <li key={x} className="flex items-start gap-2"><Check className="mt-1 size-4 shrink-0 text-[#17633e]" />{x}</li>
                      ))}
                    </ul>
                    {trip.exclusions && <p className="mt-4 text-sm text-slate-500"><strong>Not included:</strong> {trip.exclusions}</p>}
                  </div>
                )}

                {days.size > 0 && (
                  <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-7">
                    <h2 className="text-xl font-black">Itinerary</h2>
                    <div className="mt-4 space-y-6">
                      {[...days.keys()].sort((a, b) => a - b).map((n) => (
                        <div key={n}>
                          <h3 className="text-sm font-black uppercase tracking-wide text-[#17633e]">Day {n} <span className="font-semibold normal-case tracking-normal text-slate-400">· {formatDate(dayDate(n))}</span></h3>
                          <ul className="mt-2 space-y-3 border-l-2 border-[#d0ee27] pl-4">
                            {days.get(n)!.map((i, idx) => (
                              <li key={idx}>
                                <p className="font-bold">
                                  {i.startTime && <span className="mr-2 text-sm font-semibold text-slate-500">{i.startTime}</span>}
                                  {i.title}
                                  <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">{KINDS[i.kind] ?? i.kind}</span>
                                </p>
                                {i.details && <p className="mt-0.5 whitespace-pre-line text-sm leading-6 text-slate-600">{i.details}</p>}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <aside className="lg:sticky lg:top-24 lg:self-start">
                <TripBookingForm trip={trip} />
              </aside>
            </div>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
