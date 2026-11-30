import SiteHeader from "../../../components/site-header";
import SiteFooter from "../../../components/site-footer";
import PageHero from "../../../components/page-hero";
import EventOrderLookup from "../../../components/event-order-lookup";

export default async function OrderPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  return (
    <div className="min-h-screen bg-[#f4f7f8] text-[#102331]">
      <SiteHeader />
      <main>
        <PageHero kicker="Events" title="Your tickets" />
        <section className="relative z-10 mx-auto -mt-12 max-w-4xl px-4 pb-16 sm:-mt-16 sm:px-9">
          <EventOrderLookup initialReference={decodeURIComponent(reference)} />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
