"use client";

/*
 * "Live in this fight": the streams on air in the fight a guide is about.
 *
 * The owner, 2026-12-17: somebody reading the guide should be one tap from
 * watching a member play it. Out of the same shared answer as the red dot on
 * the Party finder tab (components/party/onAir), so a guide costs nothing
 * extra to ask. On a computer a card opens the party's room, where it plays
 * beside the others in that room; on a phone it hands the stream to the Twitch
 * app, as the room itself does, which saves a tap on the screen where taps
 * cost most.
 *
 * One row that scrolls sideways, small cards, and nothing at all when nobody
 * is on: a guide is for reading, and this must not push it down for long.
 */

import Link from "next/link";
import JobIcon from "@/components/JobIcon";
import { useIsPhone } from "@/components/ui/Modal";
import { useLang } from "@/lib/i18n";
import { channelUrl } from "@/lib/party-stream";
import { streamsOf, useOnAir } from "@/components/party/onAir";

export default function GuideLive({ contentKey }: { contentKey: string | null | undefined }) {
  const { t } = useLang();
  const phone = useIsPhone();
  // Two minutes: a guide is read for a long time, and a stream that has just
  // started can wait that long to be noticed.
  const onAir = useOnAir(120_000);
  const list = streamsOf(onAir, contentKey);
  if (!onAir.on || !list.length) return null;

  return (
    <section aria-label={t("live.guideHeading", { n: list.length })} className="mt-4">
      <h2 className="flex items-center gap-2 font-data text-ui uppercase tracking-[0.14em] text-ink">
        <span aria-hidden className="relative inline-flex size-2 shrink-0">
          <span className="absolute inset-0 animate-ping rounded-full bg-chili/60 motion-reduce:hidden" />
          <span className="relative size-2 rounded-full bg-chili" />
        </span>
        {t("live.guideHeading", { n: list.length })}
      </h2>
      <ul className="-mx-1 mt-2 flex snap-x gap-2 overflow-x-auto px-1 pb-1.5">
        {list.map(({ party, view, name, job }) => {
          const inner = (
            <>
              <span className="relative h-[54px] w-24 shrink-0 overflow-hidden rounded-md bg-black">
                {view.thumb
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={view.thumb} alt="" loading="lazy" decoding="async"
                         className="absolute inset-0 size-full object-cover" />
                  : <span aria-hidden className="absolute inset-0 bg-gradient-to-br from-[#9146FF]/40 to-black" />}
                <span className="absolute left-1 top-1 rounded bg-chili px-1 font-data text-label font-bold leading-4 text-white">
                  LIVE
                </span>
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="flex min-w-0 items-center gap-1.5">
                  {job && <JobIcon job={job} size={18} />}
                  <span className="min-w-0 truncate text-read text-ink">{name}</span>
                </span>
                <span className="truncate font-data text-meta text-muted">
                  {t("live.viewers", { n: view.viewers })} · {phone ? t("live.openTwitch") : t("live.guideWatch")}
                </span>
              </span>
            </>
          );
          const box = "flex min-h-[3.6rem] w-64 items-center gap-2 rounded-lg border border-line bg-surface p-1.5 no-underline transition-colors hover:border-chili/70 active:border-chili";
          return (
            <li key={`${party}:${view.characterId}`} className="shrink-0 snap-start">
              {phone
                ? <a href={channelUrl(view.login)} target="_blank" rel="noopener noreferrer" className={box}>{inner}</a>
                : <Link href={`/party?p=${party}`} className={box}>{inner}</Link>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
