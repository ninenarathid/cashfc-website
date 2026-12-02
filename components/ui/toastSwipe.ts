"use client";

import type { PointerEvent } from "react";

/**
 * Putting a toast away, whichever way a hand tries it.
 *
 * Radix owns the swipe to the right (the Provider's swipeDirection), and it
 * starts that swipe from a pointer press anywhere on the card, the ✕ and the
 * button included. With a mouse its threshold is two pixels, so a click on the
 * ✕ that drifted three pixels rightwards became the start of a swipe, the swipe
 * swallowed the click, and the card stayed (seen 2026-12-02). A mouse press on
 * either of them is a press and nothing else: spread this onto both. A finger
 * is left alone, because Radix gives it ten pixels before a swipe begins (a
 * tap survives that), and a thumb on a phone throws the card from wherever it
 * lands, the button in the middle of it included.
 */
export const pressOnly = {
  onPointerDown: (e: PointerEvent) => { if (e.pointerType === "mouse") e.stopPropagation(); },
};

/**
 * On every card's root.
 *
 * `!pointer-events-auto`: a card already up when a dialog opens is given an
 * inline `pointer-events: none` by Radix's layering (it sits under the modal's
 * layer), so nothing on it could be pressed, the ✕ included, until the dialog
 * shut (seen 2026-12-02). Toasts are meant to be answered over a dialog, and
 * Radix already counts their column as part of it, so pressing one does not
 * shut the dialog. Important, to beat the inline style. Aqua's card, whose root
 * lets the pointer through on purpose, puts it on the card inside instead.
 *
 * `touch-pan-y` gives a sideways thumb to the swipe instead of to the browser,
 * which may otherwise take it for a pan and cancel it; up and down still
 * scroll the page. `select-none` keeps a mouse drag from painting the line.
 */
export const TOAST_HANDS = "!pointer-events-auto touch-pan-y select-none";

/** Past this far, a swipe is meant: the same figure Radix uses to the right. */
const AWAY = 50;

/**
 * And the swipe to the left, which Radix cannot do alongside its own.
 *
 * On a phone the card spans the screen, and a thumb throws it whichever way it
 * likes; only one of the two used to work. Radix gives up its own swipe as soon
 * as a press heads left, so the two never fight over one gesture.
 *
 * Moved by `translate` rather than `transform`: the ultra card's shake holds its
 * last `transform` frame for as long as it is up, and would pin the card in
 * place under anything set inline.
 *
 * Not a hook, so the ordinary card can take it inside the host's map: what a
 * gesture has done so far is kept against the card's own element, which also
 * keeps it through a render that lands mid-swipe.
 */
type Gesture = { x: number; y: number; dx: number; on: boolean };
const gestures = new WeakMap<HTMLElement, Gesture>();

export function swipeLeft(onClose: () => void) {
  const settle = (el: HTMLElement, away: boolean) => {
    el.style.transition = "translate 200ms ease-out, opacity 200ms ease-out";
    if (away) {
      el.style.translate = "-110% 0";
      el.style.opacity = "0";
      setTimeout(onClose, 200);
    } else {
      el.style.translate = "";
      setTimeout(() => { el.style.transition = ""; }, 200);
    }
  };

  const done = (el: HTMLElement) => {
    const s = gestures.get(el);
    gestures.delete(el);
    return s?.on ? s : null;
  };

  return {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (e.button !== 0) return;
      gestures.set(e.currentTarget, { x: e.clientX, y: e.clientY, dx: 0, on: false });
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const el = e.currentTarget;
      const s = gestures.get(el);
      if (!s) return;
      const dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (!s.on) {
        const buf = e.pointerType === "touch" ? 10 : 4;
        if (Math.abs(dx) < buf && Math.abs(dy) < buf) return;
        // Rightwards is Radix's; up or down is somebody scrolling the page.
        if (dx > -buf || Math.abs(dy) > Math.abs(dx)) { gestures.delete(el); return; }
        s.on = true;
        // On what was pressed, as Radix does: Aqua's card has a root that
        // lets the pointer through, and the moves still bubble up to it.
        (e.target as Element).setPointerCapture(e.pointerId);
        el.style.transition = "";
      }
      s.dx = Math.min(0, dx);
      el.style.translate = `${s.dx}px 0`;
    },
    onPointerUp(e: PointerEvent<HTMLElement>) {
      const s = done(e.currentTarget);
      if (s) settle(e.currentTarget, s.dx < -AWAY);
    },
    onPointerCancel(e: PointerEvent<HTMLElement>) {
      if (done(e.currentTarget)) settle(e.currentTarget, false);
    },
  };
}
