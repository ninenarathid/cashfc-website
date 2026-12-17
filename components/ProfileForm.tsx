"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { LFG_OPTIONS, MONTH_NAMES } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import CharacterClaim from "@/components/CharacterClaim";
import { LANGS, useLang } from "@/lib/i18n";
import AvailabilityGrid from "@/components/AvailabilityGrid";
import PendingTags from "@/components/gallery/PendingTags";
import ProfilePictures from "@/components/ProfilePictures";
import { RareInventory } from "@/components/RareInventory";
import PrizeInventory from "@/components/PrizeInventory";
import Wallet from "@/components/Wallet";
import { useRareDemo } from "@/lib/popoto-rare-demo";
import AdminSwitch from "@/components/AdminSwitch";
import { useMyFace } from "@/lib/avatars";
import { useAdmin } from "@/lib/admin";
import { EMPTY, isEmpty } from "@/lib/availability";
import SignIn, { PROVIDERS } from "@/components/SignIn";
import ProfileTwitch from "@/components/TwitchLink";

interface Option { id: number; name: string; avatar?: string | null }

interface ProfileRow {
  id: string;
  discord_username: string | null;
  discord_avatar: string | null;
  character_id: number | null;
  character_name: string | null;
  /** Set by the verify route only — see supabase/migration_v4.sql. */
  character_verified_at: string | null;
  availability: string | null;
  /** What to call somebody who has no character linked. */
  display_name: string | null;
  bio: string | null;
  accent_color: string | null;
  lfg: string[] | null;
  banner: string | null;
  nickname: string | null;
  birth_month: number | null;
  birth_day: number | null;
  is_admin: boolean;
}

/**
 * One colour per member, and enough of them that the choice feels like one.
 *
 * There used to be two pickers — an accent and a separate banner — which asked
 * everybody to make the same decision twice and then get it wrong in two
 * directions. The banner is drawn from the accent now, and so is everything else
 * on their page: headings, links, buttons, the wash behind their name. It is the
 * one thing they pick and it is the whole look of the page.
 *
 * A full turn round the wheel, three rows of eight, so picking is scanning a
 * spectrum rather than hunting a list. Every one is chosen to read as a colour
 * against the site's dark ground — anything much darker turns into a smudge on
 * the board and a black line on somebody's page, which is the reason this is a
 * palette at all rather than a free colour input.
 *
 * The wheel has no white, no black and no plain red, and all three were asked
 * for: a spectrum answers "which colour" and not "no colour at all", which is
 * an answer people want. They are a fourth row rather than folded into the
 * others, because that is what they are — the ends of the scale, and the one
 * red that the wheel walks straight past on its way from pink to orange.
 *
 * Black is exactly black. It was briefly lifted towards white wherever it was
 * drawn as text, on the reasoning that black words on a dark page cannot be
 * read — which is true, and was still the wrong call: what it produced was mid
 * grey, and a member who picks the darkest swatch on the wheel and is handed
 * grey has not been given the colour they chose. The palette now means what it
 * says. Anybody picking this is choosing a page with very little on it, which
 * is a thing somebody might want and is theirs to want.
 */
const COLORS = [
  // cool
  "#6aa9e0", "#4f8fd8", "#5b7fe0", "#7b7ce8",
  "#9a7ce8", "#a335ee", "#c07be8", "#e07be0",
  // warm
  "#e268a8", "#e0607f", "#d14b3a", "#e0703f",
  "#e08a4a", "#c98a5b", "#d9a441", "#e5cc80",
  // green through to blue again
  "#c9cf6a", "#b8cf6a", "#8fc76a", "#6aa84f",
  "#4fb8a8", "#4fc7c7", "#4fa8b8", "#7ea6c9",
  // red, and the two ends with a step between them
  "#e03131", "#ffffff", "#9aa4b2", "#000000",
];

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-7 rounded-xl border border-dashed border-line p-10 text-center leading-relaxed text-muted">
      {children}
    </div>
  );
}

export default function ProfileForm({ memberOptions }: { memberOptions: Option[] }) {
  const { t, lang, setLang } = useLang();
  const [supabase] = useState(createClient);
  const [phase, setPhase] = useState<"loading" | "no-config" | "logged-out" | "ready">("loading");
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);

  const [charId, setCharId] = useState<number | null>(null);
  /*
   * `testRareInventory()` in the console, locally: the inventory filled with
   * one gift of each real flavour (see useRareDemo), to open and put on show
   * without anything being written. `testRareInventory(false)` puts it back.
   */
  const [inventoryDemo, setInventoryDemo] = useState(false);
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const w = window as unknown as { testRareInventory?: (on?: boolean) => void };
    w.testRareInventory = (on = true) => setInventoryDemo(on);
    return () => { delete w.testRareInventory; };
  }, []);
  const inventoryGifts = useRareDemo(inventoryDemo);
  const [charName, setCharName] = useState<string | null>(null);
  const [verifiedAt, setVerifiedAt] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [nickname, setNickname] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthDay, setBirthDay] = useState("");
  const [bio, setBio] = useState("");
  const [color, setColor] = useState("");
  const [lfg, setLfg] = useState<string[]>([]);
  const [availability, setAvailability] = useState<string | null>(null);
  const [linking, setLinking] = useState<string | null>(null);
  const [linkErr, setLinkErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    if (!supabase) { setPhase("no-config"); return; }
    {
      const { data } = await supabase.auth.getUser();
      if (!data.user) { setPhase("logged-out"); return; }
      setUser(data.user);
      const { data: row } = await supabase
        .from("profiles").select("*").eq("id", data.user.id).single();
      if (row) {
        const p = row as ProfileRow;
        setProfile(p);
        setCharId(p.character_id);
        setCharName(p.character_name);
        setVerifiedAt(p.character_verified_at ?? null);
        setDisplayName(p.display_name ?? "");
        setNickname(p.nickname ?? "");
        setBirthMonth(p.birth_month ? String(p.birth_month) : "");
        setBirthDay(p.birth_day ? String(p.birth_day) : "");
        setBio(p.bio ?? "");
        setColor(p.accent_color ?? "");
        setLfg(p.lfg ?? []);
        setAvailability(p.availability ?? null);
      }
      setPhase("ready");
    }
  }, [supabase]);

  useEffect(() => { void load(); }, [load]);

  const inRoster = charId != null && memberOptions.some((o) => o.id === charId);
  const myFace = useMyFace();
  const { isAdmin: adminMode } = useAdmin();

  async function save() {
    if (!supabase || !user) return;
    setSaving(true);
    setMsg(null);
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: displayName.trim() || null,
        nickname: nickname.trim() || null,
        // Both or neither: half a date is not a birthday.
        birth_month: birthMonth && birthDay ? Number(birthMonth) : null,
        birth_day: birthMonth && birthDay ? Number(birthDay) : null,
        bio: bio.trim() || null,
        accent_color: color || null,
        lfg,
        // All-empty means "not filled in" rather than "never free", so it is
        // stored as null and the member page simply leaves the section out.
        availability: isEmpty(availability) ? null : availability,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);
    setSaving(false);
    setMsg(error
      ? { ok: false, text: `Could not save: ${error.message}` }
      : { ok: true, text: "Saved — your profile and the board update immediately" });
  }

  if (phase === "loading") return <Notice>{t("common.loading")}</Notice>;

  if (phase === "no-config")
    return (
      <Notice>
        Supabase is not connected yet — set <b className="text-accent">NEXT_PUBLIC_SUPABASE_URL</b> and{" "}
        <b className="text-accent">NEXT_PUBLIC_SUPABASE_ANON_KEY</b> as described in the README,
        and this page switches itself on.
      </Notice>
    );

  if (phase === "logged-out")
    return (
      <Notice>
        <div className="mx-auto max-w-sm text-left">
          <p className="mb-4 text-center">{t("profile.signInPrompt")}</p>
          <SignIn supabase={supabase!} />
        </div>
      </Notice>
    );

  return (
    <main className="pt-7">
      <div className="font-data text-meta uppercase tracking-[0.22em] text-accent">
        {t("nav.profile")}
      </div>
      <h1 className="font-display text-3xl font-bold">{t("profile.title")}</h1>

      <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3">
        {/* The same picture the header shows, and the same one the board shows.
            One face per member, resolved in one place. */}
        {(myFace.avatar ?? profile?.discord_avatar) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={myFace.avatar ?? profile?.discord_avatar ?? ""} alt=""
               className="size-9 rounded-full object-cover" />
        ) : null}
        <div className="min-w-0 flex-1">
          <div className="truncate font-data text-sm font-semibold">
            {charName ?? profile?.display_name ?? profile?.discord_username
              ?? user?.email ?? "Signed in"}
          </div>
          <div className="text-ui text-muted">
            {charId
              ? `${inRoster ? t("profile.fcMember") : t("profile.guest")} · ${
                  verifiedAt ? t("profile.verified") : t("profile.notVerified")}`
              : t("profile.guestNoChar")}
          </div>
        </div>
        {/* Follows the switch rather than the row: with the powers off there
            should be no door here that an ordinary member cannot see. The switch
            itself is below and reads the row, so this never hides its own way
            back. */}
        {adminMode && (
          <Link href="/admin"
                className="rounded-lg border border-chili/50 bg-chili/10 px-3 py-1.5 text-read text-chili no-underline hover:bg-chili/20">
            Admin panel
          </Link>
        )}
        <button
          onClick={async () => { await supabase!.auth.signOut(); location.href = "/"; }}
          className="rounded-lg border border-line px-3 py-1.5 text-read text-muted hover:border-muted hover:text-ink">
          Sign out
        </button>
      </div>

      {/* Somebody is waiting on an answer, so it goes above the things you
          came here to change. Renders nothing at all when there is nothing. */}
      <PendingTags />

      {/* Renders nothing for anybody who is not an admin, so it can simply sit
          here. This is the page that is always reachable, which matters: with the
          powers off, the way back to them must not be one of the things hidden. */}
      <AdminSwitch />

      {/* The rare popoto they have been sent: open the ones still wrapped, and
          pick up to ten to show on their profile. Renders nothing for somebody
          who has never had one. */}
      <RareInventory characterId={charId} demo={inventoryGifts} />

      {/* The small money, adding up. Above the prizes rather than below them
          because it is the one of the two that is never finished: a prize is a
          thing to be claimed and forgotten, and this is a bar somebody came
          here to look at. Renders nothing while the wallet is switched off.
          See v91. */}
      <Wallet verified={!!verifiedAt} />

      {/* And the prizes somebody still has to hand over in game: claim one and
          the conversation about meeting up opens underneath it. Renders
          nothing for anybody who is not holding one. See v87. */}
      <PrizeInventory />

      <ProfilePictures
        characterId={charId}
        fallbackAvatar={memberOptions.find((o) => o.id === charId)?.avatar ?? null} />

      <section className="mt-3 rounded-xl border border-line bg-surface p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="font-display font-semibold">{t("profile.availability")}</div>
          {!isEmpty(availability) && (
            <button onClick={() => setAvailability(EMPTY)}
                    className="text-ui text-muted underline hover:text-ink">
              {t("profile.availabilityClear")}
            </button>
          )}
        </div>
        <p className="mt-1 text-ui leading-relaxed text-muted">
          {t("profile.availabilityHint")}
        </p>
        <div className="mt-2.5">
          <AvailabilityGrid value={availability} onChange={setAvailability} />
        </div>
      </section>

      <section className="mt-3 rounded-xl border border-line bg-surface p-4">
        <div className="font-display font-semibold">{t("profile.language")}</div>
        <p className="mt-1 text-ui leading-relaxed text-muted">
          {t("profile.languageHint")}
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {LANGS.map((l) => (
            <button key={l.key} onClick={() => setLang(l.key)}
                    aria-pressed={lang === l.key}
                    className={`rounded-lg border px-3.5 py-1.5 text-read transition-colors ${
                      lang === l.key
                        ? "border-accent bg-accent/15 text-accent"
                        : "border-line text-muted hover:border-muted hover:text-ink"}`}>
              {l.label}
            </button>
          ))}
        </div>
      </section>

      {/* Ways back in, so losing one account does not lose the profile. */}
      <section className="mt-3 rounded-xl border border-line bg-surface p-4">
        <div className="font-display font-semibold">{t("profile.waysToSignIn")}</div>
        <p className="mt-1 text-ui leading-relaxed text-muted">
          {t("profile.waysHint")}
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {PROVIDERS.map((prov) => {
            const linked = (user?.identities ?? []).some((i) => i.provider === prov.key);
            return (
              <button key={prov.key} disabled={linked || linking === prov.key}
                      title={linked ? `${prov.label} is already linked` : prov.hint}
                      onClick={async () => {
                        setLinkErr(null);
                        setLinking(prov.key);
                        // linkIdentity resolves with an error rather than throwing,
                        // and swallowing it made the button look like it did nothing
                        // at all. The most common cause is manual linking being off
                        // in the Supabase project, which is the default.
                        const { error } = await supabase!.auth.linkIdentity({
                          provider: prov.key,
                          options: { redirectTo: `${location.origin}/auth/callback` },
                        });
                        setLinking(null);
                        if (error) setLinkErr(error.message);
                      }}
                      className={`min-h-11 rounded-lg border px-3.5 py-1.5 text-ui transition-colors ${
                        linked ? "border-jade/40 bg-jade/5 text-jade"
                               : "border-line text-muted hover:border-accent hover:text-accent"} disabled:opacity-50`}>
                {linked ? `${prov.label} ✓`
                  : linking === prov.key ? t("common.loading")
                  : t("profile.link", { name: prov.label })}
              </button>
            );
          })}
        </div>
        {linkErr && (
          <p className="mt-2 text-ui leading-relaxed text-chili">
            {linkErr}
            {/^manual linking/i.test(linkErr) && (
              <>
                {" "}— an admin has to switch this on in Supabase under
                Authentication, then it works for everyone.
              </>
            )}
          </p>
        )}
      </section>

      {/* A Twitch channel to watch them from their parties (v356). */}
      <ProfileTwitch supabase={supabase} userId={user?.id ?? null} verified={!!verifiedAt} />

      {/* Character claim */}
      <section className="mt-3 rounded-xl border border-line bg-surface p-4">
        <div className="font-display font-semibold">{t("profile.myCharacter")}</div>
        <CharacterClaim
          memberOptions={memberOptions}
          characterId={charId}
          characterName={charName}
          verifiedAt={verifiedAt}
          inRoster={inRoster}
          onChange={() => { void load(); }}
        />
      </section>

      {/* Guests are named by hand, since there is no character to name them. */}
      {!charId && (
        <section className="mt-3 rounded-xl border border-line bg-surface p-4">
          <div className="font-display font-semibold">{t("profile.guestName")}</div>
          <p className="mt-1 text-ui leading-relaxed text-muted">
            {t("profile.guestNameHint")}
          </p>
          <input value={displayName} onChange={(e) => setDisplayName(e.target.value)}
                 placeholder="A name people will recognise"
                 maxLength={40}
                 className="mt-2.5 w-full rounded-lg border border-line bg-card px-3 py-2 text-ink placeholder:text-muted" />
        </section>
      )}

      {/* Profile customisation */}
      <section className="mt-3 rounded-xl border border-line bg-surface p-4">
        <div className="font-display font-semibold">{t("profile.customise")}</div>

        <div className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-4">
          <label className="block text-read text-muted">
            Nickname
            <input value={nickname}
                   onChange={(e) => setNickname(e.target.value.slice(0, 24))}
                   placeholder="What people call you"
                   className="mt-1 block w-52 rounded-lg border border-line bg-card px-3 py-2 text-ink placeholder:text-muted" />
          </label>

          {/* Day and month only. The site just needs to know when to say happy
              birthday, so there is no year field to fill in. */}
          <div className="text-read text-muted">
            Birthday <span className="text-muted/70">(day and month only)</span>
            <div className="mt-1 flex gap-2">
              <select value={birthDay} onChange={(e) => setBirthDay(e.target.value)}
                      aria-label="Birthday day"
                      className="rounded-lg border border-line bg-card px-3 py-2 text-ink">
                <option value="">Day</option>
                {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <select value={birthMonth} onChange={(e) => setBirthMonth(e.target.value)}
                      aria-label="Birthday month"
                      className="rounded-lg border border-line bg-card px-3 py-2 text-ink">
                <option value="">Month</option>
                {MONTH_NAMES.map((name, i) => (
                  <option key={name} value={i + 1}>{name}</option>
                ))}
              </select>
              {(birthDay || birthMonth) && (
                <button type="button"
                        onClick={() => { setBirthDay(""); setBirthMonth(""); }}
                        className="text-ui text-muted underline hover:text-ink">
                  clear
                </button>
              )}
            </div>
          </div>
        </div>

        <label className="mt-3 block text-read text-muted">
          Bio / status (200 characters max)
          <textarea value={bio} onChange={(e) => setBio(e.target.value.slice(0, 200))}
                    rows={2}
                    placeholder="e.g. looking for a savage static / happy to mentor / selling popoto cake"
                    className="mt-1 w-full rounded-lg border border-line bg-card px-3 py-2 text-ink placeholder:text-muted" />
        </label>

        <div className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-4">

          <div className="text-read text-muted">
            {t("profile.accent")}
            {/* Wrapped and held at size: twenty-eight swatches in one line is
                wider than the column, and a row that squeezes them to fit turns
                a palette into a stripe. The unpicked ones keep a faint rim so
                the black one is a swatch rather than a hole in the card. */}
            <div className="mt-1.5 flex max-w-[22rem] flex-wrap gap-2">
              {COLORS.map((c) => (
                <button key={c} onClick={() => setColor(color === c ? "" : c)}
                        aria-label={`Pick colour ${c}`}
                        className={`size-7 shrink-0 rounded-full border-2 transition-transform ${
                          color === c ? "scale-110 border-ink" : "border-line"}`}
                        style={{ background: c }} />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 text-read text-muted">
          &ldquo;Looking for&rdquo; status (shown on the board and usable as a filter)
          <div className="mt-1.5 flex flex-wrap gap-2">
            {LFG_OPTIONS.map((o) => {
              const on = lfg.includes(o.key);
              return (
                <button key={o.key}
                        onClick={() => setLfg(on ? lfg.filter((k) => k !== o.key)
                                               : [...lfg, o.key])}
                        className={`rounded-full border px-3.5 py-1.5 text-read ${
                          on ? "border-accent bg-accent/12 text-accent"
                             : "border-line text-muted hover:border-muted hover:text-ink"}`}>
                  {o.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <button onClick={save} disabled={saving}
                  className="rounded-lg border border-accent bg-accent/15 px-5 py-2 text-accent transition-colors hover:bg-accent/25 disabled:opacity-50">
            {saving ? t("profile.saving") : t("profile.save")}
          </button>
          {msg && (
            <span className={`text-read ${msg.ok ? "text-jade" : "text-chili"}`}>
              {msg.text}
            </span>
          )}
        </div>
      </section>
    </main>
  );
}
