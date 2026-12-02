/**
 * ตลาดนัด, the flea market paid in baht (v353).
 *
 * Things outside the game only, paid member to member by PromptPay. The site
 * holds no money: it makes the QR, keeps the slip and the record of every
 * step, and lets the judges (admins and Staff) settle a dispute. Every rule
 * that matters lives in the database's functions; what is here is what the
 * pages need to show it and to say it in Thai or English.
 */
import { SUPABASE_URL } from "@/lib/supabase/config";

export type Lang = "th" | "en";
export type Category = "ticket" | "collect" | "service" | "other";
export type Delivery = "meet" | "post" | "online";
export type DealStatus =
  | "asked" | "accepted" | "paid" | "confirmed" | "sent" | "done"
  | "declined" | "cancelled" | "lapsed" | "disputed";

export interface Listing {
  id: number;
  seller: string;
  seller_character: number;
  seller_name: string;
  title: string;
  category: Category;
  price: number;
  qty: number;
  held: number;
  sold: number;
  details: string;
  delivery: Delivery[];
  event_at: string | null;
  face_value: number | null;
  photos: string[];
  og: string | null;
  status: "open" | "closed" | "hidden";
  hidden_reason: string | null;
  reports: number;
  created_at: string;
  updated_at: string;
  ends_at: string;
}

export interface Deal {
  id: number;
  listing_id: number;
  seller: string;
  buyer: string;
  buyer_character: number;
  buyer_name: string;
  qty: number;
  unit_price: number;
  total: number;
  note: string;
  status: DealStatus;
  pay_to: string | null;
  pay_name: string | null;
  hold_until: string | null;
  slip_path: string | null;
  slip_ref: string | null;
  slip_dup: boolean;
  slip_gone_at: string | null;
  sent_note: string | null;
  dispute_reason: string | null;
  disputed_by: string | null;
  disputed_from: DealStatus | null;
  settled_note: string | null;
  asked_at: string;
  accepted_at: string | null;
  paid_at: string | null;
  confirmed_at: string | null;
  sent_at: string | null;
  done_at: string | null;
  closed_at: string | null;
  updated_at: string;
}

/** What anybody may read about a trader: counts, never who. */
export interface Trader {
  user_id: string;
  sold: number;
  buyers: number;
  bought: number;
  good: number;
  bad: number;
  verified_days: number | null;
  disputes: number;
  banned: boolean;
}

export const LISTING_COLUMNS =
  "id,seller,seller_character,seller_name,title,category,price,qty,held,sold,details,delivery,"
  + "event_at,face_value,photos,og,status,hidden_reason,reports,created_at,updated_at,ends_at";

export const CATEGORIES: Category[] = ["ticket", "collect", "service", "other"];
export const DELIVERIES: Delivery[] = ["meet", "post", "online"];
export const MAX_PHOTOS = 6;
/** Six hours to send the slip once the seller accepts (v353), and its grace. */
export const HOLD_HOURS = 6;
export const HOLD_GRACE_MIN = 15;

const T = {
  ticket: { th: "บัตร / ตั๋ว", en: "Tickets" },
  collect: { th: "ของสะสม / มือสอง", en: "Collectibles & used" },
  service: { th: "งานวาด / บริการ", en: "Art & services" },
  other: { th: "อื่น ๆ", en: "Other" },
  meet: { th: "นัดรับ", en: "Meet up" },
  post: { th: "ส่งพัสดุ", en: "By post" },
  online: { th: "ส่งออนไลน์ / โอนสิทธิ์ในแอป", en: "Online / transfer in app" },
} as const;

export const categoryLabel = (c: Category, lang: Lang) => T[c][lang];
export const deliveryLabel = (d: Delivery, lang: Lang) => T[d][lang];

/** How many are still for sale. */
export const left = (l: Pick<Listing, "qty" | "held" | "sold">) => Math.max(0, l.qty - l.held - l.sold);

/** Is it up for sale right now: open, before its date, something left. */
export function forSale(l: Listing, now = Date.now()): boolean {
  return l.status === "open" && Date.parse(l.ends_at) > now && left(l) > 0;
}

/** The tag on a card's picture: sold, reserved, or nothing. */
export function saleState(l: Listing, now = Date.now()): "sale" | "reserved" | "sold" | "ended" {
  if (l.status !== "open" || Date.parse(l.ends_at) <= now) return l.sold > 0 && left(l) === 0 ? "sold" : "ended";
  if (left(l) > 0) return "sale";
  return l.held > 0 ? "reserved" : "sold";
}

export const fmtBaht = (n: number, cents = false) =>
  `฿${n.toLocaleString("en-US", cents ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : undefined)}`;

const TH_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A day as Bangkok sees it: "20 ธ.ค. 2026" or "20 Dec 2026", with the time if asked. */
export function fmtDay(iso: string, lang: Lang, withTime = false): string {
  const d = new Date(Date.parse(iso) + 7 * 3600e3);
  const day = `${d.getUTCDate()} ${(lang === "th" ? TH_MONTHS : EN_MONTHS)[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  if (!withTime) return day;
  return `${day} · ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

/** The time only, Bangkok's: "21:30". */
export function fmtClock(iso: string): string {
  const d = new Date(Date.parse(iso) + 7 * 3600e3);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

/* ── pictures ─────────────────────────────────────────────────────────────── */

export const photoUrl = (path: string) =>
  `${SUPABASE_URL}/storage/v1/object/public/bazaar/${path.split("/").map(encodeURIComponent).join("/")}`;

/** A new file name in the member's own folder, in the shape v353 accepts. */
export function newPath(uid: string, ext: "webp" | "jpg" | "png", kind = "p"): string {
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
  return `${uid}/${kind}-${Date.now().toString(36)}-${rand}.${ext}`;
}

/* ── words for game goods (the database has the same list) ────────────────── */

const GAME_WORDS = /(\bgil\b|กิล|popoto|โปโปโต|\bhq popoto|casino ?coin|คาสิโนคอยน์|\brmt\b|\bcarry\b|แครี่|แคร์รี่|พาลงดัน|รับจ้างลงดัน|ขายไอดี|ขายตัวละคร|mog ?station|mogstation)/i;
export const hasGameWords = (s: string) => GAME_WORDS.test(s.toLowerCase());

/* ── PromptPay ─────────────────────────────────────────────────────────────── */

/** CRC-16/CCITT-FALSE, the checksum EMVCo QR codes end in. */
export function crc16(s: string): string {
  let crc = 0xffff;
  for (const b of new TextEncoder().encode(s)) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

const tlv = (tag: string, value: string) => `${tag}${String(value.length).padStart(2, "0")}${value}`;

/** Digits only. */
export const digits = (s: string) => s.replace(/\D/g, "");

/** Is it a PromptPay the database takes: a phone (10), an id (13) or an e-wallet (15). */
export const validPromptpay = (s: string) => /^(\d{10}|\d{13}|\d{15})$/.test(digits(s));

/**
 * The Thai QR payment payload for a PromptPay with the amount in it, which
 * every Thai bank app scans. A phone number goes in as 0066 and the rest of
 * the number; an id and an e-wallet go in as they are.
 */
export function promptpayPayload(id: string, amount: number): string {
  const n = digits(id);
  const target = n.length >= 15 ? tlv("03", n)
    : n.length >= 13 ? tlv("02", n)
      : tlv("01", `0000000000000${n.replace(/^0/, "66")}`.slice(-13));
  const body = tlv("00", "01")
    + tlv("01", "12")
    + tlv("29", tlv("00", "A000000677010111") + target)
    + tlv("58", "TH")
    + tlv("53", "764")
    + tlv("54", amount.toFixed(2))
    + "6304";
  return body + crc16(body);
}

/** A number shown to a buyer: 081-234-5678, or the id in groups. */
export function fmtPromptpay(id: string): string {
  const n = digits(id);
  if (n.length === 10) return `${n.slice(0, 3)}-${n.slice(3, 6)}-${n.slice(6)}`;
  if (n.length === 13) return `${n[0]}-${n.slice(1, 5)}-${n.slice(5, 10)}-${n.slice(10, 12)}-${n[12]}`;
  return n;
}

/** Hidden but for the last four, for the seller's own form. */
export const maskPromptpay = (id: string) => {
  const n = digits(id);
  return `${"x".repeat(Math.max(0, n.length - 4))}${n.slice(-4)}`.replace(/^(x{3})(x{3})/, "$1-$2-");
};

/**
 * The transaction reference on a Thai bank slip's small QR: tag 00 holds the
 * slip's own fields, and its tag 02 is the reference. Anything else (a
 * different QR on the picture, a wrong checksum) gives null: the reference is
 * a flag for the seller, never a reason to refuse a slip.
 */
export function slipRef(qr: string | null | undefined): string | null {
  if (!qr) return null;
  const read = (s: string): Map<string, string> | null => {
    const out = new Map<string, string>();
    let i = 0;
    while (i < s.length) {
      const tag = s.slice(i, i + 2);
      const len = Number(s.slice(i + 2, i + 4));
      if (!/^\d{2}$/.test(tag) || !Number.isInteger(len) || i + 4 + len > s.length) return null;
      out.set(tag, s.slice(i + 4, i + 4 + len));
      i += 4 + len;
    }
    return out;
  };
  const top = read(qr.trim());
  const inner = top?.get("00");
  const ref = inner ? read(inner)?.get("02") : undefined;
  return ref && /^[A-Za-z0-9]{6,64}$/.test(ref) ? ref : null;
}

/* ── where a deal stands, for whoever is looking ─────────────────────────── */

export type Role = "buyer" | "seller" | "judge";

/** The four marks along the top of a deal: asked, paying, waiting, received. */
export function stepOf(status: DealStatus, from?: DealStatus | null): 0 | 1 | 2 | 3 {
  const s = status === "disputed" && from ? from : status;
  if (s === "asked" || s === "declined") return 0;
  if (s === "accepted" || s === "lapsed" || s === "cancelled") return 1;
  if (s === "paid" || s === "confirmed" || s === "sent") return 2;
  return 3;
}

/** Is it this person's turn, and to do what. */
export function todo(d: Pick<Deal, "status">, role: Role):
  | "accept" | "pay" | "confirm" | "send" | "receive" | "wait" | "settle" | "rate" | "none" {
  switch (d.status) {
    case "asked": return role === "seller" ? "accept" : "wait";
    case "accepted": return role === "buyer" ? "pay" : "wait";
    case "paid": return role === "seller" ? "confirm" : "wait";
    case "confirmed": return role === "seller" ? "send" : role === "buyer" ? "receive" : "wait";
    case "sent": return role === "buyer" ? "receive" : "wait";
    case "disputed": return role === "judge" ? "settle" : "wait";
    case "done": return role === "judge" ? "none" : "rate";
    default: return "none";
  }
}

export const live = (s: DealStatus) =>
  s === "asked" || s === "accepted" || s === "paid" || s === "confirmed" || s === "sent" || s === "disputed";

/* ── what the database says, in words ─────────────────────────────────────── */

const ERR: Record<string, { th: string; en: string }> = {
  signin: { th: "เข้าสู่ระบบก่อน", en: "Sign in first." },
  verify: { th: "ต้องยืนยันตัวละครก่อนจึงซื้อขายได้", en: "Verify your character to trade." },
  banned: { th: "บัญชีนี้ถูกพักจากตลาด", en: "This account is suspended from the market." },
  promptpay: { th: "เบอร์ PromptPay ต้องเป็นเบอร์โทร 10 หลัก เลขบัตร 13 หลัก หรือ e-Wallet 15 หลัก", en: "PromptPay must be a 10-digit phone, a 13-digit ID or a 15-digit e-wallet." },
  account_name: { th: "ใส่ชื่อบัญชีตามที่แอปธนาคารแสดง", en: "Enter the account name your bank app shows." },
  payout_first: { th: "ใส่ PromptPay สำหรับรับเงินก่อน", en: "Add your PromptPay first." },
  category: { th: "เลือกหมวด", en: "Pick a category." },
  title: { th: "ชื่อสินค้า 3–90 ตัวอักษร", en: "The title needs 3–90 characters." },
  details: { th: "รายละเอียดยาวเกิน 2,000 ตัวอักษร", en: "Details are over 2,000 characters." },
  game_goods: { th: "ขายของในเกม (gil ไอเทม พาลงดัน) หรือ popoto เป็นเงินบาทไม่ได้", en: "Game goods (gil, items, carries) and popoto cannot be sold for baht." },
  price: { th: "ราคา 1–1,000,000 บาท", en: "Price must be ฿1–1,000,000." },
  qty: { th: "จำนวนไม่ถูกต้อง หรือเหลือไม่พอ", en: "That quantity is not available." },
  delivery: { th: "เลือกวิธีส่งของอย่างน้อย 1 แบบ", en: "Pick at least one way to deliver." },
  face_value: { th: "ราคาหน้าบัตรไม่ถูกต้อง", en: "The face value is not valid." },
  photos: { th: "ใส่รูป 1–6 รูป", en: "Add 1–6 photos." },
  event_date: { th: "ใส่วันงานที่ยังมาไม่ถึง", en: "Enter an event date that is still ahead." },
  mask: { th: "ปิด QR / บาร์โค้ดบนรูปบัตร แล้วติ๊กยืนยันก่อน", en: "Cover the ticket's QR / barcode and tick to confirm." },
  too_many_open: { th: "เปิดประกาศพร้อมกันได้ไม่เกิน 10 อัน", en: "At most 10 open listings at a time." },
  too_many_today: { th: "วันนี้ลงประกาศครบ 20 อันแล้ว", en: "You have posted 20 listings today." },
  not_yours: { th: "ไม่ใช่ของคุณ", en: "That isn't yours." },
  not_open: { th: "ประกาศนี้ปิดแล้ว", en: "This listing has closed." },
  qty_below_taken: { th: "จำนวนน้อยกว่าที่จอง/ขายไปแล้ว", en: "Less than already reserved or sold." },
  no_listing: { th: "ไม่พบประกาศ", en: "Listing not found." },
  own_listing: { th: "ซื้อหรือแจ้งประกาศของตัวเองไม่ได้", en: "That's your own listing." },
  reason: { th: "บอกเหตุผลสั้น ๆ", en: "Give a short reason." },
  note: { th: "ข้อความยาวเกินไป", en: "That note is too long." },
  too_many_unpaid: { th: "มีดีลที่ยังไม่โอนอยู่ 3 ดีลแล้ว จบดีลเก่าก่อน", en: "You have 3 unpaid deals. Finish one first." },
  already_asked: { th: "คุณขอซื้อชิ้นนี้ไว้แล้ว", en: "You already asked for this." },
  no_deal: { th: "ไม่พบดีลนี้", en: "Deal not found." },
  not_now: { th: "ขั้นนี้ทำตอนนี้ไม่ได้ ลองโหลดหน้าใหม่", en: "That step isn't open now. Reload the page." },
  lapsed: { th: "หมดเวลาโอนแล้ว ดีลนี้หลุดไป", en: "The time to pay ran out." },
  slip: { th: "อัปโหลดสลิปไม่สำเร็จ", en: "The slip upload failed." },
  message: { th: "ข้อความว่างหรือยาวเกินไป", en: "That message is empty or too long." },
  slow_down: { th: "ส่งข้อความเร็วเกินไป รอสักครู่", en: "Too many messages. Wait a moment." },
  rating: { th: "เลือกถูกใจหรือไม่ถูกใจ", en: "Pick good or bad." },
  rated: { th: "ให้คะแนนดีลนี้ไปแล้ว", en: "You already rated this deal." },
  judges_only: { th: "เฉพาะแอดมินและ Staff", en: "Admins and Staff only." },
  bad_step: { th: "คำสั่งไม่ถูกต้อง", en: "Unknown step." },
  not_found: { th: "ไม่พบข้อความหรือประกาศนี้ ลองโหลดหน้าใหม่", en: "Not found. Reload the page." },
  talk_closed: { th: "ประกาศนี้ปิดแล้ว อ่านย้อนหลังได้อย่างเดียว", en: "This listing has closed; the conversation is read-only." },
  pictures: { th: "แนบรูปได้ไม่เกิน 4 รูป", en: "Up to 4 pictures." },
};

/** A database error in words: "bazaar:<code>" becomes a sentence. */
export function errorText(e: { message?: string } | null | undefined, lang: Lang): string {
  const code = /bazaar:([a-z_]+)/.exec(e?.message ?? "")?.[1];
  if (code && ERR[code]) return ERR[code][lang];
  if (/Failed to fetch|NetworkError/i.test(e?.message ?? "")) {
    return lang === "th" ? "เชื่อมต่อไม่ได้ ลองใหม่อีกครั้ง" : "Could not connect. Try again.";
  }
  return lang === "th" ? "ทำไม่สำเร็จ ลองใหม่อีกครั้ง" : "That didn't work. Try again.";
}

const STATUS: Record<DealStatus, { th: string; en: string }> = {
  asked: { th: "รอผู้ขายตอบรับ", en: "Waiting for the seller" },
  accepted: { th: "รอโอนเงิน", en: "Waiting for payment" },
  paid: { th: "รอผู้ขายเช็กเงิน", en: "Seller checking payment" },
  confirmed: { th: "รอส่งของ", en: "Waiting for delivery" },
  sent: { th: "ส่งของแล้ว", en: "On its way" },
  done: { th: "จบดีลแล้ว", en: "Done" },
  declined: { th: "ผู้ขายไม่ขาย", en: "Declined" },
  cancelled: { th: "ยกเลิกแล้ว", en: "Cancelled" },
  lapsed: { th: "หมดเวลา", en: "Timed out" },
  disputed: { th: "แอดมินกำลังดู", en: "With an admin" },
};
export const statusLabel = (s: DealStatus, lang: Lang) => STATUS[s][lang];
