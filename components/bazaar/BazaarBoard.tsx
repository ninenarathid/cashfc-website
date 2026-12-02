"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CATEGORIES, categoryLabel, forSale, todo, type Category, type Listing, type Trader } from "@/lib/bazaar";
import { loadMyDeals, whoAmI } from "@/lib/bazaar-db";
import { isFcMember } from "@/lib/people";
import { IconPlus, IconSearch, INPUT, ListingCard, PRIMARY, SECONDARY, chip, useSay } from "./parts";

/**
 * The board: what is for sale, newest first. The listings come from the
 * server (they are public, and a shared link must open for anybody); who is
 * looking and what they have to do comes from the browser.
 */
export default function BazaarBoard({ listings, traders }: { listings: Listing[]; traders: Record<string, Trader> }) {
  const { lang, say } = useSay();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Category | "all">("all");
  const [fcOnly, setFcOnly] = useState(false);
  const [waiting, setWaiting] = useState(0);

  // How many of my deals wait on me: the number on "my trades".
  useEffect(() => {
    let off = false;
    void (async () => {
      const me = await whoAmI();
      if (!me || off) return;
      const r = await loadMyDeals(me.uid);
      if (off || !r.data) return;
      setWaiting(r.data.filter((d) => {
        const t = todo(d, d.seller === me.uid ? "seller" : "buyer");
        return t !== "wait" && t !== "none" && t !== "rate";
      }).length);
    })();
    return () => { off = true; };
  }, []);

  const shown = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return listings.filter((l) =>
      (cat === "all" || l.category === cat)
      && (!fcOnly || isFcMember(l.seller_character))
      && words.every((w) => `${l.title} ${l.details} ${l.seller_name}`.toLowerCase().includes(w)));
  }, [listings, q, cat, fcOnly]);
  const onSale = shown.filter((l) => forSale(l));
  const rest = shown.filter((l) => !forSale(l));

  return (
    <main className="pb-14 pt-7">
      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-0 flex-[1_1_320px]">
          <div className="font-data text-meta uppercase tracking-[0.22em] text-gold">CASH Market</div>
          <h1 className="site-title font-display font-semibold">{say("ตลาดนัด", "Flea market")}</h1>
          <p className="mt-1 max-w-prose text-read text-muted">
            {say("ซื้อขายของนอกเกมด้วยเงินบาท โอนกันเองผ่าน PromptPay เว็บเก็บหลักฐานให้ทุกขั้น",
                 "Things outside the game, for baht. Pay each other by PromptPay; the site keeps every step on record.")}
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <Link href="/market/mine" className={`${SECONDARY} flex-1 sm:flex-none`}>
            {say("ซื้อขายของฉัน", "My trades")}
            {waiting > 0 && <span className="rounded-full bg-chili px-1.5 font-data text-label font-bold text-white">{waiting}</span>}
          </Link>
          <Link href="/market/new" className={`${PRIMARY} flex-1 sm:flex-none`}><IconPlus /> {say("ลงขาย", "Sell")}</Link>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-[1_1_260px]">
          <span className="sr-only">{say("ค้นหา", "Search")}</span>
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} type="search"
                 placeholder={say("ค้นหา เช่น บัตร, ฟิกเกอร์, รับวาด", "Search: tickets, figures, art…")}
                 className={`${INPUT} pl-10`} />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chip(cat === "all")} aria-pressed={cat === "all"} onClick={() => setCat("all")}>
            {say("ทั้งหมด", "All")}
          </button>
          {CATEGORIES.map((c) => (
            <button key={c} type="button" className={chip(cat === c)} aria-pressed={cat === c} onClick={() => setCat(c)}>
              {categoryLabel(c, lang)}
            </button>
          ))}
          <button type="button" className={chip(fcOnly)} aria-pressed={fcOnly} onClick={() => setFcOnly(!fcOnly)}>
            {say("เฉพาะคนใน FC", "FC members only")}
          </button>
        </div>
      </div>

      {onSale.length === 0 && rest.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-line p-10 text-center text-read text-muted">
          {listings.length === 0
            ? say("ยังไม่มีใครลงขาย เป็นคนแรกเลย", "Nothing for sale yet. Be the first.")
            : say("ไม่เจอที่ค้นหา", "Nothing matches.")}
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {[...onSale, ...rest].map((l) => <ListingCard key={l.id} l={l} trader={traders[l.seller]} />)}
        </div>
      )}

      <p className="mt-8 max-w-prose text-meta leading-relaxed text-muted">
        {say("ขายได้เฉพาะของนอกเกม ห้ามขาย gil ไอเทมในเกม การพาลงดัน popoto และ Casino Coin เป็นเงินบาท เว็บไม่ถือเงินของใคร ถ้ามีปัญหากด \"แจ้งแอดมิน\" ในหน้าดีล",
             "Things outside the game only: no gil, game items, carries, popoto or Casino Coin for baht. The site holds nobody's money; if something goes wrong, press \"Tell an admin\" on the deal.")}
      </p>
    </main>
  );
}
