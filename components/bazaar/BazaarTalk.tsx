"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Messages from "@/components/ui/Messages";
import { toast } from "@/components/ui/Toast";
import { useMyFace } from "@/lib/avatars";
import { SUPABASE_URL } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import type { PartyComment } from "@/lib/party";
import type { PersonOption } from "@/lib/people";
import { errorText, newPath, photoUrl, type Listing } from "@/lib/bazaar";
import { upload, type Me } from "@/lib/bazaar-db";
import { prepare, readImage } from "@/lib/bazaar-image";
import { IconChat, useSay } from "./parts";

/**
 * The conversation under a listing (v354), in the party finder's own chat.
 *
 * Questions before buying, asked where everybody can read the answer: "is
 * the box sealed?", "would you post to Chiang Mai?". The private chat inside a
 * deal is still where money and addresses are talked about, and the card
 * says so above the box.
 *
 * Every write is one of v354's functions, which put the writer's own name on
 * it; what is drawn at once is the page's guess, and the reload that follows
 * (from the listing's hint channel, or a focus) is the database's word.
 */

interface Row {
  id: number; author_character_id: number | null; author_name: string; author_avatar: string | null;
  body: string; images: string[]; mentions: number[] | null; reply_to: number | null;
  created_at: string; edited_at: string | null; deleted_at: string | null;
}
interface ReactRow { comment_id: number; character_id: number | null; name: string; emoji: string }

const PUBLIC = `${SUPABASE_URL}/storage/v1/object/public/bazaar/`;
/** A picture's address back to the path the database keeps. */
const pathOf = (url: string) => (url.startsWith(PUBLIC) ? decodeURIComponent(url.slice(PUBLIC.length)) : url);

export default function BazaarTalk({ l, me }: { l: Listing; me: Me | null | undefined }) {
  const { lang, say } = useSay();
  const face = useMyFace();
  const [supabase] = useState(createClient);
  const [talk, setTalk] = useState<PartyComment[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.from("bazaar_comments")
      .select("id, author_character_id, author_name, author_avatar, body, images, mentions, reply_to, created_at, edited_at, deleted_at")
      // The newest 500, oldest first: a conversation past 500 still shows what
      // was just said (the oldest fall off the top, not the newest off the end).
      .eq("listing_id", l.id).order("id", { ascending: false }).limit(500);
    if (error) { setFailed(true); return; }
    const rows = ((data ?? []) as Row[]).reverse();
    const reacts = new Map<number, NonNullable<PartyComment["reactions"]>>();
    if (rows.length) {
      const r = await supabase.from("bazaar_comment_reactions")
        .select("comment_id, character_id, name, emoji").in("comment_id", rows.map((x) => x.id));
      for (const x of (r.data ?? []) as ReactRow[]) {
        const on = reacts.get(x.comment_id) ?? [];
        const who = { characterId: x.character_id, name: x.name };
        const same = on.find((y) => y.emoji === x.emoji);
        if (same) same.by.push(who); else on.push({ emoji: x.emoji, by: [who] });
        reacts.set(x.comment_id, on);
      }
    }
    setFailed(false);
    setTalk(rows.map((c) => ({
      id: String(c.id),
      author: { characterId: c.author_character_id, name: c.author_name, avatar: c.author_avatar },
      text: c.body ?? "",
      ...(c.images?.filter(Boolean).length ? { images: c.images.filter(Boolean).map(photoUrl) } : {}),
      ...(reacts.has(c.id) ? { reactions: reacts.get(c.id) } : {}),
      at: c.created_at,
      deletedAt: c.deleted_at,
      editedAt: c.edited_at,
      ...(c.mentions?.length ? { mentions: c.mentions.map(Number) } : {}),
      replyTo: c.reply_to == null ? null : String(c.reply_to),
    })));
  }, [supabase, l.id]);

  useEffect(() => { void load(); }, [load]);

  /*
   * Kept current: the database's empty hint on this listing's own channel
   * (signed-in readers; v272's way), and a look again whenever the tab comes
   * back into view, which is the one a signed-out reader gets.
   */
  const again = useRef(load);
  again.current = load;
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const soon = () => { if (timer) clearTimeout(timer); timer = setTimeout(() => { void again.current(); }, 400); };
    const seen = () => { if (document.visibilityState === "visible") soon(); };
    document.addEventListener("visibilitychange", seen);
    if (!supabase || !me) return () => document.removeEventListener("visibilitychange", seen);
    let gone = false;
    const ch = supabase.channel(`bazaar-talk:${l.id}`, { config: { private: true } })
      .on("broadcast", { event: "changed" }, soon);
    void supabase.realtime.setAuth().catch(() => {}).then(() => { if (!gone) ch.subscribe(); });
    return () => {
      gone = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", seen);
      void supabase.removeChannel(ch);
    };
  }, [supabase, me, l.id]);

  // Who the conversation knows by name, for @: the seller and whoever has
  // written here. The whole roster would be a large list sent with every
  // listing, for a box where people answer each other.
  const people = useMemo<PersonOption[]>(() => {
    const out = new Map<number, PersonOption>();
    out.set(l.seller_character, { id: l.seller_character, name: l.seller_name, avatar: null });
    for (const c of talk ?? []) {
      const id = c.author.characterId;
      if (id != null && !c.deletedAt) out.set(id, { id, name: c.author.name, avatar: c.author.avatar });
    }
    return [...out.values()];
  }, [talk, l.seller_character, l.seller_name]);

  const mePerson: PersonOption | null = me?.verified && face.characterId != null && face.name
    ? { id: face.characterId, name: face.name, avatar: face.avatar }
    : null;

  const oops = (e: { message?: string } | null | undefined) => {
    toast({ text: errorText(e, lang) });
    void load();
  };
  const patch = (f: (c: PartyComment) => PartyComment) => setTalk((v) => (v ?? []).map(f));

  const count = (talk ?? []).filter((c) => !c.deletedAt).length;

  return (
    <section id="talk" className="flex h-[min(600px,85dvh)] scroll-mt-24 flex-col overflow-hidden rounded-xl border border-line bg-card">
      <div className="flex items-center gap-2 border-b border-line px-3.5 py-2.5">
        <IconChat />
        <h2 className="font-display text-title font-medium">{say("ถาม-ตอบกับผู้ขาย", "Ask the seller")}</h2>
        {count > 0 && <span className="font-data text-meta text-muted">{count}</span>}
      </div>
      <p className="border-b border-line bg-bg/30 px-3.5 py-2 text-meta leading-relaxed text-muted">
        {say("ทุกคนเห็นข้อความในนี้ เรื่องโอนเงินและที่อยู่ให้คุยในหน้าดีลเท่านั้น",
             "Everybody can read this. Talk about payment and addresses only inside a deal.")}
      </p>
      <div className="flex min-h-0 flex-1 flex-col p-2.5">
        {failed && talk == null ? (
          <div className="m-auto text-ui text-muted">
            {say("โหลดข้อความไม่ได้", "Couldn't load the messages.")}{" "}
            <button type="button" className="text-accent hover:underline" onClick={() => void load()}>{say("ลองใหม่", "Retry")}</button>
          </div>
        ) : talk == null ? (
          <div className="m-auto text-ui text-muted">{say("กำลังโหลด…", "Loading…")}</div>
        ) : (
          <Messages
            chat
            placeholder=""
            limit={1000}
            comments={talk}
            people={people}
            me={mePerson}
            userId={me?.uid ?? null}
            closed={l.status !== "open"
              ? say("ประกาศนี้ปิดแล้ว อ่านย้อนหลังได้อย่างเดียว", "This listing has closed; the conversation is read-only.")
              : undefined}
            upload={async (file) => {
              if (!me) return { error: "signin" };
              try {
                const { blob, ext } = await prepare(await readImage(file));
                const path = newPath(me.uid, ext, "c");
                const r = await upload("bazaar", path, blob);
                return r.error ? { error: r.error.message } : { url: photoUrl(path) };
              } catch (e) {
                return { error: e instanceof Error ? e.message : String(e) };
              }
            }}
            onAdd={async (c) => {
              setTalk((v) => [...(v ?? []), c]);
              if (!supabase) return;
              const { error } = await supabase.rpc("bazaar_comment_add", {
                p_listing: l.id,
                p_body: c.text,
                p_images: (c.images ?? []).map(pathOf),
                p_reply_to: c.replyTo ? Number(c.replyTo) : null,
                p_mentions: c.mentions?.length ? c.mentions : null,
              });
              if (error) oops(error); else void load();
            }}
            onEdit={supabase && me ? async (cid, text) => {
              patch((c) => (c.id === cid ? { ...c, text, editedAt: new Date().toISOString() } : c));
              const { error } = await supabase.rpc("bazaar_comment_edit", { p_id: Number(cid), p_body: text });
              if (error) oops(error);
            } : undefined}
            onDrop={supabase && me ? async (cid) => {
              patch((c) => (c.id === cid ? { ...c, text: "", images: undefined, reactions: undefined, deletedAt: new Date().toISOString() } : c));
              const { error } = await supabase.rpc("bazaar_comment_drop", { p_id: Number(cid) });
              if (error) oops(error);
            } : undefined}
            onReact={(cid, emoji, on, who) => patch((c) => {
              if (c.id !== cid) return c;
              const rs = [...(c.reactions ?? [])];
              const i = rs.findIndex((r) => r.emoji === emoji);
              if (on) {
                if (i < 0) rs.push({ emoji, by: [who] });
                else rs[i] = { ...rs[i], by: [...rs[i].by, who] };
              } else if (i >= 0) {
                const by = rs[i].by.filter((w) => w.characterId !== who.characterId);
                if (by.length) rs[i] = { ...rs[i], by }; else rs.splice(i, 1);
              }
              return { ...c, reactions: rs };
            })}
            write={(cid, emoji, mine) => {
              if (!supabase) return;
              void supabase.rpc("bazaar_comment_react", { p_id: Number(cid), p_emoji: emoji, p_on: !mine })
                .then(({ error }) => { if (error) oops(error); });
            }}
          />
        )}
      </div>
    </section>
  );
}
