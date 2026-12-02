"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Modal from "@/components/ui/Modal";
import {
  CATEGORIES, DELIVERIES, MAX_PHOTOS, categoryLabel, deliveryLabel, digits, errorText, fmtBaht, hasGameWords,
  maskPromptpay, newPath, photoUrl, validPromptpay, type Category, type Delivery, type Listing,
} from "@/lib/bazaar";
import { loadListing, loadPayout, removePhotos, saveListing, savePayout, upload, whoAmI, type Me, type Payout } from "@/lib/bazaar-db";
import { linkCard, prepare, readImage, type Mask } from "@/lib/bazaar-image";
import {
  DANGER, FcTag, IconPlus, INPUT, LABEL, PRIMARY, SECONDARY, WARN, chip, useSay,
} from "./parts";

/** A picture in the form: one already uploaded (a path), or a new file with its boxes. */
interface Pic {
  key: string;
  src: string;
  path?: string;
  img?: HTMLImageElement;
  masks: Mask[];
  /** The picture as it will be uploaded, boxes painted in: what the form shows. */
  shown?: string;
}

const toLocalInput = (iso: string) => {
  const d = new Date(Date.parse(iso) + 7 * 3600e3);
  return d.toISOString().slice(0, 16);
};
/** A datetime-local value read as Bangkok time, whatever the device's zone. */
const fromLocalInput = (v: string) => (v ? new Date(`${v}:00+07:00`).toISOString() : null);

/**
 * Selling, on one page: pictures, what it is, the price, how it gets to the
 * buyer, and where the money goes. The same form edits a listing (?edit=id).
 */
export default function BazaarForm({ editId }: { editId: number | null }) {
  const { lang, say } = useSay();
  const router = useRouter();
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [payout, setPayout] = useState<Payout | null | undefined>(undefined);
  const [editingPayout, setEditingPayout] = useState(false);
  const [pp, setPp] = useState("");
  const [ppName, setPpName] = useState("");
  const [orig, setOrig] = useState<Listing | null>(null);

  const [pics, setPics] = useState<Pic[]>([]);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("collect");
  const [price, setPrice] = useState("");
  const [qty, setQty] = useState("1");
  const [eventAt, setEventAt] = useState("");
  const [face, setFace] = useState("");
  const [delivery, setDelivery] = useState<Delivery[]>(["meet"]);
  const [details, setDetails] = useState("");
  const [masked, setMasked] = useState(false);
  const [honest, setHonest] = useState(false);
  const [masking, setMasking] = useState<string | null>(null);
  const [acting, setActing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let off = false;
    void (async () => {
      const who = await whoAmI();
      if (off) return;
      setMe(who);
      if (!who) return;
      const p = await loadPayout(who.uid);
      if (off) return;
      setPayout(p.data ?? null);
      if (!p.data) setEditingPayout(true);
      if (editId) {
        const r = await loadListing(editId);
        const l = r.data;
        if (off || !l || l.seller !== who.uid) return;
        setOrig(l);
        setPics(l.photos.map((path) => ({ key: path, src: photoUrl(path), path, masks: [] })));
        setTitle(l.title); setCategory(l.category); setPrice(String(l.price)); setQty(String(l.qty));
        setEventAt(l.event_at ? toLocalInput(l.event_at) : ""); setFace(l.face_value ? String(l.face_value) : "");
        setDelivery(l.delivery); setDetails(l.details); setMasked(l.category === "ticket"); setHonest(true);
      }
    })();
    return () => { off = true; };
  }, [editId]);

  const addFiles = async (files: FileList | File[]) => {
    const room = MAX_PHOTOS - pics.length;
    const take = [...files].filter((f) => f.type.startsWith("image/")).slice(0, room);
    const added: Pic[] = [];
    for (const f of take) {
      try {
        const img = await readImage(f);
        added.push({ key: `${Date.now()}-${Math.random()}`, src: img.src, img, masks: [] });
      } catch { setErr(say("เปิดรูปนี้ไม่ได้ ลองรูป JPG หรือ PNG", "That picture could not be opened. Try a JPG or PNG.")); }
    }
    setPics((p) => [...p, ...added]);
  };

  // The boxes are painted into a copy the form shows, the same way the upload is made.
  const applyMasks = async (key: string, masks: Mask[]) => {
    const p = pics.find((x) => x.key === key);
    if (!p?.img) return;
    let shown: string | undefined;
    if (masks.length) {
      try { shown = URL.createObjectURL((await prepare(p.img, masks)).blob); } catch { /* the boxes still go on at upload */ }
    }
    setPics((all) => all.map((x) => (x.key === key ? { ...x, masks, shown } : x)));
  };

  const ticket = category === "ticket";
  const priceN = Number(digits(price));
  const qtyN = Number(digits(qty)) || 0;
  const faceN = face ? Number(digits(face)) : null;
  const cover = pics[0];

  const problems = (): string | null => {
    if (!pics.length) return say("ใส่รูปอย่างน้อย 1 รูป", "Add at least one photo.");
    if (title.trim().length < 3) return say("ใส่ชื่อสินค้า", "Give it a title.");
    if (hasGameWords(`${title} ${details}`)) return errorText({ message: "bazaar:game_goods" }, lang);
    if (!(priceN >= 1 && priceN <= 1_000_000)) return errorText({ message: "bazaar:price" }, lang);
    if (!(qtyN >= 1 && qtyN <= 99)) return errorText({ message: "bazaar:qty" }, lang);
    if (!delivery.length) return errorText({ message: "bazaar:delivery" }, lang);
    if (ticket && (!eventAt || Date.parse(fromLocalInput(eventAt) ?? "") <= Date.now())) return errorText({ message: "bazaar:event_date" }, lang);
    if (ticket && !masked) return errorText({ message: "bazaar:mask" }, lang);
    if (ticket && !(faceN && faceN >= 1)) return errorText({ message: "bazaar:face_value" }, lang);
    if (editingPayout && !validPromptpay(pp)) return errorText({ message: "bazaar:promptpay" }, lang);
    if (editingPayout && ppName.trim().length < 2) return errorText({ message: "bazaar:account_name" }, lang);
    if (!honest) return say("ติ๊กยืนยันว่าเป็นของนอกเกมและเป็นของคุณจริง", "Tick to confirm it is outside the game and yours.");
    return null;
  };

  const submit = async () => {
    const bad = problems();
    if (bad || !me) { setErr(bad ?? ""); return; }
    setBusy(true); setErr("");
    try {
      if (editingPayout) {
        const r = await savePayout(pp, ppName.trim());
        if (r.error) throw r.error;
        setPayout({ promptpay: digits(pp), account_name: ppName.trim(), changed_at: new Date().toISOString() });
        setEditingPayout(false);
      }
      // New pictures go up first; a listing never points at a file that isn't there.
      const paths: string[] = [];
      for (const p of pics) {
        if (p.path) { paths.push(p.path); continue; }
        const out = await prepare(p.img!, p.masks);
        const r = await upload("bazaar", newPath(me.uid, out.ext), out.blob);
        if (r.error) throw r.error;
        paths.push(r.data);
      }
      let og: string | null = orig && orig.photos[0] === paths[0] ? orig.og : null;
      if (cover?.img) {
        const card = await linkCard(cover.img, cover.masks);
        const r = await upload("bazaar", newPath(me.uid, card.ext, "og"), card.blob);
        if (!r.error) og = r.data;
      }
      const r = await saveListing({
        id: orig?.id ?? null, title: title.trim(), category, price: priceN, qty: qtyN, details: details.trim(),
        delivery, eventAt: ticket ? fromLocalInput(eventAt) : null, faceValue: ticket ? faceN : null,
        photos: paths, og, masked: ticket ? masked : false,
      });
      if (r.error) throw r.error;
      if (orig) {
        const dropped = [...orig.photos, ...(orig.og && orig.og !== og ? [orig.og] : [])].filter((p) => !paths.includes(p) && p !== og);
        void removePhotos(dropped);
      }
      router.push(`/market/${r.data}`);
    } catch (e) {
      setErr(errorText(e as { message?: string }, lang));
      setBusy(false);
    }
  };

  if (me === undefined) return <main className="pt-10 text-center text-muted">{say("กำลังโหลด…", "Loading…")}</main>;
  if (!me || !me.verified) {
    return (
      <main className="pt-10">
        <div className="mx-auto max-w-md rounded-xl border border-line bg-card p-6 text-center">
          <h1 className="font-display text-title">{say("ลงขาย", "Sell")}</h1>
          <p className="mt-2 text-read text-muted">
            {!me ? say("เข้าสู่ระบบด้วย Discord ที่มุมขวาบนก่อน", "Sign in with Discord (top right) first.")
                 : say("ต้องยืนยันตัวละคร FFXIV ก่อนจึงลงขายได้", "Verify your FFXIV character to sell.")}
          </p>
          {me && <Link href="/profile" className={`${PRIMARY} mt-4`}>{say("ไปยืนยันตัวละคร", "Verify now")}</Link>}
        </div>
      </main>
    );
  }

  const masking_ = pics.find((p) => p.key === masking);
  const previewTitle = `${fmtBaht(priceN || 0)} · ${title || say("ชื่อสินค้า", "Your title")}`;

  return (
    <main className="pb-14 pt-6">
      <h1 className="site-title font-display font-semibold">{orig ? say("แก้ไขประกาศ", "Edit listing") : say("ลงขาย", "Sell")}</h1>
      <p className="mt-1 text-read text-muted">{say("ใส่รูป ใส่ราคา บอกรายละเอียด แค่นี้ก็ขายได้", "Photos, a price and a few words. That's all.")}</p>

      <div className="mt-5 grid gap-6 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <section>
            <span className={LABEL}>{say("รูป (สูงสุด 6 รูป · รูปแรกเป็นปก และเป็นรูปตอนแชร์ลิงก์)", "Photos (up to 6 · the first is the cover and the shared-link picture)")}</span>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {pics.map((p, i) => (
                <button key={p.key} type="button" onClick={() => setActing(p.key)}
                        aria-label={say(`รูปที่ ${i + 1}: แตะเพื่อจัดการ`, `Photo ${i + 1}: tap for options`)}
                        className="relative aspect-square overflow-hidden rounded-lg border border-line bg-surface hover:border-line-lit">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.shown ?? p.src} alt="" className="size-full object-cover" />
                  {p.masks.length > 0 && <span className="absolute left-1 top-1 rounded-md bg-bg/85 px-1.5 text-label text-ink">{say(`ปิดแล้ว ${p.masks.length}`, `${p.masks.length} covered`)}</span>}
                  {i === 0 && <span className="absolute inset-x-0 bottom-0 bg-gold py-0.5 text-center font-display text-label text-bg">{say("ปก", "Cover")}</span>}
                </button>
              ))}
              {pics.length < MAX_PHOTOS && (
                <button type="button" onClick={() => fileRef.current?.click()}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => { e.preventDefault(); void addFiles(e.dataTransfer.files); }}
                        className="grid aspect-square place-items-center rounded-lg border border-dashed border-line-lit bg-bg text-center text-meta text-muted hover:text-ink">
                  <span><IconPlus className="mx-auto size-6" /><span className="mt-1 block">{say("เพิ่มรูป", "Add photos")}</span></span>
                </button>
              )}
            </div>
            {pics.length > 0 && <p className="mt-1.5 text-meta text-muted">{say("แตะรูปเพื่อทำเป็นปก ปิดบางส่วน หรือเอาออก", "Tap a photo to make it the cover, cover part of it, or remove it.")}</p>}
            <input ref={fileRef} type="file" accept="image/*" multiple hidden
                   onChange={(e) => { if (e.target.files) void addFiles(e.target.files); e.target.value = ""; }} />
            {ticket && (
              <div className="mt-2 rounded-lg border border-gold/40 bg-gold/5 p-3 text-ui leading-relaxed">
                {say("รูปบัตรทุกคนเห็นได้ ", "Everyone can see ticket photos. ")}
                <b className="text-gold">{say("ปิด QR / บาร์โค้ดก่อน", "Cover the QR / barcode first")}</b>
                {say(" กด \"ปิดบางส่วน\" บนรูป แล้วลากกล่องดำทับ ไม่งั้นคนอื่นก๊อป QR ไปใช้ได้",
                     ": tap \"Cover part\" on the photo and drag a black box over it, or anyone could copy the QR.")}
                <label className="mt-2 flex min-h-11 items-center gap-2.5 text-read">
                  <input type="checkbox" checked={masked} onChange={(e) => setMasked(e.target.checked)} className="size-5 accent-[var(--color-gold)]" />
                  {say("ปิด QR / บาร์โค้ดในรูปแล้ว (หรือในรูปไม่มี)", "The QR / barcode is covered (or not in the photos)")}
                </label>
              </div>
            )}
          </section>

          <label>
            <span className={LABEL}>{say("ขายอะไร", "What is it")}</span>
            <input className={INPUT} value={title} maxLength={90} onChange={(e) => setTitle(e.target.value)}
                   placeholder={say("เช่น บัตรคอนเสิร์ต … โซน B2 ที่นั่งติดกัน", "e.g. Concert tickets, zone B2, seats together")} />
          </label>

          <div>
            <span className={LABEL}>{say("หมวด", "Category")}</span>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button key={c} type="button" className={chip(category === c)} aria-pressed={category === c} onClick={() => setCategory(c)}>
                  {categoryLabel(c, lang)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_110px] gap-3">
            <label>
              <span className={LABEL}>{say("ราคา (บาท ต่อชิ้น)", "Price (baht, each)")}</span>
              <input className={`${INPUT} font-data`} inputMode="numeric" value={price} onChange={(e) => setPrice(digits(e.target.value))} placeholder="2500" />
            </label>
            <label>
              <span className={LABEL}>{say("จำนวน", "How many")}</span>
              <input className={`${INPUT} font-data`} inputMode="numeric" value={qty} onChange={(e) => setQty(digits(e.target.value).slice(0, 2))} />
            </label>
          </div>

          {ticket && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                <span className={LABEL}>{say("วันและเวลางาน (ประกาศปิดเองตอนเริ่มงาน)", "Event date and time (closes when it starts)")}</span>
                <input className={INPUT} type="datetime-local" value={eventAt} onChange={(e) => setEventAt(e.target.value)} />
              </label>
              <label>
                <span className={LABEL}>{say("ราคาหน้าบัตร (บาท)", "Face value (baht)")}</span>
                <input className={`${INPUT} font-data`} inputMode="numeric" value={face} onChange={(e) => setFace(digits(e.target.value))} placeholder="2800" />
              </label>
            </div>
          )}

          <div>
            <span className={LABEL}>{say("ส่งของยังไง (เลือกได้หลายแบบ)", "How it gets to the buyer (any of)")}</span>
            <div className="flex flex-wrap gap-2">
              {DELIVERIES.map((d) => {
                const on = delivery.includes(d);
                return (
                  <button key={d} type="button" className={chip(on)} aria-pressed={on}
                          onClick={() => setDelivery(on ? delivery.filter((x) => x !== d) : [...delivery, d])}>
                    {on && "✓ "}{deliveryLabel(d, lang)}
                  </button>
                );
              })}
            </div>
          </div>

          <label>
            <span className={LABEL}>{say("รายละเอียด", "Details")}</span>
            <textarea className={INPUT} rows={4} maxLength={2000} value={details} onChange={(e) => setDetails(e.target.value)}
                      placeholder={say("สภาพ ขนาด ที่นั่ง จุดนัดรับ ค่าส่ง ฯลฯ", "Condition, size, seats, where to meet, postage…")} />
          </label>

          <section className="rounded-xl border border-line bg-card p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-ui text-muted">{say("รับเงินทาง PromptPay", "Paid by PromptPay to")}</div>
                {payout && !editingPayout && (
                  <div className="font-data text-[15px]">{maskPromptpay(payout.promptpay)} · <span className="font-body">{payout.account_name}</span></div>
                )}
              </div>
              {payout && !editingPayout && (
                <button type="button" className={SECONDARY} onClick={() => { setEditingPayout(true); setPp(""); setPpName(payout.account_name); }}>
                  {say("เปลี่ยน", "Change")}
                </button>
              )}
            </div>
            {editingPayout && (
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <label>
                  <span className={LABEL}>{say("เบอร์ / เลขบัตร PromptPay", "PromptPay phone or ID")}</span>
                  <input className={`${INPUT} font-data`} inputMode="numeric" value={pp} onChange={(e) => setPp(e.target.value)} placeholder="08x-xxx-xxxx" />
                </label>
                <label>
                  <span className={LABEL}>{say("ชื่อบัญชี (ตามที่แอปธนาคารขึ้น)", "Account name (as the bank app shows it)")}</span>
                  <input className={INPUT} value={ppName} maxLength={80} onChange={(e) => setPpName(e.target.value)} placeholder={say("เช่น น.ส. มิรา ส.", "e.g. Mira S.")} />
                </label>
              </div>
            )}
            <p className="mt-2 text-meta text-muted">{say("คนอื่นไม่เห็น เว็บจะโชว์ให้เฉพาะคนที่คุณกดขายให้ และล็อกไว้กับดีลนั้นจนจบ",
              "Nobody else sees it. Only the buyer you accept, locked to that deal until it ends.")}</p>
          </section>

          <label className="flex min-h-11 items-start gap-2.5 text-read">
            <input type="checkbox" checked={honest} onChange={(e) => setHonest(e.target.checked)} className="mt-1 size-5 shrink-0 accent-[var(--color-gold)]" />
            {say("ของนี้เป็นของนอกเกม ไม่ใช่ gil ไอเทมในเกม หรือ popoto และเป็นของฉันจริง",
                 "It is outside the game (not gil, a game item or popoto), and it is mine to sell.")}
          </label>

          {err && <p className={WARN}>{err}</p>}
          <button type="button" className={PRIMARY} disabled={busy} onClick={() => void submit()}>
            {busy ? say("กำลังลงประกาศ…", "Posting…") : orig ? say("บันทึก", "Save") : say("ลงประกาศ", "Post it")}
          </button>
        </div>

        <aside className="hidden min-w-0 md:block">
          <div className="sticky top-4">
            <div className="mb-1.5 text-ui text-muted">{say("ตัวอย่างตอนแชร์ลิงก์ (LINE / Discord / Facebook)", "How a shared link looks (LINE / Discord / Facebook)")}</div>
            <div className="rounded-md border-l-4 border-accent bg-surface p-3">
              <div className="text-meta text-muted">cafeshabu.party</div>
              <div className="mt-0.5 line-clamp-2 font-semibold text-accent">{previewTitle}</div>
              {details && <div className="mt-0.5 line-clamp-2 text-meta text-ink/80">{details}</div>}
              <div className="relative mt-2 aspect-[1200/630] overflow-hidden rounded bg-bg">
                {cover && (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={cover.shown ?? cover.src} alt="" className="absolute inset-0 size-full scale-110 object-cover opacity-50 blur-xl" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={cover.shown ?? cover.src} alt="" className="absolute inset-0 size-full object-contain" />
                  </>
                )}
                {!cover && <div className="grid size-full place-items-center text-meta text-muted">{say("รูปปกจะอยู่ตรงนี้", "Your cover goes here")}</div>}
              </div>
            </div>
            <div className="mt-4 text-ui text-muted">{say("ผู้ขาย", "Seller")}</div>
            <div className="mt-1 flex items-center gap-1.5 text-read">{me.name}<FcTag character={me.character} /></div>
          </div>
        </aside>
      </div>

      {acting && (() => {
        const p = pics.find((x) => x.key === acting);
        if (!p) return null;
        const first = pics[0] === p;
        return (
          <Modal open onOpenChange={(v) => { if (!v) setActing(null); }} title={say("รูปนี้", "This photo")}>
            <div className="flex flex-col gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.shown ?? p.src} alt="" className="max-h-56 w-full rounded-lg object-contain" />
              {!first && <button type="button" className={SECONDARY} onClick={() => { setPics([p, ...pics.filter((x) => x !== p)]); setActing(null); }}>{say("ทำเป็นรูปปก", "Make it the cover")}</button>}
              {p.img
                ? <button type="button" className={SECONDARY} onClick={() => { setActing(null); setMasking(p.key); }}>{say("ปิดบางส่วน (QR บาร์โค้ด ข้อมูลส่วนตัว)", "Cover part (QR, barcode, personal details)")}</button>
                : <p className="text-meta text-muted">{say("รูปที่อัปโหลดแล้วแก้ไม่ได้ ถ้าต้องปิดเพิ่ม ให้เอาออกแล้วใส่รูปใหม่", "An uploaded photo can't be changed; remove it and add it again to cover more.")}</p>}
              <button type="button" className={DANGER} onClick={() => { setPics(pics.filter((x) => x !== p)); setActing(null); }}>{say("เอารูปนี้ออก", "Remove this photo")}</button>
            </div>
          </Modal>
        );
      })()}
      {masking_ && masking_.img && (
        <MaskEditor src={masking_.src} masks={masking_.masks}
                    onDone={(m) => { void applyMasks(masking_.key, m); setMasking(null); if (m.length) setMasked(true); }}
                    onClose={() => setMasking(null)} />
      )}
    </main>
  );
}

/** Drag black boxes over a photo: a QR, a barcode, a booking code, a name. */
function MaskEditor({ src, masks, onDone, onClose }: {
  src: string; masks: Mask[]; onDone: (m: Mask[]) => void; onClose: () => void;
}) {
  const { say } = useSay();
  const [boxes, setBoxes] = useState<Mask[]>(masks);
  const [draft, setDraft] = useState<Mask | null>(null);
  const area = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);

  const at = (e: React.PointerEvent) => {
    // The photo's own box: a frame wider than the photo would put the boxes somewhere else on the upload.
    const r = (photo.current ?? area.current!).getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
  };
  const down = (e: React.PointerEvent) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = at(e);
    setDraft({ ...start.current, w: 0, h: 0 });
  };
  const move = (e: React.PointerEvent) => {
    if (!start.current) return;
    const p = at(e), s = start.current;
    setDraft({ x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y) });
  };
  const up = () => {
    if (draft && draft.w > 0.02 && draft.h > 0.02) setBoxes([...boxes, draft]);
    start.current = null;
    setDraft(null);
  };

  return (
    <Modal open sticky onOpenChange={(v) => { if (!v) onClose(); }} title={say("ปิดบางส่วนของรูป", "Cover part of the photo")}
           subtitle={say("ลากกล่องทับ QR บาร์โค้ด หรือข้อมูลส่วนตัว", "Drag a box over a QR, barcode or personal details.")} wide>
      <div className="flex flex-col gap-3">
        <div className="flex justify-center">
        {/* data-vaul-no-drag: on a phone the window is a sheet, and a box drawn on the photo must not drag it shut. */}
        <div ref={area} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} data-vaul-no-drag=""
             className="relative inline-block touch-none select-none overflow-hidden rounded-lg border border-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={photo} src={src} alt="" draggable={false} className="block h-auto max-h-[60vh] w-auto max-w-full" />
          {[...boxes, ...(draft ? [draft] : [])].map((m, i) => (
            <span key={i} className={`absolute ${i === boxes.length ? "border-2 border-gold bg-[#0b0d10]/80" : "bg-[#0b0d10]"}`}
                  style={{ left: `${m.x * 100}%`, top: `${m.y * 100}%`, width: `${m.w * 100}%`, height: `${m.h * 100}%` }} />
          ))}
        </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={SECONDARY} disabled={!boxes.length} onClick={() => setBoxes(boxes.slice(0, -1))}>{say("ย้อนกล่องล่าสุด", "Undo last box")}</button>
          <button type="button" className={SECONDARY} disabled={!boxes.length} onClick={() => setBoxes([])}>{say("ล้างทั้งหมด", "Clear")}</button>
          <button type="button" className={`${PRIMARY} ml-auto`} onClick={() => onDone(boxes)}>{say("เสร็จ", "Done")}</button>
        </div>
        <p className="text-meta text-muted">{say("กล่องดำจะถูกระบายลงในรูปจริงก่อนอัปโหลด รูปต้นฉบับไม่ออกจากเครื่องคุณ", "The boxes are painted into the photo before upload; the original never leaves your device.")}</p>
      </div>
    </Modal>
  );
}
