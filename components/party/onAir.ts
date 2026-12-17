"use client";

/*
 * Which parties have somebody on air, for the whole page (v356).
 *
 * One answer shared by everything that wants it: the red dot on the Party
 * finder tab, which is on every page, and the board, which needs the views
 * themselves. One copy and one timer, however many of them are mounted, and
 * the timer runs at the pace of the most eager of them — a minute while the
 * board is open, three otherwise. Kept apart from PartyLive so the tab bar
 * does not carry the player's code to every page.
 *
 * Nothing at all is asked once the site has said it has no Twitch (no app yet,
 * or v356 not run): the dot is not worth a request a page until there is
 * something it could ever show.
 */

import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { LiveView } from "@/lib/party-stream";

export interface LiveState {
  /** False until the site has a Twitch app: then nothing here is drawn at all. */
  on: boolean;
  parties: Record<string, LiveView[]>;
  /** Which fight each room on air is (its content key), for pages that are not the room. */
  rooms?: Record<string, string>;
  /** The member in each picture, by character id: their name and the job they sit as. */
  who?: Record<string, { name: string; job: string | null }>;
}

const NONE: LiveState = { on: false, parties: {} };

/** One stream on air in a fight, wherever it is being played. */
export interface FightStream { party: string; view: LiveView; name: string; job: string | null }

/** Every stream on air in this fight, most watched first. */
export function streamsOf(s: LiveState, contentKey: string | null | undefined): FightStream[] {
  if (!contentKey) return [];
  return Object.entries(s.rooms ?? {})
    .filter(([, key]) => key === contentKey)
    .flatMap(([party]) => (s.parties[party] ?? []).map((view) => ({
      party, view,
      name: s.who?.[view.characterId]?.name || view.channel,
      job: s.who?.[view.characterId]?.job ?? null,
    })))
    .sort((a, b) => b.view.viewers - a.view.viewers);
}

let state: LiveState = NONE;
let off = false;
let last = 0;
let asking: Promise<void> | null = null;
// Each request's number, and the newest one whose answer was used: an older
// answer that arrives late must not undo a newer one (a fresh ask after a claim).
let issued = 0;
let applied = 0;
const listeners = new Set<() => void>();
const paces = new Map<symbol, number>();
let timer: number | undefined;

const pace = () => Math.min(...paces.values());

async function ask(fresh = false, key?: string): Promise<void> {
  if (off || typeof document === "undefined") return;
  if (document.visibilityState === "hidden" && !fresh) return;
  if (asking && !fresh) return asking;
  last = Date.now();
  const mine = ++issued;
  const run = (async () => {
    try {
      // A fresh copy only right after this browser changed something; the
      // shared minute-old one is right for everybody else.
      const r = await fetch(fresh ? `/api/twitch/live?fresh=${encodeURIComponent(key ?? String(last))}` : "/api/twitch/live");
      if (!r.ok) return;
      const body = await r.json() as LiveState;
      if (mine < applied) return;
      applied = mine;
      state = { on: !!body.on, parties: body.parties ?? {}, rooms: body.rooms ?? {}, who: body.who ?? {} };
      if (!state.on) off = true;
      listeners.forEach((f) => f());
    } catch { /* keep what was there: a dropped minute is not worth a message */ }
  })();
  asking = run;
  try { await run; } finally { if (asking === run) asking = null; }
}

// Checked every fifteen seconds and asked only when the pace says so: cheaper
// than juggling a timer for each watcher, and nothing goes over the wire.
const tick = () => { if (paces.size && Date.now() - last >= pace()) void ask(); };
const back = () => { if (document.visibilityState === "visible") tick(); };

function watch(id: symbol, every: number) {
  paces.set(id, every);
  if (timer === undefined) {
    timer = window.setInterval(tick, 15_000);
    document.addEventListener("visibilitychange", back);
  }
  tick();
}

function unwatch(id: symbol) {
  paces.delete(id);
  if (paces.size || timer === undefined) return;
  window.clearInterval(timer);
  timer = undefined;
  document.removeEventListener("visibilitychange", back);
}

const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
const snapshot = () => state;
const serverSnapshot = () => NONE;

/**
 * Ask again now, past the shared copy: for whoever has just changed what is on
 * air. With a key, a fresh copy everybody asking about the same change shares
 * (a new line in a room's chat, v357): one trip to Twitch, not one a reader.
 */
export const askOnAirAgain = (key?: string) => { void ask(true, key); };

/*
 * A streamer's unanswered "which party is it?", folded away on a phone
 * (components/TwitchAsk): nothing floats over the page there, and the red dot
 * on the Party finder tab stands for it instead (his word, 2026-12-17:
 * "มือถือเหลือแค่จุดแดง"). Opening that tab opens the question again.
 */
let askWaiting = false;
const askListeners = new Set<() => void>();
export function setAskWaiting(on: boolean) {
  if (askWaiting === on) return;
  askWaiting = on;
  askListeners.forEach((f) => f());
}
const askSubscribe = (f: () => void) => { askListeners.add(f); return () => { askListeners.delete(f); }; };
/** Whether the Party finder tab should carry the streamer's folded question. */
export const useAskWaiting = () => useSyncExternalStore(askSubscribe, () => askWaiting, () => false);

/** The parties on air, refreshed every `every` ms at most while the tab is in view. */
export function useOnAir(every: number): LiveState & { again: () => void } {
  useEffect(() => {
    const id = Symbol("on-air");
    watch(id, every);
    return () => unwatch(id);
  }, [every]);
  const now = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const again = useCallback(() => askOnAirAgain(), []);
  return { ...now, again };
}
