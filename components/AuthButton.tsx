"use client";

import { useEffect, useState } from "react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useLang } from "@/lib/i18n";
import { useMyFace } from "@/lib/avatars";
import { useAdmin } from "@/lib/admin";
import { useAdminUnread } from "@/lib/notifications";
import TownIcon from "@/components/town/TownIcon";
import { Tooltip } from "@/components/ui/Tooltip";

/**
 * Who you are, in the header, and where that can take you.
 *
 * The name is a link and goes where clicking your own face should go: your page,
 * as everybody else sees it. The rest are different enough to be worth naming —
 * looking at your page, changing it, running the site, and leaving are not the
 * same errand — but not important enough to spend four slots of a header on, so
 * they live under a caret beside the name. Signing out sits below a rule: it is
 * the one entry that is not a place to go, and the one nobody wants to hit while
 * reaching for the one above it.
 *
 * The admin entry follows the powers switch rather than the database. Off means
 * off: an admin browsing as a member should not be looking at a door nobody else
 * can see. The switch itself lives on the profile page, which this menu always
 * offers, so turning the powers off never hides the way to turn them back on.
 */
export default function AuthButton() {
  const { t } = useLang();
  const [supabase] = useState(createClient);
  const [user, setUser] = useState<{ name: string; avatar: string | null } | null>(null);
  const [ready, setReady] = useState(false);
  // The character, not the account: the same name and face the rest of the site
  // uses for this member. The account's own details only stand in for a guest.
  const me = useMyFace();
  const { isAdmin, canSeeStaff } = useAdmin();
  // What is waiting on the admin page, which deliberately no longer rings the
  // bell. See lib/notifications.
  const waiting = useAdminUnread(isAdmin);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!supabase) { setReady(true); return; }
    supabase.auth.getUser().then(({ data }) => {
      const u = data.user;
      setUser(u ? {
        name: (u.user_metadata.full_name ?? u.user_metadata.name
               ?? u.email?.split("@")[0] ?? "Member") as string,
        avatar: (u.user_metadata.avatar_url ?? u.user_metadata.picture
                 ?? null) as string | null,
      } : null);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      const u = session?.user;
      setUser(u ? {
        name: (u.user_metadata.full_name ?? u.user_metadata.name
               ?? u.email?.split("@")[0] ?? "Member") as string,
        avatar: (u.user_metadata.avatar_url ?? u.user_metadata.picture
                 ?? null) as string | null,
      } : null);
    });
    return () => sub.subscription.unsubscribe();
  }, [supabase]);

  if (!supabase || !ready) return null;

  if (!user) {
    return (
      <Link
        href="/profile"
        className="inline-flex h-11 items-center rounded-lg sm:h-9 border border-[#5865F2]/60 bg-[#5865F2]/15 px-3.5 text-read text-discord-ink no-underline transition-colors hover:bg-[#5865F2]/25"
      >
        {t("nav.signIn")}
      </Link>
    );
  }

  // A guest with no character has no page to go to, so for them this stays the
  // profile — which is also where they would go to claim one.
  const home = me.characterId ? `/member/${me.characterId}` : "/profile";

  // focus: as well as hover — a menu reached by keyboard highlights the item
  // under the arrow keys, and Radix marks that one instead of hovering it.
  const item =
    "block cursor-pointer px-3.5 py-2 text-read text-ink no-underline outline-none transition-colors hover:bg-card hover:text-accent data-[highlighted]:bg-card data-[highlighted]:text-accent";

  const name = me.name ?? user.name;
  const picture = me.avatar ?? user.avatar;
  // The face, or the first letter of the name where there is no picture yet, so
  // the button is never an empty space with a caret beside it.
  const face = (size: string) => picture ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={picture} alt="" className={`${size} shrink-0 rounded-full object-cover ring-1 ring-line`} />
  ) : (
    <span aria-hidden className={`${size} grid shrink-0 place-items-center rounded-full bg-card font-data text-meta font-semibold text-accent ring-1 ring-line`}>
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );

  return (
    <Menu.Root open={open} onOpenChange={setOpen}>
      {/* Quiet until you go for it, like the bell and the globe beside it: no
          outline, a tint on hover and while the menu is open. */}
      <div className="group/auth flex items-center rounded-full text-read text-ink transition-colors hover:bg-card data-[open=true]:bg-card"
           data-open={open}>
        {/* The face is a link to their page, not part of the menu button. Two
            different things to want, and merging them made the common one — go
            to my page — cost an extra click. */}
        <Tooltip content={name} side="bottom">
          {/* The face only, at every size. A name in the bar was cut short on a
              phone and crowded the tabs on a laptop (the owner, 2026-12-02: his
              own read "Ninenine The'ph..."), so the whole name heads the menu
              instead, and the tooltip says it on hover. */}
          <Link href={home} aria-label={`${t("nav.myPage")} · ${name}`}
                className="flex items-center rounded-full p-2 text-ink no-underline sm:p-1">
            {face("size-7")}
          </Link>
        </Tooltip>
        <Menu.Trigger aria-label={t("nav.profile")}
                className="grid h-11 w-9 place-items-center rounded-r-full pr-1 text-muted sm:h-9 sm:w-6 transition-colors hover:text-ink data-[state=open]:text-accent">
          <svg viewBox="0 0 24 24" aria-hidden width="13" height="13"
               fill="none" stroke="currentColor" strokeWidth="2.4"
               strokeLinecap="round" strokeLinejoin="round"
               className="transition-transform duration-150"
               style={open ? { transform: "rotate(180deg)" } : undefined}>
            <path d="M6 9l6 6 6-6" />
          </svg>
        </Menu.Trigger>
      </div>

      <Menu.Portal>
        <Menu.Content align="end" sideOffset={7} collisionPadding={10}
                      className="pop-in z-50 w-60 overflow-hidden rounded-xl border border-line bg-surface py-1 shadow-2xl shadow-black/50">
          {/* asChild on every item so Next's Link does the navigating and Radix
              only does the menu: arrow keys, type-ahead, closing on choose, and
              putting focus back on the trigger afterwards. */}
          {/* Who you are, in full, at the head of the menu: the bar shows only
              the face now. Still the way to your own page. */}
          <Menu.Item asChild>
            <Link href={home}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 no-underline outline-none transition-colors hover:bg-card data-[highlighted]:bg-card">
              {face("size-9")}
              <span className="min-w-0">
                <span className="block truncate text-read font-semibold text-ink">{name}</span>
                <span className="block text-meta text-muted">{t("nav.myPage")}</span>
              </span>
            </Link>
          </Menu.Item>
          <Menu.Separator className="my-1 border-t border-line" />
          <Menu.Item asChild>
            <Link href="/profile" className={item}>{t("nav.editProfile")}</Link>
          </Menu.Item>
          {/* Here rather than in the header's tabs while it is a beta: a door
              for the members who go looking, not a promise to everybody. */}
          <Menu.Item asChild>
            <Link href="/town" className={item.replace("block ", "flex items-center gap-2 ")}><TownIcon name="town" size={16} />{t("nav.town")}</Link>
          </Menu.Item>
          {isAdmin && (
            <Menu.Item asChild>
              <Link href="/admin"
                    className={`${item} flex items-center justify-between gap-2 text-chili hover:text-chili`}>
                <span>{t("nav.admin")}</span>
                {waiting > 0 && (
                  <span className="rounded-full bg-chili px-1.5 font-data text-meta font-bold text-ink">
                    {waiting > 9 ? "9+" : waiting}
                  </span>
                )}
              </Link>
            </Menu.Item>
          )}
          {/* Right under Admin, because it is the gil half of it and Aqua is
              the one who will want it without going through the panel. */}
          {isAdmin && (
            <Menu.Item asChild>
              <Link href="/admin/aqua" className={`${item} text-gold hover:text-gold`}>
                {t("nav.aqua")}
              </Link>
            </Menu.Item>
          )}
          {/* The Crew's one door (the staff role of v279), and the admins' way in. */}
          {canSeeStaff && (
            <Menu.Item asChild>
              <Link href="/crew" className={`${item} text-accent hover:text-accent`}>
                {t("nav.staff")}
              </Link>
            </Menu.Item>
          )}
          {/* Below a rule, because it is the one entry here that is not a place
              to go — and the one nobody wants to hit while reaching for the one
              above it. */}
          <Menu.Separator className="my-1 border-t border-line" />
          <Menu.Item asChild>
            <button
              onClick={async () => {
                await supabase.auth.signOut();
                location.href = "/";
              }}
              className={`${item} w-full text-left text-muted hover:text-ink`}>
              {t("nav.signOut")}
            </button>
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
