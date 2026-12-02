"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { encode } from "uqr";
import Modal from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toast";
import {
  errorText, fmtBaht, fmtClock, fmtDay, fmtPromptpay, newPath, photoUrl, promptpayPayload,
  statusLabel, stepOf, todo, type Deal, type Listing, type Role, type Trader,
} from "@/lib/bazaar";
import {
  ban, loadDeal, loadEvents, loadListing, loadMessages, loadMyRatings, loadTraders, rate, say as sayIn, sendSlip,
  settle, slipUrl, step, upload, whoAmI, type DealEvent, type DealMessage, type Me, type Rating, type Step,
} from "@/lib/bazaar-db";
import { prepareSlip } from "@/lib/bazaar-image";
import {
  DANGER, FcTag, IconChat, IconDownload, IconShield, IconUpload, INPUT, LABEL, PRIMARY, SECONDARY, WARN,
  StepBar, TraderStats, chip, useSay,
} from "./parts";

/**
 * One deal, for its two people and the judges. One box says the one thing to
 * do now; the chat sits beside it; everything that happened is in the log.
 */
export default function BazaarDealView({ id }: { id: number }) {
  const { lang, say } = useSay();
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [d, setD] = useState<Deal | null | undefined>(undefined);
  const [l, setL] = useState<Listing | null>(null);
  const [msgs, setMsgs] = useState<DealMessage[]>([]);
  const [events, setEvents] = useState<DealEvent[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [other, setOther] = useState<Trader | undefined>();
  const [busy, setBusy] = useState(false);
  const [disputing, setDisputing] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  const load = useCallback(async () => {
    const [deal, m, e, r] = await Promise.all([loadDeal(id), loadMessages(id), loadEvents(id), loadMyRatings(id)]);
    setD(deal.data ?? null);
    setMsgs(m.data ?? []);
    setEvents(e.data ?? []);
    setRatings(r.data ?? []);
    return deal.data ?? null;
  }, [id]);

  useEffect(() => {
    let off = false;
    void (async () => {
      const who = await whoAmI();
      if (off) return;
      setMe(who);
      if (!who) return;
      const deal = await load();
      if (off || !deal) return;
      const listing = await loadListing(deal.listing_id);
      if (!off) setL(listing.data ?? null);
      const otherId = deal.buyer === who.uid ? deal.seller : deal.buyer;
      const t = await loadTraders([otherId]);
      if (!off) setOther(t.get(otherId));
    })();
    // A deal moves when the other side acts: look again while the page is in sight.
    const tick = window.setInterval(() => { if (document.visibilityState === "visible") void load(); }, 15000);
    return () => { off = true; window.clearInterval(tick); };
  }, [load]);

  const act = async (s: Step, text: string | null = null) => {
    setBusy(true);
    const r = await step(id, s, text);
    setBusy(false);
    if (r.error) toast({ text: errorText(r.error, lang) });
    else if (r.data === "lapsed") toast({ text: errorText({ message: "bazaar:lapsed" }, lang) });
    await load();
  };

  if (me === undefined || d === undefined) return <main className="pt-10 text-center text-muted">{say("กำลังโหลด…", "Loading…")}</main>;
  if (!me || !d) {
    return (
      <main className="pt-10">
        <div className="rounded-xl border border-dashed border-line p-10 text-center text-read text-muted">
          {!me ? say("เข้าสู่ระบบเพื่อดูดีลนี้", "Sign in to see this deal.") : say("ไม่พบดีลนี้ หรือไม่ใช่ดีลของคุณ", "This deal isn't here, or isn't yours.")}
          <div className="mt-4"><Link href="/market" className={SECONDARY}>{say("กลับไปตลาดนัด", "Back to the market")}</Link></div>
        </div>
      </main>
    );
  }

  const role: Role = d.buyer === me.uid ? "buyer" : d.seller === me.uid ? "seller" : "judge";
  const now = todo(d, role);
  const otherName = role === "seller" ? d.buyer_name : l?.seller_name ?? say("ผู้ขาย", "The seller");
  const otherChar = role === "seller" ? d.buyer_character : l?.seller_character ?? null;
  const ended = ["declined", "cancelled", "lapsed"].includes(d.status);
  const canDispute = role !== "judge" && (["accepted", "paid", "confirmed", "sent"].includes(d.status)
    || (d.status === "done" && d.done_at != null
        && Date.now() < Math.max(Date.parse(d.done_at) + 3 * 86400e3, l?.event_at ? Date.parse(l.event_at) + 48 * 3600e3 : 0)));
  const myRating = ratings.find((r) => r.rater === me.uid);

  return (
    <main className="pb-14 pt-5">
      <nav className="mb-3 text-meta text-muted">
        <Link href="/market" className="hover:text-ink">{say("ตลาดนัด", "Flea market")}</Link> ›{" "}
        <Link href="/market/mine" className="hover:text-ink">{say("ซื้อขายของฉัน", "My trades")}</Link>
      </nav>

      <Link href={`/market/${d.listing_id}`} className="flex items-center gap-3">
        <div className="aspect-[4/3] w-16 shrink-0 overflow-hidden rounded-lg border border-line bg-surface">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {l && <img src={photoUrl(l.photos[0])} alt="" className="size-full object-cover" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="line-clamp-2 text-read leading-snug">{l?.title ?? say(`ประกาศ #${d.listing_id}`, `Listing #${d.listing_id}`)}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-meta text-muted">
            <span>{d.qty > 1 ? `${fmtBaht(d.unit_price)} × ${d.qty}` : fmtBaht(d.unit_price)}</span>
            <span>· {role === "seller" ? say("ผู้ซื้อ", "Buyer") : say("ผู้ขาย", "Seller")} <span className="text-ink">{otherName}</span></span>
            <FcTag character={otherChar} />
          </div>
        </div>
        <div className="font-data text-[22px] font-bold text-gold">{fmtBaht(d.total)}</div>
      </Link>

      <div className="mt-4">
        <StepBar at={stepOf(d.status, d.disputed_from)} stopped={d.status === "disputed" || ended} checking={d.status === "paid"} />
      </div>

      {/* On a phone the chat is a button under the steps, so a question can be asked before paying. */}
      <div className="mt-3 md:hidden">
        <button type="button" className={`${SECONDARY} w-full`} onClick={() => setChatOpen(!chatOpen)} aria-expanded={chatOpen}>
          <IconChat /> {say(`แชทกับ${role === "seller" ? "ผู้ซื้อ" : "ผู้ขาย"}`, `Chat with the ${role === "seller" ? "buyer" : "seller"}`)}
          {msgs.length > 0 && <span className="rounded-full bg-line px-1.5 font-data text-label">{msgs.length}</span>}
        </button>
        {chatOpen && <div className="mt-3"><Chat id={id} msgs={msgs} meUid={me.uid} otherName={otherName} reload={load} /></div>}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section className="min-w-0 rounded-xl border border-line bg-card p-4">
          <ActionBox d={d} l={l} role={role} now={now} busy={busy} other={other} otherName={otherName}
                     act={act} reload={load} myRating={myRating} meUid={me.uid} />

          {(canDispute || d.status === "asked" || d.status === "accepted") && role !== "judge" && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3">
              {((role === "buyer" && (d.status === "asked" || d.status === "accepted")) || (role === "seller" && d.status === "accepted")) && (
                <button type="button" className={`${SECONDARY} flex-1 text-muted`} disabled={busy}
                        onClick={() => { if (window.confirm(say("ยกเลิกดีลนี้?", "Cancel this deal?"))) void act("cancel"); }}>
                  {say("ยกเลิกดีล", "Cancel deal")}
                </button>
              )}
              {canDispute && (
                <button type="button" className={`${DANGER} flex-1`} onClick={() => setDisputing(true)}>
                  {say("มีปัญหา · แจ้งแอดมิน", "Problem · tell an admin")}
                </button>
              )}
            </div>
          )}
        </section>

        <div className="min-w-0">
          <div className="hidden md:block">
            <Chat id={id} msgs={msgs} meUid={me.uid} otherName={otherName} reload={load} />
          </div>
          <details className="mt-3 rounded-xl border border-line bg-card px-3 py-2">
            <summary className="min-h-11 cursor-pointer content-center text-ui text-muted">{say("ประวัติดีล", "Deal history")}</summary>
            <ol className="mt-1 flex flex-col gap-1 pb-1 text-meta">
              {events.map((e) => (
                <li key={e.id} className="flex gap-2">
                  <span className="shrink-0 font-data text-muted">{fmtDay(e.at, lang, true)}</span>
                  <span>{eventWords(e.what, lang)}{e.detail ? ` · ${e.detail}` : ""}</span>
                </li>
              ))}
            </ol>
          </details>
        </div>
      </div>

      {disputing && <DisputeSheet onClose={() => setDisputing(false)} onSend={async (why) => { await act("dispute", why); setDisputing(false); }} />}
    </main>
  );
}

function eventWords(what: string, lang: "th" | "en"): string {
  const W: Record<string, [string, string]> = {
    asked: ["ขอซื้อ", "Asked"], accept: ["ผู้ขายรับดีล", "Seller accepted"], decline: ["ผู้ขายไม่ขาย", "Seller declined"],
    cancel: ["ยกเลิก", "Cancelled"], slip: ["แนบสลิป", "Slip sent"], slip_again: ["แนบสลิปใหม่", "Slip sent again"],
    confirm: ["ผู้ขายยืนยันเงินเข้า", "Payment confirmed"], sent: ["ส่งของแล้ว", "Sent"], received: ["ผู้ซื้อได้รับของ", "Received"],
    dispute: ["แจ้งปัญหา", "Problem raised"], lapsed: ["หมดเวลา", "Timed out"], done_by_clock: ["จบดีลอัตโนมัติ", "Closed by the clock"],
    settled_done: ["แอดมิน: ดีลนี้สำเร็จ", "Admin: the deal stands"], settled_refund: ["แอดมิน: ยกเลิกและคืนเงิน", "Admin: undone and refunded"],
    settled_resume: ["แอดมิน: ทำดีลต่อ", "Admin: carry on"],
  };
  return W[what]?.[lang === "th" ? 0 : 1] ?? what;
}

function ActionBox({ d, l, role, now, busy, other, otherName, act, reload, myRating, meUid }: {
  d: Deal; l: Listing | null; role: Role; now: ReturnType<typeof todo>; busy: boolean; other?: Trader; otherName: string;
  act: (s: Step, t?: string | null) => Promise<void>; reload: () => Promise<unknown>; myRating?: Rating; meUid: string;
}) {
  const { lang, say } = useSay();
  const H = ({ children }: { children: React.ReactNode }) => <h2 className="font-display text-[18px] font-medium">{children}</h2>;
  const P = ({ children, tone }: { children: React.ReactNode; tone?: "gold" | "chili" }) =>
    <p className={tone === "chili" ? `mt-2 ${WARN}` : `mt-1 text-ui leading-relaxed ${tone === "gold" ? "text-gold" : "text-muted"}`}>{children}</p>;

  if (d.status === "disputed") {
    return (
      <>
        <H>{say("แอดมินกำลังดูดีลนี้", "An admin is looking at this deal")}</H>
        <P>{say("แอดมินหรือ Staff จะตอบภายใน 2 วัน คุยกันต่อในแชทได้ แอดมินอ่านแชทได้", "An admin or Staff member answers within 2 days. Keep talking in the chat; they can read it.")}</P>
        {d.dispute_reason && <p className="mt-2 rounded-lg bg-surface p-3 text-read">“{d.dispute_reason}”</p>}
        {role === "judge" && <JudgeBox d={d} reload={reload} />}
      </>
    );
  }
  if (d.status === "declined") return <><H>{say("ผู้ขายไม่ได้ขายให้ดีลนี้", "The seller declined")}</H><P>{say("ลองดูของชิ้นอื่นในตลาดนัดได้", "Have a look at the rest of the market.")}</P></>;
  if (d.status === "cancelled") return <><H>{say("ดีลนี้ถูกยกเลิก", "This deal was cancelled")}</H>{d.settled_note && <P>{say("แอดมิน:", "Admin:")} {d.settled_note}</P>}</>;
  if (d.status === "lapsed") return <><H>{say("หมดเวลา ดีลนี้หลุดไปแล้ว", "Time ran out on this deal")}</H><P>{say("ถ้ายังอยากได้ กดขอซื้อใหม่ในหน้าประกาศ", "Ask again on the listing if you still want it.")}</P></>;

  switch (now) {
    case "accept":
      return (
        <>
          <H>{say(`${otherName} ขอซื้อ ${d.qty} ชิ้น`, `${otherName} asks for ${d.qty}`)}</H>
          <TraderStats t={other} as="buyer" />
          {d.note && <p className="mt-2 rounded-lg bg-surface p-3 text-read">“{d.note}”</p>}
          <P>{say("กดขายให้คนนี้ เว็บจะจองของไว้ให้ 6 ชั่วโมง และแสดง QR PromptPay ของคุณให้ผู้ซื้อโอน", "Accept to hold it for them for 6 hours and show them your PromptPay QR.")}</P>
          <div className="mt-3 flex gap-2">
            <button type="button" className={`${PRIMARY} flex-1`} disabled={busy} onClick={() => void act("accept")}>{say("ขายให้คนนี้", "Sell to them")}</button>
            <button type="button" className={SECONDARY} disabled={busy} onClick={() => void act("decline")}>{say("ไม่ขาย", "Decline")}</button>
          </div>
        </>
      );
    case "pay":
      return <PayBox d={d} meUid={meUid} reload={reload} />;
    case "confirm":
      return (
        <>
          <H>{say("ผู้ซื้อแนบสลิปแล้ว · เช็กเงินเข้า", "The buyer sent a slip · check your account")}</H>
          <P tone="gold">{say("เปิดแอปธนาคารดูว่ายอดเข้าจริงก่อน อย่าดูจากสลิปอย่างเดียว สลิปปลอมทำได้ง่าย", "Open your bank app and see the money arrive. Don't trust the slip alone; slips are easy to fake.")}</P>
          {d.slip_dup && <P tone="chili">{say("สลิปนี้มีเลขอ้างอิงซ้ำกับดีลอื่น ระวังเป็นพิเศษ", "This slip's reference was used in another deal. Be careful.")}</P>}
          <button type="button" className={`${PRIMARY} mt-3 w-full`} disabled={busy} onClick={() => void act("confirm")}>
            {say(`เงินเข้าแล้ว ${fmtBaht(d.total)}`, `${fmtBaht(d.total)} arrived`)}
          </button>
          <P>{say("ยังไม่เข้า? คุยในแชทก่อน ถ้าไม่ได้ข้อสรุปกด \"มีปัญหา\" ด้านล่าง", "Not there? Talk in the chat, and press \"Problem\" below if it doesn't clear up.")}</P>
          <SlipImage path={d.slip_path} small />
        </>
      );
    case "send":
      return <SendBox d={d} busy={busy} act={act} />;
    case "receive":
      return (
        <>
          <H>{d.status === "sent" ? say("ผู้ขายส่งของแล้ว", "The seller has sent it") : say("ผู้ขายยืนยันเงินเข้าแล้ว", "The seller confirmed your payment")}</H>
          {d.sent_note && <p className="mt-2 rounded-lg bg-surface p-3 text-read">{say("ผู้ขายบอกว่า:", "The seller says:")} {d.sent_note}</p>}
          <P>{say("ได้ของครบและถูกต้องแล้วค่อยกด ถ้าไม่กด ดีลจะจบเองหลังส่ง 7 วัน (บัตร: 2 วันหลังวันงาน)",
                  "Press once you have it and it is right. If you don't, the deal closes 7 days after sending (tickets: 2 days after the event).")}</P>
          <button type="button" className={`${PRIMARY} mt-3 w-full`} disabled={busy}
                  onClick={() => { if (window.confirm(say("ได้รับของครบแล้วใช่ไหม?", "Do you have it, all of it?"))) void act("received"); }}>
            {say("ได้รับของแล้ว", "I have it")}
          </button>
        </>
      );
    case "rate":
      return <RateBox d={d} mine={myRating} reload={reload} />;
    default:
      break;
  }
  // Waiting on the other side.
  const words: Record<string, [string, string]> = {
    asked: [say("ส่งคำขอซื้อแล้ว · รอผู้ขายตอบรับ", "Request sent · waiting for the seller"), say("ยังไม่ต้องโอนเงิน เว็บจะแจ้งเตือนเมื่อผู้ขายรับดีล", "No money yet. You'll be told when they accept.")],
    accepted: [say("รอผู้ซื้อโอนเงิน", "Waiting for the buyer to pay"), d.hold_until ? say(`จองไว้ให้ผู้ซื้อถึง ${fmtClock(d.hold_until)} น. ถ้าไม่ส่งสลิป ของจะกลับมาขายต่อ`, `Held for them until ${fmtClock(d.hold_until)}; without a slip by then it goes back on sale.`) : ""],
    paid: [say("แนบสลิปแล้ว · รอผู้ขายเช็กเงิน", "Slip sent · the seller is checking"), say("ส่งสลิปใหม่ได้ถ้าแนบผิดรูป", "You can send the slip again if it was the wrong picture.")],
    confirmed: [say("รอผู้ซื้อยืนยันได้รับของ", "Waiting for the buyer"), ""],
    sent: [say("ส่งของแล้ว · รอผู้ซื้อยืนยัน", "Sent · waiting for the buyer"), say("ถ้าผู้ซื้อไม่กด ดีลจะจบเองหลังส่ง 7 วัน", "If they don't press, it closes 7 days after sending.")],
  };
  const w = words[d.status];
  return (
    <>
      <H>{w?.[0] ?? statusLabel(d.status, lang)}</H>
      {w?.[1] && <P>{w[1]}</P>}
      {role === "buyer" && d.status === "paid" && <><SlipImage path={d.slip_path} /><SlipUpload d={d} meUid={meUid} reload={reload} again /></>}
      {role === "judge" && <JudgeBox d={d} reload={reload} />}
    </>
  );
}

function PayBox({ d, meUid, reload }: { d: Deal; meUid: string; reload: () => Promise<unknown> }) {
  const { say } = useSay();
  const qr = useMemo(() => (d.pay_to ? encode(promptpayPayload(d.pay_to, d.total), { ecc: "M", border: 2 }) : null), [d.pay_to, d.total]);
  const deadline = d.hold_until ? Date.parse(d.hold_until) : null;
  const hoursLeft = deadline ? Math.max(0, Math.round((deadline - Date.now()) / 3600e3 * 10) / 10) : null;

  const saveQr = () => {
    if (!qr) return;
    const scale = 10, size = qr.size * scale;
    const c = document.createElement("canvas");
    c.width = size; c.height = size + 70;
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#000";
    qr.data.forEach((row, y) => row.forEach((on, x) => { if (on) g.fillRect(x * scale, y * scale, scale, scale); }));
    g.font = "bold 30px sans-serif"; g.textAlign = "center";
    g.fillText(`${d.total.toLocaleString("en-US", { minimumFractionDigits: 2 })} THB`, size / 2, size + 45);
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = `promptpay-${d.id}.png`;
    a.click();
  };

  return (
    <>
      <h2 className="font-display text-[18px] font-medium">{say("ผู้ขายรับดีลแล้ว · โอนเงินได้เลย", "Accepted · pay now")}</h2>
      {deadline && (
        <p className="mt-1 text-ui text-gold">
          {say(`โอนและแนบสลิปภายใน ${fmtClock(d.hold_until!)} น. (อีก ${hoursLeft} ชม.) ไม่งั้นดีลจะหลุดไปให้คนอื่น`,
               `Pay and send the slip by ${fmtClock(d.hold_until!)} (${hoursLeft} h left), or it goes to someone else.`)}
        </p>
      )}
      <div className="mt-3 flex flex-col gap-4 sm:flex-row-reverse sm:items-start sm:justify-end">
        <div className="min-w-[180px] flex-1">
          <div className="text-ui text-muted">{say("ยอดที่ต้องโอน", "Amount")}</div>
          <div className="font-data text-[30px] font-bold leading-tight text-gold">{fmtBaht(d.total, true)}</div>
          <div className="mt-3 text-ui text-muted">{say("แอปธนาคารต้องขึ้นชื่อ", "Your bank app must show the name")}</div>
          <div className="text-lead font-semibold">{d.pay_name}</div>
          <div className="mt-1 font-data text-ui text-muted">PromptPay {d.pay_to ? fmtPromptpay(d.pay_to) : ""}</div>
          <p className={`mt-2 ${WARN}`}>{say("ชื่อไม่ตรง อย่าโอน กด \"มีปัญหา\" แทน", "If the name doesn't match, don't pay: press \"Problem\".")}</p>
        </div>
        <div className="w-[176px] shrink-0">
          {qr && (
            <svg viewBox={`0 0 ${qr.size} ${qr.size}`} className="w-full rounded-lg bg-white" shapeRendering="crispEdges" role="img"
                 aria-label={say("QR PromptPay", "PromptPay QR")}>
              {qr.data.map((row, y) => row.map((on, x) => (on ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} /> : null)))}
            </svg>
          )}
          <button type="button" className={`${SECONDARY} mt-2 w-full`} onClick={saveQr}><IconDownload /> {say("บันทึก QR", "Save QR")}</button>
          <p className="mt-1 text-meta text-muted">{say("โอนจากมือถือเครื่องนี้: บันทึกแล้วเปิดในแอปธนาคาร \"สแกนจากรูป\"", "Paying from this phone? Save it and use \"scan from photo\" in your bank app.")}</p>
        </div>
      </div>
      <SlipUpload d={d} meUid={meUid} reload={reload} />
    </>
  );
}

function SlipUpload({ d, meUid, reload, again = false }: { d: Deal; meUid: string; reload: () => Promise<unknown>; again?: boolean }) {
  const { lang, say } = useSay();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const pick = (f: File | undefined) => {
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };
  const send = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const s = await prepareSlip(file);
      const up = await upload("bazaar-slips", newPath(meUid, s.ext, "slip"), s.blob);
      if (up.error) throw up.error;
      const r = await sendSlip(d.id, up.data, s.ref);
      if (r.error) throw r.error;
      if (r.data === "lapsed") toast({ text: errorText({ message: "bazaar:lapsed" }, lang) });
      else toast({ text: say("ส่งสลิปให้ผู้ขายแล้ว", "Slip sent to the seller") });
      setFile(null); setPreview(null);
      await reload();
    } catch (e) {
      toast({ text: errorText(e as { message?: string }, lang) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4">
      <button type="button" onClick={() => input.current?.click()}
              className="flex w-full flex-col items-center gap-1 rounded-xl border-[1.5px] border-dashed border-line-lit bg-bg p-4 text-ui text-muted hover:text-ink">
        {preview
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={preview} alt="" className="max-h-56 rounded-md object-contain" />
          : <><IconUpload /><span>{again ? say("แนบสลิปใหม่", "Send a different slip") : say("แนบสลิปการโอน", "Attach the transfer slip")}</span><span className="text-meta">{say("แตะเพื่อเลือกรูป", "Tap to choose a picture")}</span></>}
      </button>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
      {file && (
        <button type="button" className={`${PRIMARY} mt-3 w-full`} disabled={busy} onClick={() => void send()}>
          {busy ? say("กำลังส่ง…", "Sending…") : say("ส่งสลิปให้ผู้ขาย", "Send the slip")}
        </button>
      )}
    </div>
  );
}

function SlipImage({ path, small = false }: { path: string | null; small?: boolean }) {
  const { say } = useSay();
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { if (path) void slipUrl(path).then(setUrl); }, [path]);
  if (!path) return null;
  return url
    ? <a href={url} target="_blank" rel="noreferrer" className="mt-3 block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={say("สลิป", "Slip")} className={`${small ? "max-h-48" : "max-h-80"} rounded-lg border border-line object-contain`} />
        {small && <span className="mt-1 block text-meta text-muted">{say("แตะเพื่อดูสลิปเต็ม", "Tap to see the whole slip")}</span>}
      </a>
    : <p className="mt-3 text-meta text-muted">{say("กำลังโหลดสลิป…", "Loading the slip…")}</p>;
}

function SendBox({ d, busy, act }: { d: Deal; busy: boolean; act: (s: Step, t?: string | null) => Promise<void> }) {
  const { say } = useSay();
  const [note, setNote] = useState("");
  return (
    <>
      <h2 className="font-display text-[18px] font-medium">{say("ส่งของให้ผู้ซื้อ", "Send it to the buyer")}</h2>
      <p className="mt-1 text-ui text-muted">{say("นัดรับหรือส่งพัสดุตามที่ตกลงในแชท แล้วกดส่งของแล้ว ใส่เลขพัสดุได้", "Hand it over or post it as agreed in the chat, then press Sent. Add a tracking number if any.")}</p>
      <label className="mt-3 block">
        <span className={LABEL}>{say("เลขพัสดุ / หมายเหตุ (ไม่ใส่ก็ได้)", "Tracking number / note (optional)")}</span>
        <input className={INPUT} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <button type="button" className={`${PRIMARY} mt-3 w-full`} disabled={busy} onClick={() => void act("sent", note || null)}>
        {say("ส่งของแล้ว", "Sent")}
      </button>
      <p className="mt-1 text-meta text-muted">{say(`ยอด ${fmtBaht(d.total)} เข้าบัญชีคุณแล้ว`, `${fmtBaht(d.total)} is in your account.`)}</p>
    </>
  );
}

function RateBox({ d, mine, reload }: { d: Deal; mine?: Rating; reload: () => Promise<unknown> }) {
  const { lang, say } = useSay();
  const [good, setGood] = useState<boolean | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  if (mine) {
    return (
      <>
        <h2 className="font-display text-[18px] font-medium">{say("จบดีลแล้ว ขอบคุณที่ซื้อขายกัน", "Done. Thanks for trading.")}</h2>
        <p className="mt-1 text-ui text-muted">{say("คุณให้คะแนนแล้ว:", "Your rating:")} <b className={mine.good ? "text-jade" : "text-ink"}>{mine.good ? say("ถูกใจ", "Good") : say("ไม่ถูกใจ", "Bad")}</b></p>
      </>
    );
  }
  const send = async () => {
    if (good == null) return;
    setBusy(true);
    const r = await rate(d.id, good, note);
    setBusy(false);
    if (r.error) toast({ text: errorText(r.error, lang) });
    await reload();
  };
  return (
    <>
      <h2 className="font-display text-[18px] font-medium">{say("จบดีลแล้ว · ให้คะแนนกันหน่อย", "Done · how did it go?")}</h2>
      <div className="mt-3 flex gap-2">
        <button type="button" className={`${chip(good === true)} flex-1 justify-center`} onClick={() => setGood(true)}>{say("ถูกใจ", "Good")}</button>
        <button type="button" className={`${chip(good === false)} flex-1 justify-center`} onClick={() => setGood(false)}>{say("ไม่ถูกใจ", "Bad")}</button>
      </div>
      <label className="mt-3 block">
        <span className={LABEL}>{say("เล่าสั้น ๆ (ไม่ใส่ก็ได้)", "A few words (optional)")}</span>
        <input className={INPUT} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <button type="button" className={`${PRIMARY} mt-3 w-full`} disabled={busy || good == null} onClick={() => void send()}>{say("ส่งคะแนน", "Rate")}</button>
    </>
  );
}

function JudgeBox({ d, reload }: { d: Deal; reload: () => Promise<unknown> }) {
  const { lang, say } = useSay();
  const [outcome, setOutcome] = useState<"done" | "refund" | "resume">("done");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const doSettle = async () => {
    setBusy(true);
    const r = await settle(d.id, outcome, note);
    setBusy(false);
    toast({ text: r.error ? errorText(r.error, lang) : say("บันทึกแล้ว แจ้งทั้งสองฝั่งแล้ว", "Saved; both sides told.") });
    await reload();
  };
  const doBan = async (who: string, name: string) => {
    const why = window.prompt(say(`เหตุผลที่พัก ${name} จากตลาด`, `Why suspend ${name}?`));
    if (!why) return;
    const r = await ban(who, true, why);
    toast({ text: r.error ? errorText(r.error, lang) : say(`พัก ${name} แล้ว ประกาศของเขาถูกซ่อน`, `${name} is suspended; their listings are hidden.`) });
  };
  return (
    <div className="mt-4 rounded-lg border border-gold/40 bg-gold/5 p-3">
      <div className="flex items-center gap-1.5 text-ui font-semibold text-gold"><IconShield /> {say("สำหรับแอดมิน / Staff", "For admins / Staff")}</div>
      <SlipImage path={d.slip_path} />
      {d.status === "disputed" && (
        <>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={chip(outcome === "done")} onClick={() => setOutcome("done")}>{say("ดีลสำเร็จ", "Deal stands")}</button>
            <button type="button" className={chip(outcome === "refund")} onClick={() => setOutcome("refund")}>{say("ยกเลิก / คืนเงินแล้ว", "Undone / refunded")}</button>
            <button type="button" className={chip(outcome === "resume")} onClick={() => setOutcome("resume")}>{say("ทำดีลต่อ", "Carry on")}</button>
          </div>
          <label className="mt-3 block">
            <span className={LABEL}>{say("ตัดสินอย่างไร (ทั้งสองฝั่งเห็น)", "What you decided (both sides see it)")}</span>
            <textarea className={INPUT} rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <button type="button" className={`${PRIMARY} mt-2 w-full`} disabled={busy || !note.trim()} onClick={() => void doSettle()}>{say("ตัดสิน", "Settle")}</button>
        </>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={DANGER} onClick={() => void doBan(d.seller, say("ผู้ขาย", "the seller"))}>{say("พักผู้ขาย", "Suspend seller")}</button>
        <button type="button" className={DANGER} onClick={() => void doBan(d.buyer, d.buyer_name)}>{say("พักผู้ซื้อ", "Suspend buyer")}</button>
      </div>
    </div>
  );
}

function Chat({ id, msgs, meUid, otherName, reload }: {
  id: number; msgs: DealMessage[]; meUid: string; otherName: string; reload: () => Promise<unknown>;
}) {
  const { lang, say } = useSay();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [msgs.length]);
  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    const r = await sayIn(id, body);
    setBusy(false);
    if (r.error) { toast({ text: errorText(r.error, lang) }); return; }
    setText("");
    await reload();
  };
  return (
    <section className="flex flex-col rounded-xl border border-line bg-card">
      <div className="flex items-center gap-2 border-b border-line px-3 py-2.5"><IconChat /><b className="font-display font-medium">{say(`แชทกับ ${otherName}`, `Chat with ${otherName}`)}</b></div>
      <div className="flex max-h-[360px] min-h-[140px] flex-col gap-2 overflow-y-auto p-3">
        {msgs.length === 0 && <p className="text-ui text-muted">{say("นัดวันเวลา ที่รับของ หรือถามรายละเอียดได้ที่นี่", "Arrange a time and place, or ask anything, here.")}</p>}
        {msgs.map((m) => (
          <div key={m.id} className={`max-w-[85%] rounded-xl px-3 py-2 text-read leading-snug ${
            m.author === meUid ? "self-end bg-accent/20" : "self-start border border-line bg-surface"}`}>
            {m.author !== meUid && <div className="text-label text-muted">{m.author_name}</div>}
            <div className="whitespace-pre-wrap break-words">{m.body}</div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <div className="mx-3 flex items-start gap-1.5 rounded-lg border border-jade/40 bg-jade/5 p-2 text-meta">
        <IconShield className="size-4 text-jade" />
        {say("เว็บไม่เคยให้โอนไปเลขบัญชีในแชท ถ้ามีคนขอ อย่าโอน", "The site never asks you to pay an account typed in chat. If anyone does, don't.")}
      </div>
      <form className="flex gap-2 p-3" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <input className={INPUT} value={text} maxLength={500} onChange={(e) => setText(e.target.value)}
               aria-label={say("พิมพ์ข้อความ", "Type a message")} />
        <button type="submit" className={PRIMARY} disabled={busy || !text.trim()}>{say("ส่ง", "Send")}</button>
      </form>
    </section>
  );
}

function DisputeSheet({ onClose, onSend }: { onClose: () => void; onSend: (why: string) => Promise<void> }) {
  const { say } = useSay();
  const [why, setWhy] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Modal open onOpenChange={(v) => { if (!v) onClose(); }} title={say("มีปัญหา · แจ้งแอดมิน", "Problem · tell an admin")}>
      <div className="flex flex-col gap-3">
        <p className="text-ui text-muted">{say("ดีลจะหยุดไว้ แอดมินหรือ Staff จะอ่านแชท ดูสลิป และตอบภายใน 2 วัน เว็บไม่ได้ถือเงิน แต่แบนคนโกงได้ และมีหลักฐานไว้แจ้งความ",
          "The deal stops here. An admin or Staff member reads the chat and the slip and answers within 2 days. The site holds no money, but it can ban a cheat and keeps the evidence for a police report.")}</p>
        <label>
          <span className={LABEL}>{say("เกิดอะไรขึ้น", "What happened")}</span>
          <textarea className={INPUT} rows={3} maxLength={500} value={why} onChange={(e) => setWhy(e.target.value)} />
        </label>
        <button type="button" className={DANGER} disabled={busy || why.trim().length < 5}
                onClick={async () => { setBusy(true); await onSend(why.trim()); setBusy(false); }}>
          {say("ส่งให้แอดมิน", "Send to the admins")}
        </button>
      </div>
    </Modal>
  );
}
