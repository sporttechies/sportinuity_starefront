import SiteHeader from "../../../components/site-header";
import SiteFooter from "../../../components/site-footer";
import PageHero from "../../../components/page-hero";
import TripBookingLookup from "../../../components/trip-booking-lookup";

export default async function BookingPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  return (
    <div className="min-h-screen bg-[#f4f7f8] text-[#102331]">
      <SiteHeader />
      <main>
        <PageHero kicker="Sports travel" title="Your booking" />
        <section className="relative z-10 mx-auto -mt-12 max-w-4xl px-4 pb-16 sm:-mt-16 sm:px-9">
          <TripBookingLookup initialReference={decodeURIComponent(reference)} />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
