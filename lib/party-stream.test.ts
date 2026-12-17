import { describe, expect, it } from "vitest";
import {
  endedClaims, isFfxiv, liveViews, partiesToAsk, playerUrl, safeNext, sameBroadcast, seatKey, thumbAt,
  type SeatedParty, type StreamClaim, type TwitchStream,
} from "./party-stream";

const stream = (over: Partial<TwitchStream> = {}): TwitchStream => ({
  user_id: "1001", user_login: "mira_live", user_name: "Mira_Live", game_name: "Final Fantasy XIV Online",
  title: "FRU P4 prog", viewer_count: 28, started_at: "2026-12-17T13:00:00Z",
  thumbnail_url: "https://static-cdn.jtvnw.net/previews-ttv/live_user_mira_live-{width}x{height}.jpg",
  type: "live", ...over,
});
const claim = (over: Partial<StreamClaim> = {}): StreamClaim => ({
  party_id: 7, character_id: 2001, twitch_id: "1001", broadcast_at: "2026-12-17T13:00:30Z", ...over,
});
const seated = new Set([seatKey(7, 2001), seatKey(7, 2003)]);

describe("isFfxiv", () => {
  it("knows the game by its name", () => {
    expect(isFfxiv({ game_name: "Final Fantasy XIV Online" })).toBe(true);
    expect(isFfxiv({ game_name: " final fantasy xiv online" })).toBe(true);
    expect(isFfxiv({ game_name: "Just Chatting" })).toBe(false);
    expect(isFfxiv({ game_name: "Final Fantasy XVI" })).toBe(false);
  });
});

describe("sameBroadcast", () => {
  it("is the same broadcast within two minutes", () => {
    expect(sameBroadcast("2026-12-17T13:00:00Z", "2026-12-17T13:01:59Z")).toBe(true);
  });
  it("asks again for a new broadcast", () => {
    expect(sameBroadcast("2026-12-15T13:00:00Z", "2026-12-17T13:00:00Z")).toBe(false);
  });
  it("is never true about nonsense", () => {
    expect(sameBroadcast("", "2026-12-17T13:00:00Z")).toBe(false);
  });
});

describe("endedClaims", () => {
  const at = Date.parse("2026-12-17T14:00:00Z");
  const old = (over: Partial<StreamClaim> = {}) => ({ ...claim(over), claimed_at: "2026-12-17T13:05:00Z" });
  it("keeps a claim whose broadcast is on air", () => {
    expect(endedClaims([old()], [stream()], at)).toEqual([]);
  });
  it("keeps it on air in another game", () => {
    expect(endedClaims([old()], [stream({ game_name: "Just Chatting" })], at)).toEqual([]);
  });
  it("ends it when the channel is off air", () => {
    expect(endedClaims([old()], [], at)).toHaveLength(1);
  });
  it("ends it when the channel is on a later broadcast", () => {
    expect(endedClaims([old()], [stream({ started_at: "2026-12-17T13:50:00Z" })], at)).toHaveLength(1);
  });
  it("leaves a claim alone in its first minutes", () => {
    expect(endedClaims([{ ...claim(), claimed_at: "2026-12-17T13:58:30Z" }], [], at)).toEqual([]);
  });
});

describe("liveViews", () => {
  it("shows a seated member live in FFXIV on the claimed broadcast", () => {
    const v = liveViews([claim()], [stream()], seated, 0);
    expect(v[7]).toEqual([{
      characterId: 2001, login: "mira_live", channel: "Mira_Live", title: "FRU P4 prog", viewers: 28,
      thumb: "https://static-cdn.jtvnw.net/previews-ttv/live_user_mira_live-320x180.jpg?t=0",
    }]);
  });
  it("drops a stream in another game", () => {
    expect(liveViews([claim()], [stream({ game_name: "Just Chatting" })], seated)).toEqual({});
  });
  it("drops a claim about an earlier broadcast", () => {
    expect(liveViews([claim({ broadcast_at: "2026-12-15T13:00:00Z" })], [stream()], seated)).toEqual({});
  });
  it("drops somebody who has left the party", () => {
    expect(liveViews([claim()], [stream()], new Set([seatKey(7, 2003)]))).toEqual({});
  });
  it("drops a channel that is not live", () => {
    expect(liveViews([claim()], [], seated)).toEqual({});
    expect(liveViews([claim()], [stream({ type: "" })], seated)).toEqual({});
  });
  it("matches the account, not the name: a login that changed hands is not the channel", () => {
    expect(liveViews([claim()], [stream({ user_id: "2002" })], seated)).toEqual({});
  });
  it("follows a channel that was renamed, and plays it under its new name", () => {
    const v = liveViews([claim()], [stream({ user_login: "Mira_Renamed" })], seated);
    expect(v[7][0].login).toBe("mira_renamed");
  });
  it("keeps a thumbnail only from Twitch's own image host", () => {
    const v = liveViews([claim()], [stream({ thumbnail_url: "https://evil.example/x-{width}x{height}.jpg" })], seated);
    expect(v[7][0].thumb).toBe("");
  });
});

describe("partiesToAsk", () => {
  const NOW = Date.parse("2026-12-17T13:00:00Z");
  const at = (h: number) => new Date(NOW + h * 3_600_000).toISOString();
  const p = (id: number, h: number, over: Partial<SeatedParty> = {}): SeatedParty =>
    ({ id, starts_at: at(h), is_static: false, ended_at: null, deleted_at: null, ...over });

  it("asks about a party under way or about to start, not last week's or next week's", () => {
    const got = partiesToAsk([p(1, -2), p(2, 0.5), p(3, -24 * 7), p(4, 24 * 3), p(5, -13)], NOW);
    expect(got.map((x) => x.id)).toEqual([2, 1]);
  });
  it("asks about a static whenever its first night was, after the evening's parties", () => {
    const got = partiesToAsk([p(9, -24 * 30, { is_static: true }), p(1, -1)], NOW);
    expect(got.map((x) => x.id)).toEqual([1, 9]);
  });
  it("leaves out what ended or was taken down", () => {
    const got = partiesToAsk([
      p(1, 0, { ended_at: at(-0.5) }), p(2, 0, { deleted_at: at(-0.5) }),
      p(3, -24, { is_static: true, ended_at: at(-1) }),
    ], NOW);
    expect(got).toEqual([]);
  });
  it("asks first about a party whose lead said it will be streamed", () => {
    const got = partiesToAsk([p(1, 0), p(2, -2, { will_stream: true })], NOW);
    expect(got.map((x) => x.id)).toEqual([2, 1]);
  });
  it("offers three at most", () => {
    const got = partiesToAsk([p(1, 0), p(2, -1), p(3, 0.5), p(4, -3), p(5, -100, { is_static: true })], NOW);
    expect(got.map((x) => x.id)).toEqual([1, 3, 2]);
  });
});

describe("safeNext", () => {
  it("keeps a path on this site", () => {
    expect(safeNext("/party/12")).toBe("/party/12");
  });
  it("refuses everything that leaves it", () => {
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "party", "", "/x\ny"]) {
      expect(safeNext(bad)).toBe("/profile");
    }
  });
});

describe("thumbAt / playerUrl", () => {
  it("stamps the still every two minutes", () => {
    expect(thumbAt(stream().thumbnail_url, 320, 180, 240_000)).toMatch(/-320x180\.jpg\?t=2$/);
  });
  it("names this page's own host as the parent", () => {
    const u = new URL(playerUrl("mira_live", "cashfc-website.vercel.app", true));
    expect(u.origin).toBe("https://player.twitch.tv");
    expect(u.searchParams.get("parent")).toBe("cashfc-website.vercel.app");
    expect(u.searchParams.get("muted")).toBe("true");
  });
});
