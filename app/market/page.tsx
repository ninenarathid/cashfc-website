import type { Metadata } from "next";
import { after } from "next/server";
import BazaarBoard from "@/components/bazaar/BazaarBoard";
import { boardListings, sweepSlips } from "@/lib/bazaar-server";

/**
 * ตลาดนัด: things outside the game, for baht (v353). The old popoto-and-HQ
 * preview lives on at /market/popoto for the admins while it is built.
 */
export const revalidate = 30;

export const metadata: Metadata = {
  title: "ตลาดนัด — Cafe And SHabu",
  description: "ซื้อขายของนอกเกมด้วยเงินบาท โอนกันเองผ่าน PromptPay เว็บเก็บหลักฐานให้ทุกขั้น",
};

export default async function MarketPage() {
  const board = await boardListings();
  // Slips ninety days past their deal: at most once an hour, after the page has gone.
  after(sweepSlips);
  if (!board) {
    return (
      <main className="pt-10">
        <div className="rounded-xl border border-dashed border-line p-10 text-center leading-relaxed text-muted">
          ตลาดนัดกำลังจะเปิด · The flea market opens soon.
        </div>
      </main>
    );
  }
  return <BazaarBoard listings={board.listings} traders={board.traders} />;
}
