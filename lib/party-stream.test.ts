import { describe, expect, it } from "vitest";
import {
  isFfxiv, liveViews, partyIds, playerUrl, safeNext, sameBroadcast, seatKey, thumbAt,
  type StreamClaim, type TwitchStream,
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

describe("partyIds", () => {
  it("sorts, dedupes and drops what is not an id", () => {
    expect(partyIds("12,3,abc,3,-4, 7 ")).toEqual([3, 7, 12]);
  });
  it("stops at forty", () => {
    expect(partyIds(Array.from({ length: 60 }, (_, i) => i + 1).join(","))).toHaveLength(40);
  });
  it("is empty for nothing", () => {
    expect(partyIds(null)).toEqual([]);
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
