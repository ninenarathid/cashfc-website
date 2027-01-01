"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAdmin } from "@/lib/admin";
import { useLang } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/client";
import Modal, { useIsPhone } from "@/components/ui/Modal";
import Skeleton from "@/components/ui/Skeleton";
import { streamsOf, useOnAir } from "@/components/party/onAir";
import {
  CATEGORIES, CATEGORY_LABEL, DEFAULT_SOURCE, EXPANSIONS, LIMITS, SHELF_LABEL, isCategory, isSlug, kindLabel, shelfKindOf, slugify,
  type Category, type ShelfKind, type DutyOption,
} from "@/lib/guides";
import {
  SHELF_COLUMNS, cardText, expansionsOf, matchesGuide, newestFirst, recentGuideIds, savageTiers, type ShelfGuide,
} from "@/lib/guides/shelf";
import styles from "./GuideShelf.module.css";

const KINDS: ShelfKind[] = ["extreme", "savage", "ultimate", "criterion", "chaotic", "other"];

export default function GuideShelf({ duties = [] }: { duties?: DutyOption[] }) {
  const { t } = useLang();
  const { isAdmin, realAdmin, ready } = useAdmin();
  const [rows, setRows] = useState<ShelfGuide[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [making, setMaking] = useState(false);

  const load = useCallback(async () => {
    const sb = createClient();
    if (!sb) { setFailed(true); return; }
    setFailed(false);
    const { data, error } = await sb.from("guides").select(SHELF_COLUMNS)
      .order("sort").order("name");
    if (error) { setFailed(true); return; }
    setRows(data as ShelfGuide[]);
  }, []);

  useEffect(() => { if (ready) void load(); }, [ready, realAdmin, load]);
  const visible = rows?.filter(g => g.published || isAdmin);

  return (
    <main className={styles.shelf} data-guide-page>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="site-title font-display font-semibold">{t("guide.title")}</h1>
        {isAdmin && (
          <button type="button" onClick={() => setMaking(true)}
                  className="min-h-11 rounded-lg bg-accent px-3.5 text-read font-semibold text-bg">
            + {t("guide.new")}
          </button>
        )}
      </div>

      {failed ? (
        <div className="mt-6 rounded-xl border border-dashed border-line p-8 text-center text-muted">
          {t("guide.loadFail")}{" "}
          <button type="button" onClick={() => void load()} className="min-h-11 text-accent underline underline-offset-2">
            {t("guide.retry")}
          </button>
        </div>
      ) : !visible ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-12 w-full sm:col-span-2" rounded="rounded-xl" />
          <Skeleton className="h-44 w-full" rounded="rounded-xl" />
          <Skeleton className="h-44 w-full" rounded="rounded-xl" />
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-line p-10 text-center text-muted">
          {t("guide.empty")}
        </div>
      ) : (
        <Catalogue rows={visible} duties={duties} />
      )}
      {making && <NewGuide existing={rows ?? []} onClose={() => setMaking(false)} />}
    </main>
  );
}

function Catalogue({ rows, duties }: { rows: ShelfGuide[]; duties: DutyOption[] }) {
  const { t } = useLang();
  const phone = useIsPhone();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [expansion, setExpansion] = useState("");
  const [history, setHistory] = useState<number[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const current = useRef<HTMLDetailsElement>(null);
  const onAir = useOnAir(180_000);

  useEffect(() => {
    const refresh = () => setHistory(recentGuideIds());
    refresh();
    window.addEventListener("pageshow", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  useEffect(() => {
    // Take slash before the site's window-level command palette. Ctrl/Cmd+K
    // still opens that palette, and a Thai keyboard's number row stays free.
    const focusSearch = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.defaultPrevented || e.isComposing || e.code.startsWith("Digit")
          || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[role="dialog"]')) return;
      const el = e.target;
      if (el instanceof HTMLElement && (el.isContentEditable || el.matches("input,textarea,select"))) return;
      e.preventDefault();
      e.stopPropagation();
      search.current?.focus();
      search.current?.select();
    };
    document.addEventListener("keydown", focusSearch);
    return () => document.removeEventListener("keydown", focusSearch);
  }, []);

  const kinds = KINDS.filter(c => rows.some(g => shelfKindOf(g) === c));
  const expansions = expansionsOf(rows);
  const term = query.trim();
  const filtered = !!(category || expansion || term);
  const matches = rows.filter(g =>
    (!category || shelfKindOf(g) === category) && (!expansion || g.expansion === expansion)
    && (!term || matchesGuide(g, term))
  );
  const tiers = savageTiers(matches);
  const latest = tiers.find(tier => tier.guides.some(g => g.published));
  const extreme = matches.filter(g => shelfKindOf(g) === "extreme").sort(newestFirst);
  const ultimate = matches.filter(g => shelfKindOf(g) === "ultimate").sort(newestFirst);
  const recent = history.flatMap(id => rows.find(g => g.published && g.id === id) ?? []);
  const picks = [latest?.guides, extreme, ultimate].flatMap(list => list?.find(g => g.published) ?? []);
  const highlights = recent.length ? recent : picks;
  const dutyByKey = new Map(duties.map(d => [d.key, d]));
  const banner = (g: ShelfGuide) => dutyByKey.get(g.content_key ?? "");
  const arena = latest?.name === "AAC Heavyweight" ? "/duty/legacy/aac-heavyweight-m1.webp"
    : latest && banner(latest.guides[0])?.art;
  const card = (g: ShelfGuide, compact = false) => (
    <GuideCard key={g.id} g={g} art={banner(g)} compact={compact} live={streamsOf(onAir, g.content_key).length} />
  );

  const jumpToTier = () => {
    const el = current.current;
    if (!el) return;
    el.open = true;
    el.querySelector("summary")?.focus({ preventScroll: true });
    el.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <>
      <div className={styles.search} role="search">
        <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="10.8" cy="10.8" r="7.2" /><path d="m16 16 5 5" />
        </svg>
        <input type="search" ref={search} value={query} onChange={e => setQuery(e.target.value)}
               aria-label={t("guide.search")} aria-keyshortcuts="/" autoComplete="off"
               placeholder={phone ? t("guide.search") : `${t("guide.search")} (${t("guide.searchHint")})`}
               onKeyDown={e => { if (e.key === "Escape") setQuery(""); }} />
        {query ? (
          <button type="button" aria-label={t("guide.clearSearch")}
                  onClick={() => { setQuery(""); search.current?.focus(); }}>✕</button>
        ) : <kbd aria-hidden>/</kbd>}
      </div>

      <div className={styles.filters}>
        <Filter label="Category" value={category} onChange={setCategory}
                options={kinds.map(k => ({ value: k, label: k === "criterion" ? "Criterion" : SHELF_LABEL[k] }))} />
        <Filter label="Expansion" value={expansion} onChange={setExpansion}
                options={expansions.map(x => ({ value: x, label: x }))} soon={!expansions.includes("Evercold")} />
      </div>

      {filtered ? (
        <div className={styles.results}>
          <span role="status">{matches.length ? t("guide.resultCount", { n: matches.length }) : t("guide.noResults")}</span>
          <button type="button" onClick={() => { setCategory(""); setExpansion(""); setQuery(""); }}>
            {t("guide.resetFilters")}
          </button>
        </div>
      ) : (
        <div className={styles.highlights}>
          {latest && (
            <section className={styles.feature}>
              {arena && <span aria-hidden className={styles.arena} style={{ backgroundImage: `url("${arena}")` }} />}
              <h2>CURRENT TIER{latest.patch && ` · Patch ${latest.patch}`}</h2>
              <p>{latest.name} (Savage)</p>
              <div className={styles.shortcuts}>
                {latest.guides.filter(g => g.published).map(g => (
                  <Link key={g.id} href={`/guides/${g.slug}`} title={g.name}>{g.short ?? g.name}</Link>
                ))}
              </div>
              <button type="button" onClick={jumpToTier}><span aria-hidden>→</span> {t("guide.viewTier")}</button>
            </section>
          )}
          {highlights.length > 0 && (
            <section className={styles.recent}>
              <div className="flex items-center justify-between gap-2">
                <h2>{recent.length ? "Recently Viewed" : t("guide.featured")}</h2>
                {recent.length > 0 && (
                  <button type="button" onClick={() => setShowHistory(true)}>{t("guide.viewAll")} →</button>
                )}
              </div>
              <div className={styles.recentGrid}>
                {highlights.slice(0, 3).map(g => card(g, true))}
              </div>
            </section>
          )}
        </div>
      )}

      {tiers.length > 0 && (
        <section className={styles.section}>
          <h2>Savage Raids <span>{tiers[0].expansion} {tiers[0].patch}</span></h2>
          {tiers.map((tier, i) => (
            <details key={`${tier.key}-${term}`} ref={tier === latest ? current : null}
                     className={styles.tier} open={i === 0 || !!term}>
              <summary>
                <span>{tier.patch && `Patch ${tier.patch} `}{tier.name}</span>
                <span>{tier.guides.length} {tier.guides.length === 1 ? "Fight" : "Fights"}</span>
              </summary>
              <div className={styles.floors}>{tier.guides.map(g => card(g))}</div>
            </details>
          ))}
        </section>
      )}

      {extreme.length > 0 && (
        <section className={styles.section}>
          <h2>Extreme <span>{expansionsOf(extreme).join(" · ")}</span></h2>
          <div className={styles.grid}>{extreme.map(g => card(g))}</div>
        </section>
      )}

      {ultimate.length > 0 && (
        <section className={styles.section}>
          <h2>Ultimate <span>{!filtered && "All "}{ultimate.length} {ultimate.length === 1 ? "Raid" : "Raids"}</span></h2>
          <div className={styles.ultimates}>{ultimate.map(g => card(g))}</div>
        </section>
      )}

      {(["criterion", "chaotic", "other"] as const).map(kind => {
        const list = matches.filter(g => shelfKindOf(g) === kind);
        if (!list.length) return null;
        return (
          <details key={`${kind}-${term}`} className={styles.more} open={filtered}>
            <summary>
              <span>{SHELF_LABEL[kind]}</span>
              <span>{list.map(g => g.short ?? g.name).join(", ")}</span>
              <span>{t("guide.viewAll")} →</span>
              <span>{t("guide.collapse")} ↑</span>
            </summary>
            <div className={styles.grid}>{list.map(g => card(g))}</div>
          </details>
        );
      })}

      <Modal open={showHistory} onOpenChange={setShowHistory} title="Recently Viewed">
        <div className={styles.grid}>{recent.map(g => card(g))}</div>
      </Modal>
    </>
  );
}

function Filter({ label, value, onChange, options, soon }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  soon?: boolean;
}) {
  const choices = [{ value: "", label: "All" }, ...options];
  return (
    <div role="group" aria-label={label} className={styles.filter}>
      <label htmlFor={`guides-${label}`}>{label}</label>
      <select id={`guides-${label}`} value={value} onChange={e => onChange(e.target.value)}>
        {choices.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
        {soon && <option disabled>Evercold Coming Soon</option>}
      </select>
      <div>
        {choices.map(c => (
          <button type="button" key={c.value} aria-pressed={value === c.value}
                  onClick={() => onChange(c.value)}>{c.label}</button>
        ))}
        {soon && <span>Evercold Coming Soon</span>}
      </div>
    </div>
  );
}

function GuideCard({ g, art, live, compact }: {
  g: ShelfGuide; art?: DutyOption; live: number; compact: boolean;
}) {
  const { t } = useLang();
  const { title, badge, detail } = cardText(g);
  const tooltip = [g.short, g.name, kindLabel(g), g.expansion, g.patch].filter(Boolean).join(" · ");
  return (
    <Link href={`/guides/${g.slug}`} title={tooltip}
          className={compact ? styles.mini : styles.card}>
      {art?.art && <span aria-hidden className={styles.picture}
        style={{ backgroundImage: `url("${art.art}")`, backgroundPosition: art.focus ?? "center" }} />}
      <span className={styles.badges}>
        {badge && <b>{badge}</b>}
        {live > 0 && (
          <span className={styles.live} title={t("live.shelf", { n: live })}>
            LIVE {live}<span className="sr-only">{t("live.shelf", { n: live })}</span>
          </span>
        )}
        {!g.published && <span className={styles.draft}>{t("guide.draftTag")}</span>}
      </span>
      <span className={styles.caption}>
        <strong>{title}</strong>
        {!compact && <span>{detail}</span>}
      </span>
    </Link>
  );
}

const field = "min-h-10 w-full rounded-lg border border-line bg-card px-3 py-2 text-read text-ink outline-none focus:border-accent";

function NewGuide({ existing, onClose }: { existing: ShelfGuide[]; onClose: () => void }) {
  const { t } = useLang();
  const router = useRouter();
  const [name, setName] = useState("");
  const [short, setShort] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [category, setCategory] = useState<Category>("savage");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const autoSlug = slugify(short || name);
  const s = slugTouched ? slug : autoSlug;
  const taken = existing.some((g) => g.slug === s);

  const create = async () => {
    if (!isSlug(s)) { setErr(t("guide.slugBad")); return; }
    if (taken) { setErr(t("guide.slugTaken")); return; }
    const sb = createClient();
    if (!sb) return;
    setBusy(true); setErr(null);
    const { error } = await sb.from("guides").insert({
      slug: s, name: name.trim(), short: short.trim() || null, category,
      expansion: EXPANSIONS[0], published: false,
      // The FC plays game8's plans (the owner, 2026-11-25); a guide that
      // follows another one changes it in its details.
      source_name: DEFAULT_SOURCE,
    });
    setBusy(false);
    if (error) { setErr(error.code === "23505" ? t("guide.slugTaken") : t("guide.saveFail", { msg: error.message })); return; }
    router.push(`/guides/${s}?edit=1`);
  };

  return (
    <Modal open sticky onOpenChange={(v) => { if (!v && !busy) onClose(); }} title={t("guide.new")}>
      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void create(); }}>
        <label className="flex flex-col gap-1 text-ui text-muted">{t("guide.f.short")}
          <input className={field} value={short} maxLength={LIMITS.short} placeholder="M9S" autoFocus
                 onChange={(e) => setShort(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 text-ui text-muted">{t("guide.f.name")}
          <input className={field} value={name} maxLength={LIMITS.name} required
                 placeholder="AAC Heavyweight M1 (Savage)"
                 onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-ui text-muted">{t("guide.f.category")}
            <select className={field} value={category}
                    onChange={(e) => isCategory(e.target.value) && setCategory(e.target.value)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-ui text-muted">{t("guide.f.slug")}
            <input className={`${field} font-data`} value={s} maxLength={LIMITS.slug}
                   onChange={(e) => { setSlugTouched(true); setSlug(e.target.value.toLowerCase()); }} />
          </label>
        </div>
        {err && <p role="alert" className="text-ui text-chili">{err}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="min-h-10 rounded-lg border border-line px-3.5 text-read text-ink">
            {t("guide.cancel")}
          </button>
          <button type="submit" disabled={busy || !name.trim() || !s}
                  className="min-h-10 rounded-lg bg-accent px-4 text-read font-semibold text-bg disabled:opacity-40">
            {t("guide.create")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
