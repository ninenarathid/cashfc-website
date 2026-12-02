import type { Metadata } from "next";
import BazaarListingView from "@/components/bazaar/BazaarListingView";
import { fmtBaht, photoUrl } from "@/lib/bazaar";
import { oneListing } from "@/lib/bazaar-server";

/**
 * One listing at its own address, the one a seller pastes into LINE or
 * Discord. The card those apps draw is the seller's own cover photo (its
 * 1200x630 copy when there is one), the price and the title.
 */
export const revalidate = 30;

const idOf = (raw: string) => (/^\d{1,12}$/.test(raw) ? Number(raw) : NaN);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const r = await oneListing(idOf((await params).id));
  if (!r || r.listing.status === "hidden") return { title: "ตลาดนัด — Cafe And SHabu" };
  const l = r.listing;
  const title = `${fmtBaht(l.price)} · ${l.title}`;
  const description = (l.details.trim() || "ตลาดนัด CASH · ซื้อขายของนอกเกมด้วยเงินบาท").replace(/\s+/g, " ").slice(0, 160);
  const image = l.og
    ? { url: photoUrl(l.og), width: 1200, height: 630, alt: l.title }
    : { url: photoUrl(l.photos[0]), alt: l.title };
  return {
    title: `${title} — ตลาดนัด CASH`,
    description,
    openGraph: { title, description, images: [image], type: "website", siteName: "Cafe And SHabu" },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const id = idOf((await params).id);
  const r = Number.isFinite(id) ? await oneListing(id) : null;
  return <BazaarListingView id={Number.isFinite(id) ? id : 0} initial={r?.listing ?? null} initialTrader={r?.trader ?? null} />;
}
