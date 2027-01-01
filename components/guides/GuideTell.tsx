"use client";

import { useEffect, useRef, useState } from "react";
import { guideClips as cues, inLang, pictureUrl, type Ref } from "@/lib/guides";
import { useLang } from "@/lib/i18n";
import { twoOrbs } from "@/lib/guides/raidCues";
import styles from "./GuideReader.module.css";

export interface ReferenceMedia {
  original: string; width: number; height: number; url?: string; by?: string;
  gif?: string; poster?: string; name?: keyof typeof cues;
}
const byUrl = new Map((Object.keys(cues) as (keyof typeof cues)[]).map(name=>[cues[name].ref,name]));

export function referenceMedia(ref: Ref, fire: boolean): ReferenceMedia {
  if (ref.path === twoOrbs.path) return { original: ref.path, by: ref.by, url: ref.url, width: ref.w, height: ref.h };
  const original = pictureUrl(ref.path) ?? "";
  const name = !ref.by || !ref.url ? undefined : ref.url === cues["cyclonic-fire"].ref
    ? fire ? "cyclonic-fire" : "cyclonic-lightning" : byUrl.get(ref.url);
  if (!name) return { original, by: ref.by, url: ref.url, width: ref.w, height: ref.h };
  const cue = cues[name];
  const path = `/guides/tells/${name}`;
  return { ...cue, original: original || path + ".webp", gif: path + ".gif", poster: path + ".webp", name };
}

export default function GuideTell({ item, media, position, onOpen }: {
  position?: string;
  item: Ref; media: ReferenceMedia; onOpen: (src: string) => void;
}) {
  const { lang, t } = useLang();
  const { name, gif, poster, url, original, width, height } = media;
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(() => !!gif && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [missing, setMissing] = useState(false);
  const figure = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!gif || paused || !figure.current) return;
    let onScreen = false;
    const refresh = () => setVisible(onScreen && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      refresh();
    });
    observer.observe(figure.current);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [gif, paused]);

  const animated = !!gif && !missing;
  const src = (animated && (visible && !paused ? gif : poster)) || original;
  const author = animated ? media.by : item.by;
  const credit = animated ? inLang(lang, `ฟุตเทจจาก ${author}`, `Footage by ${author}`) : t("guide.refBy", { by: author ?? "" });
  const originalCaption = inLang(lang, item.say, item.say_en);
  // The original stills have extra gold circles and arrows. Those annotations
  // are absent from the gameplay footage.
  const caption = name === "cyclonic-fire" && animated
    ? inLang(lang, "มังกรไฟสีแดงวนรอบบอส ให้จับคู่รับ Stack", "Red fire dragon around the boss. Stack with your partner.")
    : name === "cyclonic-lightning" && animated
    ? inLang(lang, "มังกรสายฟ้าสีน้ำเงินวนรอบบอส ให้แยกยืน", "Blue lightning dragon around the boss. Spread out.")
    : animated ? originalCaption.replace(/ ?\((?:ในวงกลม|วงบน|วงล่าง|วง(?:สี)?ทอง(?:ขวา|ซ้าย)?|(?:left |right )?gold rings?|circled|(?:upper|lower) circle|ลูกศร(?:ซ้าย)?|(?:left )?arrows?)\)/gi, "")
      .replace(/(?: วงทอง|, gold ring)\)/g, ")").replace("(วงสีทอง ภาพนี้", "(ภาพนี้").replace("(gold ring; ", "(")
    : originalCaption;

  return (
    <figure ref={figure} className="min-w-0">
      {position && (
        <div className="mb-2 flex items-baseline gap-2 text-read leading-relaxed text-ink">
          <b className="shrink-0 font-data text-ui tabular-nums text-gold">{position}</b>
          <span>{caption}</span>
        </div>
      )}
      <button type="button" onClick={() => onOpen(src)} aria-label={t("guide.enlarge")}
              className="block w-full cursor-zoom-in rounded-lg text-left">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={caption || t("guide.watch")} width={width} height={height}
             loading="lazy" decoding="async" onError={() => setMissing(true)}
             style={{ aspectRatio: missing ? `${item.w} / ${item.h}` : `${width} / ${height}` }}
             className="block h-auto w-full rounded-lg border border-line bg-black" />
      </button>
      <figcaption className="mt-1.5 text-read leading-relaxed text-ink">
        {!position && caption}
        <div className={styles.source}>
          {author && (url ? (
            <a href={missing ? item.url : url} target="_blank" rel="noopener noreferrer"
               className="font-data text-ui text-muted underline decoration-line underline-offset-2 hover:text-accent">
              {credit} ↗
            </a>
          ) : <span className="font-data text-ui text-muted">{credit}</span>)}
          {animated && (
            <button type="button" onClick={() => setPaused(!paused)}>
              {paused ? inLang(lang, "เล่น GIF", "Play GIF") : inLang(lang, "ภาพนิ่ง", "Still frame")}
            </button>
          )}
        </div>
      </figcaption>
    </figure>
  );
}
