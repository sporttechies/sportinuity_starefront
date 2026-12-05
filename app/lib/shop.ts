const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
/** The customer storefront (shop.sportinuity.com in production). */
export const SHOP_URL = (process.env.NEXT_PUBLIC_SHOP_URL || "http://localhost:3003").replace(/\/$/, "");

export type ShopProduct = {
  slug: string;
  name: string;
  coverUrl: string | null;
  currency: string;
  priceFromCents: number | null;
  priceToCents: number | null;
  onSale: boolean;
  inStock: boolean;
  vendor: { name: string } | null;
};

/** Featured shop products for adverts; falls back to the newest ones. Returns [] if the shop can't be reached. */
export async function fetchShopAdverts(limit: number, signal?: AbortSignal): Promise<ShopProduct[]> {
  const get = async (query: string) => {
    const r = await fetch(`${API_URL}/api/shop/products?${query}&limit=${limit}`, { signal });
    if (!r.ok) throw new Error("shop unavailable");
    return ((await r.json()).data ?? []) as ShopProduct[];
  };
  try {
    const featured = (await get("featured=1")).filter((p) => p.inStock);
    if (featured.length >= Math.min(limit, 2)) return featured;
    return (await get("sort=newest")).filter((p) => p.inStock);
  } catch {
    return [];
  }
}
