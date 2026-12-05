"use client";

import { useEffect, useState } from "react";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { fetchShopAdverts, SHOP_URL, type ShopProduct } from "../lib/shop";
import { formatMoney } from "../lib/format";

/**
 * Shop advert strip linking to the storefront. Shows featured products (set in the shop manager),
 * and quietly renders nothing if the shop is empty or unreachable so it never breaks a page.
 */
export default function ShopAdverts({ limit = 4, title = "Kit, gear and merchandise", kicker = "Sportinuity Shop" }: { limit?: number; title?: string; kicker?: string }) {
  const [items, setItems] = useState<ShopProduct[] | null>(null);

  useEffect(() => {
    const ctl = new AbortController();
    fetchShopAdverts(limit, ctl.signal).then((p) => { if (!ctl.signal.aborted) setItems(p); });
    return () => ctl.abort();
  }, [limit]);

  if (!items || items.length === 0) return null;

  return (
    <section aria-label="Sportinuity Shop" className="mx-auto max-w-[1850px] px-4 pt-16 sm:px-9 sm:pt-20">
      <div className="overflow-hidden rounded-3xl bg-[#102331] p-6 text-white sm:p-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[.16em] text-[#d0ee27]"><ShoppingBag className="size-4" />{kicker}</p>
            <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">{title}</h2>
            <p className="mt-2 max-w-xl text-slate-300">From Sportinuity and trusted sellers. Order as a guest and pay by invoice.</p>
          </div>
          <a href={SHOP_URL} className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#d0ee27] px-6 font-black text-[#102331] transition hover:bg-[#c2e015]">Visit the shop<ArrowRight className="size-4" /></a>
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {items.slice(0, limit).map((p) => (
            <li key={p.slug}>
              <a href={`${SHOP_URL}/products/${p.slug}`} className="group block overflow-hidden rounded-2xl bg-white text-[#102331] transition hover:-translate-y-0.5 hover:shadow-xl">
                <span className="relative block aspect-square bg-slate-100">
                  {p.coverUrl && /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.coverUrl} alt="" loading="lazy" className="size-full object-cover transition duration-300 group-hover:scale-105" />}
                  {p.onSale && <span className="absolute left-3 top-3 rounded-full bg-[#d0ee27] px-3 py-1 text-xs font-black uppercase">Sale</span>}
                </span>
                <span className="block p-4">
                  <span className="block truncate text-xs font-bold uppercase tracking-[.12em] text-[#17633e]">{p.vendor?.name ?? "Sportinuity"}</span>
                  <span className="mt-1 line-clamp-2 block font-black leading-snug group-hover:text-[#007cc2]">{p.name}</span>
                  {p.priceFromCents !== null && <span className="mt-2 block font-black">{p.priceToCents !== null && p.priceToCents !== p.priceFromCents ? "From " : ""}{formatMoney(p.priceFromCents, p.currency)}</span>}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
