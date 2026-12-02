"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import ImageLightbox from "@/components/ui/ImageLightbox";
import Modal from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toast";
import {
  categoryLabel, deliveryLabel, errorText, fmtBaht, fmtDay, forSale, left, live, photoUrl, statusLabel,
  type Deal, type Listing, type Trader,
} from "@/lib/bazaar";
import {
  ask, closeListing, loadDealsForListing, loadListing, loadTraders, report, step, whoAmI, type Me,
} from "@/lib/bazaar-db";
import {
  DANGER, FcTag, IconEdit, IconFlag, IconLink, IconShield, INPUT, LABEL, NewTag, PRIMARY, SECONDARY, WARN,
  TraderStats, chip, copyText, useSay,
} from "./parts";
import BazaarTalk from "./BazaarTalk";

/**
 * One listing, at its own address (the address a seller shares). The server
 * drew it for anybody; this adds what depends on who is looking: the buy
 * button, the seller's requests, a buyer's own deal.
 */
export default function BazaarListingView(
  { id, initial, initialTrader }: { id: number; initial: Listing | null; initialTrader: Trader | null },
) {
  const { lang, say } = useSay();
  const router = useRouter();
  const [l, setL] = useState<Listing | null>(initial);
  const [trader, setTrader] = useState<Trader | null>(initialTrader);
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [buyers, setBuyers] = useState<Map<string, Trader>>(new Map());
  const [at, setAt] = useState(0);
  const [zoom, setZoom] = useState<number | null>(null);
  const [buying, setBuying] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [missing, setMissing] = useState(false);

  const refresh = useCallback(async (who: Me | null) => {
    const r = await loadListing(id);
    if (r.data) setL(r.data); else if (!initial) setMissing(true);
    const listing = r.data ?? initial;
    if (!who || !listing) return;
    const d = await loadDealsForListing(id);
    const mine = (d.data ?? []).filter((x) => x.buyer === who.uid || x.seller === who.uid || who.judge);
    setDeals(mine);
    if (listing.seller === who.uid) setBuyers(await loadTraders(mine.map((x) => x.buyer)));
    if (!initialTrader) setTrader((await loadTraders([listing.seller])).get(listing.seller) ?? null);
  }, [id, initial, initialTrader]);

  useEffect(() => {
    let off = false;
    void whoAmI().then((who) => { if (!off) { setMe(who); void refresh(who); } });
    return () => { off = true; };
  }, [refresh]);

  if (!l) {
    return (
      <main className="pt-10">
        <div className="rounded-xl border border-dashed border-line p-10 text-center text-read text-muted">
          {missing || me !== undefined ? say("ไม่พบประกาศนี้ หรือถูกซ่อนไว้", "This listing isn't here, or it has been hidden.") : say("กำลังโหลด…", "Loading…")}
          <div className="mt-4"><Link href="/market" className={SECONDARY}>{say("กลับไปตลาดนัด", "Back to the market")}</Link></div>
        </div>
      </main>
    );
  }

  const mineAsSeller = me?.uid === l.seller;
  const myDeal = deals.find((d) => d.buyer === me?.uid && live(d.status));
  const requests = deals.filter((d) => d.status === "asked");
  const going = deals.filter((d) => d.status !== "asked" && live(d.status));
  const open = forSale(l);
  const remaining = left(l);
  const pics = l.photos.map(photoUrl);

  const share = async () => {
    if (await copyText(`${window.location.origin}/market/${l.id}`, say("คัดลอกลิงก์", "Copy the link"))) {
      toast({ text: say("คัดลอกลิงก์แล้ว วางใน LINE หรือ Discord ได้เลย", "Link copied. Paste it into LINE or Discord.") });
    }
  };

  const answer = async (d: Deal, s: "accept" | "decline") => {
    const r = await step(d.id, s);
    if (r.error) { toast({ text: errorText(r.error, lang) }); return; }
    if (s === "accept") router.push(`/market/deal/${d.id}`); else void refresh(me ?? null);
  };

  const close = async () => {
    if (!window.confirm(say("ปิดประกาศนี้? ดีลที่กำลังทำอยู่จะทำต่อได้ตามปกติ", "Close this listing? Deals already going carry on."))) return;
    const r = await closeListing(l.id);
    if (r.error) toast({ text: errorText(r.error, lang) }); else void refresh(me ?? null);
  };

  const buyButton = () => {
    if (mineAsSeller) return null;
    if (myDeal) return <Link href={`/market/deal/${myDeal.id}`} className={`${PRIMARY} flex-1`}>{say("ไปที่ดีลของคุณ", "Go to your deal")}</Link>;
    if (!open) return <span className={`${SECONDARY} flex-1 cursor-default text-muted`}>{remaining === 0 && l.held > 0 ? say("มีคนจองแล้ว", "Reserved") : say("ปิดการขายแล้ว", "No longer for sale")}</span>;
    return <button type="button" className={`${PRIMARY} flex-1`} onClick={() => setBuying(true)}>{say("ขอซื้อ", "Ask to buy")}</button>;
  };

  return (
    <main className="pb-12 pt-5">
      <nav className="mb-3 text-meta text-muted">
        <Link href="/market" className="hover:text-ink">{say("ตลาดนัด", "Flea market")}</Link> › {categoryLabel(l.category, lang)}
      </nav>
      {l.status === "hidden" && (
        <div className={`mb-3 ${WARN}`}>
          {say("ประกาศนี้ถูกซ่อนรอแอดมินตรวจ คนอื่นมองไม่เห็น", "This listing is hidden for an admin to look at. Nobody else can see it.")}
        </div>
      )}
      {/* Photos, then what it is, then the conversation: that order on a phone.
          Side by side, the conversation fills the room under the photos and the
          details run down the right (rows auto, then the rest). */}
      <div className="grid gap-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:grid-rows-[auto_1fr] md:gap-7">
        <div className="min-w-0 md:col-start-1 md:row-start-1">
          <button type="button" onClick={() => setZoom(at)} className="relative block aspect-[4/3] w-full overflow-hidden rounded-xl border border-line bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pics[at]} alt={l.title} className="size-full object-contain" />
            {pics.length > 1 && <span className="absolute left-2 top-2 rounded-md bg-bg/80 px-2 py-0.5 font-data text-meta text-ink">{at + 1} / {pics.length}</span>}
          </button>
          {pics.length > 1 && (
            <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
              {pics.map((p, i) => (
                <button key={p} type="button" onClick={() => setAt(i)} aria-label={`${i + 1}`}
                        className={`relative aspect-[4/3] w-[76px] shrink-0 overflow-hidden rounded-lg border ${i === at ? "border-gold" : "border-line"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p} alt="" className="size-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0 md:col-start-2 md:row-span-2 md:row-start-1">
          <span className="inline-block rounded-md border border-line px-2 py-0.5 text-meta text-muted">{categoryLabel(l.category, lang)}</span>
          <h1 className="mt-2 font-display text-[24px] font-semibold leading-snug">{l.title}</h1>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            {l.qty > 1 && <span className="text-read text-muted">{say("ชิ้นละ", "Each")}</span>}
            <span className="font-data text-[32px] font-bold leading-none text-gold">{fmtBaht(l.price)}</span>
            {l.face_value != null && <span className="text-ui text-muted">{say("ราคาหน้าบัตร", "Face value")} {fmtBaht(l.face_value)}</span>}
          </div>
          <div className="mt-3 flex gap-2">
            {buyButton()}
            <button type="button" className={`${SECONDARY} ${mineAsSeller ? "flex-1" : ""}`} onClick={share}><IconLink /> {say("คัดลอกลิงก์", "Copy link")}</button>
          </div>
          {!mineAsSeller && !myDeal && open && (
            <p className="mt-1.5 text-meta text-muted">{say("กดแล้วเลือกจำนวน จากนั้นรอผู้ขายตอบรับ ยังไม่ต้องโอนเงิน", "Pick how many, then wait for the seller to accept. No money yet.")}</p>
          )}

          {mineAsSeller && (
            <section className="mt-4 rounded-xl border border-gold/40 bg-gold/5 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="mr-auto font-display text-title">{say("ประกาศของคุณ", "Your listing")}</h2>
                {l.status === "open" && <Link href={`/market/new?edit=${l.id}`} className={SECONDARY}><IconEdit /> {say("แก้ไข", "Edit")}</Link>}
                {l.status === "open" && <button type="button" className={DANGER} onClick={close}>{say("ปิดประกาศ", "Close")}</button>}
              </div>
              <h3 className="mt-3 text-ui text-muted">{say(`คำขอซื้อ (${requests.length})`, `Requests (${requests.length})`)}</h3>
              {requests.length === 0 && <p className="mt-1 text-ui text-muted">{say("ยังไม่มีใครขอซื้อ แชร์ลิงก์ไปให้เพื่อน ๆ ได้เลย", "No requests yet. Share the link.")}</p>}
              <ul className="mt-2 flex flex-col gap-2">
                {requests.map((d) => (
                  <li key={d.id} className="rounded-lg border border-line bg-card p-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-medium">{d.buyer_name}</span><FcTag character={d.buyer_character} />
                      <span className="ml-auto font-data text-gold">{d.qty} × {fmtBaht(d.unit_price)}</span>
                    </div>
                    <TraderStats t={buyers.get(d.buyer)} as="buyer" />
                    {d.note && <p className="mt-1.5 whitespace-pre-wrap text-ui text-ink/90">“{d.note}”</p>}
                    <div className="mt-2 flex gap-2">
                      <button type="button" className={`${PRIMARY} flex-1`} onClick={() => void answer(d, "accept")}>{say("ขายให้คนนี้", "Sell to them")}</button>
                      <button type="button" className={SECONDARY} onClick={() => void answer(d, "decline")}>{say("ไม่ขาย", "Decline")}</button>
                    </div>
                  </li>
                ))}
              </ul>
              {going.length > 0 && (
                <>
                  <h3 className="mt-4 text-ui text-muted">{say("ดีลที่กำลังทำ", "Deals going")}</h3>
                  <ul className="mt-2 flex flex-col gap-1.5">
                    {going.map((d) => (
                      <li key={d.id}>
                        <Link href={`/market/deal/${d.id}`} className="flex min-h-11 items-center gap-2 rounded-lg border border-line bg-card px-3 text-ui hover:border-line-lit">
                          <span className="truncate">{d.buyer_name}</span><FcTag character={d.buyer_character} />
                          <span className="ml-auto text-gold">{statusLabel(d.status, lang)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          )}

          <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-read">
            {l.event_at && <><dt className="text-muted">{say("วันงาน", "Event")}</dt><dd>{fmtDay(l.event_at, lang, true)} <span className="text-meta text-muted">{say("(ปิดประกาศเองตอนเริ่มงาน)", "(closes when it starts)")}</span></dd></>}
            <dt className="text-muted">{say("เหลือ", "Left")}</dt>
            <dd>
              {say(`ซื้อได้ ${remaining} จาก ${l.qty}`, `${remaining} of ${l.qty} to buy`)}
              {l.held > 0 && <span className="text-meta text-muted"> · {say(`จองแล้ว ${l.held}`, `${l.held} reserved`)}</span>}
              {l.sold > 0 && <span className="text-meta text-muted"> · {say(`ขายแล้ว ${l.sold}`, `${l.sold} sold`)}</span>}
            </dd>
            <dt className="text-muted">{say("ส่งของ", "Delivery")}</dt><dd>{l.delivery.map((d) => deliveryLabel(d, lang)).join(" · ")}</dd>
          </dl>

          <div className="mt-4 flex gap-3 rounded-xl border border-line bg-card p-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <Link href={`/member/${l.seller_character}`} className="font-display font-medium hover:underline">{l.seller_name}</Link>
                <FcTag character={l.seller_character} />
                {trader && trader.sold === 0 && <NewTag />}
              </div>
              <TraderStats t={trader ?? undefined} />
            </div>
          </div>

          {!mineAsSeller && <div className="mt-3 rounded-xl border border-jade/40 bg-jade/5 p-3 text-ui leading-relaxed">
            <div className="flex items-center gap-1.5 font-semibold text-jade"><IconShield /> {say("ซื้อให้ปลอดภัย", "Buy safely")}</div>
            {say("โอนเฉพาะ QR ที่เว็บให้หลังผู้ขายรับดีล ชื่อบัญชีในแอปธนาคารต้องตรงกับที่เว็บบอก ใครให้โอนบัญชีอื่นในแชท อย่าโอน",
                 "Pay only by the QR the site shows once the seller accepts; the name in your bank app must match the one shown. If anyone asks you to pay another account in chat, don't.")}
          </div>}

          {l.details && (
            <section className="mt-4">
              <h2 className="font-display text-title">{say("รายละเอียด", "Details")}</h2>
              <p className="mt-1.5 whitespace-pre-wrap break-words text-read leading-relaxed text-ink/90">{l.details}</p>
            </section>
          )}

          {!mineAsSeller && me && (
            <button type="button" onClick={() => setReporting(true)}
                    className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-meta text-muted hover:text-ink">
              <IconFlag className="size-4" /> {say("แจ้งประกาศนี้", "Report this listing")}
            </button>
          )}
        </div>

        <div className="min-w-0 md:col-start-1 md:row-start-2 md:self-start">
          <BazaarTalk l={l} me={me} />
        </div>
      </div>

      {zoom != null && <ImageLightbox images={pics} at={zoom} onMove={setZoom} onClose={() => setZoom(null)} />}
      {buying && <BuySheet l={l} me={me ?? null} onClose={() => setBuying(false)} />}
      {reporting && <ReportSheet id={l.id} onClose={() => setReporting(false)} />}
    </main>
  );
}

function BuySheet({ l, me, onClose }: { l: Listing; me: Me | null; onClose: () => void }) {
  const { lang, say } = useSay();
  const router = useRouter();
  const max = left(l);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const go = async () => {
    setBusy(true); setErr("");
    const r = await ask(l.id, qty, note);
    setBusy(false);
    if (r.error) { setErr(errorText(r.error, lang)); return; }
    router.push(`/market/deal/${r.data}`);
  };

  return (
    <Modal open onOpenChange={(v) => { if (!v) onClose(); }} title={say("ขอซื้อ", "Ask to buy")} subtitle={l.title}>
      {!me ? (
        <p className="text-read text-muted">{say("เข้าสู่ระบบด้วย Discord ที่มุมขวาบนก่อน แล้วกลับมากดขอซื้ออีกครั้ง", "Sign in with Discord (top right) first, then come back.")}</p>
      ) : !me.verified ? (
        <p className="text-read text-muted">
          {say("ต้องยืนยันตัวละคร FFXIV ก่อนจึงซื้อขายได้ ", "Verify your FFXIV character to trade. ")}
          <Link href="/profile" className="text-accent underline">{say("ไปยืนยันตัวละคร", "Verify now")}</Link>
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {max > 1 && (
            <div>
              <span className={LABEL}>{say("จำนวน", "How many")}</span>
              <div className="flex items-center gap-2">
                <button type="button" className={`${SECONDARY} w-11 px-0`} onClick={() => setQty(Math.max(1, qty - 1))} aria-label="−">−</button>
                <span className="w-10 text-center font-data text-[20px]">{qty}</span>
                <button type="button" className={`${SECONDARY} w-11 px-0`} onClick={() => setQty(Math.min(max, qty + 1))} aria-label="+">+</button>
                <span className="text-ui text-muted">{say(`มี ${max}`, `${max} left`)}</span>
              </div>
            </div>
          )}
          <div className="rounded-lg bg-surface px-3 py-2.5 text-read">
            {say("ชิ้นละ", "Each")} {fmtBaht(l.price)} × {qty} = <b className="font-data text-[18px] text-gold">{fmtBaht(l.price * qty)}</b>
          </div>
          <label>
            <span className={LABEL}>{say("ข้อความถึงผู้ขาย (ไม่ใส่ก็ได้)", "A note to the seller (optional)")}</span>
            <textarea className={INPUT} rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <p className="text-ui text-muted">{say("กดแล้วรอผู้ขายตอบรับก่อน ยังไม่ต้องโอนเงิน เมื่อผู้ขายรับดีล เว็บจะแสดง QR ให้โอนภายใน 6 ชั่วโมง",
            "Then wait for the seller. No money yet: once they accept, the site shows a QR to pay within 6 hours.")}</p>
          {err && <p className={WARN}>{err}</p>}
          <button type="button" className={PRIMARY} disabled={busy} onClick={() => void go()}>{busy ? "…" : say("ส่งคำขอซื้อ", "Send request")}</button>
        </div>
      )}
    </Modal>
  );
}

function ReportSheet({ id, onClose }: { id: number; onClose: () => void }) {
  const { lang, say } = useSay();
  const reasons = [
    say("ขายของในเกม / popoto", "Game goods / popoto"),
    say("น่าจะโกง", "Looks like a scam"),
    say("สแปม / ซ้ำ", "Spam / duplicate"),
    say("ไม่เหมาะสม", "Inappropriate"),
  ];
  const [why, setWhy] = useState(reasons[0]);
  const [more, setMore] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    const r = await report(id, more.trim() ? `${why}: ${more.trim()}` : why);
    setBusy(false);
    toast({ text: r.error ? errorText(r.error, lang) : say("ส่งให้แอดมินแล้ว ขอบคุณที่ช่วยดูแลตลาด", "Sent to the admins. Thank you.") });
    if (!r.error) onClose();
  };
  return (
    <Modal open onOpenChange={(v) => { if (!v) onClose(); }} title={say("แจ้งประกาศนี้", "Report this listing")}>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {reasons.map((r) => <button key={r} type="button" className={chip(why === r)} onClick={() => setWhy(r)}>{r}</button>)}
        </div>
        <label>
          <span className={LABEL}>{say("เล่าเพิ่ม (ไม่ใส่ก็ได้)", "More detail (optional)")}</span>
          <textarea className={INPUT} rows={2} maxLength={200} value={more} onChange={(e) => setMore(e.target.value)} />
        </label>
        <p className="text-meta text-muted">{say("แจ้งครบ 3 คน ประกาศจะถูกซ่อนรอแอดมินตรวจ", "Three reports hide a listing until an admin looks.")}</p>
        <button type="button" className={PRIMARY} disabled={busy} onClick={() => void send()}>{say("ส่ง", "Send")}</button>
      </div>
    </Modal>
  );
}
