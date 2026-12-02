"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fmtBaht, live, photoUrl, statusLabel, todo, type Deal, type Listing } from "@/lib/bazaar";
import { loadListingsByIds, loadMyDeals, loadMyListings, whoAmI, type Me } from "@/lib/bazaar-db";
import { FcTag, IconPlus, ListingCard, PRIMARY, SECONDARY, useSay } from "./parts";

/** My trades: what waits on me first, then everything else, then my listings. */
export default function BazaarMine() {
  const { lang, say } = useSay();
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [listings, setListings] = useState<Map<number, Listing>>(new Map());
  const [mine, setMine] = useState<Listing[]>([]);

  useEffect(() => {
    let off = false;
    void (async () => {
      const who = await whoAmI();
      if (off) return;
      setMe(who);
      if (!who) return;
      const [d, m] = await Promise.all([loadMyDeals(who.uid), loadMyListings(who.uid)]);
      if (off) return;
      setDeals(d.data ?? []);
      setMine(m.data ?? []);
      const ids = [...new Set((d.data ?? []).map((x) => x.listing_id))];
      const ls = await loadListingsByIds(ids);
      if (!off) setListings(new Map((ls.data ?? []).map((l) => [l.id, l])));
    })();
    return () => { off = true; };
  }, []);

  if (me === undefined) return <main className="pt-10 text-center text-muted">{say("กำลังโหลด…", "Loading…")}</main>;
  if (!me) return <main className="pt-10 text-center text-read text-muted">{say("เข้าสู่ระบบด้วย Discord ที่มุมขวาบนก่อน", "Sign in with Discord (top right) first.")}</main>;

  const roleOf = (d: Deal) => (d.seller === me.uid ? "seller" : "buyer") as "seller" | "buyer";
  const waiting = deals.filter((d) => { const t = todo(d, roleOf(d)); return t !== "wait" && t !== "none" && t !== "rate"; });
  const going = deals.filter((d) => live(d.status) && !waiting.includes(d));
  const past = deals.filter((d) => !live(d.status));

  const Row = ({ d }: { d: Deal }) => {
    const l = listings.get(d.listing_id);
    const role = roleOf(d);
    const t = todo(d, role);
    const actionWords: Record<string, string> = {
      accept: say("มีคนขอซื้อ · ตอบรับ", "Someone asks · answer"),
      pay: say("โอนเงินและแนบสลิป", "Pay and send the slip"),
      confirm: say("เช็กเงินเข้า", "Check the payment"),
      send: say("ส่งของ", "Send it"),
      receive: say("ได้ของแล้วกดยืนยัน", "Confirm you have it"),
    };
    return (
      <li>
        <Link href={`/market/deal/${d.id}`} className="flex min-h-16 items-center gap-3 rounded-xl border border-line bg-card p-2.5 hover:border-line-lit">
          <div className="aspect-[4/3] w-14 shrink-0 overflow-hidden rounded-md bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {l && <img src={photoUrl(l.photos[0])} alt="" className="size-full object-cover" loading="lazy" />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="line-clamp-2 text-read leading-snug">{l?.title ?? `#${d.listing_id}`}</div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-meta text-muted">
              <span>{role === "seller" ? say("ขายให้", "Selling to") : say("ซื้อจาก", "Buying from")}</span>
              <span className="text-ink">{role === "seller" ? d.buyer_name : l?.seller_name ?? ""}</span>
              <FcTag character={role === "seller" ? d.buyer_character : l?.seller_character ?? null} />
            </div>
            <div className={`mt-0.5 text-meta ${actionWords[t] ? "font-semibold text-gold" : "text-muted"}`}>{actionWords[t] ?? statusLabel(d.status, lang)}</div>
          </div>
          <div className="shrink-0 font-data text-gold">{fmtBaht(d.total)}</div>
        </Link>
      </li>
    );
  };

  return (
    <main className="pb-14 pt-6">
      <div className="flex flex-wrap items-end gap-3">
        <h1 className="site-title mr-auto font-display font-semibold">{say("ซื้อขายของฉัน", "My trades")}</h1>
        <Link href="/market" className={SECONDARY}>{say("ตลาดนัด", "Market")}</Link>
        <Link href="/market/new" className={PRIMARY}><IconPlus /> {say("ลงขาย", "Sell")}</Link>
      </div>

      <section className="mt-5">
        <h2 className="font-display text-title">{say("รอคุณทำ", "Waiting on you")} {waiting.length > 0 && <span className="ml-1 rounded-full bg-chili px-1.5 font-data text-label text-white">{waiting.length}</span>}</h2>
        {waiting.length === 0
          ? <p className="mt-1 text-ui text-muted">{say("ไม่มีอะไรค้าง", "Nothing waiting.")}</p>
          : <ul className="mt-2 flex flex-col gap-2">{waiting.map((d) => <Row key={d.id} d={d} />)}</ul>}
      </section>

      {going.length > 0 && (
        <section className="mt-6">
          <h2 className="font-display text-title">{say("กำลังดำเนินการ", "In progress")}</h2>
          <ul className="mt-2 flex flex-col gap-2">{going.map((d) => <Row key={d.id} d={d} />)}</ul>
        </section>
      )}

      <section className="mt-6">
        <h2 className="font-display text-title">{say("ประกาศของฉัน", "My listings")}</h2>
        {mine.length === 0
          ? <p className="mt-1 text-ui text-muted">{say("ยังไม่ได้ลงขายอะไร", "You haven't listed anything.")}</p>
          : <div className="mt-2 grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">{mine.map((l) => <ListingCard key={l.id} l={l} />)}</div>}
      </section>

      {past.length > 0 && (
        <details className="mt-6">
          <summary className="min-h-11 cursor-pointer content-center font-display text-title">{say(`ดีลที่จบแล้ว (${past.length})`, `Finished (${past.length})`)}</summary>
          <ul className="mt-2 flex flex-col gap-2">{past.map((d) => <Row key={d.id} d={d} />)}</ul>
        </details>
      )}
    </main>
  );
}
