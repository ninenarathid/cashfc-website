"use client";

/**
 * Pictures for the flea market, made in the browser before they leave it.
 *
 * Redrawing a photo on a canvas is what strips its EXIF (a phone's photo
 * carries where it was taken), and it is where a ticket's QR is blacked out:
 * the boxes are painted into the pixels, so the original with the QR on it
 * never reaches the site at all. A listing's first picture also gets a
 * 1200x630 copy for shared links, the whole photo laid over a blurred
 * stretch of itself so nothing of it is cropped away in a LINE or Discord card.
 */
import { slipRef } from "@/lib/bazaar";

/** A box to black out, in fractions of the picture (0..1). */
export interface Mask { x: number; y: number; w: number; h: number }

const MAX_SIDE = 1600;

export async function readImage(file: Blob): Promise<HTMLImageElement> {
  // The address stays alive: the form shows the picture by it until it is sent.
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  try {
    await img.decode();
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
  return img;
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) throw new Error("no canvas");
  return { c, g };
}

/** WebP where the browser writes it (Safari may not), JPEG otherwise. */
async function encode(c: HTMLCanvasElement, quality = 0.84): Promise<{ blob: Blob; ext: "webp" | "jpg" }> {
  const webp = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", quality));
  if (webp && webp.type === "image/webp") return { blob: webp, ext: "webp" };
  const jpg = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", quality));
  if (!jpg) throw new Error("could not encode");
  return { blob: jpg, ext: "jpg" };
}

/** The photo at most 1600 px on its long side, the boxes painted on, ready to upload. */
export async function prepare(img: HTMLImageElement, masks: Mask[] = []) {
  const s = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * s));
  const h = Math.max(1, Math.round(img.naturalHeight * s));
  const { c, g } = canvas(w, h);
  g.drawImage(img, 0, 0, w, h);
  g.fillStyle = "#0b0d10";
  for (const m of masks) g.fillRect(Math.floor(m.x * w), Math.floor(m.y * h), Math.ceil(m.w * w), Math.ceil(m.h * h));
  return encode(c);
}

/** The shared-link picture: 1200x630, the whole photo over a blurred fill of itself. */
export async function linkCard(img: HTMLImageElement, masks: Mask[] = []) {
  // The cover as uploaded, boxes and all, so the card shows exactly that.
  const flat = canvas(img.naturalWidth, img.naturalHeight);
  flat.g.drawImage(img, 0, 0);
  flat.g.fillStyle = "#0b0d10";
  for (const m of masks) {
    flat.g.fillRect(Math.floor(m.x * img.naturalWidth), Math.floor(m.y * img.naturalHeight),
      Math.ceil(m.w * img.naturalWidth), Math.ceil(m.h * img.naturalHeight));
  }
  const W = 1200, H = 630;
  const { c, g } = canvas(W, H);
  const iw = img.naturalWidth, ih = img.naturalHeight;
  const cover = Math.max(W / iw, H / ih);
  g.filter = "blur(28px) brightness(0.55)";
  g.drawImage(flat.c, (W - iw * cover) / 2 - 40, (H - ih * cover) / 2 - 40, iw * cover + 80, ih * cover + 80);
  g.filter = "none";
  const fit = Math.min(W / iw, H / ih);
  g.drawImage(flat.c, (W - iw * fit) / 2, (H - ih * fit) / 2, iw * fit, ih * fit);
  return encode(c, 0.82);
}

/** A slip, made smaller and re-encoded; and the reference read off its QR if the phone can. */
export async function prepareSlip(file: File): Promise<{ blob: Blob; ext: "webp" | "jpg"; ref: string | null }> {
  const img = await readImage(file);
  const s = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * s));
  const h = Math.max(1, Math.round(img.naturalHeight * s));
  const { c, g } = canvas(w, h);
  g.drawImage(img, 0, 0, w, h);
  let ref: string | null = null;
  try {
    // Only loaded here, for the one page that reads a slip.
    const { default: jsQR } = await import("jsqr");
    const px = g.getImageData(0, 0, w, h);
    ref = slipRef(jsQR(px.data, w, h, { inversionAttempts: "dontInvert" })?.data);
  } catch { /* a slip with no readable QR is still a slip */ }
  const out = await encode(c, 0.86);
  return { ...out, ref };
}
