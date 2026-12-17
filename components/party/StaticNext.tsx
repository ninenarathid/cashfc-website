"use client";

/*
 * A static's next session, in its room (see lib/static-next.ts).
 *
 * Everybody sees when the group meets next — the people who come to watch a
 * stream most of all (the owner, 2026-12-17: "คนที่จะมาดู live จะได้มาถูก
 * เวลา") — and, once that has gone by, that it has, rather than a date in
 * November read as if it were coming.
 *
 * The lead sets the next one here in two taps: the day (today, tomorrow, the
 * day after, or any date) and the hour, which starts on the group's usual one.
 * Saving can tell the room at the same time, "@ทุกคน รอบถัดไป …", which is
 * what the UCOB static's lead was writing by hand every day after moving the
 * start in the form.
 */

import { useState } from "react";
import { useLang } from "@/lib/i18n";
import { fmtDay, fmtTime, type Party } from "@/lib/party";
import { bangkokParts, fromBangkok, nextState, quickDays, usualTime } from "@/lib/static-next";
import { spanSay } from "@/components/party/PartyClock";

/** The one line: when, and how far off. Also the board row's label (see StaticWhenLabel). */
export default function StaticNext({ party, now, canEdit, onSave }: {
  party: Party;
  now: number;
  /** The lead or an admin: may move it. */
  canEdit: boolean;
  /** Moves the start, and tells the room when asked to. Answers an error, or null. */
  onSave: (startsAt: string, announce: boolean) => Promise<string | null>;
}) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const state = nextState(party, now);
  const when = `${fmtDay(party.startsAt)} · ${fmtTime(party.startsAt)}`;

  return (
    <div className={`rounded-xl border px-3 py-2.5 ${
      state === "past" ? "border-dashed border-line" : "border-steel/40 bg-steel/[0.07]"}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="flex min-w-0 flex-1 basis-56 flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className={`font-data text-ui ${state === "past" ? "text-muted" : "text-steel"}`}>
            {t(state === "past" ? "static.last" : state === "playing" ? "static.now" : "static.next")}
          </span>
          <span className={`font-data text-lead font-semibold tabular-nums ${state === "past" ? "text-muted" : "text-ink"}`}>
            {when}
          </span>
          <span className="text-read text-muted">
            {state === "ahead" ? t("static.in", { left: spanSay(party.startsAt, now, t) })
              : state === "past" ? t("static.notSet") : null}
          </span>
        </p>
        {canEdit && !open && (
          <button type="button" onClick={() => setOpen(true)}
                  className={`min-h-11 rounded-lg px-3.5 text-read font-semibold transition-colors sm:min-h-9 ${
                    state === "past" ? "bg-accent text-bg hover:bg-ink" : "border border-line text-ink hover:border-accent"}`}>
            {t("static.set")}
          </button>
        )}
      </div>
      {canEdit && open && (
        <Editor party={party} now={now} onCancel={() => setOpen(false)}
                onSave={async (at, announce) => {
                  const err = await onSave(at, announce);
                  if (!err) setOpen(false);
                  return err;
                }} />
      )}
    </div>
  );
}

function Editor({ party, now, onCancel, onSave }: {
  party: Party; now: number;
  onCancel: () => void;
  onSave: (startsAt: string, announce: boolean) => Promise<string | null>;
}) {
  const { t } = useLang();
  const [time, setTime] = useState(() => usualTime(party.startsAt));
  const days = quickDays(time, now);
  // The one already set, while it is still to come: the lead may only be
  // moving the hour. Otherwise the first day the usual hour is still ahead.
  const [date, setDate] = useState(() => (Date.parse(party.startsAt) > now
    ? bangkokParts(party.startsAt).date : days[0] ?? bangkokParts(now).date));
  const [announce, setAnnounce] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const at = fromBangkok(date, time);
  const ahead = !!at && Date.parse(at) > now;
  const today = bangkokParts(now).date;
  const tomorrow = bangkokParts(now + 86_400_000).date;
  const label = (d: string) => {
    const day = fmtDay(fromBangkok(d, "12:00") ?? "");
    return d === today ? t("static.today", { day }) : d === tomorrow ? t("static.tomorrow", { day }) : day;
  };

  const save = async () => {
    if (!at || !ahead) { setErr(t("static.errPast")); return; }
    setBusy(true); setErr(null);
    const e = await onSave(at, announce);
    setBusy(false);
    if (e) setErr(e);
  };

  return (
    <div className="mt-3 flex flex-col gap-3 border-t border-line pt-3">
      <div className="flex flex-col gap-1.5">
        <span className="font-data text-ui text-muted">{t("static.day")}</span>
        <div className="flex flex-wrap gap-1.5">
          {days.map((d) => (
            <button key={d} type="button" aria-pressed={date === d} onClick={() => setDate(d)}
                    className={`min-h-11 rounded-lg border px-3 text-read tabular-nums transition-colors sm:min-h-9 ${
                      date === d ? "border-accent bg-accent/15 text-accent" : "border-line text-ink hover:border-muted"}`}>
              {label(d)}
            </button>
          ))}
          <input type="date" value={date} min={today} onChange={(e) => e.target.value && setDate(e.target.value)}
                 aria-label={t("static.otherDay")}
                 className={`min-h-11 rounded-lg border bg-surface px-3 text-read text-ink sm:min-h-9 ${
                   days.includes(date) ? "border-line" : "border-accent"}`} />
        </div>
      </div>
      <label className="flex items-center gap-2.5">
        <span className="font-data text-ui text-muted">{t("static.time")}</span>
        <input type="time" value={time} onChange={(e) => e.target.value && setTime(e.target.value)}
               className="min-h-11 rounded-lg border border-line bg-surface px-3 text-read tabular-nums text-ink sm:min-h-9" />
        <span className="text-ui text-muted">{t("static.thaiTime")}</span>
      </label>
      <label className="flex min-h-11 cursor-pointer items-start gap-2.5 py-1">
        <input type="checkbox" checked={announce} onChange={(e) => setAnnounce(e.target.checked)} className="mt-1" />
        <span className="flex flex-col gap-0.5">
          <span className="text-read text-ink">{t("static.announceLabel")}</span>
          {at && <span className="text-ui text-muted">{t("static.announce", {
            text: t("static.announceText", { when: `${fmtDay(at)} · ${fmtTime(at)}` }) })}</span>}
        </span>
      </label>
      {err && <p role="alert" className="text-ui text-chili">{err}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={onCancel} disabled={busy}
                className="min-h-11 rounded-lg border border-line px-4 text-read text-ink/85 hover:border-accent disabled:opacity-60">
          {t("static.cancel")}
        </button>
        <button type="button" onClick={() => void save()} disabled={busy || !ahead}
                className="min-h-11 flex-1 rounded-lg bg-accent px-4 text-read font-semibold text-bg hover:bg-ink disabled:opacity-60 sm:flex-none">
          {at ? t("static.save", { when: `${fmtDay(at)} · ${fmtTime(at)}` }) : t("static.set")}
        </button>
      </div>
    </div>
  );
}

/** The board row's word before a static's date: next, now, or last. */
export function staticWhenKey(party: Party, now: number): "static.next" | "static.now" | "static.last" {
  const s = nextState(party, now);
  return s === "past" ? "static.last" : s === "playing" ? "static.now" : "static.next";
}
