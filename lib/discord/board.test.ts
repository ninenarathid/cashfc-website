import { describe, expect, test } from "vitest";
import type { Party } from "@/lib/party";
import { boardMessage, staticsEmbed } from "@/lib/discord/board";

const NOW = Date.parse("2026-11-12T08:00:00Z");
const party = (over: Partial<Party> = {}): Party => ({
  id: "189", contentKey: "roulette", shape: "light",
  startsAt: "2026-11-12T13:00:00Z", lengthMinutes: 120, lengthUnit: "hours",
  ownerCharacterId: -1, createdAt: "2026-11-12T07:00:00Z", updatedAt: "2026-11-12T07:00:00Z",
  seats: {}, floating: [], closed: [], rules: {}, oneOfEachJob: false,
  note: "Fresh start", ...over,
});
const st = (id: string, over: Partial<Party> = {}): Party => party({
  id, isStatic: true, startsAt: "2026-11-01T13:00:00Z", ...over,
});
const fullSeats = Object.fromEntries(["MT", "H1", "D1", "D2"].map((s, i) => [s, {
  characterId: 100 + i, name: `p${i}`, avatar: null, confirmedAt: "2026-11-12T07:00:00Z",
}]));

/** Any pictograph emoji: the board draws only the game's art and plain text (2026-11-12). */
const EMOJI = /\p{Extended_Pictographic}/u;

describe("the Discord board message", () => {
  const msg = boardMessage([party()], NOW);
  const e = msg.embeds[0];

  test("the picture is the board's banner, with the version in its address", () => {
    expect(e.image!.url).toMatch(/\/party\/189\/banner\?v=.+\.d$/);
  });

  test("a cover changes the picture's address", () => {
    const withCover = boardMessage([party({
      cover: "5b0c9d6e-1f2a-4b3c-8d4e-5f6a7b8c9d0e/cover-1762934400000-a1b2c3.webp",
    })], NOW).embeds[0];
    expect(withCover.image!.url).toMatch(/\.a1b2c3$/);
    expect(withCover.image!.url).not.toBe(e.image!.url);
  });

  test("status and time on one line, then the note; the picture's facts are not repeated", () => {
    const at = Math.floor(Date.parse("2026-11-12T13:00:00Z") / 1000);
    // The status word follows the real clock, so only the line's shape is fixed.
    const [line, note] = (e.description ?? "").split("\n");
    expect(line).toMatch(/^\*\*[^*]+\*\* · เริ่ม <t:\d+:t> · <t:\d+:R>$/);
    expect(line).toContain(`<t:${at}:t>`);
    expect(note).toBe("Fresh start");
    const names = (e.fields ?? []).map((f) => f.name);
    expect(names).not.toContain("ในปาร์ตี้");
    expect(names).not.toContain("ยังขาด");
  });

  test("no emoji anywhere in the message", () => {
    expect(JSON.stringify(msg)).not.toMatch(EMOJI);
  });

  test("two link buttons to the site under the dropdown", () => {
    const rows = msg.components as { components: { type: number; style?: number; url?: string }[] }[];
    const links = rows.at(-1)!.components;
    expect(links.map((b) => [b.type, b.style])).toEqual([[2, 5], [2, 5]]);
    expect(links[0].url).toMatch(/\/party\?new=1$/);
    expect(rows[0].components[0].type).toBe(3);
  });

  test("an empty board still offers the buttons", () => {
    const empty = boardMessage([], NOW);
    expect(empty.embeds).toHaveLength(0);
    expect(empty.components).toHaveLength(1);
  });
});

describe("the statics, as the board's last card (one message, 2026-11-12)", () => {
  test("no card where no static is open", () => {
    expect(staticsEmbed([])).toBeNull();
    expect(staticsEmbed([st("1", { endedAt: "2026-11-11T00:00:00Z" })])).toBeNull();
    expect(staticsEmbed([party({ id: "2" })])).toBeNull();
    expect(boardMessage([party()], NOW, new Map(), []).embeds).toHaveLength(1);
  });

  test("the card comes last, after the evening's parties, with the statics' banners as its picture", () => {
    const m = boardMessage([party()], NOW, new Map(), [st("126")]);
    expect(m.embeds).toHaveLength(2);
    const card = m.embeds[1];
    expect(card.title).toBe("CASH Static Finder");
    expect(card.url).toMatch(/\/party#statics$/);
    expect(card.image!.url).toMatch(/\/party\/statics-banner\?ids=126&v=[\w.]+$/);
    expect(card.description).toMatch(/\*\*\[Duty Roulette\]\(.+\/party\/126\)\*\*\nกำลังหาคน · ขาด .+ · 0\/4/);
  });

  test("the ones still looking first, then the newest", () => {
    const full = st("a", { createdAt: "2026-11-12T07:30:00Z", seats: fullSeats });
    const older = st("b", { createdAt: "2026-11-10T07:00:00Z" });
    const newer = st("c", { createdAt: "2026-11-11T07:00:00Z" });
    const d = staticsEmbed([full, older, newer])!.description;
    const order = [...d.matchAll(/\/party\/(\w+)\)/g)].map((x) => x[1]);
    expect(order).toEqual(["c", "b", "a"]);
    expect(d).toMatch(/^-# 2 Static ที่กำลังหาคน/);
    expect(d).toMatch(/ครบแล้ว · 4\/4/);
  });

  test("the picture shows at most four statics, in the card's order", () => {
    const many = ["a", "b", "c", "d", "e", "f"].map((id, i) => st(id, {
      createdAt: new Date(NOW - i * 3600_000).toISOString(),
    }));
    const url = staticsEmbed(many)!.image.url;
    expect(url).toMatch(/ids=a,b,c,d&/);
  });

  test("a change to any static on the picture changes its address", () => {
    const before = staticsEmbed([st("126"), st("116")])!.image.url;
    const joined = staticsEmbed([st("126"), st("116", { seats: fullSeats })])!.image.url;
    const covered = staticsEmbed([st("126", {
      cover: "5b0c9d6e-1f2a-4b3c-8d4e-5f6a7b8c9d0e/cover-1762934400000-a1b2c3.webp",
    }), st("116")])!.image.url;
    expect(joined).not.toBe(before);
    expect(covered).not.toBe(before);
    expect(staticsEmbed([st("126"), st("116")])!.image.url).toBe(before);
  });

  test("never more than ten embeds: nine evenings and the statics card", () => {
    const evenings = Array.from({ length: 14 }, (_, i) => party({
      id: String(200 + i), startsAt: new Date(NOW + (i + 1) * 3600_000).toISOString(),
    }));
    const m = boardMessage(evenings, NOW, new Map(), [st("126")]);
    expect(m.embeds).toHaveLength(10);
    expect(m.embeds.at(-1)!.title).toBe("CASH Static Finder");
    expect(JSON.stringify(m)).not.toMatch(EMOJI);
  });

  test("the whole message keeps within Discord's 6000 characters of embed text", () => {
    const long = "ข้อความยาวมาก ".repeat(40);
    const evenings = Array.from({ length: 9 }, (_, i) => party({
      id: String(300 + i), note: long, startsAt: new Date(NOW + (i + 1) * 3600_000).toISOString(),
    }));
    const m = boardMessage(evenings, NOW, new Map(), [st("126"), st("127"), st("128")]);
    const size = m.embeds.reduce((n, e) => n + (e.title?.length ?? 0) + (e.description?.length ?? 0)
      + ((e as { author?: { name?: string } }).author?.name?.length ?? 0)
      + (e.fields ?? []).reduce((k, f) => k + f.name.length + f.value.length, 0), 0);
    expect(size).toBeLessThanOrEqual(6000);
    // The status line survives the cut; only the note is shortened.
    expect(m.embeds[0].description).toMatch(/^\*\*[^*]+\*\* · เริ่ม <t:\d+:t>/);
    expect(m.embeds.at(-1)!.title).toBe("CASH Static Finder");
  });
});

describe("a party with more people on Flex than seats", () => {
  const seat = (n: number) => ({
    characterId: n, name: `p${n}`, avatar: null, confirmedAt: "2026-11-12T07:00:00Z", seatRowId: n,
  });
  const over = party({
    seats: { Tank: seat(1), Heal: seat(2), D1: seat(3), D2: seat(4) },
    floating: [{ ...seat(5), flex: { all: true } }],
  });

  test("names the reserve, and says 4/4 rather than 5/4", () => {
    const msg = boardMessage([over], NOW);
    const flex = msg.embeds[0].fields!.find((f) => f.name === "Flex");
    expect(flex?.value).toBe("p5 (สำรอง)");
    const text = JSON.stringify(msg);
    expect(text).toContain("4/4 · สำรอง 1");
    expect(text).not.toContain("5/4");
  });

  test("gets a new picture when the reserve arrives", () => {
    const before = boardMessage([{ ...over, floating: [] }], NOW).embeds[0].image!.url;
    expect(boardMessage([over], NOW).embeds[0].image!.url).not.toBe(before);
  });

  test("is a static with nobody left to look for", () => {
    const text = JSON.stringify(staticsEmbed([{ ...over, isStatic: true }]));
    expect(text).toContain("ครบแล้ว · 4/4 · สำรอง 1");
  });
});

describe("who is on air, in Discord (the owner, 2026-12-17)", () => {
  const view = (characterId: number, login: string) => ({
    characterId, login, channel: login, title: "", viewers: 3, thumb: "",
  });
  const air = { live: { 299: [view(7, "sekinegaming")] }, who: { "7": { name: "Mizuki Sekine" } } };
  const quiet = party({ id: "297", startsAt: "2026-11-12T12:00:00Z", note: "หนูผี" });
  const onAir = party({ id: "299", startsAt: "2026-11-12T13:00:00Z", note: "test" });
  const color = (e: unknown) => (e as { color: number }).color;
  const buttons = (m: { components: unknown[] }) =>
    (m.components.at(-1) as { components: { label: string; url: string }[] }).components;

  test("the room on air comes first, in the site's red, with who and a way to watch", () => {
    const m = boardMessage([quiet, onAir], NOW, new Map(), [], air);
    expect(m.embeds[0].url).toMatch(/\/party\/299$/);
    expect(color(m.embeds[0])).toBe(0xd14b3a);
    expect(color(m.embeds[1])).not.toBe(0xd14b3a);
    const [, live, note] = m.embeds[0].description!.split("\n");
    expect(live).toBe("**ไลฟ์อยู่** · [Mizuki Sekine](https://www.twitch.tv/sekinegaming)"
      + " · [ดูพร้อมแชตบนเว็บ](https://cashfc-website.vercel.app/party?p=299)");
    expect(note).toBe("test");
    expect(m.embeds[0].image!.url).toMatch(/\.L&on=1$/);
    expect(m.embeds[1].image!.url).not.toMatch(/on=1/);
    expect(JSON.stringify(m)).not.toMatch(EMOJI);
  });

  test("the header counts the rooms on air on a line of its own, and the watch button shows", () => {
    const m = boardMessage([quiet, onAir], NOW, new Map(), [], air);
    expect(m.content).toContain("2 ปาร์ตี้ที่ยังเปิดอยู่\n**กำลังไลฟ์ 1 ห้อง**\n-# อัปเดตล่าสุด");
    expect(buttons(m).map((b) => b.label)).toEqual(["ตั้งปาร์ตี้", "เปิดบอร์ดบนเว็บ", "ดูไลฟ์ตอนนี้"]);
    expect(buttons(m)[2].url).toMatch(/\/party\?live=1$/);
  });

  test("nobody on air: no count, no button, nothing lifted", () => {
    const m = boardMessage([quiet, onAir], NOW);
    expect(m.content).not.toContain("กำลังไลฟ์");
    expect(buttons(m)).toHaveLength(2);
    expect(m.embeds[0].url).toMatch(/\/party\/297$/);
  });

  test("two on air in one room are both named", () => {
    const two = { live: { 299: [view(7, "sekinegaming"), view(8, "kaozuai")] },
      who: { "7": { name: "Mizuki Sekine" }, "8": { name: "Kaozuai Xino" } } };
    const line = boardMessage([onAir], NOW, new Map(), [], two).embeds[0].description!.split("\n")[1];
    expect(line).toMatch(/^\*\*ไลฟ์อยู่ 2 จอ\*\* · \[Mizuki Sekine\]\(.+\) · \[Kaozuai Xino\]\(.+\) · \[ดูพร้อมแชตบนเว็บ\]/);
  });

  test("a name cannot break the markdown it sits in", () => {
    const odd = { live: air.live, who: { "7": { name: "A*b_[c](d)" } } };
    const line = boardMessage([onAir], NOW, new Map(), [], odd).embeds[0].description!.split("\n")[1];
    expect(line).toContain("[A\\*b\\_\\[c\\]\\(d\\)](https://www.twitch.tv/sekinegaming)");
  });

  test("a party that says it will stream: a quiet line, and a picture of its own", () => {
    const plain = boardMessage([quiet], NOW).embeds[0];
    const will = boardMessage([{ ...quiet, willStream: true }], NOW).embeds[0];
    expect(will.description!.split("\n")).toEqual([plain.description!.split("\n")[0], "-# จะมีไลฟ์ให้ดูตอนเล่น", "หนูผี"]);
    expect(will.image!.url).toMatch(/\.W$/);
    expect(will.image!.url).not.toBe(plain.image!.url);
    expect(color(will)).toBe(color(plain));
  });

  test("the dropdown says which one is on air", () => {
    const m = boardMessage([quiet, onAir], NOW, new Map(), [], air);
    const menu = (m.components[0] as { components: { options: { description: string }[] }[] }).components[0];
    expect(menu.options[0].description).toMatch(/· ไลฟ์อยู่ ·/);
    expect(menu.options[1].description).not.toContain("ไลฟ์อยู่");
  });

  test("the live line survives the cut to Discord's 6000", () => {
    const long = "ข้อความยาวมาก ".repeat(40);
    const evenings = Array.from({ length: 9 }, (_, i) => party({
      id: String(300 + i), note: long, startsAt: new Date(NOW + (i + 1) * 3600_000).toISOString(),
    }));
    const everyone = { live: Object.fromEntries(evenings.map((p, i) => [Number(p.id), [view(i + 1, `c${i}`)]])), who: {} };
    const m = boardMessage(evenings, NOW, new Map(), [st("126")], everyone);
    const size = m.embeds.reduce((n, e) => n + (e.title?.length ?? 0) + (e.description?.length ?? 0)
      + ((e as { author?: { name?: string } }).author?.name?.length ?? 0)
      + (e.fields ?? []).reduce((k, f) => k + f.name.length + f.value.length, 0), 0);
    expect(size).toBeLessThanOrEqual(6000);
    for (const e of m.embeds.slice(0, -1)) {
      expect(e.description!.split("\n")[1]).toMatch(/^\*\*ไลฟ์อยู่\*\* · \[c\d\]/);
    }
  });

  test("statics: the one on air first, its line, and LIVE asked of its strip", () => {
    const ucob = st("115", { createdAt: "2026-11-01T00:00:00Z", seats: fullSeats });
    const fru = st("295", { createdAt: "2026-11-10T00:00:00Z" });
    const staticAir = { live: { 115: [view(9, "kaozuai")] }, who: { "9": { name: "Kaozuai Xino" } } };
    const card = staticsEmbed([fru, ucob], staticAir, NOW)!;
    const order = [...card.description.matchAll(/\/party\/(\d+)\)\*\*/g)].map((x) => x[1]);
    expect(order).toEqual(["115", "295"]);
    expect(card.description).toContain("ครบแล้ว · 4/4\n**ไลฟ์อยู่** · [Kaozuai Xino](https://www.twitch.tv/kaozuai)");
    expect(card.image.url).toMatch(/ids=115,295&on=115&v=/);
    const m = boardMessage([], NOW, new Map(), [fru, ucob], staticAir);
    expect(m.content).toContain("**กำลังไลฟ์ 1 ห้อง** (รวม Static)");
    expect(buttons(m).map((b) => b.label)).toContain("ดูไลฟ์ตอนนี้");
  });

  test("statics: the next session, and that it will be streamed", () => {
    const soon = new Date(NOW + 30 * 60_000).toISOString();
    const later = new Date(NOW + 3 * 86_400_000).toISOString();
    const s = Math.floor(Date.parse(soon) / 1000), l = Math.floor(Date.parse(later) / 1000);
    const d1 = staticsEmbed([st("115", { startsAt: soon, willStream: true })], undefined, NOW)!.description;
    expect(d1).toContain(`รอบถัดไป <t:${s}:t> · <t:${s}:R> · จะมีไลฟ์`);
    const d2 = staticsEmbed([st("115", { startsAt: later })], undefined, NOW)!.description;
    expect(d2).toContain(`รอบถัดไป <t:${l}:f>`);
    expect(d2).not.toContain("จะมีไลฟ์");
    const playing = new Date(NOW - 10 * 60_000).toISOString();
    expect(staticsEmbed([st("115", { startsAt: playing })], undefined, NOW)!.description)
      .toContain("กำลังเล่นรอบนี้ · เริ่ม <t:");
    // Gone by with no next session set: no line at all.
    expect(staticsEmbed([st("115")], undefined, NOW)!.description).not.toMatch(/รอบถัดไป|กำลังเล่นรอบนี้/);
  });
});
