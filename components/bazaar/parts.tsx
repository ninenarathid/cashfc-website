"use client";

import Link from "next/link";
import { useLang } from "@/lib/i18n";
import { isFcMember } from "@/lib/people";
import { fmtBaht, left, photoUrl, saleState, type Listing, type Trader, type Lang } from "@/lib/bazaar";

/** Thai or English, said where it is used: the market's words stay in its own files. */
export function useSay() {
  const { lang } = useLang();
  const l: Lang = lang === "th" ? "th" : "en";
  return { lang: l, say: (th: string, en: string) => (l === "th" ? th : en) };
}

export const PRIMARY =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-accent bg-accent/15 px-4 "
  + "text-lead font-semibold text-accent transition-colors hover:bg-accent/25 disabled:cursor-not-allowed disabled:opacity-50 "
  + "site-dark:border-transparent site-dark:bg-gold site-dark:text-bg site-dark:hover:bg-ink";
export const SECONDARY =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-line px-3.5 text-read text-ink "
  + "transition-colors hover:border-muted disabled:cursor-not-allowed disabled:opacity-50";
// Red is for fills and edges here: as small text it is too faint on the dark grounds (fc-ui).
export const DANGER =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-chili/60 bg-chili/10 px-3.5 text-read text-ink "
  + "transition-colors hover:bg-chili/20 disabled:cursor-not-allowed disabled:opacity-50";
export const WARN = "rounded-lg border border-chili/50 bg-chili/10 px-3 py-2 text-ui leading-relaxed text-ink";
export const chip = (on: boolean) =>
  `inline-flex min-h-11 sm:min-h-9 shrink-0 items-center gap-1 rounded-lg border px-3 text-ui transition-colors ${
    on ? "border-gold bg-gold/15 text-gold" : "border-line text-muted hover:border-muted hover:text-ink"}`;
export const INPUT =
  "w-full rounded-lg border border-line bg-bg px-3 py-2.5 text-[16px] text-ink placeholder:text-muted/70 "
  + "focus:border-accent focus:outline-none";
export const LABEL = "mb-1.5 block text-ui text-muted";

/* ── line icons (no emoji: the site draws its own) ───────────────────────── */

const icon = (d: React.ReactNode) => function Icon({ className = "size-[18px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"
         strokeLinejoin="round" aria-hidden className={`shrink-0 ${className}`}>{d}</svg>
  );
};
export const IconPlus = icon(<path d="M12 5v14M5 12h14" />);
export const IconSearch = icon(<><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>);
export const IconLink = icon(<><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>);
export const IconShield = icon(<><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></>);
export const IconChat = icon(<path d="M4 5h16v11H9l-5 4z" />);
export const IconFlag = icon(<path d="M5 21V4h11l-2 4 2 4H5" />);
export const IconUpload = icon(<path d="M12 16V4M6 10l6-6 6 6M4 20h16" />);
export const IconCheck = icon(<path d="M5 12.5l4.5 4.5L19 7.5" />);
export const IconClose = icon(<path d="M6 6l12 12M18 6L6 18" />);
export const IconBox = icon(<><path d="M3 7l9-4 9 4-9 4z" /><path d="M3 7v10l9 4 9-4V7" /><path d="M12 11v10" /></>);
export const IconDownload = icon(<path d="M12 4v12M6 10l6 6 6-6M4 20h16" />);
export const IconEdit = icon(<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />);

/* ── who someone is in the market ────────────────────────────────────────── */

/** FC or outside, the way every activity on the site tells them apart. */
export function FcTag({ character }: { character: number | null | undefined }) {
  const { say } = useSay();
  return isFcMember(character)
    ? <span className="shrink-0 rounded-md border border-gold/45 bg-gold/15 px-1.5 font-data text-label font-bold tracking-wider text-gold">FC</span>
    : <span className="shrink-0 rounded-md border border-steel/40 bg-steel/10 px-1.5 font-data text-label font-bold tracking-wider text-steel">{say("นอก FC", "Outside FC")}</span>;
}

export function NewTag() {
  const { say } = useSay();
  return <span className="shrink-0 rounded-md border border-jade/40 bg-jade/10 px-1.5 text-label font-semibold text-jade">{say("ผู้ขายใหม่", "New seller")}</span>;
}

/** The counts that say whether to trust a trader: deals done, with how many people, ratings, how long verified. */
export function TraderStats({ t, as = "seller" }: { t: Trader | undefined; as?: "seller" | "buyer" }) {
  const { say } = useSay();
  if (!t) return null;
  const n = as === "seller" ? t.sold : t.bought;
  return (
    <div className="mt-1 flex flex-wrap gap-x-3.5 gap-y-0.5 text-meta text-muted">
      {as === "seller"
        ? <span>{say("ขายสำเร็จ", "Sold")} <b className="font-semibold text-ink">{n}</b> {say("ครั้ง กับ", "times to")} <b className="font-semibold text-ink">{t.buyers}</b> {say("คน", "people")}</span>
        : <span>{say("ซื้อสำเร็จ", "Bought")} <b className="font-semibold text-ink">{n}</b> {say("ครั้ง", "times")}</span>}
      <span>{say("ถูกใจ", "Good")} <b className="font-semibold text-jade">{t.good}</b> · {say("ไม่ถูกใจ", "Bad")} <b className="font-semibold text-ink">{t.bad}</b></span>
      {t.verified_days != null && <span>{say("ยืนยันตัวละคร", "Verified")} <b className="font-semibold text-ink">{t.verified_days}</b> {say("วัน", "days")}</span>}
      {t.disputes > 0 && <span className="rounded border border-chili/50 bg-chili/10 px-1.5 text-ink">{say("มีข้อพิพาทค้าง", "Open disputes")} {t.disputes}</span>}
      {t.banned && <span className="rounded border border-chili/50 bg-chili/10 px-1.5 font-semibold text-ink">{say("ถูกพักจากตลาด", "Suspended")}</span>}
    </div>
  );
}

/* ── a listing on the board ──────────────────────────────────────────────── */

export function ListingCard({ l, trader }: { l: Listing; trader?: Trader }) {
  const { lang, say } = useSay();
  const state = saleState(l);
  const tag = l.category === "ticket" && l.event_at
    ? `${say("วันงาน", "Event")} ${new Date(l.event_at).toLocaleDateString(lang === "th" ? "th-TH" : "en-GB", { day: "numeric", month: "short", timeZone: "Asia/Bangkok" })}`
    : null;
  return (
    <Link href={`/market/${l.id}`}
          className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-card transition-colors hover:border-line-lit">
      <div className="relative aspect-[4/3] overflow-hidden bg-surface">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photoUrl(l.photos[0])} alt="" loading="lazy"
             className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
        {/* One wrapping row, so the date and the state never sit on each other on a narrow card. */}
        <div className="absolute inset-x-2 top-2 flex flex-wrap gap-1">
          {tag && <span className="rounded-md bg-bg/80 px-2 py-0.5 text-meta text-ink">{tag}</span>}
          {state !== "sale" && (
            <span className={`rounded-md px-2 py-0.5 text-meta font-semibold ${
              state === "reserved" ? "bg-chili text-white" : "bg-bg/85 text-ink"}`}>
              {state === "reserved" ? say("มีคนจองแล้ว", "Reserved") : state === "sold" ? say("ขายแล้ว", "Sold") : say("ปิดแล้ว", "Closed")}
            </span>
          )}
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col px-3 pb-3 pt-2">
        <div className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="font-data text-[19px] font-bold text-gold">{fmtBaht(l.price)}</span>
          {l.qty > 1 && state === "sale" && <span className="text-meta text-muted">{say(`/ชิ้น · เหลือ ${left(l)}`, `each · ${left(l)} left`)}</span>}
        </div>
        <div className="mt-0.5 line-clamp-2 text-read leading-snug text-ink">{l.title}</div>
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-2 text-meta text-muted">
          <span className="truncate text-ink">{l.seller_name}</span>
          <FcTag character={l.seller_character} />
          {trader && trader.sold === 0 && <NewTag />}
          {trader && trader.sold > 0 && <span>· {say(`ขายแล้ว ${trader.sold}`, `${trader.sold} sold`)}</span>}
        </div>
      </div>
    </Link>
  );
}

/** The four marks along the top of a deal. */
export function StepBar({ at, stopped, checking }: { at: 0 | 1 | 2 | 3; stopped?: boolean; checking?: boolean }) {
  const { say } = useSay();
  // While the seller checks the money the third mark says so, as the box beneath it does.
  const names = [say("ขอซื้อ", "Asked"), say("โอนเงิน", "Pay"),
    checking ? say("เช็กเงิน", "Checking") : say("รอของ", "Delivery"), say("ได้ของ", "Received")];
  return (
    <ol className="grid grid-cols-4 gap-1.5" aria-label={say("ขั้นตอน", "Steps")}>
      {names.map((n, i) => {
        const done = i < at || (i === at && at === 3 && !stopped);
        const now = i === at && !done;
        return (
          <li key={n} className={`text-center text-meta ${done ? "text-jade" : now ? (stopped ? "font-semibold text-ink" : "font-semibold text-gold") : "text-muted"}`}
              aria-current={now ? "step" : undefined}>
            <div className={`mb-1.5 h-1.5 rounded-full ${done ? "bg-jade" : now ? (stopped ? "bg-chili" : "bg-gold") : "bg-line"}`} />
            {n}
          </li>
        );
      })}
    </ol>
  );
}

/** Copy a link, with the prompt as the fallback where the clipboard is shut. */
export async function copyText(text: string, label: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    window.prompt(label, text);
    return false;
  }
}
