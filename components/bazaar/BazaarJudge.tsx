"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "@/components/ui/Toast";
import { errorText, fmtBaht, fmtDay, statusLabel, type Deal, type Listing } from "@/lib/bazaar";
import { ban, hide, loadBans, loadDisputes, loadHidden, loadQuietDeals, loadReported, whoAmI, type Me } from "@/lib/bazaar-db";
import { DANGER, FcTag, SECONDARY, WARN, useSay } from "./parts";

/**
 * The judges' desk (admins and Staff): disputes to settle within two days,
 * deals gone quiet after a slip, reported and hidden listings, suspensions.
 */
export default function BazaarJudge() {
  const { lang, say } = useSay();
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [disputes, setDisputes] = useState<Deal[]>([]);
  const [quiet, setQuiet] = useState<Deal[]>([]);
  const [reported, setReported] = useState<Listing[]>([]);
  const [hidden, setHidden] = useState<Listing[]>([]);
  const [bans, setBans] = useState<{ user_id: string; reason: string; banned_at: string }[]>([]);

  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  const load = useCallback(async () => {
    setState("loading");
    const [a, b, c, d, e] = await Promise.all([loadDisputes(), loadQuietDeals(), loadReported(), loadHidden(), loadBans()]);
    // An empty desk and a desk that did not load must not look the same.
    if (a.error || b.error || c.error || d.error || e.error) { setState("failed"); return; }
    setDisputes(a.data ?? []); setQuiet(b.data ?? []); setReported(c.data ?? []); setHidden(d.data ?? []); setBans(e.data ?? []);
    setState("ready");
  }, []);

  useEffect(() => {
    void whoAmI().then((who) => { setMe(who); if (who?.judge) void load(); });
  }, [load]);

  if (me === undefined) return <main className="pt-10 text-center text-muted">{say("กำลังโหลด…", "Loading…")}</main>;
  if (!me?.judge) return <main className="pt-10 text-center text-read text-muted">{say("หน้านี้สำหรับแอดมินและ Staff", "For admins and Staff.")}</main>;

  const toggle = async (l: Listing, on: boolean) => {
    const r = await hide(l.id, on, on ? say("แอดมินซ่อน", "Hidden by an admin") : "");
    if (r.error) toast({ text: errorText(r.error, lang) });
    await load();
  };
  const unban = async (uid: string) => {
    const r = await ban(uid, false, "");
    if (r.error) toast({ text: errorText(r.error, lang) });
    await load();
  };

  const DealRow = ({ d }: { d: Deal }) => {
    const overdue = Date.now() - Date.parse(d.updated_at) > 2 * 86400e3;
    return (
      <li>
        <Link href={`/market/deal/${d.id}`} className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-line bg-card p-3 hover:border-line-lit">
          <span className="font-data text-muted">#{d.id}</span>
          <span className="flex items-center gap-1.5">{d.buyer_name}<FcTag character={d.buyer_character} /></span>
          <span className="text-gold">{fmtBaht(d.total)}</span>
          <span className="text-meta text-muted">{statusLabel(d.status, lang)} · {fmtDay(d.updated_at, lang, true)}</span>
          {overdue && <span className="rounded-md border border-chili/50 bg-chili/15 px-1.5 text-meta font-semibold text-ink">{say("เกิน 2 วัน", "Over 2 days")}</span>}
          {d.dispute_reason && <span className="w-full truncate text-ui text-ink/80">“{d.dispute_reason}”</span>}
        </Link>
      </li>
    );
  };

  const ListingRow = ({ l, on }: { l: Listing; on: boolean }) => (
    <li className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-line bg-card p-3">
      <Link href={`/market/${l.id}`} className="min-w-0 flex-1 truncate hover:underline">{l.title}</Link>
      <span className="flex items-center gap-1.5 text-meta">{l.seller_name}<FcTag character={l.seller_character} /></span>
      <span className="text-meta text-muted">{say(`แจ้ง ${l.reports}`, `${l.reports} reports`)}{l.hidden_reason ? ` · ${l.hidden_reason}` : ""}</span>
      <button type="button" className={on ? DANGER : SECONDARY} onClick={() => void toggle(l, on)}>{on ? say("ซ่อน", "Hide") : say("เปิดคืน", "Restore")}</button>
    </li>
  );

  return (
    <main className="pb-14 pt-6">
      <h1 className="site-title font-display font-semibold">{say("ดูแลตลาดนัด", "Market desk")}</h1>
      <p className="mt-1 text-read text-muted">{say("ข้อพิพาทควรตอบภายใน 2 วัน กดเข้าไปในดีลเพื่ออ่านแชท ดูสลิป และตัดสิน", "Answer disputes within 2 days. Open a deal to read the chat, see the slip and settle.")}</p>
      {state === "loading" && <p className="mt-4 text-ui text-muted">{say("กำลังโหลด…", "Loading…")}</p>}
      {state === "failed" && (
        <div className={`mt-4 flex flex-wrap items-center gap-3 ${WARN}`}>
          {say("โหลดไม่สำเร็จ รายการด้านล่างอาจไม่ครบ", "Couldn't load; the lists below may be incomplete.")}
          <button type="button" className={SECONDARY} onClick={() => void load()}>{say("ลองอีกครั้ง", "Try again")}</button>
        </div>
      )}

      <section className="mt-5">
        <h2 className="font-display text-title">{say(`ข้อพิพาท (${disputes.length})`, `Disputes (${disputes.length})`)}</h2>
        {disputes.length === 0 ? <p className="mt-1 text-ui text-muted">{say("ไม่มี", "None.")}</p>
          : <ul className="mt-2 flex flex-col gap-2">{disputes.map((d) => <DealRow key={d.id} d={d} />)}</ul>}
      </section>
      <section className="mt-6">
        <h2 className="font-display text-title">{say(`ดีลที่เงียบไปหลังโอน (${quiet.length})`, `Quiet after payment (${quiet.length})`)}</h2>
        <p className="text-meta text-muted">{say("แนบสลิปหรือยืนยันเงินแล้ว แต่ไม่ขยับเกิน 2 วัน ทักทั้งสองฝั่งได้ในแชทของดีล", "A slip or a confirmed payment, then nothing for 2 days. You can write to both in the deal's chat.")}</p>
        {quiet.length === 0 ? <p className="mt-1 text-ui text-muted">{say("ไม่มี", "None.")}</p>
          : <ul className="mt-2 flex flex-col gap-2">{quiet.map((d) => <DealRow key={d.id} d={d} />)}</ul>}
      </section>
      <section className="mt-6">
        <h2 className="font-display text-title">{say(`ประกาศที่ถูกแจ้ง (${reported.length})`, `Reported listings (${reported.length})`)}</h2>
        {reported.length === 0 ? <p className="mt-1 text-ui text-muted">{say("ไม่มี", "None.")}</p>
          : <ul className="mt-2 flex flex-col gap-2">{reported.map((l) => <ListingRow key={l.id} l={l} on />)}</ul>}
      </section>
      <section className="mt-6">
        <h2 className="font-display text-title">{say(`ประกาศที่ถูกซ่อน (${hidden.length})`, `Hidden listings (${hidden.length})`)}</h2>
        {hidden.length === 0 ? <p className="mt-1 text-ui text-muted">{say("ไม่มี", "None.")}</p>
          : <ul className="mt-2 flex flex-col gap-2">{hidden.map((l) => <ListingRow key={l.id} l={l} on={false} />)}</ul>}
      </section>
      <section className="mt-6">
        <h2 className="font-display text-title">{say(`พักจากตลาด (${bans.length})`, `Suspended (${bans.length})`)}</h2>
        <p className="text-meta text-muted">{say("พักคนได้จากหน้าดีล", "Suspend someone from a deal's page.")}</p>
        {bans.length === 0 && <p className="mt-1 text-ui text-muted">{say("ไม่มี", "None.")}</p>}
        {bans.length > 0 && (
          <ul className="mt-2 flex flex-col gap-2">
            {bans.map((b) => (
              <li key={b.user_id} className="flex min-h-14 flex-wrap items-center gap-3 rounded-xl border border-line bg-card p-3 text-ui">
                <span className="font-data text-muted">{b.user_id.slice(0, 8)}</span>
                <span className="min-w-0 flex-1">{b.reason}</span>
                <span className="text-meta text-muted">{fmtDay(b.banned_at, lang)}</span>
                <button type="button" className={SECONDARY} onClick={() => void unban(b.user_id)}>{say("ยกเลิกการพัก", "Lift")}</button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="mt-8 text-meta text-muted"><Link href="/market/popoto" className="underline">Popoto Market (WIP)</Link></p>
    </main>
  );
}
