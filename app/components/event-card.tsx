import Link from "next/link";
import { CalendarDays, MapPin, Star } from "lucide-react";
import type { PublicEvent } from "../lib/api";
import { EVENT_CATEGORIES, countryName } from "../lib/constants";
import { formatDateRange, formatMoney } from "../lib/format";

export default function EventCard({ event }: { event: PublicEvent }) {
  return (
    <Link
      href={`/events/${event.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div
        className="relative h-44 bg-[#102331] bg-cover bg-center"
        style={{ backgroundImage: `url('${event.coverImageUrl || "/sportinuity-hero.png"}')` }}
      >
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-black uppercase tracking-wide text-[#102331]">
          {EVENT_CATEGORIES[event.category] ?? event.category}
        </span>
        {event.featured && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#d0ee27] px-3 py-1 text-xs font-black uppercase tracking-wide text-[#102331]">
            <Star className="size-3.5 fill-current" /> Featured
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        {event.sport && <p className="text-xs font-bold uppercase tracking-[.15em] text-[#17633e]">{event.sport}</p>}
        <h2 className="mt-1 text-xl font-black leading-snug text-[#102331] group-hover:text-[#007cc2]">{event.title}</h2>
        <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
          <MapPin className="size-4 shrink-0" />
          {event.venue ? `${event.venue}, ` : ""}{event.city}{event.country ? `, ${countryName(event.country)}` : ""}
        </p>
        <p className="mt-1 flex items-center gap-2 text-sm text-slate-600">
          <CalendarDays className="size-4 shrink-0" />
          {formatDateRange(event.startDate, event.endDate)}
        </p>
        {event.summary && <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{event.summary}</p>}
        <p className="mt-auto pt-4 text-sm text-slate-500">
          {event.fromPriceCents === null ? (
            "Details and travel options"
          ) : event.ticketsOpen ? (
            event.fromPriceCents === 0 ? (
              <span className="font-black text-[#102331]">Free entry</span>
            ) : (
              <>Tickets from <span className="text-lg font-black text-[#102331]">{formatMoney(event.fromPriceCents, event.currency)}</span></>
            )
          ) : (
            "Tickets not on sale right now"
          )}
        </p>
      </div>
    </Link>
  );
}
