import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import type { PublicTrip } from "../lib/api";
import { countryName } from "../lib/constants";
import { formatDateRange, formatMoney } from "../lib/format";

export default function TripCard({ trip }: { trip: PublicTrip }) {
  const low = trip.seatsLeft !== null && trip.seatsLeft > 0 && trip.seatsLeft <= 5;
  return (
    <Link
      href={`/travel/${trip.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div
        className="relative h-44 bg-[#102331] bg-cover bg-center"
        style={{ backgroundImage: `url('${trip.coverImageUrl || "/sportinuity-hero.png"}')` }}
      >
        <span className="absolute left-3 top-3 rounded-full bg-[#d0ee27] px-3 py-1 text-xs font-black uppercase tracking-wide text-[#102331]">
          {trip.bookingOpen ? (low ? `${trip.seatsLeft} seats left` : "Booking open") : trip.seatsLeft === 0 ? "Full" : "Booking closed"}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        {trip.eventName && <p className="text-xs font-bold uppercase tracking-[.15em] text-[#17633e]">{trip.eventName}</p>}
        <h2 className="mt-1 text-xl font-black leading-snug text-[#102331] group-hover:text-[#007cc2]">{trip.title}</h2>
        <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
          <MapPin className="size-4 shrink-0" />
          {trip.destination}{trip.country ? `, ${countryName(trip.country)}` : ""}
        </p>
        <p className="mt-1 flex items-center gap-2 text-sm text-slate-600">
          <CalendarDays className="size-4 shrink-0" />
          {formatDateRange(trip.startDate, trip.endDate)}
        </p>
        {trip.summary && <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{trip.summary}</p>}
        <p className="mt-auto pt-4 text-sm text-slate-500">
          From <span className="text-lg font-black text-[#102331]">{formatMoney(trip.priceCents, trip.currency)}</span> per person
        </p>
      </div>
    </Link>
  );
}
