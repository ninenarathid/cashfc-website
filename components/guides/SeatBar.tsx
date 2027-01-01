"use client";

import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import { SEATS, isParty, isSeat, seatColor, seatIcon, type Party, type Seat } from "@/lib/guides";
import styles from "./GuideReader.module.css";

const KEY = "cashfc_guide_slot";
const PARTY_KEY = "cashfc_guide_party";

/**
 * Which seat this reader plays, remembered per browser.
 *
 * The one thing somebody should never have to say twice: a healer opens every
 * guide as a healer. MT until they say otherwise.
 */
export function useSeat(): [Seat, (s: Seat) => void] {
  const [seat, setSeatState] = useState<Seat>("MT");
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(KEY);
      if (isSeat(saved)) setSeatState(saved);
    } catch { /* private window; MT it is */ }
  }, []);
  const setSeat = (s: Seat) => {
    setSeatState(s);
    try { window.localStorage.setItem(KEY, s); } catch { /* ignore */ }
  };
  return [seat, setSeat];
}

/** An alliance raid's party choice, handed down to wherever the seat is picked. */
export interface PartyPick { party: Party; parties: readonly Party[]; onParty: (p: Party) => void }

/** Which party of an alliance raid this reader plays in, remembered per browser. A until they say otherwise. */
export function useParty(): [Party, (p: Party) => void] {
  const [party, setPartyState] = useState<Party>("A");
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PARTY_KEY);
      if (isParty(saved)) setPartyState(saved);
    } catch { /* private window; A it is */ }
  }, []);
  const setParty = (p: Party) => {
    setPartyState(p);
    try { window.localStorage.setItem(PARTY_KEY, p); } catch { /* ignore */ }
  };
  return [party, setParty];
}

/**
 * The seats, under the guide's opening lines: eight, or the four of a
 * criterion dungeon's party.
 *
 * Eight across even on a phone (44px each on a 384px one, 41 on 360; 46
 * tall). It used to be pinned under the header to stay one tap away; the
 * fight's timeline docked at the bottom of the screen carries the seat now
 * (GuideTimeline, 2026-12-14), so this one stays where it is.
 */
export default function SeatBar(
  { seat, seats = SEATS, onSeat, party, parties, onParty }:
  {
    seat: Seat; seats?: readonly Seat[]; onSeat: (s: Seat) => void;
    /** An alliance raid's three parties, picked above the seats. */
    party?: Party; parties?: readonly Party[] | null; onParty?: (p: Party) => void;
  },
) {
  const { t } = useLang();
  return (
    <div className={styles.roles}>
      <div><strong>{t("guide.seat")}</strong><span>{t("guide.roleHint")}</span></div>
      <div>
        {parties && party && onParty && (
          <PartyRow party={party} parties={parties} onParty={onParty} className="mx-auto mb-1.5 max-w-xl sm:mb-2" />
        )}
        <SeatGrid seat={seat} seats={seats} onSeat={onSeat}
                  className={seats.length === 4 ? "mx-auto max-w-sm" : "mx-auto max-w-xl"} />
      </div>
    </div>
  );
}

/** The seats as one choice: the bar's, and the timeline's chooser (four to a row there). */
export function SeatGrid(
  { seat, seats = SEATS, onSeat, cols, className = "" }:
  { seat: Seat; seats?: readonly Seat[]; onSeat: (s: Seat) => void; cols?: 4; className?: string },
) {
  const { t } = useLang();
  const grid = cols === 4 ? "grid-cols-4 gap-1.5" : seats.length === 4 ? "grid-cols-4 gap-0.5 sm:gap-1" : "grid-cols-8 gap-0.5 sm:gap-1";
  return (
    <div role="radiogroup" aria-label={t("guide.seat")} className={`grid ${grid} ${className}`}>
      {seats.map((s) => {
        const on = s === seat;
        const c = seatColor(s);
        return (
          <button key={s} type="button" role="radio" aria-checked={on}
                  onClick={() => onSeat(s)}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-lg border transition-colors ${cols === 4 ? "min-h-12" : "min-h-[46px]"} ${on ? "text-ink" : "border-line bg-surface text-muted hover:border-line-strong hover:text-ink"}`}
                  style={on ? { borderColor: c, backgroundColor: `${c}33`, boxShadow: `inset 0 0 0 1px ${c}` } : undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={seatIcon(s)} alt="" width={20} height={20} decoding="async"
                 className={`size-5 rounded-[5px] ${on ? "" : "opacity-70 grayscale-[35%]"}`} />
            <span className="font-data text-label font-semibold leading-none">{s}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * An alliance raid's three parties as one choice, above the seats: which
 * party's spot each picture lights. Three across, as tall as a seat.
 */
export function PartyRow(
  { party, parties, onParty, className = "" }:
  { party: Party; parties: readonly Party[]; onParty: (p: Party) => void; className?: string },
) {
  const { t } = useLang();
  return (
    <div role="radiogroup" aria-label={t("guide.party")} className={`grid grid-cols-3 gap-1 ${className}`}>
      {parties.map((p) => {
        const on = p === party;
        return (
          <button key={p} type="button" role="radio" aria-checked={on}
                  onClick={() => onParty(p)}
                  className={`flex min-h-11 items-center justify-center gap-1.5 rounded-lg border transition-colors ${on ? "border-accent bg-accent/20 text-ink shadow-[inset_0_0_0_1px_var(--color-accent)]" : "border-line bg-surface text-muted hover:border-line-strong hover:text-ink"}`}>
            <span className="text-ui">{t("guide.partyWord")}</span>
            <span className="font-data text-title font-bold leading-none">{p}</span>
          </button>
        );
      })}
    </div>
  );
}
