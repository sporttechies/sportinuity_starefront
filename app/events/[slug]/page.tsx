"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CalendarDays, ChevronLeft, ExternalLink, MapPin, Plane } from "lucide-react";
import { getEvent, ApiError, type PublicEventDetail } from "../../lib/api";
import { EVENT_CATEGORIES, EVENT_SERVICES, countryName } from "../../lib/constants";
import { formatDateRange, formatMoney } from "../../lib/format";
import SiteHeader from "../../components/site-header";
import SiteFooter from "../../components/site-footer";
import PageHero from "../../components/page-hero";
import EventTicketForm from "../../components/event-ticket-form";

export default function EventPage() {
  const { slug } = useParams<{ slug: string }>();
  const [event, setEvent] = useState<PublicEventDetail | null>(null);
  const [error, setError] = useState("");
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    getEvent(slug)
      .then(setEvent)
      .catch((e) => {
        if (e instanceof ApiError && e.status === 404) setMissing(true);
        else setError(e instanceof Error ? e.message : "Could not load this event.");
      });
  }, [slug]);

  return (
    <div className="min-h-screen bg-[#f4f7f8] text-[#102331]">
      <SiteHeader />
      <main>
        <PageHero
          kicker={event ? [EVENT_CATEGORIES[event.category] ?? event.category, event.sport].filter(Boolean).join(" · ") : "Events"}
          title={event?.title || (missing ? "Event not found" : "Loading…")}
        >
          {event && (
            <p className="flex flex-wrap items-center gap-x-6 gap-y-1">
              <span className="inline-flex items-center gap-2"><MapPin className="size-5" />{event.venue ? `${event.venue}, ` : ""}{event.city}{event.country ? `, ${countryName(event.country)}` : ""}</span>
              <span className="inline-flex items-center gap-2"><CalendarDays className="size-5" />{formatDateRange(event.startDate, event.endDate)}{event.startTime ? ` · ${event.startTime.slice(0, 5)}` : ""}</span>
            </p>
          )}
        </PageHero>

        <section className="relative z-10 mx-auto -mt-12 max-w-6xl px-4 pb-16 sm:-mt-16 sm:px-9">
          {missing && (
            <div className="rounded-2xl bg-white p-7 shadow-xl">
              <p className="text-lg font-semibold">This event isn&apos;t available any more.</p>
              <Link href="/events" className="mt-4 inline-block rounded-xl bg-[#007cc2] px-6 py-3 font-bold text-white hover:bg-[#006ba8]">See all events</Link>
            </div>
          )}
          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}

          {event && (
            <div className="grid gap-6 lg:grid-cols-[1fr_28rem]">
              <div className="space-y-6">
                <Link href="/events" className="inline-flex items-center gap-1 text-sm font-bold text-[#007cc2] hover:underline"><ChevronLeft className="size-4" />All events</Link>

                {event.cancelled && (
                  <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 font-semibold text-red-700">This event has been cancelled.</p>
                )}

                <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-7">
                  {event.summary && <p className="text-lg font-semibold leading-8">{event.summary}</p>}
                  {event.description && <p className="mt-4 whitespace-pre-line leading-7 text-slate-600">{event.description}</p>}
                  {(event.organiserName || event.websiteUrl) && (
                    <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
                      {event.organiserName && <div><dt className="text-sm text-slate-500">Organiser</dt><dd className="font-bold">{event.organiserName}</dd></div>}
                      {event.websiteUrl && (
                        <div>
                          <dt className="text-sm text-slate-500">Event website</dt>
                          <dd><a href={event.websiteUrl} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 font-bold text-[#007cc2] hover:underline">Visit <ExternalLink className="size-4" /></a></dd>
                        </div>
                      )}
                    </dl>
                  )}
                </div>

                {event.trips.length > 0 && (
                  <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-7">
                    <h2 className="flex items-center gap-2 text-xl font-black"><Plane className="size-5 text-[#007cc2]" />Travel to this event</h2>
                    <ul className="mt-4 space-y-3">
                      {event.trips.map((t) => (
                        <li key={t.slug} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f4f7f8] p-4">
                          <div>
                            <p className="font-bold">{t.title}</p>
                            <p className="text-sm text-slate-600">{t.destination} · {formatDateRange(t.startDate, t.endDate)}</p>
                            <p className="text-sm text-slate-600">
                              From {formatMoney(t.priceCents, t.currency)} per person
                              {t.bookingOpen && t.seatsLeft !== null && t.seatsLeft <= 10 ? ` · ${t.seatsLeft} seats left` : ""}
                            </p>
                          </div>
                          <Link href={`/travel/${t.slug}`} className="rounded-xl bg-[#007cc2] px-5 py-2.5 font-bold text-white hover:bg-[#006ba8]">
                            {t.bookingOpen ? "View and book" : "View trip"}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {event.services.length > 0 && (
                  <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-7">
                    <h2 className="text-xl font-black">We can help with</h2>
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {event.services.map((s) => (
                        <li key={s} className="rounded-full bg-[#eaf5ee] px-4 py-1.5 text-sm font-bold text-[#17633e]">{EVENT_SERVICES[s] ?? s}</li>
                      ))}
                    </ul>
                    <p className="mt-4 text-sm text-slate-600">
                      Going with a team or group? <Link href="/#book" className="font-bold text-[#007cc2] hover:underline">Tell us what you need</Link> and mention {event.title}.
                    </p>
                  </div>
                )}
              </div>

              <div className="lg:sticky lg:top-24 lg:self-start">
                <EventTicketForm event={event} />
                <p className="mt-4 text-center text-sm text-slate-600">
                  Already ordered? <Link href="/events/order" className="font-bold text-[#007cc2] hover:underline">View your tickets</Link>
                </p>
              </div>
            </div>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
