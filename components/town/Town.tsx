// CASINO_NATIVE_MAP: native Town runtime, private admin rehearsal.
"use client";

import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import type { TownMapAddon } from "@/lib/town/map-addon";
import { useLang } from "@/lib/i18n";
import popotoArt from "@/assets/popoto/popoto.webp";
import {
  BENCHES, BEYOND_PROPS, BOARD, TRADE_BOARD, BUILDINGS, CAMP, FAR, FARM, FARM_ALL, FARM_PROPS, FOREST, FOREST_PROPS, MOUNTAIN, FOUNTAIN, GATES, GREAT_TREE, WATERFALL, KEEPERS, KITCHEN, NEAR, PIER, PROPS, PROXIMITY, ROADWORKS, ROWS, COLS, SMITH, SPEED, SHOP, SIT_HERE, STOREBOX, TILE_H, TILE_W, YARD_SEATS, riverMiddle, T2, F2, liftAt, showGroundOf,
  atFire, atWell, wellBy, benchAt, bySmith, byStorebox, distance, fishFrom, fromIso, indoors as underRoof, isBuilt, isFar, setBridge, setBuilt, setFar, setCasinoDoor, groundAt, hearing, inDiningYard, onYard, placeOf, plotAt, toIso, walkable, yardPlace, yardSeat, type Building, type Facing, type Fishing, type Keeper, type Place, type Prop, type Vec,
} from "@/lib/town/world";
import { bridgeSpans, bridgeWhole } from "@/lib/town/bridge";
import { DECOR, FACES, artOf, carving, gateLook, ringAt } from "@/lib/town/decor";
// ── the editor's town ── (lib/town/town2: drawn from its own pictures, fetched as they come near the view)
import { Town2Art } from "@/lib/town/town2-art";
import { CityArt } from "@/lib/town/city-art";
import { drawCityWater } from "@/lib/town/city-water";
import { farm2Art } from "@/lib/town/farm2-art";
import { drawPixelFlames } from "./flames";
import { F2_BENCH_OF, F2_CHESTS, F2_SCARECROWS, F2_TRADE_BOARDS } from "@/lib/town/farm2";
import type { HdTown } from "@/lib/town-hd/engine";
import { rimAt, type Shade, type Stand } from "@/lib/town-hd/shade";
import { Capture } from "@/lib/town-hd/capture";
import type { Finish } from "@/lib/town-hd/finish";
import { hdOf, keepHd, keptHd, type HdChoice } from "@/lib/town-hd/choice";
// (the editor's town this page has: the city's or town2's, lib/town/ed)
import { ed } from "@/lib/town/ed";
import { CITY } from "@/lib/town/town-map";
const { T2_CASINO_DOOR, T2_CHEST_OPEN, T2_CHEST_SHUT, T2_CHESTS, T2_HALL, T2_LAMP_LIGHT, T2_PROP_THING, T2_RINGS, T2_THINGS, T2_BOARD_THING, T2_TRADE_THING, T2_FOUNTAIN_THING, t2RiverPoint } = ed;
// ── Granny Twilla's clothes shop ── (lib/town/shop-room: a room of its own, drawn from its own pictures as it comes near)
import { ShopRoomArt } from "@/lib/town/shop-room-art";
import { SHOP_BOARD } from "@/lib/town/shop-room";
import type { ShopWindowProps } from "./TownTailor";
// ── the Popoto Casino ── (lib/town/casino-room: a room of its own down the kura's door; components/casino/CasinoInTown is its sheet)
import { CasinoRoomArt } from "@/lib/town/casino-room-art";
import { CASINO_ROOM, CASINO_SOFA_SEATS, sofaSeatAt, stoolAt } from "@/lib/town/casino-room";
import { letIn, type CasinoSettings } from "@/lib/casino";
// (the Casino Coin's own chip beside its count in the status bar: the owner, 2026-10-27)
import CasinoChipIcon from "@/components/casino/CasinoChipIcon";
import { useAdmin } from "@/lib/admin";
import { BOUNDS, START_DESK, clampCam, clampScale, startScale, toIsoPoint, toScreen, zoomAt, type Cam } from "@/lib/town/camera";
import { PACE, keepFps, keptFps, nap, paceOf, paced, wokenFor, type Fps } from "@/lib/town/pace";
import { canvasDpr } from "@/lib/town/rendering";
import { SaidLayer } from "@/lib/town/said-layer";
import { PUDDLE_SIZES, RING_MS, Rain, ageOf, drawPicture, puddleRing, puddleRingsFor, puddlesFor, ringsFor, type Pictures } from "@/lib/town/rain";
import { Snow } from "@/lib/town/snow";
import { coldAt, snowAt, winterAt, winterTint } from "@/lib/town/season";
import { keepLimitedMinimal, keepMotion, keptLimitedMinimal, keptMotion } from "@/lib/town/motion";
import { SHOP as STALL_RULES } from "@/lib/town/shop";
import { SIGN, decodeSign, inReach, type Sign } from "@/lib/town/sign";
import { askFor, chatFor, talkFor, type Line, type Speaker } from "@/lib/town/talk";
import { DOLL_PX, WALK_FPS, facingFor, loadPixelKit, type PixelKit, type View } from "@/lib/town/pixeldoll";
import LIMITED_FX from "@/lib/town/limited-fx.json";
import { drawLimitedTitle, type LimitedTitle } from "./limited-title";
import { auraBehind, auraFront, auraLights, auraOverDark, auraState, type AuraState, type Wearer } from "./limited-aura";
import { loadBoxes, loadForest, loadScenery, type SceneryKit } from "@/lib/town/scenery";
import { boxSprite } from "@/lib/town/box-art";
import { personHitAt } from "@/lib/town/person-hit";
import { bangkokMinute, daylight, daylightAt, overcast, sunOf } from "@/lib/town/daylight";
import { SHAPES as CLOUD_SHAPES, cloudBlobs, cloudsAt } from "@/lib/town/clouds";
import { SKINS, decodeLook, defaultLook, hairsFor, onlyOwnedHair, readLook, savedLook, skinsOf, type Look } from "@/lib/town/look";
import { BUILDING, POLL, etaShort } from "@/lib/town/board";
import { alongRoute, outingsNow, presence, type Activity, type Outing } from "@/lib/town/popotos";
import { BIRDS, BUTTERFLIES, birdAt, butterflyAt, petsOf, rompsNow } from "@/lib/town/critters";
import { SKIES } from "@/lib/town/skies";
import { FINE, effectsOf, forcedWeather, readWeather, type Effects } from "@/lib/town/weather";
import { createClient } from "@/lib/supabase/client";
import type { PeerInfo } from "@/lib/town/voice";
import type { Identity } from "@/lib/town/room";
import { resumable } from "@/lib/town/active";
import { BUBBLE_MS, reachNote, wrapLines } from "@/lib/town/chat";
import { ROOM_CAP, openSession, type Avatar, type TownSession } from "@/lib/town/session";
import { DbKeeper, type Ask, type Keeper as GameKeeper, type Looked } from "@/lib/town/keeper";
import { laid, type Dress } from "@/lib/town/special-uses";
import ChatHistory, { ChatPlace } from "./ChatHistory";
import Wardrobe from "./Wardrobe";
import { TownElementProvider } from "./TownElementFx";
import { ElementBursts, paintElementAction } from './element-action-art';
import { announceElementAction, onElementAction } from './element-action-events';
import { readElementAction } from '@/lib/town/element-action';
import { measureElement } from '@/lib/town/sfx';
import TownClock from "./TownClock";
import TownOutNow from "./TownOutNow";
import { RANK_TITLES } from "@/lib/town/well";
import { ALL_GIFTS, CHARMS, dueOf, giftsOf, type Gifts } from "@/lib/town/gifts";
import { rides } from "@/lib/town/riding";
import { ALL_LINE_IDS, titleOf, type LinesTold, type Worn } from "@/lib/town/lines";
import { CART } from "@/lib/town/cart";
import { companyOf, type Beside } from "@/lib/town/company";
import { BOX, byMoreChest } from "@/lib/town/box";
import TownBoard from "./TownBoard";
import { useFestival } from "./useFestival";
import FestivalPhase from "./FestivalPhase";
import { designCode, designFromCode, type Design as KrathongDesign, type KrathongView } from "@/lib/town/krathong";
import { CANVAS as KRATHONG_CANVAS, MAP_SCALE as KRATHONG_SCALE, drawKrathong } from "@/lib/town/krathong-art";
/** (the dev test room only: `&lkAdmin=1` shows the stall as an admin sees it, its judge and the lucky draw's list; the
 * database asks its own admin flag whatever this says) */
const LK_ADMIN_IN_DEV = process.env.NODE_ENV !== "production" && typeof location !== "undefined" && new URLSearchParams(location.search).has("lkAdmin");
import { FLAME as KRATHONG_FLAME, drawHall as drawFestivalHall, drawRiver as drawKrathongRiver, drawStall as drawFestivalStall, type FestivalDraw } from "./festival-map";
import { PHASE_NAME, hallUp, isOpen as festivalOpen, openPhases, stageOf as festivalStage, windowOf as festivalWindow } from "@/lib/town/festivals";
import TownTalk, { type TalkAs, type TalkChoice } from "./TownTalk";
import type { TradeSummary, TradeView } from "./TownTrade";
import type { SmithView } from "./TownSmith";
import { GEMS, glowOf, readToolWord } from "@/lib/town/tools";
import { drawElementSkin, drawElementIcon, elementAppearance, rodElementMaterial, ROD_ART_GRIP, skinElements } from "./element-skins";
import type { ToolLook } from "@/lib/town/tools";
import { ROD_LOOKS, drawGems, drawIconRim, drawLevel, drawLongTool, gemLights, handOf, handSize, heldPicture, isLongTool, longHead, rimFor, seedOf, toolGrip, type LevelAt, type Rim } from "./held";
import type { FarmDraw } from "./TownFarm";
// ── gifts: farming ──
import { FAMILIAR_AWAY } from "@/lib/town/familiar-away";
import type { BugsAim } from "./TownBugs";
import type { GroundTap } from "./TownGround";
import type { BridgeTap, Hand } from "./TownBridge";
import type { Bearer, LampsHooks } from "./TownLamps";
import type { PastureHooks } from "./TownPasture";
import type { AnimalsView } from "./TownAnimals";
import { POPOTO_ASK, POPOTO_BARN, POPOTO_SOON, POPOTO_WHO, popotoChat, popotoHello } from "@/lib/town/pasture-talk";
import { POPOTO_TALK, loadPastureArt } from "@/lib/town/pasture-art";
import { STAG_SEAT, drawStag, loadStagArt, riderLift } from "@/lib/town/stag-art";
import { RAM, RAM_PACE, STAG, ramSeat, riderOf, runOf } from "@/lib/town/riding";
import { drawRam } from "./pasture-draw";
// ── the cloud ram's flock ──
import { Flocks, POP_SEATED, grazing, homeAt, onCloud, popAt, popPart, type Boarded, type FlockIn } from "@/lib/town/flock";
import { FLOCK_K, bigPicture, cloudPicture as cloudSheepPicture, drawHead, drawMount, flockHas, lambPicture, loadFlockArt, popFrame, popPicture, riderOn } from "@/lib/town/flock-art";
import { wagonPlace, wagonRun } from "@/lib/town/seats";
import SignIcon from "./SignIcon";
import type { SignView } from "./TownSign";
import { TownFaces } from "./TownFaces";
import { EXPRESSION_MS, expressionOf } from "@/lib/town/expression";
import { FACE_WEAR, HAIR_WEAR, HATS, NECK_WEAR, OUTFITS, WEAR_ALL_EVENT, limitedOf, onlyOwned, outfitBaseId, wearAllHere } from "@/lib/town/wear";
import type { Stuck } from "@/lib/town/session";
import type { Standing } from "./TownCook";
import type { Pairing, Stander } from "./TownLine";
import type { OpenDeal } from "./TownDeal";
// ── gifts: well ──
import type { DrinkPairing, OfferDrink } from "./TownDrink";
import { croaksAt, drinkNear, isBucket } from "@/lib/town/well-gifts";
import { drawCroak, drawRainGather, frogHop } from "./frog-art";
import type { FishPlace, LineState } from "./TownFish";
import { DISHES, type DishId, type ItemId } from "@/lib/town/items";
import { isRod, type RodId } from "@/lib/town/gear";
import { FishSfx, heard } from "@/lib/town/sfx";
import TownMusicButton from "./TownMusicButton";
import TownSettingsButton from "./TownSettingsButton";
import TownFoot, { FOOT_CSS, TownFootContext, type FootPlaces } from "./TownFoot";
import TownRide from "./TownRide";
import TownRamPack from "./TownRamPack";
import { SKIN_CSS } from "./TownSkin";
import { HUD_CSS, hudTierFor } from "./TownHud";
import { STAMINA } from "@/lib/town/stamina";
import TownIcon, { ICON_ATLAS, drawIcon, petScale, type IconName } from "./TownIcon";
import { BOAT_ROUTES, boatDrawShift, boatFishing, boatHolds, ridingBoat } from "@/lib/town/lotus-boats";
import { BOAT_LIFT, boatBob } from "@/lib/town/boat-art";
import { drawTitlePlate, plateSize } from "./title-plate";
import { FORGED_BEATS, drawForged } from "./TownForged";
// ── to come ── (the preview of the mountain and the cave: only its types here; the module itself is asked for in `next dev` alone)
import type { MoreFrame, MountainArt } from "./mountain-art";

/**
 * Cash Town's page: the map, who is here, the microphone and the wardrobe.
 *
 * The stay in town is a TownSession (lib/town/session), which outlives this
 * page: go to another page and you are still in town and still talking, with
 * the dock (TownBar) at the foot of it; come back and this page picks up the
 * same stay, with nothing to reconnect. Leaving is a button here or the dock's
 * ✕, or closing the tab.
 *
 * The map takes the whole window under the site's header (and runs under the
 * phone's tab bar, which floats over it), or all of the screen in fullscreen.
 * What sits over it is small and kept to the corners, so typing or talking
 * never hides the town: the chat is a slim bar at the bottom left (a button
 * on a phone), the microphone at the bottom right.
 *
 * Drawn on one canvas with plain 2D calls rather than a game engine. Avatars
 * are pixel Lalafell (lib/town/pixeldoll), from one picture fetched once; profile
 * pictures are only in the card a tap on somebody opens.
 *
 * Positions live in the session and are drawn every frame; React state is
 * only what the panels around the canvas show, so a walking avatar never
 * re-renders the page.
 */

export type TownMe = Identity;

/** A doll's height on the map, unscaled: the top of the head to the feet (a picture pixel is a unit). */
const DOLL_H = 77;
/**
 * The ground's height at a tile, in the map's own pixels up the screen, where the 3D town has raised it (lib/town-hd/
 * engine's `heightAt`: low hills over the editor's maps' open land); 0 on level ground and wherever it has not. Everything
 * drawn at a tile is drawn that much higher (`project`), and a point of the screen is found under it again (`tileUnder`).
 */
let HILL: ((x: number, y: number) => number) | null = null;
const hillPx = (x: number, y: number) => (HILL ? HILL(x, y) * 39.2 : 0);
/** The city's ground's height at a point, in HILL's measure (39.2 of the map's pixels a unit): its own, not made up (lib/town/city). */
const cityHill = (x: number, y: number) => ed.t2Lift(x, y) / 39.2;
/** The tile under a point of the map's own pixels as the screen shows it: the ground there may stand higher than the level map. */
function tileUnder(ix: number, iy: number): Vec {
  let t = fromIso(ix, iy);
  if (HILL) for (let i = 0; i < 3; i++) t = fromIso(ix, iy + hillPx(t.x, t.y));
  return t;
}
/** Where a tile is in the map's own pixels as the screen shows it: raised with its ground. */
const isoUp = (x: number, y: number): Vec => { const q = toIso(x, y); return HILL ? { x: q.x, y: q.y - hillPx(x, y) } : q; };
/** The sheet the walkers' dolls are drawn on again for their shadows: so many cells, each so large, a doll's feet so far down its cell (map pixels). */
const DOLL_CELLS = { cols: 8, rows: 5, w: 112, h: 144, foot: 132 };
/** How long a line stays in the log over the map. */
const LOG_SHOWN_MS = 120_000;
/**
 * The town's game: the uncle's stall, the banker's counter, the bag, fishing, the farm, the kitchen, deals. Its
 * panels are asked for only when a keeper says the game is open to whoever is here (lib/town/keeper): the database's
 * for a member, and in `next dev`'s test room the browser's own trial (the owner, 2026-10-03: "ลองในเบราว์เซอร์ก่อน").
 * Until then the shopkeepers say they are not open yet, and none of this is loaded.
 *
 * The test window is the trial's, and for `next dev` only (the owner: "ปุ่ม test ใช้ได้เฉพาะใน DEV เท่านั้น"): its import,
 * and the trial's own, sit in a branch a production build drops. Look at the build's chunks before this is pushed,
 * to see that it did.
 */
const TownAnnouncements = lazy(() => import("./TownAnnouncements"));
const TownTrade = lazy(() => import("./TownTrade"));
/** Fishing from the finished deck, and a recipe unrolled to be read: of the same game, and loaded the same way. */
const TownFish = lazy(() => import("./TownFish"));
const TownTest = process.env.NODE_ENV !== "production" ? lazy(() => import("./TownTest")) : null;
// ── felling ── (the mountain's trees, to fell: in every build, but its board is shown only while the far side is open to me)
const TownTrees = lazy(() => import("./TownTrees"));
const TownFarm = lazy(() => import("./TownFarm"));
const TownForest = lazy(() => import("./TownForest"));
const TownResourceBench = lazy(() => import("./TownRewardActions").then(m=>({default:m.TownResourceBench})));
const TownBugs = lazy(() => import("./TownBugs"));
// (a giant fish landed together: lib/town/giant-fish)
const TownGiantFish = lazy(() => import("./TownGiantFish"));
// (insects found two new ways: lib/town/board-insects)
const TownBoardInsects = lazy(() => import("./TownBoardInsects"));
import type { ShakePairing } from "./TownBoardInsects";
import type { GiantPairing } from "./TownGiantFish";
import type { GiantHook } from "@/lib/town/giant-fish";
// ── mining ── (the mountain's rocks and the cave: in every build, shown only while the far side is open to me)
const TownMine = lazy(() => import("./TownMine"));
const TownWell = lazy(() => import("./TownWell"));
const TownStream = lazy(() => import("./TownStream"));
const TownFieldwork = lazy(() => import("./TownFieldwork"));
const TownBox = lazy(() => import("./TownBox"));
const TownGround = lazy(() => import("./TownGround"));
const TownBridge = lazy(() => import("./TownBridge"));
const TownLamps = lazy(() => import("./TownLamps"));
// ── the pasture ── (the animal line on the farm's new rows: its map, its panel and its games; docs/plans/animals)
const TownPasture = lazy(() => import("./TownPasture"));
const TownSign = lazy(() => import("./TownSign"));
const TownCircle = lazy(() => import("./TownCircle"));
const TownThanks = lazy(() => import("./TownThanks"));
const TownLine = lazy(() => import("./TownLine"));
// ── gifts: well ──
const TownDrink = lazy(() => import("./TownDrink"));
const TownFrog = lazy(() => import("./TownFrog"));
const TownMoon = lazy(() => import("./TownMoon"));
const TownCook = lazy(() => import("./TownCook"));
const TownDeal = lazy(() => import("./TownDeal"));
const TownHand = lazy(() => import("./TownHand"));
const TownScroll = lazy(() => import("./TownScroll"));
const TownLines = lazy(() => import("./TownLines"));
const TownFountain = lazy(() => import("./TownFountain"));
const TownKrathong = lazy(() => import("./TownKrathong"));
// ── forging ── (the blacksmith's screen: asked for only where whoever keeps the game has a smith)
const TownSmith = lazy(() => import("./TownSmith"));
// ── Granny Twilla's clothes shop ── (her clothes, from a talk with her, and the weekly auction, from the board on her wall:
// panel `tailor` and `auction`, each its own window, asked for only when opened)
const TownTailor = lazy(() => import("./TownTailor"));
// ── the Popoto Casino ── (its sheet, asked for only by whoever goes into it)
const CasinoInTown = lazy(() => import("@/components/casino/CasinoInTown"));
const TownAuction = lazy(() => import("./TownAuction"));
/** The clothes shop's windows: Granny's clothes, and the week's auction. */
export type ShopPanel = "tailor" | "auction";
/** What a nudge from the room may be about (lib/town/keeper's Looked). */
const NUDGES: readonly string[] = ["boats","stall", "farm", "kitchen", "deal", "fountain", "notices", "bugs", "line", "ground", "shop", /* mining */ "cave", /* felling */ "trees", /* the bridge and the lamps */ "works", "lamps", /* the pasture */ "animals"];
/** The colour a carrier's rank is written in under their name (lib/town/well): wood, silver, gold. */
const RANK_INK = ["#e0a66a", "#d5dce3", "#f2c94c"];
/** How near somebody has to stand for a deal to be opened with them, in tiles: lib/town/deal's own number, kept apart so that the catalog stays out of the map's code (a test holds the two together). */
const DEAL_NEAR = 3;
/** A sign as it was read, kept by what was told: the map reads everybody's every frame (lib/town/sign). */
const SIGNS_READ = new Map<string, Sign | null>();
function signOf(raw: string | undefined): Sign | null {
  if (!raw) return null;
  let s = SIGNS_READ.get(raw);
  if (s === undefined) { if (SIGNS_READ.size > 300) SIGNS_READ.clear(); s = decodeSign(raw); SIGNS_READ.set(raw, s); }
  return s;
}
/** The two marks of a stall's board, and a chat room's count: the board's own inks (TownSign's panels use the same). */
const SIGN_INK = { sell: "#a8452a", buy: "#2f6f8f", dark: "#3d2913", pale: "#f3e3c3", text: "#2b1a0c" };
/** How near somebody sits to be eating with me, in tiles. */
const EAT_NEAR = 3;
/** The river's moving parts, laid out once: streaks of current, glints, fish, and what drifts by. */
const STREAKS = Array.from({ length: 120 }, (_, i) => ({ t0: (i * 37.7) % 140, across: ((i * 0.618) % 1) * 5.6 - 2.8, speed: 0.9 + ((i * 0.37) % 1) * 0.6, len: 0.5 + ((i * 0.53) % 1) * 0.6 }));
const GLINTS = Array.from({ length: 60 }, (_, i) => ({ t: (i * 53.3) % 128, across: ((i * 0.414) % 1) * 5.6 - 2.8, ph: i * 1.7 }));
const FISH = Array.from({ length: 10 }, (_, i) => ({ t0: i * 21.4, across: ((i * 0.73) % 1) * 4.4 - 2.2, speed: 0.35 + (i % 3) * 0.12 }));
const DRIFT = [
  { name: "rv_leaf", k: 0.5 }, { name: "rv_lily", k: 0.55 }, { name: "rv_boat", k: 0.5 }, { name: "rv_leaf", k: 0.45 },
  { name: "rv_stick", k: 0.5 }, { name: "rv_duck", k: 0.48 }, { name: "rv_lily", k: 0.5 }, { name: "rv_leaf", k: 0.5 },
].map((d, i) => ({ ...d, t0: i * 21, across: ((i * 0.618) % 1) * 4.4 - 2.2, flip: i % 2 === 1 }));
/** Leaves blowing in fine weather, from the scenery picture: mostly green, some turning, a petal. */
const LEAVES = ["lf1", "lf1", "lf2", "lf2", "lf3", "lf4", "lf5", "lf6"];
/** The most leaves at once, falling, blowing and lying together. */
const LEAVES_MOST = 60;
/** The trees leaves fall from (pines keep theirs). */
const LEAF_TREES = PROPS.filter((p) => p.kind === "tree");
/**
 * A leaf: dropped from a tree ("fall"), on the steady wind ("wind"), or brought by a gust and gone with it
 * ("gust"). Where over the map (tiles), how high (unscaled pixels), its own rhythm, and once down, how long
 * it has lain (seconds) against how long it will.
 */
type Leaf = {
  kind: "fall" | "wind" | "gust"; x: number; y: number; h: number; ph: number; k: number; art: string;
  flutter: number; landed: number; rest: number; speed: number; spin: number; born?: number;
};
/** Where puddles lie when it rains: a fixed scatter over the plaza and the paths near it. */
const PUDDLES: Vec[] = (() => {
  const out: Vec[] = [];
  let a = 7;
  const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  for (let tries = 0; tries < 4000 && out.length < 60; tries++) {
    const x = 18 + rnd() * 28, y = 18 + rnd() * 28, g = groundAt(Math.floor(x), Math.floor(y));
    if ((g === "road" || g === "plaza") && walkable(Math.floor(x), Math.floor(y))) out.push({ x, y });
  }
  return out;
})();
/** What the mouse cursor shows: the arrow, the pointing hand, a bench to sit on, the fist while dragging. */
type CursorMode = "arrow" | "hand" | "sit" | "grab";
/** Each bench prop's place in BENCHES (a tap sits on it by that number). */
const benchIndex = new Map(BENCHES.map((b, i) => [b, i]));
/**
 * The nearest place to sit within a few steps of somewhere, as `sitOn` takes it: a place at one of the cooking
 * yard's tables, or a bench (a log by the camp's fire is one). Null when there is none: the ground will do.
 */
function seatNear(p: Vec): number | null {
  let best: number | null = null, far = 9;
  if (KITCHEN.stage === 2) KITCHEN.seats.forEach((seat, i) => { const d = distance(p, seat.at); if (d < far) { far = d; best = YARD_SEATS + i; } });
  BENCHES.forEach((b, i) => { const d = b.facing ? distance(p, { x: b.x + 0.5, y: b.y + 0.5 }) : Infinity; if (d < far) { far = d; best = i; } });
  return best;
}
// ── gifts: forest ──
/** A moss stag under its rider (lib/town/riding): how big its picture is drawn against the map's own pixels, and how far up its back is. */
const STEED = { k: 2.1, lift: 30 };
/** ── the pasture ── How far up a cloud ram's back is (lower than a stag's), and the hay wagon's bed. */
const RAM_LIFT = 24, WAGON_LIFT = 17;
/** How tall somebody sitting is against standing, for their name and the box a tap finds them in. */
const SIT_HEIGHT = 0.72;
/** How long a bite of a meal takes, the morsel going up and the chewing after it, in milliseconds. */
const BITE_MS = 2600;
/** Props drawn a little smaller than their pictures, to sit within a tile. */
const PROP_K: Partial<Record<string, number>> = {
  bin: 0.75, flowerbed: 0.8, signpost: 0.85, well: 0.75, shed: 0.9, scarecrow: 0.7, hay: 0.8, storebox: 0.9,
  // (the forest's two great things are drawn larger than their pictures: the tree over its three tiles by three, the cliff along the back of its pool)
  greattree: 1.7, waterfall: 1.6,
  // (pixel art that came drawn, each thing at its artist's own size: lib/town/decor)
  appletree: 0.8, stumpCaps: 0.7, stumpMoss: 0.7, jacko: 0.75, jacko2: 0.75, pumpkin: 0.62, pumpkin2: 0.62,
};
/** The picture a prop is drawn as: one of its kind's several (lib/town/decor), or its kind's own where the scenery has not that one (a picture built before it). */
const shown = (scenery: SceneryKit, p: Prop) => { const art = artOf(p); return scenery.has(art) ? art : p.kind; };
/** What the forest's own trees and rocks are drawn as until its picture has come (lib/town/scenery's loadForest): the town's. */
const FOREST_STAND_IN: Partial<Record<string, string>> = { oak: "tree", birch: "tree", bamboo: "pine", boulder: "rock" };
/** How long before the forest's picture is asked for again, when it did not come. */
const FOREST_AGAIN_MS = 30_000;
/** What leans in the wind: the town's trees and bushes, and the forest's. */
const SWAYS = ["tree", "pine", "bush", "oak", "birch", "bamboo"];
/** Popoto are drawn smaller than their pictures: about half a Lalafell tall. */
const POPOTO_K = 0.78;
/** How long a blink lasts. */
const BLINK_MS = 130;
/** How far a press may move and still be a tap (CSS pixels). */
const SLOP_TOUCH = 10;
const SLOP_MOUSE = 4;
/** How close the wardrobe brings the camera. */
const WARDROBE_ZOOM = 2;

const GROUND: Record<ReturnType<typeof groundAt>, [string, string]> = {
  grass: ["#22382f", "#253d33"],
  road: ["#343a46", "#373e4b"],
  plaza: ["#3d4452", "#424a59"],
  water: ["#1d4a6b", "#205073"],
  field: ["#4a3d2f", "#4f4232"],
  sand: ["#6b5d43", "#706247"],
  wood: ["#1f3027", "#22342b"],
};

/** The same steps by the keys' places on the keyboard, whatever layout is on (a Thai one sends no "w"). */
const WALK_CODES: Record<string, [number, number]> = {
  ArrowUp: [-1, -1], KeyW: [-1, -1], ArrowRight: [1, -1], KeyD: [1, -1], ArrowDown: [1, 1], KeyS: [1, 1], ArrowLeft: [-1, 1], KeyA: [-1, 1],
};
const KEYS: Record<string, [number, number]> = {
  ArrowUp: [-1, -1], w: [-1, -1], W: [-1, -1],
  ArrowRight: [1, -1], d: [1, -1], D: [1, -1],
  ArrowDown: [1, 1], s: [1, 1], S: [1, 1],
  ArrowLeft: [-1, 1], a: [-1, 1], A: [-1, 1],
};

/** How far above a bench's ground point its seat is (a picture pixel is a unit). */
/** The farm was switched (v323) since this page was read: it loads again, once, after a moment (a deed in hand is let go). */
let farmMoving = false;
function farmMoved() {
  if (farmMoving || typeof window === "undefined") return;
  farmMoving = true;
  try { localStorage.removeItem("cashtown:farm"); } catch { /* asked again on loading */ }
  window.setTimeout(() => window.location.reload(), 1200);
}
const SEAT_LIFT = 12;
/** A log by the forest camp's fire is lower than a bench. */
const LOG_LIFT = 7;
/** A bench's facing, as the doll's view. */
const FACINGS: Record<Facing, { view: View; mirror: boolean }> = {
  SE: { view: "front", mirror: false }, SW: { view: "front", mirror: true },
  NE: { view: "back", mirror: false }, NW: { view: "back", mirror: true },
};

/** The wardrobe turns you through the town's four walking directions. */
const TURNS: Array<{ view: View; mirror: boolean }> = [
  { view: "front", mirror: false }, { view: "back", mirror: false },
  { view: "back", mirror: true }, { view: "front", mirror: true },
];

const noSubscribe = () => () => {};

function useWords() {
  const { lang } = useLang();
  const th = lang === "th";
  return {
    th,
    testBadge: th ? "โหมดทดสอบ (dev)" : "Test mode (dev)",
    beta: th ? "ทดลอง" : "Beta",
    hintDesk: th ? "คลิกพื้นเพื่อเดิน · ลากเพื่อเลื่อน · หมุนล้อเมาส์เพื่อซูม · คลิกที่ใครเพื่อดูข้อมูล"
      : "Click the ground to walk · drag to look around · scroll to zoom · click somebody to see who",
    hintPhone: th ? "แตะพื้นเพื่อเดิน · ลากเพื่อเลื่อน · ถ่างสองนิ้วเพื่อซูม" : "Tap to walk · drag to look around · pinch to zoom",
    join: th ? "เปิดไมค์" : "Turn mic on",
    joinLong: th ? "เปิดไมค์ เข้าคุย" : "Turn mic on & join voice",
    mute: th ? "ปิดเสียงตัวเอง" : "Mute me",
    unmute: th ? "เปิดเสียงตัวเอง" : "Unmute me",
    leave: th ? "ออกจากเสียง" : "Leave voice",
    leaveTown: th ? "ออกจากเมือง" : "Leave town",
    left: th ? "ออกจากเมืองแล้ว" : "You left the town",
    reenter: th ? "เข้าเมืองอีกครั้ง" : "Enter again",
    near: th ? `ได้ยินชัดในระยะ ~${NEAR} ช่อง จางหายที่ ${FAR} ช่อง` : `Clear within ~${NEAR} tiles, silent at ${FAR}`,
    here: th ? "ในเมืองตอนนี้" : "Here now",
    peopleBtn: (n: number) => (th ? `${n} คนในเมือง` : `${n} in town`),
    you: th ? "คุณ" : "you",
    places: th ? "สถานที่" : "Places",
    go: th ? "ไปที่หน้านี้" : "Go to this page",
    close: th ? "ปิด" : "Close",
    hearing: (n: number) => (th ? `ได้ยิน ${n}%` : `${n}% volume`),
    inVoice: th ? "เปิดไมค์อยู่" : "Mic on",
    mutedNote: th ? "ปิดเสียงตัวเองอยู่" : "Muted",
    connected: th ? "ต่อเสียงแล้ว" : "voice connected",
    away: th ? "อยู่หน้าอื่นของเว็บ" : "on another page",
    connecting: th ? "กำลังเข้าเมือง…" : "Entering town…",
    needsMigration: th ? "ยังเข้าเมืองไม่ได้: ต้องรัน migration ของ Cash Town ใน SQL editor ก่อน" : "Can't enter yet: the Cash Town migration has to be run first",
    denied: th ? "ยังเข้าเมืองไม่ได้ ต้องยืนยันตัวละครก่อน" : "You need a verified character to enter",
    error: th ? "เชื่อมต่อเมืองไม่สำเร็จ ลองรีเฟรชอีกครั้ง" : "Couldn't connect to the town. Try refreshing.",
    full: (n: number) => (th ? `ห้องเต็มแล้ว (${n} คน) รอสักครู่ ระบบจะลองเข้าให้ใหม่เอง` : `The room is full (${n}). We'll keep trying to get you in.`),
    online: th ? "ออนไลน์" : "Online",
    reconnecting: th ? "กำลังต่อใหม่…" : "Reconnecting…",
    micDenied: th ? "เบราว์เซอร์ไม่อนุญาตให้ใช้ไมค์ — กดรูปกุญแจข้างช่อง URL แล้วอนุญาตไมโครโฟน" : "The browser blocked the microphone. Allow it from the lock icon by the address bar.",
    noMic: th ? "ไม่พบไมโครโฟนในเครื่องนี้" : "No microphone found on this device",
    micFailed: th ? "เปิดไมค์ไม่สำเร็จ" : "Couldn't start the microphone",
    tapToHear: th ? "แตะเพื่อฟังเสียง" : "Tap to hear",
    iceFailed: th ? "ต่อเสียงกับคนนี้ไม่สำเร็จ (เครือข่ายอาจกั้น P2P)" : "Voice couldn't connect to this person (the network may block peer-to-peer)",
    connectingVoice: th ? "กำลังต่อเสียง…" : "connecting voice…",
    canvasLabel: th ? "แผนที่ Cash Town แตะพื้นเพื่อเดิน แตะที่ใครเพื่อดูข้อมูล" : "Cash Town map. Tap the ground to walk, tap somebody to see who they are.",
    stats: th ? "สถิติ" : "Stats",
    statsHead: (n: number, up: number, lines: number, fps: number) => th
      ? `ในห้อง ${n} คน · สายเสียง ${up}/${lines} ต่อแล้ว · ${fps} fps`
      : `${n} here · ${up}/${lines} voice lines up · ${fps} fps`,
    statsNone: th ? "ยังไม่มีสายเสียง (ต้องเปิดไมค์ทั้งสองฝั่ง)" : "No voice lines yet (both sides need their mic on)",
    statsCols: th ? ["ใคร", "สถานะ", "RTT", "jitter", "หาย", "kbps", "ทาง"] : ["Who", "State", "RTT", "Jitter", "Lost", "kbps", "Path"],
    direct: th ? "ตรง" : "direct",
    relay: "relay",
    chat: th ? "แชท" : "Chat",
    chatPlaceholder: th ? "คุยในแผนที่นี้… (Enter)" : "Chat on this map… (Enter)",
    chatPlaceholderPhone: th ? "คุยในแผนที่นี้…" : "Chat on this map…",
    // (the whole town hears a line: lib/town/chat ChatReach)
    chatPlaceholderTown: th ? "พิมพ์คุยกับทุกคนในเมือง… (Enter)" : "Say something to the whole town… (Enter)",
    chatPlaceholderTownPhone: th ? "พิมพ์คุยกับทุกคนในเมือง…" : "Say something to the whole town…",
    history: th ? "ประวัติแชท" : "Chat history",
    historyClose: th ? "ย่อประวัติแชท" : "Hide chat history",
    historyOpen: th ? "แตะเพื่อเลื่อนดูประวัติแชท" : "Tap to scroll back through the chat",
    send: th ? "ส่ง" : "Send",
    chatLog: th ? "แชทล่าสุด" : "Recent chat",
    slow: th ? "พิมพ์เร็วไปนิด รอแป๊บนึงนะ" : "A little fast. Wait a moment.",
    offline: th ? "ยังส่งไม่ได้ กำลังต่อใหม่" : "Can't send while reconnecting.",
    wardrobe: th ? "แต่งตัว" : "Wardrobe",
    emote: th ? "ท่าทาง" : "Emotes",
    sitDown: th ? "นั่งลง" : "Sit down",
    standUp: th ? "ลุกขึ้น" : "Stand up",
    fullscreen: th ? "เต็มจอ" : "Fullscreen",
    exitFullscreen: th ? "ออกจากเต็มจอ" : "Exit fullscreen",
    zoomIn: th ? "ซูมเข้า" : "Zoom in",
    zoomOut: th ? "ซูมออก" : "Zoom out",
    recenter: th ? "กลับมาที่ตัวเรา" : "Back to me",
    walkTo: th ? "เดินไปหา" : "Walk over",
    find: th ? "ไปดูคนนี้" : "Show on the map",
  };
}

/** Somebody's card, over their head (`top`), or under their feet (`bottom`) near the top of the screen. */
type Card = { id: string; x: number; top: number; bottom: number };

/** `cap` is for tests (TownGate's dev-only test room); everybody else gets ROOM_CAP. */
/** Familiars that float rather than walk (the reward ranks'): drawn up off the ground with a shadow, as the flyers are. */
const FLOATERS = new Set<string>(["famGardenMender", "famRiverDragon", "famWaterRelay"]);
/** Every familiar that goes by air: these keep by a member out on a lotus boat, the others wait on its dock. */
const FLIERS = new Set<string>([...FLOATERS, "famButterfly", "famBat", "famWoodpecker"]);
/** A familiar's frames, when the atlas has them: `<id>A`/`<id>B` (two steps or wing beats), or the fairy's `F1`..`F4` and `M1`, `M2`. */
const PET_LOOPS = new Map<string, { go: IconName[]; mend?: IconName[] } | null>();
function petLoop(name: string): { go: IconName[]; mend?: IconName[] } | null {
  if (!PET_LOOPS.has(name)) {
    const has = (n: string) => n in ICON_ATLAS.icons, f = [1, 2, 3, 4].map((i) => `${name}F${i}`);
    PET_LOOPS.set(name, f.every(has) ? { go: f as IconName[], ...(has(`${name}M1`) && has(`${name}M2`) ? { mend: [`${name}M1`, `${name}M2`] as string[] as IconName[] } : {}) }
      : has(`${name}A`) && has(`${name}B`) ? { go: [`${name}A`, `${name}B`] as IconName[] } : null);
  }
  return PET_LOOPS.get(name)!;
}

export default function Town({ me, testTopic, cap = ROOM_CAP, mapAddon }: { me: TownMe; testTopic?: string; cap?: number; mapAddon?: TownMapAddon }) {
  const mapRef = useRef(mapAddon); mapRef.current = mapAddon;
  const ephemeral = mapAddon?.mode === "test" || testTopic === "casino-lab";
  const w = useWords();
  // The canvas is drawn by the first render's functions; words it draws come from here.
  const words = useRef(w);
  words.current = w;
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** Over the canvas, at the screen's own pixels: what is said over heads, and the cursor above that. */
  const saidRootRef = useRef<HTMLDivElement>(null), saidLayer = useRef<SaidLayer | null>(null), cursorRef = useRef<HTMLDivElement>(null);
  const cam = useRef({ s: 1, cx: 0, cy: 0, cw: 0, ch: 0, ready: false, follow: true, dpr: 1 });
  /** Which map I am on (lib/town/world's places): the camera stays inside it. And when I last went through a gate: the other map comes up out of the dark. */
  const placeRef = useRef<Place>("town");
  const warpedAt = useRef(-1e9);
  /** When the forest's picture was last asked for (the frame's clock), and whether it has come. */
  const forestAsked = useRef(-1e9);
  const forestHere = useRef(false);
  const hover = useRef<Building | null>(null);
  const fontRef = useRef("sans-serif");
  const fpsRef = useRef(0);
  /** How many frames a second the map is held to (lib/town/pace): what the drawing reads, every frame. */
  const paceRef = useRef<number>(PACE.most);
  /** What it is drawn at just now: the pace chosen, or fewer while nobody is at it (lib/town/pace's paceOf). */
  const paceNowRef = useRef<number>(PACE.most);
  /** Whether the settings' panel is open: the map does not rest while somebody reads there what it draws at. */
  const settingsOpenRef = useRef(false);
  /**
   * Whether the town stands still: what the drawing reads, every frame. The settings' choice (lib/town/motion), and
   * not the machine's word on motion, which this was until 2026-10-04: the town moves for everybody until they turn
   * it off.
   */
  const reducedRef = useRef(false);
  /** When it was made to stand still: the moment its birds and butterflies are kept at. */
  const stillAt = useRef(0);
  /** The dolls' pictures, one per race, each fetched the first time somebody of that race is drawn. */
  const kits = useRef(new Map<number, PixelKit>());
  /**
   * When each face somebody makes was first seen here (lib/town/expression): its maker's page puts it away after a
   * while, and this puts it away a little after that anyway, should that word be lost.
   */
  const moodSeen = useRef(new Map<string, { mood: number; at: number }>());
  const kitFor = (race: number): PixelKit | null => {
    const k = kits.current.get(race);
    if (k) return k;
    if (!asked.current.has(race)) {
      asked.current.add(race);
      loadPixelKit(race).then((got) => { kits.current.set(race, got); }).catch(() => { asked.current.delete(race); });
    }
    return null;
  };
  const asked = useRef(new Set<number>());
  /** How tall somebody's doll stands, in picture pixels (the Lalafell's picture does not say: 77). */
  const dollH = (a: Avatar | undefined) => {
    if (!a) return DOLL_H;
    const look = lookOf(a);
    return kits.current.get(look.race)?.heightOf(look) ?? DOLL_H;
  };
  const sceneryRef = useRef<SceneryKit | null>(null);
  // The HD ground (the owner, 2026-11-17: "ปรับทุกอย่างไปทุกแมพ เตรียมพร้อมขึ้นเกมจริง"): the editor's town's ground, its water
  // and real shadows on them, made by lib/town-hd and laid where the ground is painted; everything that stands is still
  // drawn here, over it. Off unless this browser has asked for it: `/town?hd=1` turns it on and `?hd=0` off (kept in
  // localStorage "cashTown:hd"). A trial on the live town, a device at a time; its code is fetched only when it is on.
  const hdShow = useRef(false);
  useEffect(() => { hdShow.current = /[?&]hdshow=1/.test(window.location.search); }, []);
  const hdDrawn = useRef<string | null>(null), hdMinute = useRef<number | null>(null);
  useEffect(() => { const m = /[?&]hdmin=(\d+)/.exec(window.location.search)?.[1]; hdMinute.current = m ? Number(m) : null; }, []);
  // (the settings' choice: on and at its fullest for everybody until it is changed there, the owner's "default เป็น เปิด 3d
  // high"; `?hd=off|low|mid|high` in the address sets it too, for somebody whose device cannot open the settings with it on)
  const [hd, setHd] = useState<HdChoice>("off");
  useEffect(() => {
    const asked = /[?&]hd=(off|low|mid|high|0|1)/.exec(window.location.search)?.[1];
    if (asked) keepHd(hdOf(asked));
    setHd(keptHd());
  }, []);
  const chooseHd = (c: HdChoice) => { setHd(c); if (!ephemeral) keepHd(c); };
  type HdPlace = "town" | "farm";
  const hdMake = useRef<((place: HdPlace) => HdTown) | null>(null);
  const hdTowns = useRef<Partial<Record<HdPlace, HdTown>>>({});
  // (the forest and the mountain: what the frame before stood on the map, each thing's own picture, throws the shadows;
  // and the city, its pictures at its own heights, its buildings as blocks)
  type WildPlace = "forest" | "mountain" | "city";
  const wildMake = useRef<((place: WildPlace) => Shade) | null>(null), wildShades = useRef<Partial<Record<WildPlace, Shade>>>({});
  // (one whose graphics context the browser took back is made anew, no more than once in five seconds)
  const wildLost = useRef(-Infinity);
  const wildOf = (place: WildPlace) => {
    const had = wildShades.current[place];
    if (had?.lost() && performance.now() - wildLost.current > 5000) { wildLost.current = performance.now(); had.dispose(); delete wildShades.current[place]; }
    return (wildShades.current[place] ??= wildMake.current!(place));
  };
  const groundWide = useRef<HTMLCanvasElement | null>(null);
  const wildStood = useRef<Array<{ name: string; x: number; y: number; k: number; mirror?: boolean }>>([]);
  /** The frame (its clock) in which the 3D town last threw the shadows. */
  // Which of the editor's town's things the 3D town stands in its own scene, in the world it draws whole: every thing on
  // one foot and every built shape; not what the live town changes or draws its own way (the hall and all in it, the
  // stage, the chests, the basins whose water moves, the decks walked on), nor a wide thing on one sheet (drawn in strips
  // here, each as far forward as its part stands).
  const solidFor = useRef<{ town: HdTown; is: (i: number) => boolean } | null>(null);
  const solidOf = (town: HdTown | undefined) => {
    if (!town) return null;
    if (solidFor.current?.town !== town) {
      const out = new Set<number>([T2_HALL.thing, T2_HALL.inside, ...T2_HALL.things, T2_CHEST_SHUT, T2_CHEST_OPEN]);
      for (const t of T2_THINGS) { const k = town.kindOf(t.i); if (k === "wide" || k === "flat" || /^(oval_wooden_festival_stage|bridge|fishing_pier|pier_of_mossy_stone|wishing_basin|temizuya)/.test(t.name)) out.add(t.i); }
      town.keepOut(out);
      solidFor.current = { town, is: (i) => { const k = town.kindOf(i); return (k === "card" || k === "built") && !out.has(i); } };
    }
    return solidFor.current.is;
  };
  const solidFarm = useRef<{ town: HdTown; yards: unknown; is: (i: number) => boolean } | null>(null);
  const hdStats = useRef<{ at: number; n: number; draw: number; gpu: number; fin: number; finGpu: number; worst: number; last: number; since: number } | null>(null);
  useEffect(() => { hdStats.current = /[?&]hdstats=1/.test(window.location.search) ? { at: 0, n: 0, draw: 0, gpu: 0, fin: 0, finGpu: 0, worst: 0, last: performance.now(), since: performance.now() } : null; }, []);
  const capRef = useRef<Capture | null>(null), world3d = useRef(false), hd3d = useRef(false);
  useEffect(() => { hd3d.current = /[?&]hd3d=1/.test(window.location.search); }, []);
  /** How many of the dolls' sheet's pixels there are to one of the map's (1, or as fine as the screen where walkers are stood in the 3D scene from it). */
  const dollQ = useRef(1), dollRows = useRef(DOLL_CELLS.rows);
  const castAt = useRef(-1), hdRaised = useRef(false), shadeTick = useRef(0), inShade = useRef(new Map<string, number>());
  useEffect(() => () => { HILL = null; }, []);
  const hdNow = useRef(hd), litCopy = useRef<HTMLCanvasElement | null>(null), litOn = useRef(false);
  hdNow.current = hd;
  // (off unless asked for, `?hdlit=1`: each frame it costs a whole drawing of what stands, a copy of the screen and a
  // small copy a thing, for a difference hard to see; left out so that the town runs light, 2026-11-18)
  useEffect(() => { litOn.current = /[?&]hdlit=1/.test(window.location.search); }, []);
  const rimNow = useRef<ReturnType<typeof rimAt> | null>(null), rimScratch = useRef<HTMLCanvasElement | null>(null);
  // Each walker's doll as it was just drawn, once more on a sheet of its own (a cell a walker), for the shadow it throws
  // in the next frame: its own shape, hat and all (the owner, 2026-11-17, of one outline for everybody: "เงาไม่ละเอียด").
  const dollSheet = useRef<HTMLCanvasElement | null>(null), dollsDrawn = useRef<Array<{ a: Avatar; cell: number; /** Whether they throw a shadow from where they stand (not from a seat or a mount). */ cast: boolean }>>([]);
  // The finish over the whole frame, on every map (lib/town-hd/finish): the glow of what is bright, the hour's colour,
  // what hangs in the air. On a canvas of its own over the town's; at "low" there is none, only the shadows.
  const finishCanvas = useRef<HTMLCanvasElement | null>(null), finishRef = useRef<Finish | null>(null), finishSlow = useRef(0);
  const [finishOn, setFinishOn] = useState(false);
  const dropFinish = (why: string, e?: unknown) => { finishRef.current?.dispose(); finishRef.current = null; setFinishOn(false); console.warn("[Cash Town] 3D finish stopped:", why, e ?? ""); };
  useEffect(() => {
    if (hd === "off") return;
    let gone = false;
    void Promise.all([import("@/lib/town-hd/engine"), import("@/lib/town-hd/shade")]).then(([{ createHdTown }, { createShade }]) => {
      if (gone) return;
      // (at "mid" and "high" with the ground's heights, the town lifting all it draws: `?hdflat=1` keeps the ground level)
      const raised = hd !== "low" && !/[?&]hdflat=1/.test(window.location.search);
      hdRaised.current = raised;
      hdMake.current = (place) => createHdTown(document.createElement("canvas"), { map: place, time: "day", underlay: raised ? "raised" : true, quality: hd });
      // (the forest's open floor rises in low hills as the editor's maps' land does; the mountain's ground is level, its cliffs being painted on it)
      // (the city's shadows lie on its own ground, the park and canals four steps down, at every quality: its pictures stand there)
      wildMake.current = (place) => createShade(document.createElement("canvas"), hd, place === "city"
        ? { box: { x: ed.T2_ORIGIN.x, y: ed.T2_ORIGIN.y, w: ed.T2_COLS, h: ed.T2_ROWS }, land: () => false, height: cityHill }
        : place === "forest" && raised ? { box: FOREST, land: (x, y) => groundAt(x, y) === "wood" } : undefined);
      if (hd !== "low" && !/[?&]hdfinish=0/.test(window.location.search)) void import("@/lib/town-hd/finish").then(({ createFinish }) => {
        if (gone || !finishCanvas.current) return;
        try { finishRef.current = createFinish(finishCanvas.current, hd); finishSlow.current = 0; setFinishOn(true); } catch (e) { console.warn("[Cash Town] 3D finish could not start", e); }
      }).catch(() => { /* the town without it */ });
      console.info("[Cash Town] 3D shadows:", hd);
    }).catch((e) => { console.warn("[Cash Town] 3D shadows could not start; the town is drawn as it always was", e); });
    return () => { gone = true; HILL = null; hdMake.current = null; wildMake.current = null; for (const t of Object.values(hdTowns.current)) t?.dispose(); hdTowns.current = {}; for (const t of Object.values(wildShades.current)) t?.dispose(); wildShades.current = {}; finishRef.current?.dispose(); finishRef.current = null; setFinishOn(false); };
  }, [hd]);
  // ── the pasture ── (the cloud ram's pictures are the pasture's sheets: fetched the first time a ram is drawn, on any map)
  const ramArt = useRef<SceneryKit | null | undefined>(undefined);
  const ramKit = () => { if (ramArt.current === undefined) { ramArt.current = null; void loadPastureArt().then((k) => { ramArt.current = k; }); } return ramArt.current; };
  // ── the cloud ram's flock ── (the big ram, the lambs, the cloud and the pops: a sheet of their own, fetched the first time a ram is ridden; the ram it was stands in until then)
  const flockArt = useRef<SceneryKit | null | undefined>(undefined);
  const flockKit = () => { if (flockArt.current === undefined) { flockArt.current = null; void loadFlockArt().then((k) => { flockArt.current = k; }); } return flockArt.current; };
  /** Every flock this page draws (lib/town/flock): where each lamb is, and the lambs jumping home. */
  const flocks = useRef(new Flocks());
  /** `next dev` only: passengers who are not there, sat on somebody's ram, to look at a flock of many on one page (__townView.flock). */
  const flockGhosts = useRef<Avatar[]>([]);
  // ── gifts: forest ── (the moss stag's pictures: a sheet of their own, fetched the first time a stag is drawn, on any map; its icon stands in until then)
  const stagArt = useRef<SceneryKit | null | undefined>(undefined);
  const stagKit = () => { if (stagArt.current === undefined) { stagArt.current = null; void loadStagArt().then((k) => { stagArt.current = k; }); } return stagArt.current; };
  /** The site's own popoto (components/ui/PopotoIcon), for signs drawn on the map. */
  const popotoImg = useRef<HTMLImageElement | null>(null);
  useEffect(() => { const i = new Image(); i.src = popotoArt.src; popotoImg.current = i; }, []);
  /**
   * The town's own mouse cursor (the owner's call, 2026-10-02: "skin cursor mouse ... เป็น animation มีหลาย frame"):
   * browsers will not animate a cursor picture, so over the map the system's is hidden and this one is drawn
   * last in every frame: an arrow whose sparkle twinkles, a hand that taps over what can be clicked (pressing
   * as it clicks), a fist while dragging the map. A mouse only: fingers have no cursor.
   */
  const mouse = useRef<{ x: number; y: number; mode: CursorMode; inside: boolean; pressAt: number } | null>(null);
  /**
   * The benches on the screen, as drawn this frame: a tap anywhere on a bench's picture (not just the tile under
   * it) walks there and sits down (the owner, 2026-10-02: "กดนั่งยากไปหน่อย"), the front one when they overlap.
   */
  const benchBoxes = useRef<Array<{ i: number; x0: number; y0: number; x1: number; y1: number; depth: number }>>([]);
  /**
   * How much of the cooking yard's roof is on, 0 to 1: all of it for whoever is outside, none for whoever has stepped
   * in (the owner, 2026-10-03: "ลานทำอาหาร จะกลายเป้น view แบบนี้เมื่อเดินเข้าไปแล้วเท่านั้น ถ้าอยู่ด้านนอกจะเห้นเป็นอาคาร มองไม่เห้นข้างใน").
   */
  const roofRef = useRef(1);
  /** The editor's town's things and their pictures (only when it is this page's town: lib/town/town-map). */
  const town2Ref = useRef<Town2Art | CityArt | null>(null);
  if (T2 && !town2Ref.current) town2Ref.current = CITY ? new CityArt() : new Town2Art();
  // ── Granny Twilla's clothes shop ── (its pictures are asked for only once it comes near the view: the room's own art)
  const shopArtRef = useRef<ShopRoomArt | null>(null);
  if (T2 && !shopArtRef.current) shopArtRef.current = new ShopRoomArt();
  // ── the Popoto Casino ── (its interior, drawn by the town's frame; what its reels show is the casino's page's to say)
  const casinoArtRef = useRef<CasinoRoomArt | null>(null);
  if (T2 && !casinoArtRef.current) casinoArtRef.current = new CasinoRoomArt();
  /** Whether I am in the casino (its sheet is mounted while I am), and what a tap on a machine (1 to 10) or its counter (0) does there. */
  const [inCasino, setInCasino] = useState(false), [inTownPlace, setInTownPlace] = useState(true);
  /** My Casino Coins while I am in the casino (its sheet tells them), for the status bar: null elsewhere. */
  const [casinoChips, setCasinoChips] = useState<number | null>(null);
  /** A "+N" under that count as Casino Coins come in (the owner, 2026-10-27: what was won seen at once), for a moment. */
  const [casinoPlus, setCasinoPlus] = useState<{ n: number; key: number } | null>(null);
  const casinoChipsWas = useRef<number | null>(null);
  useEffect(() => { const was = casinoChipsWas.current; casinoChipsWas.current = casinoChips; if (was !== null && casinoChips !== null && casinoChips > was) setCasinoPlus({ n: casinoChips - was, key: Date.now() }); }, [casinoChips]);
  useEffect(() => { if (!casinoPlus) return; const gone = setTimeout(() => setCasinoPlus(null), 1900); return () => clearTimeout(gone); }, [casinoPlus]);
  const casinoTap = useRef<((n: number) => void) | null>(null);
  /** Whether the casino's sheet is open (the stand-up button, under it on a phone, gives way to it: X still gets one up). */
  const [casinoSheet, setCasinoSheet] = useState(false);
  const casinoSheetRef = useRef(false);
  casinoSheetRef.current = casinoSheet;
  /** Who may go down the kura's door (the database's, v299): read as the town opens, every minute the page is in sight, and at a tap on the door. */
  const { realAdmin } = useAdmin();
  const [casinoDoor, setCasinoDoorShown] = useState(false);
  /** `next dev`'s test room against the stand-in database (`&townDb=`): the casino's calls go there too, as this tester. */
  const casinoBench = useMemo(() => {
    if (process.env.NODE_ENV === "production" || !testTopic || typeof location === "undefined") return null;
    const url = new URLSearchParams(location.search).get("townDb");
    return url && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url) ? { url, as: me.id } : null;
  }, [testTopic, me.id]);
  useEffect(() => {
    if (!T2) return;
    const client = createClient();
    if (!client && !casinoBench) return;
    let gone = false;
    const read = async () => {
      // (`*`: a database before v299 has no `access`, and the casino is then as `open` says: shut)
      let s: Pick<CasinoSettings, "open" | "access" | "starts_at" | "ends_at"> | null = null, admin = realAdmin;
      if (casinoBench) {
        const r = await fetch(`${casinoBench.url}/rest/v1/rpc/casino_live_state`, { method: "POST", headers: { "content-type": "application/json", "x-town-as": casinoBench.as }, body: "{}" }).catch(() => null);
        const got = r?.ok ? await r.json() as { settings?: CasinoSettings; admin?: boolean } : null;
        s = got?.settings ?? null; admin = !!got?.admin;
      } else if (client) s = (await client.from("casino_live_settings").select("*").eq("id", 1).maybeSingle()).data;
      if (gone) return;
      const now = Date.now();
      const hours = (!s?.starts_at || now >= Date.parse(s.starts_at)) && (!s?.ends_at || now < Date.parse(s.ends_at));
      // (the admins' trial is at any hour; everybody's within the event's)
      const open = !!s && letIn(s, admin) && (s.access === "admins" || hours);
      setCasinoDoor(open);
      setCasinoDoorShown(open);
    };
    void read();
    const every = setInterval(() => { if (!document.hidden) void read(); }, 60_000), again = () => void read();
    window.addEventListener("cashtown:casino-door", again);
    return () => { gone = true; clearInterval(every); window.removeEventListener("cashtown:casino-door", again); };
  }, [realAdmin, casinoBench]);
  /** How far in the camera was outdoors when I went into the shop: put back when I come out (the room asks for closer). */
  const zoomOutdoors = useRef<number | null>(null);
  /** The roof as the last frame drew it (none at all where there is no house to draw), for the lights that follow it. */
  const roofSeen = useRef(0);
  /**
   * The tops of the cooking yard's two dining tables on the screen, as drawn this frame, while the yard's roof is off:
   * a tap on one is for the feast table (lib/town/cooking), as a tap on the chest is for the box.
   */
  const feastBoxes = useRef<Array<{ table: number; x0: number; y0: number; x1: number; y1: number }>>([]);
  /** A table tapped from outside the yard: walked up to first, and its panel asked for on arriving. And how many times the panel was asked for. */
  const feastWant = useRef(false);
  const [feastAsk, setFeastAsk] = useState(0);
  const benchUnder = (x: number, y: number) => {
    let best: { i: number; depth: number } | null = null;
    for (const b of benchBoxes.current) if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1 && (!best || b.depth > best.depth)) best = b;
    return best ? best.i : -1;
  };
  /** The town's icons (components/town/TownIcon), for badges drawn on the map. */
  const iconImg = useRef<HTMLImageElement | null>(null);
  useEffect(() => { const i = new Image(); i.src = ICON_ATLAS.image; iconImg.current = i; }, []);
  // (the long tools as they stand in a hand, and the gems' pieces: components/town/held asks for its own sheet)
  useEffect(() => { heldPicture(); }, []);
  /** Where a tool with gems is held on the screen this frame, and its gems' lights: laid among the map's lights once the night is on the picture. */
  const toolLights = useRef<Array<{ x: number; y: number; rgb: string; reach: number; flat: number; strong: number }>>([]);
  /** `next dev` only: so many more of my own doll about me, each holding a thing with a tool's word, to look at many forged tools at once and at what they cost a frame. */
  const crowd = useRef<{ n: number; hold: string; word: string; walk: boolean } | null>(null);
  /** `next dev` only: ?townHour=21 shows the town at that hour; ?townPopoto=lunch brings that popoto out now. */
  const forcedHour = useRef<number | null>(null);
  const forcedPopoto = useRef<Activity | undefined>(undefined);
  /** `next dev` only: ?townCarving=0 puts the carved pumpkins away as out of their season, =1 brings them out. */
  const forcedCarving = useRef<boolean | null>(null);
  /** `next dev` only: ?townWinter=0 or 1 (or between) says how wintry it is, whatever the date; ?townSnow=0.8 how hard it snows. */
  const forcedWinter = useRef<number | null>(null), forcedSnow = useRef<number | null>(null);
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const q = new URLSearchParams(location.search);
    const h = Number(q.get("townHour"));
    if (Number.isFinite(h) && q.has("townHour")) forcedHour.current = h;
    if (q.has("townCarving")) forcedCarving.current = q.get("townCarving") !== "0";
    const wi = Number(q.get("townWinter")), sn = Number(q.get("townSnow"));
    if (q.has("townWinter") && Number.isFinite(wi)) forcedWinter.current = Math.max(0, Math.min(1, wi));
    if (q.has("townSnow") && Number.isFinite(sn)) forcedSnow.current = Math.max(0, Math.min(1, sn));
    const p = q.get("townPopoto");
    if (p && ["rush", "lunch", "football", "badminton", "tired"].includes(p)) forcedPopoto.current = p as Activity;
  }, []);
  /** The Popoto Board on the screen, for taps; and whether it waits for my vote (a "!" over it). */
  const boardBox = useRef<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  /** (v336) Where Loy Krathong's stall and the hall of the year's krathongs are on the screen, for a tap. */
  const stallBox = useRef<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const hallBox = useRef<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  /** The floated krathongs where they were last drawn (a tap on one says whose it is), and the one tapped, for six seconds. */
  const riverHits = useRef<Array<{ id: number; x0: number; y0: number; x1: number; y1: number }>>([]);
  // (Loy Krathong's float nights: what is drawn after the dark, its light added: components/town/festival-map's `after`)
  const festAfter = useRef<Array<(ctx: CanvasRenderingContext2D) => void>>([]);
  const riverPicked = useRef<{ id: number; until: number } | null>(null);
  /** Where the trade board stands on the screen (the members' notices, lib/town/world's TRADE_BOARD). */
  const tradeBoardBox = useRef<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  /** Where the editor's farm's vending machines that are trade boards stand on the screen (lib/town/farm2's F2_TRADE_BOARDS). */
  const farmTradeBoxes = useRef<Array<{ x0: number; y0: number; x1: number; y1: number }>>([]);
  /** Where the fountain's picture is on the screen: a tap on it opens the wishing panel, once the game is open. */
  const fountainBox = useRef<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  /** The shopkeepers and the gateways on the screen this frame, for taps and the cursor: who, or the tile a gateway leads to. */
  const keeperBoxes = useRef<Array<{ id: Keeper["id"] | "smith"; x0: number; y0: number; x1: number; y1: number }>>([]);
  /** The clothes shop's notice board on the screen, for a tap that opens the week's auction (null while it is not drawn). */
  const shopBoardBox = useRef<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const gateBoxes = useRef<Array<{ to: [number, number]; x0: number; y0: number; x1: number; y1: number; casino?: boolean }>>([]);
  /** Whether the kura's door opens for me, for the frame (the state above, kept where the draw reads it). */
  const casinoDoorRef = useRef(false);
  casinoDoorRef.current = casinoDoor;
  const boardNews = useRef(false);
  useEffect(() => {
    if (testTopic) return;
    const supabase = createClient();
    if (!supabase) return;
    let gone = false;
    // One small read on the way in; nothing is flagged if it fails.
    void supabase.rpc("town_my_vote", { p_poll: POLL }).then(({ data, error }) => {
      if (!gone && !error) boardNews.current = data === null;
    });
    return () => { gone = true; };
  }, [testTopic]);
  /**
   * Bangkok's weather, as everybody has it (lib/town/weather, lib/town/skies): the database's quarter hours, asked
   * for every few minutes while the page shows, and drawn by the database's clock, so that every page draws the same
   * weather at the same moment, a change of it included. When the quarter hours to come are nearly due the site is
   * asked to write them (app/api/town/weather). Where the database has no weather to give, the one answer of the
   * old way is held; `next dev`'s ?townWeather=rain forces one.
   */
  const effects = useRef<Effects>(effectsOf(FINE));
  /** Leaves in the air and on the ground: where over the map (tiles), how high (unscaled pixels), and how they move. */
  const leaves = useRef<Leaf[]>([]);
  /** The wind's gusts: when the last one came, when the next will, and how hard it blows now (0 to 1). */
  const gust = useRef({ at: -1e9, next: 0, strength: 0 });
  /** Rain in the air: its streaks on sheets drawn once and laid over the screen each frame (lib/town/rain). */
  const rain = useRef(new Rain());
  /** The winter's snow (lib/town/snow), falling over everything outdoors while it is in season (lib/town/season). */
  const snow = useRef(new Snow());
  /** Rain landing: a ring on the ground at a tile, and when it began. */
  const splashes = useRef<Array<{ x: number; y: number; at: number }>>([]);
  /** What the rain leaves on the ground, as small pictures made for the zoom the map is at: the rings where it lands, the puddles, the rings in them. */
  const wetArt = useRef<{ landed: Pictures | null; pools: Pictures | null; rings: Pictures | null }>({ landed: null, pools: null, rings: null });
  /** How far the clouds have drifted (lib/town/clouds), and their shadows' pictures, drawn once. */
  const cloudDrift = useRef(0);
  const cloudArt = useRef<HTMLCanvasElement[] | null>(null);
  // ── gifts: well ── (how far ahead this page wants the sky kept, in minutes: twenty, or an hour with a rain frog of
  // mine on it, whose member is shown forty-five, lib/town/well-gifts; and the way to ask for it now)
  const skyWant = useRef(20), skyLook = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (mapRef.current?.mode === "test" || testTopic === "casino-lab") return;
    // somewhere else in their round each visit
    cloudDrift.current = (Date.now() / 1000) * 24;
    const dev = process.env.NODE_ENV !== "production", params = new URLSearchParams(location.search);
    const forced = dev ? forcedWeather(params.get("townWeather")) : null;
    if (forced) { SKIES.force(forced); effects.current = SKIES.effects(); return; }
    // ── gifts: well ── (`next dev` only: ?townSkies=clear,clear,rain is this quarter hour's weather and those to come, the last for all that follow)
    const ahead = dev ? (params.get("townSkies") ?? "").split(",").map((word) => forcedWeather(word)).filter((w): w is NonNullable<typeof w> => !!w) : [];
    if (ahead.length) { SKIES.forceAhead(ahead); effects.current = SKIES.effects(); return; }
    // (which database: the stand-in's, in `next dev`'s &townDb=; otherwise the site's own, which anybody may ask the weather of)
    const bench = dev && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(params.get("townDb") ?? "") ? params.get("townDb") : null;
    const supabase = bench ? null : createClient();
    const ask = async (): Promise<unknown> => {
      const p_since = Math.floor(SKIES.since(60));
      if (bench) {
        const r = await fetch(`${bench}/rest/v1/rpc/town_sky`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ p_since }) });
        return r.ok ? r.json() : null;
      }
      if (!supabase) return null;
      const { data, error } = await supabase.rpc("town_sky", { p_since });
      return error ? null : data;
    };
    let gone = false, written = 0;
    const look = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        let sent = Date.now();
        const took = SKIES.take(await ask(), sent);
        if (gone || bench) return;
        // The quarter hours to come are written when somebody asks the site for them: asked when the last one kept
        // is less than twenty minutes off (and where the database has no weather at all, what the site answers is
        // held, as the town did before).
        if ((took && SKIES.reaches(skyWant.current)) || Date.now() - written < 60_000) return;
        written = Date.now();
        const one = readWeather(await (await fetch("/api/town/weather")).json());
        if (gone) return;
        sent = Date.now();
        if (!SKIES.take(await ask(), sent) && !took) SKIES.hold(one);
      } catch { /* fine weather it is */ }
    };
    void look();
    skyLook.current = () => void look();
    const t = setInterval(() => void look(), 4 * 60_000);
    const shown = () => { if (document.visibilityState === "visible") void look(); };
    document.addEventListener("visibilitychange", shown);
    return () => { gone = true; skyLook.current = null; clearInterval(t); document.removeEventListener("visibilitychange", shown); };
  }, []);
  const facings = useRef(new Map<string, { view: View; mirror: boolean; at: number }>());
  const blinks = useRef(new Map<string, number>());
  const hits = useRef<Array<{ id: string; x0: number; y0: number; x1: number; y1: number }>>([]);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ mode: "none" | "tap" | "pan" | "pinch"; sx: number; sy: number; lx: number; ly: number; d0: number; s0: number; iso: Vec | null; slop: number }>(
    { mode: "none", sx: 0, sy: 0, lx: 0, ly: 0, d0: 0, s0: 1, iso: null, slop: SLOP_MOUSE });
  /** Where on the screen the camera keeps me: the middle, or what a panel leaves. */
  const focus = useRef<{ x: number; y: number } | null>(null);
  /** The wardrobe's turn of my avatar, and the zoom to go back to after it. */
  const turn = useRef(0);
  const zoomBefore = useRef<number | null>(null);

  const [session, setSession] = useState<TownSession | null>(null);
  const sessionRef = useRef<TownSession | null>(null);
  // ── the far side ── (the bridge, the blacksmith, the mountain's foot and the cave: all of its drawing is a module of
  // its own, asked for here. The map hands it a frame, and knows no more of it. Its taps are answered only while
  // the far side is open to me, `isFar`)
  const moreArt = useRef<MountainArt | null>(null);
  useEffect(() => {
    let gone = false, made: MountainArt | null = null;
    void import("./mountain-art").then((m) => {
      if (gone) return;
      made = moreArt.current = m.openMore({
        warp: (x, y) => sessionRef.current?.warpTo({ x: x + 0.5, y: y + 0.5 }) ?? false,
        walk: (x, y) => sessionRef.current?.walkTo({ x, y }) ?? false,
        me: () => { const a = sessionRef.current?.self; return a ? { id: a.info.id, x: a.pos.x, y: a.pos.y } : null; },
      });
    });
    return () => { gone = true; made?.close(); moreArt.current = null; };
  }, []);
  const [popover, setPopover] = useState<{ b: Building; x: number; y: number } | null>(null);
  const [card, setCard] = useState<Card | null>(null);
  const [peopleOpen, setPeopleOpen] = useState(false);
  // (what is out now on the map I am on, opened from the clock's band: lib/town/band-species, TownOutNow)
  const [outNow, setOutNow] = useState<Place | null>(null);
  const [statsOpen, setStatsOpen] = useState(false);
  /** The settings' choice of how often the map is drawn: kept on this device, the most until it is read. */
  const [pace, setPace] = useState<Fps>(PACE.most);
  useEffect(() => { const kept = keptFps(); paceRef.current = kept; setPace(kept); }, []);
  const choosePace = (fps: Fps) => { paceRef.current = fps; setPace(fps); if (!ephemeral) keepFps(fps); };
  const settingsShown = useCallback((open: boolean) => { settingsOpenRef.current = open; }, []);
  /** The settings' choice of whether the town moves (lib/town/motion): kept on this device, moving until it is read. */
  const [moving, setMoving] = useState(true);
  useEffect(() => { const kept = keptMotion(); stillAt.current = Date.now(); reducedRef.current = !kept; setMoving(kept); }, []);
  const chooseMoving = (on: boolean) => { stillAt.current = Date.now(); reducedRef.current = !on; setMoving(on); if (!ephemeral) keepMotion(on); };
  // (limited outfits' effects kept to the least on this device, whoever wears them: lib/town/motion)
  const [limitedMinimal, setLimitedMinimal] = useState(false);
  const limitedMinimalRef = useRef(false);
  useEffect(() => { const kept = keptLimitedMinimal(); limitedMinimalRef.current = kept; setLimitedMinimal(kept); }, []);
  const chooseLimitedMinimal = (on: boolean) => { limitedMinimalRef.current = on; setLimitedMinimal(on); if (!ephemeral) keepLimitedMinimal(on); };
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  /** The emote window: what my avatar can do where it stands (sit, for now). */
  const [emoteOpen, setEmoteOpen] = useState(false);
  // The menu at the top right, and the little tray that offers the microphone before it is opened.
  const [menuOpen, setMenuOpen] = useState(false);
  const [voiceTray, setVoiceTray] = useState(false);
  const menuBox = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!menuOpen) settingsOpenRef.current = false;
    else menuBox.current?.querySelector<HTMLButtonElement>("[data-town-menu-panel] button")?.focus({ preventScroll: true });
  }, [menuOpen]);
  useEffect(() => {
    if (!menuOpen) return;
    const away = (e: PointerEvent) => { if (!menuBox.current?.contains(e.target as Node)) setMenuOpen(false); };
    window.addEventListener("pointerdown", away);
    return () => window.removeEventListener("pointerdown", away);
  }, [menuOpen]);
  // The site's own header and tab bar are put away while in town (the owner, 2026-10-09, asked: "ได้ครับ"): the map
  // has the whole window. Whoever wants them has them back from the menu, kept on the device.
  const [bars, setBars] = useState(false);
  useEffect(() => { try { if (localStorage.getItem("cashTown:bars") === "on") setBars(true); } catch { /* a browser that keeps nothing */ } }, []);
  const chooseBars = (on: boolean) => { setBars(on); if (ephemeral) return; try { if (on) localStorage.setItem("cashTown:bars", "on"); else localStorage.removeItem("cashTown:bars"); } catch { /* the same */ } };
  const [boardOpen, setBoardOpen] = useState(false);
  /** The wishing fountain's panel: it takes the board's place while it is open (so whatever makes way for the board makes way for it). */
  const [fountainOpen, setFountainOpen] = useState(false);
  /** (v336) Loy Krathong's stall panel: it too takes the board's place. */
  const [stallOpen, setStallOpen] = useState(false);
  /** Which edition the stall shows: the one picked on the calendar, or (null) the one the map shows. */
  const [stallFestival, setStallFestival] = useState<number | null>(null);
  /**
   * ── Loy Krathong carried ── (the owner, 2026-11-24: "พอทำเสร็จ จะได้กระทงมาถือโชว์ และส่งประกวดไปพร้อมกันเลย พอถึงเวลา
   * สามารถนำกระทงไปลอยตามแม่น้ำในเมืองส่วนไหนก็ได้"): my krathong, carried in my hands for the town to see from when it
   * is made until it is floated (kept on this device; the stall tells it again whenever it is opened), and the water I
   * stand by, where it may be floated; the stall's tab to open on.
   */
  const [carry, setCarryState] = useState<{ f: number; code: string; floated: boolean; carry: boolean } | null>(null);
  const [floatSpot, setFloatSpot] = useState<{ x: number; y: number } | null>(null);
  const [stallTab, setStallTab] = useState<"float" | null>(null);
  /** A talk with a shopkeeper: who, what they say, and what there is to choose at its end. Each has a number of its own, so a new one starts at its first line. */
  const [talk, setTalk] = useState<{ who: Speaker | "smith" | "popoto"; n: number; lines: Line[]; choices?: TalkChoice[]; as?: TalkAs } | null>(null);
  /** Which of their conversations comes next (they go round, tap after tap), and how many talks there have been. */
  const talkTurns = useRef<Record<Speaker, number>>({ uncle: 0, banker: 0, granny: 0 });
  const talks = useRef(0);
  /** The trade's panel that is open (the uncle's stall, the bank, my bag), and what the map shows of my purse. */
  const [trade, setTrade] = useState<TradeView | null>(null);
  const [purse, setPurse] = useState<TradeSummary>({ hand: null, wet: false, coins: 0, waiting: 0, stamina: 100, buff: null, eating: null, slots: [0, 0] });
  // ── forging ── (the blacksmith's screen, and which of its leaves is open: lib/town/forge, TownSmith. His talk opens
  // it with `openSmith`, as the uncle's opens his stall; until he stands in town, `next dev` opens it by its handle.)
  const [smith, setSmith] = useState<SmithView | null>(null);
  // ── Granny Twilla's clothes shop ── (which of its windows is open: her clothes, or the week's auction)
  const [shopPanel, setShopPanel] = useState<ShopPanel | null>(null);
  /**
   * Who keeps the game for me (lib/town/keeper), and whether it is open to me: the database for a member (which
   * answers whether it is), the browser's trial in `next dev`'s test room. With `&townDb=<address>` the test room is
   * kept by a stand-in for the database instead (dev only: the migrations replayed in a scratch folder, see the
   * fc-cash-town skill's scripts/db), so that what a member will play can be played before anything is pushed.
   */
  const [keeper, setKeeper] = useState<GameKeeper | null>(null);
  const [game, setGame] = useState(false);
  const gameRef = useRef(false);
  // (v336) the festival calendar for the board, and what the map draws of Loy Krathong
  const fest = useFestival(keeper, game);
  useEffect(() => {
    let gone = false, made: GameKeeper | null = null;
    // A missing TEST keeper must never fall through to the real database.
    if (ephemeral) { setKeeper(mapAddon?.keeper ?? null); return () => setKeeper(null); }
    if (mapAddon?.keeper) { setKeeper(mapAddon.keeper); return () => setKeeper(null); }
    if (testTopic && !mapAddon) {
      if (process.env.NODE_ENV !== "production") {
        const bench = new URLSearchParams(location.search).get("townDb");
        if (bench && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(bench)) {
          const ask: Ask = async (fn, args) => {
            const r = await fetch(`${bench}/rest/v1/rpc/${fn}`, { method: "POST", headers: { "content-type": "application/json", "x-town-as": me.id }, body: JSON.stringify(args ?? {}) });
            if (r.status === 403) return { denied: true };
            return r.ok ? r.json() : null;
          };
          // (who this tester is there: a made-up member, by the tester's own id)
          void fetch(`${bench}/bench/who?as=${encodeURIComponent(me.id)}&name=${encodeURIComponent(me.name)}`).then((r) => r.json()).then((who: { id?: string }) => {
            if (gone || !who.id) return;
            made = new DbKeeper(who.id, ask);
            setKeeper(made);
          }).catch(() => { /* no stand-in at that address: no game */ });
        } else {
          void import("@/lib/town/keeper-trial").then((m) => { if (!gone) setKeeper(m.trialKeeper(me.id)); });
        }
      }
    } else {
      const supabase = createClient();
      if (supabase) {
        made = new DbKeeper(me.id, async (fn, args) => {
          const { data, error } = await supabase.rpc(fn, args ?? {});
          // (the farm was switched since this page was read, v323: the page loads again, with the farm as it is now)
          if (error?.message?.includes("farm-moved")) { farmMoved(); return null; }
          // (refused outright: not signed in, no proved character, or the game not open to them yet)
          if (error) return error.code === "42501" ? { denied: true } : null;
          return data;
        });
        setKeeper(made);
      }
    }
    return () => { gone = true; made?.close(); setKeeper(null); };
  }, [me.id, testTopic, mapAddon?.keeper, ephemeral]);
  useEffect(() => {
    if (!keeper) { gameRef.current = false; setGame(false); return; }
    const see = () => { const on = keeper.ready() && keeper.open() === true; gameRef.current = on; setGame(on); };
    see();
    return keeper.watch(see);
  }, [keeper]);
  // The deck and the cooking yard are where the game is played: finished for whoever it is open to, building sites
  // for everybody else (lib/town/world's setBuilt). (`&townSites=1` in `next dev` begins with the sites, as
  // production does, to see them finish when the keeper answers.)
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" && new URLSearchParams(location.search).get("townSites") === "1") setBuilt(false);
  }, []);
  useEffect(() => { if (game) setBuilt(true); }, [game]);
  // ── the far side ── (whether it is open to me, as the keeper tells: the trial's always, the database's by `town_far`;
  // shut until it says. Where I may walk and what answers a tap follows lib/town/world's setFar)
  const [farOn, setFarOn] = useState(false);
  useEffect(() => {
    if (!keeper) { setFar(false); setFarOn(false); return; }
    const see = () => { const on = keeper.far(); setFar(on); setFarOn(on); };
    see();
    return keeper.watch(see);
  }, [keeper]);
  // ── the bridge built by hand ── (and the land beyond it. The bridge the map draws and
  // is walked over is the village's own: as many spans as the works have laid, walked on once it is whole and not before. The test
  // room's trial keeper has its own way over (whole and open from the first, `&townBridge=` and `&townAt=`), and keeps it)
  useEffect(() => {
    if (!keeper || (process.env.NODE_ENV !== "production" && testTopic && !new URLSearchParams(location.search).get("townDb"))) return;
    const sync = () => { const w = keeper.works(); setBridge(bridgeSpans(w), bridgeWhole(w)); };
    sync();
    return keeper.watch(sync);
  }, [keeper, testTopic]);
  /** Fishing: the place I stand at (a tile a line can be dropped from: where its float lands, and whether that is deep water), whether my rod is out, and what my line is doing (for the map to draw). */
  const [fishAt, setFishAt] = useState<FishPlace | null>(null);
  const fishAtRef = useRef<FishPlace | null>(null);
  const [fishing, setFishing] = useState(false);
  const lineRef = useRef<LineState | null>(null);
  /** The sounds of fishing: mine (made from the rod's panel) and other people's (made here, softer, by how far off they fish). What each of them was last seen doing with a rod says when. */
  const sfxRef = useRef<FishSfx | null>(null);
  const worldElements = useRef(new ElementBursts());
  const heardElements = useRef(0);
  if (game && !sfxRef.current && typeof window !== "undefined") sfxRef.current = new FishSfx({ persistent: !ephemeral });
  useEffect(() => () => { sfxRef.current?.close(); }, []);
  const fishWas = useRef(new Map<string, number>());
  /** What I hold in my hand, for the map's own loop. */
  const handRef = useRef<ItemId | null>(null);
  /** The farm: the plot I stand on, when I stand still on one; and its own way of drawing the plots, which it hands over when it has loaded. */
  const [plotHere, setPlotHere] = useState<[number, number] | null>(null);
  const plotRef = useRef<string>("");
  /** The kitchen: where I stand still, and what of the cooking yard that is; what the others at the yard's places hold; and its own way of drawing the pots that stand about. */
  const [standing, setStanding] = useState<Standing | null>(null);
  /** The tile I am on while I am still on the cooking yard's floor, standing or sitting: from where the feast table is reached (lib/town/cooking). */
  const [yardTile, setYardTile] = useState<[number, number] | null>(null);
  const yardRef = useRef("");
  const standRef = useRef("");
  const [crew, setCrew] = useState<string[]>([]);
  const crewRef = useRef("");
  /** Who those others are, in the same order (the database reads what each holds from their own purse). */
  const [cooks, setCooks] = useState<string[]>([]);
  /** Whether I am on the farm's map (what others do there is asked for while I am). */
  const [onFarm, setOnFarm] = useState(false);
  const onFarmRef = useRef(false);
  const cookDraw = useRef<FarmDraw | null>(null);
  const registerCook = useCallback((draw: FarmDraw | null) => { cookDraw.current = draw; }, []);
  /** A deal with somebody (the trial's): its own way of opening one, handed over when it has loaded. */
  const openDeal = useRef<OpenDeal | null>(null);
  const registerDeal = useCallback((open: OpenDeal | null) => { openDeal.current = open; }, []);
  // ── gifts: well ── (the flask of living water, lib/town/well-gifts: its own way of holding a drink out to somebody, handed over when it has loaded)
  const offerDrink = useRef<OfferDrink | null>(null);
  const registerDrink = useCallback((offer: OfferDrink | null) => { offerDrink.current = offer; }, []);
  /** (the rain frog's: how full the bucket the rain is filling for me is by now, none to all, for the map to draw; and asking for the sky's next quarter hours now) */
  const rainFull = useRef<number | null>(null);
  const askSky = useCallback(() => { skyLook.current?.(); }, []);
  /** (whose empty bucket gathers the rain in this frame, by who holds it: how full, where the page knows) */
  const gathering = useRef(new Map<string, number | null>());
  /** (the moon flask's own way of drawing its light at the well, handed over when it has loaded) */
  const wellGiftDraw = useRef<FarmDraw | null>(null);
  const registerWellGift = useCallback((draw: FarmDraw | null) => { wellGiftDraw.current = draw; }, []);
  /** Whether I stand still at the farm's well (where a bucket is poured in and a can filled). */
  const [wellHere, setWellHere] = useState(false);
  const wellRef = useRef(false);
  /**
   * The storage box in the plaza (lib/town/box): whether I stand still by it; where its picture is on the screen (a
   * tap on it walks up to it and opens it); whether such a tap is still being walked towards, and how many have been
   * walked to their end; and whether my own panel of it is open (the chest is drawn with its lid up then). On the farm
   * the picture is one of its two chests' (`at`, the nearer me when both are on the screen).
   */
  const [boxHere, setBoxHere] = useState(false);
  const boxHereRef = useRef(false);
  const storeBox = useRef<{ x0: number; y0: number; x1: number; y1: number; at?: { x: number; y: number } } | null>(null);
  const boxWant = useRef(false);
  const [boxAsk, setBoxAsk] = useState(0);
  const boxShown = useRef(false);
  const boxSlots = useRef(10);
  const onBoxShown = useCallback((open: boolean) => { boxShown.current = open; }, []);
  useEffect(() => {
    boxSlots.current = 10;
    if (!keeper) return;
    let asked = false;
    const read = () => {
      boxSlots.current = keeper.box()?.things.length ?? 10;
      if (keeper.ready() && !asked) { asked = true; void keeper.boxLook(); }
    };
    read();
    return keeper.watch(read);
  }, [keeper]);
  /**
   * A sign held up (lib/town/sign): where each one's board is on the screen this frame (a tap on one is for what it
   * is for); which of its panels is open (holding one up, my own, somebody's stall); a sign tapped from too far off,
   * which is walked up to first; and how many times I have come to a stop (when that sign is asked again).
   */
  const signBoxes = useRef<Array<{ id: string; x0: number; y0: number; x1: number; y1: number }>>([]);
  const [signView, setSignView] = useState<SignView | null>(null);
  const signWant = useRef<string | null>(null);
  const [stops, setStops] = useState(0);
  const stoppedRef = useRef(true);
  /**
   * Why a tap did not walk me (lib/town/session's `stuck`: I hold a sign up, am in a chat room, or look at a stall),
   * said for a moment: the way to walk again is that thing's own button. And "seat", for whoever sits and asks by a
   * button to be walked somewhere (`staysSat`).
   */
  const [stuckNote, setStuckNote] = useState<string | null>(null);
  const sayStuck = useCallback((why: Stuck | "seat") => {
    const th = words.current.th;
    setStuckNote(why === "sign" ? (th ? "กำลังชูป้ายอยู่ เก็บป้ายก่อนถึงจะเดินได้" : "You are holding a sign up: take it down to walk")
      : why === "room" ? (th ? "อยู่ในห้องแชท ออกจากห้องก่อนถึงจะเดินได้" : "You are in a chat room: leave it to walk")
      : why === "seat" ? (th ? "กำลังนั่งอยู่ ลุกก่อนถึงจะเดินได้" : "You are sitting: get up to walk")
      : (th ? "กำลังดูร้านอยู่ ปิดหน้าร้านก่อนถึงจะเดินได้" : "You are at a stall: close it to walk"));
  }, []);
  useEffect(() => { if (!stuckNote) return; const id = setTimeout(() => setStuckNote(null), 3000); return () => clearTimeout(id); }, [stuckNote]);
  useEffect(() => { if (boxHere && boxWant.current) { boxWant.current = false; setBoxAsk((n) => n + 1); } }, [boxHere]);
  /** Everybody's rank at the well, and who I am to whoever keeps the game: for the names over heads. */
  const ranksRef = useRef<{ ranks: Record<string, number>; titles: Record<string, Worn>; me: string }>({ ranks: {}, titles: {}, me: "" });
  /** My lines of work as the keeper tells them (lib/town/lines): null where it knows of none, and then nothing of them is shown. And whether their screen is open. */
  const [linesTold, setLinesTold] = useState<LinesTold | null>(null);
  const [linesOpen, setLinesOpen] = useState<false | "lines" | "me">(false);
  /** What I have of the gifts of my ranks and wear of them, and whether whoever keeps the game gives any (lib/town/gifts). */
  const [giftsTold, setGiftsTold] = useState<{ gifting: boolean; given: string[]; gifts: Gifts }>({ gifting: false, given: [], gifts: { had: [], charms: [], owed: 0, familiar: null, used: {} } });
  const picnicDraw=useRef<FarmDraw|null>(null);
  const registerPicnic=useCallback((draw:FarmDraw|null)=>{picnicDraw.current=draw;},[]);
  const boatsDraw=useRef<FarmDraw|null>(null);
  const registerBoats=useCallback((draw:FarmDraw|null)=>{boatsDraw.current=draw;},[]);
  const crossingsDraw=useRef<FarmDraw|null>(null);
  const registerCrossings=useCallback((draw:FarmDraw|null)=>{crossingsDraw.current=draw;},[]);
  const springsDraw=useRef<FarmDraw|null>(null);
  const registerSprings=useCallback((draw:FarmDraw|null)=>{springsDraw.current=draw;},[]);
  const relayDraw=useRef<FarmDraw|null>(null);
  const registerRelay=useCallback((draw:FarmDraw|null)=>{relayDraw.current=draw;},[]);
  const farmDraw = useRef<FarmDraw | null>(null);
  const registerFarm = useCallback((draw: FarmDraw | null) => { farmDraw.current = draw; }, []);
  /** Everybody on the map now, as this screen has them (the bucket line asks who stands within sight: lib/town/line). */
  /** The giant I help pull, told to the room (a giant pulled out together: lib/town/giant-pull, TownGiantPull). */
  const sayPull = useCallback((word: string) => { const stay = sessionRef.current; if (stay && !stay.closed) stay.setPull(word); }, []);
  const standers = useCallback((): Stander[] => {
    const stay = sessionRef.current && !sessionRef.current.closed ? sessionRef.current : null;
    return (stay ? [stay.self, ...stay.avatars.values()] : []).filter((a) => a.byeAt === undefined)
      .map((a) => ({ id: a.info.id, name: a.info.name, x: a.pos.x, y: a.pos.y, moving: a.path.length > 0, hold: ((a.info.hold || null) as ItemId | null), wet: a.info.wet, away: a.info.away, spent: a.info.spent, pull: a.info.pull }));
  }, []);
  /** Whether I am on the forest's map (what it has is looked at while I am), and its own way of drawing what lies and grows there. */
  const [onForest, setOnForest] = useState(false);
  const onForestRef = useRef(false);
  const forestDraw = useRef<FarmDraw | null>(null);
  const registerForest = useCallback((draw: FarmDraw | null) => { forestDraw.current = draw; }, []);
  // ── felling ── (whether I am on the mountain's map; the trees' own way of drawing what is mine to see over them; and
  // where a woodpecker flies to from where its member stands: components/town/TownTrees)
  const [onMountain, setOnMountain] = useState(false);
  const onMountainRef = useRef(false);
  const treesDraw = useRef<FarmDraw | null>(null), perchOf = useRef<((at: Vec) => Vec | null) | null>(null);
  const registerTrees = useCallback((draw: FarmDraw | null) => { treesDraw.current = draw; }, []);
  const streamDraw = useRef<FarmDraw | null>(null);
  const registerStream = useCallback((draw: FarmDraw | null) => { streamDraw.current = draw; }, []);
  const fieldworkDraw=useRef<FarmDraw|null>(null);
  const registerFieldwork=useCallback((draw:FarmDraw|null)=>{fieldworkDraw.current=draw;},[]);
  const registerPerch = useCallback((perch: ((at: Vec) => Vec | null) | null) => { perchOf.current = perch; }, []);
  // (what I do at a tree, told to the room; and the others who do something at one, as this screen has them: a friend braces a trunk by these)
  const tellFelling = useCallback((word: string) => { sessionRef.current?.setFelling(word); }, []);
  const fellers = useCallback(() => {
    const stay = sessionRef.current && !sessionRef.current.closed ? sessionRef.current : null;
    return (stay ? [...stay.avatars.values()] : []).filter((a) => a.byeAt === undefined && !!a.info.fell)
      .map((a) => ({ id: a.info.id, name: a.info.name, x: a.pos.x, y: a.pos.y, moving: a.path.length > 0, fell: a.info.fell ?? "" }));
  }, []);
  const walkToTile = useCallback((x: number, y: number) => { const ok = sessionRef.current?.walkTo({ x, y }) ?? false; if (ok) cam.current.follow = true; return ok; }, []);
  // (a "ไปช่วย" chip in the town's news or the chat, for a plant grown over its ground: the way to its root; from the town
  // that is first through the farm's nearest gate, which no path crosses, and on from where it lands)
  useEffect(() => {
    let on: ReturnType<typeof setInterval> | undefined;
    const go = (e: Event) => {
      const [x, y] = (e as CustomEvent<string>).detail.split(",").map(Number);
      const there = () => { for (let r = 0; r <= 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && walkToTile(x + dx, y + dy)) return true; return false; };
      clearInterval(on);
      if (there()) return;
      const self = sessionRef.current?.self.pos;
      if (!self) return;
      const gate = GATES.filter((g) => g.leads === "farm" && g.from === "town").sort((a, b) => Math.hypot(a.tiles[0][0] - self.x, a.tiles[0][1] - self.y) - Math.hypot(b.tiles[0][0] - self.x, b.tiles[0][1] - self.y))[0];
      if (!gate || !walkToTile(gate.tiles[0][0], gate.tiles[0][1])) return;
      // (once it has stopped, whether through the gate or turned aside: on from there if it can, and that is all)
      on = setInterval(() => { if (sessionRef.current?.self.path.length) return; clearInterval(on); there(); }, 500);
    };
    window.addEventListener("cashtown:pull-go", go);
    return () => { clearInterval(on); window.removeEventListener("cashtown:pull-go", go); };
  }, [walkToTile]);
  // ── end: felling ──
  // The insects (TownBugs): drawn on every map, and a tap is asked of the net before it is a step.
  const bugsDraw = useRef<FarmDraw | null>(null), bugsTap = useRef<((at: Vec, only?: boolean) => boolean) | null>(null);
  const registerBugs = useCallback((draw: FarmDraw | null) => { bugsDraw.current = draw; }, []);
  const registerBugsTap = useCallback((tap: ((at: Vec, only?: boolean) => boolean) | null) => { bugsTap.current = tap; }, []);
  // A giant fish on somebody's line (TownGiantFish): its boil on the water; and the one just struck on mine, handed over by TownFish.
  const giantDraw = useRef<FarmDraw | null>(null);
  const registerGiant = useCallback((draw: FarmDraw | null) => { giantDraw.current = draw; }, []);
  // The leaf rolls and the branches that hold something this turn (TownBoardInsects).
  const boardDraw = useRef<FarmDraw | null>(null);
  const registerBoards = useCallback((draw: FarmDraw | null) => { boardDraw.current = draw; }, []);
  const [giantStruck, setGiantStruck] = useState<GiantHook | null>(null);
  // ── mining ── (components/town/TownMine: what it draws over the rocks, and what it asks of the map: where I am, to
  // stand me somewhere at once (the lift), to walk me to a tile, and to open my box at the foot yard's chest)
  const mineDraw = useRef<FarmDraw | null>(null);
  const registerMine = useCallback((draw: FarmDraw | null) => { mineDraw.current = draw; }, []);
  const mineHere = useCallback((): Vec | null => { const a = sessionRef.current?.self; return a ? { x: a.pos.x, y: a.pos.y } : null; }, []);
  const mineWarp = useCallback((x: number, y: number) => { cam.current.follow = true; return sessionRef.current?.warpTo({ x: x + 0.5, y: y + 0.5 }) ?? false; }, []);
  const mineWalk = useCallback((x: number, y: number) => { cam.current.follow = true; return sessionRef.current?.walkTo({ x, y }) ?? false; }, []);
  const openBoxRef = useRef<((chest?: { x: number; y: number }) => boolean) | null>(null);
  const mineChest = useCallback((tile: [number, number]) => { openBoxRef.current?.({ x: tile[0], y: tile[1] }); }, []);
  const mineLit = useCallback((tiles: number) => { sessionRef.current?.setLit(tiles); }, []);
  const mineLitOf = useCallback((id: string) => sessionRef.current?.avatars.get(id)?.info.lit ?? 0, []);
  // (a press held on a rock keeps the pick swinging: TownMine is told where the map is pressed, and when the press is
  // let go or becomes a pull at the map; it answers a letting go with whether the press had swung already)
  const mineHold = useRef<{ down: (x: number, y: number) => void; up: () => boolean } | null>(null);
  const registerMineHold = useCallback((hold: { down: (x: number, y: number) => void; up: () => boolean } | null) => { mineHold.current = hold; }, []);
  // ── gifts: insects ── (the wind net is aimed for as long as the map is pressed and falls where it is let go: TownBugs
  // says whether a press begins such an aim, and is told where it is dragged to and where it is let go)
  const bugsAim = useRef<BugsAim | null>(null), bugsAimOn = useRef(false);
  const registerBugsAim = useCallback((aim: BugsAim | null) => { bugsAim.current = aim; }, []);
  const bugsAt = (p: { x: number; y: number }) => { const v = cam.current, iso = toIsoPoint(v, p.x, p.y, v.cw, v.ch); return tileUnder(iso.x, iso.y); };
  /** Things dropped on the ground (lib/town/ground): their own way of drawing what lies about, and of saying whether a tap was on one of them. */
  const groundDraw = useRef<FarmDraw | null>(null), groundTap = useRef<GroundTap | null>(null);
  const registerGround = useCallback((draw: FarmDraw | null) => { groundDraw.current = draw; }, []);
  const registerGroundTap = useCallback((tap: GroundTap | null) => { groundTap.current = tap; }, []);
  // ── the bridge built by hand ── (lib/town/bridge, TownBridge): its own way of drawing the pile of stone and the sign,
  // and of saying whether a tap was on one of them; everybody on the map as its offering needs them (what each carries
  // in their hands among it); and the room told what I carry
  const bridgeDraw = useRef<FarmDraw | null>(null), bridgeTap = useRef<BridgeTap | null>(null);
  const registerBridge = useCallback((draw: FarmDraw | null) => { bridgeDraw.current = draw; }, []);
  const registerBridgeTap = useCallback((tap: BridgeTap | null) => { bridgeTap.current = tap; }, []);
  const hands = useCallback((): Hand[] => {
    const stay = sessionRef.current && !sessionRef.current.closed ? sessionRef.current : null;
    return (stay ? [stay.self, ...stay.avatars.values()] : []).filter((a) => a.byeAt === undefined)
      .map((a) => ({ id: a.info.id, name: a.info.name, x: a.pos.x, y: a.pos.y, moving: a.path.length > 0, hold: a.info.hold || null, carry: a.info.carry || null, away: a.info.away, spent: a.info.spent }));
  }, []);
  const carryTold = useCallback((thing: string | null) => { session?.setCarrying(thing); }, [session]);
  // ── the lamp relay ── (lib/town/lamps, TownLamps): what it draws, what a tap on it comes to, the night's dark lifted
  // round a lit lamp and the flame somebody bears are all asked of it through one hand; everybody on the map as its
  // offering needs them (the flame each bears among it); and the room told of the flame I bear
  const lampsHooks = useRef<LampsHooks | null>(null);
  // ── the pasture ── (TownPasture: what it draws, what a tap on it comes to, and its panel opened by Uncle Popoto's talk)
  const pastureHooks = useRef<PastureHooks | null>(null);
  const registerPasture = useCallback((hooks: PastureHooks | null) => { pastureHooks.current = hooks; }, []);
  const popotoTurn = useRef(0);
  const registerLamps = useCallback((hooks: LampsHooks | null) => { lampsHooks.current = hooks; }, []);
  const bearers = useCallback((): Bearer[] => {
    const stay = sessionRef.current && !sessionRef.current.closed ? sessionRef.current : null;
    return (stay ? [stay.self, ...stay.avatars.values()] : []).filter((a) => a.byeAt === undefined)
      .map((a) => ({ id: a.info.id, name: a.info.name, x: a.pos.x, y: a.pos.y, moving: a.path.length > 0, hold: a.info.hold || null, carry: a.info.carry || null, flame: a.info.flame ?? 0, away: a.info.away, spent: a.info.spent }));
  }, []);
  const flameTold = useCallback((until: number) => { session?.setFlame(until); }, [session]);
  /** The tile I am on, walking or not: where a thing I drop comes to lie. */
  const whereAmI = useCallback((): [number, number] | null => { const a = sessionRef.current?.self; return a ? [Math.floor(a.pos.x), Math.floor(a.pos.y)] : null; }, []);
  /** The test window (the owner's, in the trial): every thing there is, to look at and to conjure. */
  const [testOpen, setTestOpen] = useState(false);
  /** How many are eating beside me (sitting within a few tiles, a dish before them), and whether it is raining: told to the page when they change. */
  const [company, setCompany] = useState(0);
  const companyRef = useRef(0);
  /**
   * Who has eaten beside me this helping, each at which sitting of theirs (lib/town/company): they go on counting
   * while they stay seated there. It is one helping's: `ateFor` is the helping it is of (the moment it began: a second
   * helping of the same dish may begin with no moment between). Both, and the sitting, found by Codex's checks.
   */
  const ateWith = useRef<ReadonlyMap<string, number>>(new Map()), ateFor = useRef(0), helping = useRef(0);
  /** How many others a meal begun where I stand would be eaten with (the feast table says so): counted as `company` is. */
  const [yardFolk, setYardFolk] = useState(0);
  const yardFolkRef = useRef(0);
  const [raining, setRaining] = useState(false);
  const rainRef = useRef(false);
  /** The recipe unrolled to be read. */
  const [scroll, setScroll] = useState<ItemId | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const [phone, setPhone] = useState(false);
  const [hint, setHint] = useState(true);
  const [stats, setStats] = useState<PeerInfo[]>([]);
  const [, setTick] = useState(0);
  const [draft, setDraft] = useState("");
  const [chatNote, setChatNote] = useState<string | null>(null);
  const [lift, setLift] = useState(0);
  /** The chat's history panel (on a phone, part of the open chat). */
  const [historyOpen, setHistoryOpen] = useState(false);
  /** How tall the part of the screen above a phone's keyboard is. */
  const [visibleH, setVisibleH] = useState(0);
  const chatRef = useRef<HTMLInputElement>(null);
  /** The foot of the map (./TownFoot): the column whatever the town offers at the bottom is put into, and the place beside the chat. */
  const [footDock, setFootDock] = useState<HTMLElement | null>(null);
  const [footSide, setFootSide] = useState<HTMLElement | null>(null);
  const [footHead, setFootHead] = useState<HTMLElement | null>(null);
  const [footCorner, setFootCorner] = useState<HTMLElement | null>(null);
  const [footPowers, setFootPowers] = useState<HTMLElement | null>(null);
  const footPlaces = useMemo<FootPlaces>(() => ({ dock: footDock, side: footSide, head: footHead, corner: footCorner, powers: footPowers }), [footDock, footSide, footHead, footCorner, footPowers]);

  /** The stay already going in this tab, or a new one (resumed, after a reload). */
  const enter = useCallback(() => {
    const rec = resumable();
    const resume = rec && rec.me.id === me.id && rec.testTopic === testTopic
      ? { voice: rec.voice, muted: rec.muted } : undefined;
    setSession(openSession(me, { testTopic, cap, resume, terrain: mapRef.current?.terrain, privateTopic: !!mapRef.current, ephemeral: mapRef.current?.mode === "test" || testTopic === "casino-lab" }));
    // The stay is keyed by account; presentation updates below keep it running.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me.id, testTopic, cap]);
  useEffect(() => { enter(); }, [enter]);
  useEffect(() => {
    session?.updateIdentity({ id: me.id, name: me.name, face: me.face, color: me.color });
  }, [session, me.id, me.name, me.face, me.color]);
  useEffect(() => { sessionRef.current = session; }, [session]);
  // Share actual use pulses with the map and nearby players, never idle trails.
  useEffect(() => onElementAction((look, origin) => {
    const stay = sessionRef.current;
    if (!stay || !gameRef.current || document.hidden) return;
    sfxRef.current?.element(look);
    stay.element(look);
    if (origin === 'stage') worldElements.current.add(look, performance.now(), stay.self.pos.x, stay.self.pos.y);
  }), []);
  useEffect(() => {
    if (!session) return;
    session.onElement = (avatar, look) => {
      if (document.hidden) return;
      heardElements.current++;
      worldElements.current.add(look, performance.now(), avatar.pos.x, avatar.pos.y);
      sfxRef.current?.element(look, heard(distance(session.self.pos, avatar.pos)));
    };
    return () => { session.onElement = null; worldElements.current.clear(); };
  }, [session]);
  // A game two play together (water handed on: lib/town/handing): what the two pages tell each other goes by the
  // room's letterboxes, from one to the other and to nobody else.
  // ── gifts: well ── (a drink held out goes by the same letterboxes: each of the two hears every word, and takes its own)
  const pairHears = useRef<{ line: ((from: string, data: unknown) => void) | null; drink: ((from: string, data: unknown) => void) | null; ram: ((from: string, data: unknown) => void) | null; giant: ((from: string, data: unknown) => void) | null; shake: ((from: string, data: unknown) => void) | null }>({ line: null, drink: null, ram: null, giant: null, shake: null });
  const pairWire = useCallback((s: TownSession) => {
    const { line, drink, ram, giant, shake } = pairHears.current;
    s.onPair = line || drink || ram || giant || shake ? (from, data) => { pairHears.current.line?.(from, data); pairHears.current.drink?.(from, data); pairHears.current.ram?.(from, data); pairHears.current.giant?.(from, data); pairHears.current.shake?.(from, data); } : null;
  }, []);
  const pairing = useMemo<Pairing | null>(() => (session ? { send: (to, told) => session.pair(to, told), hear: (fn) => { pairHears.current.line = fn; pairWire(session); } } : null), [session, pairWire]);
  const drinking = useMemo<DrinkPairing | null>(() => (session ? { send: (to, told) => session.pair(to, told), hear: (fn) => { pairHears.current.drink = fn; pairWire(session); } } : null), [session, pairWire]);
  // (a giant fish's angler and netter: where the fish is, where the hoop is, a scoop; components/town/TownGiantFish)
  const giantPairing = useMemo<GiantPairing | null>(() => (session ? { send: (to, told) => session.pair(to, told), hear: (fn) => { pairHears.current.giant = fn; pairWire(session); } } : null), [session, pairWire]);
  // (a shaken branch's two: how far it is bent, what falls and runs on the sheet, a tap; components/town/TownBoardInsects)
  const shakePairing = useMemo<ShakePairing | null>(() => (session ? { send: (to, told) => session.pair(to, told), hear: (fn) => { pairHears.current.shake = fn; pairWire(session); } } : null), [session, pairWire]);
  // The room says when something of the game's changed, and the keeper asks the database for it; my own deeds are
  // said the same way. Only the word for what: never the change.
  useEffect(() => {
    if (!session || !keeper) return;
    session.onNudge = (what) => {
      // ── the pasture ── (a spring wind called, a hay wagon set off: the whole town is told, and reads the pasture a while)
      if (what === "wind" || what === "wagon") { window.dispatchEvent(new CustomEvent("cashtown:pasture-word", { detail: what })); return; }
      // (a giant fish hooked, joined, netted or gone: the boards and the map read the giants anew, lib/town/giant-fish)
      if (what === "giants") { window.dispatchEvent(new CustomEvent("cashtown:giants")); return; }
      // (a leaf roll had, a branch called at, shaken or over: the boards and the map read them anew, lib/town/board-insects)
      if (what === "boards") { window.dispatchEvent(new CustomEvent("cashtown:boards")); return; }
      if (NUDGES.includes(what)) keeper.nudged(what as Looked);
    };
    // (to one person when they are in the room under that id; a stand-in's members are not, so the room is told)
    keeper.onDeed = (what, to) => session.nudge(what, to && session.avatars.has(to) ? to : undefined);
    return () => { session.onNudge = null; keeper.onDeed = null; };
  }, [session, keeper]);
  // Somebody else's try at the forge is heard by whoever stands near them: the three knocks and what came of it,
  // softer than one's own and fainter the further off (my own are the smith's screen's to make).
  useEffect(() => {
    if (!session) return;
    const due = new Set<ReturnType<typeof setTimeout>>();
    const later = (ms: number, fn: () => void) => { const t = setTimeout(() => { due.delete(t); fn(); }, ms); due.add(t); };
    session.onForged = (a) => {
      const told = a.forged, mine = session.self.pos;
      const loud = heard(Math.hypot(a.pos.x - mine.x, a.pos.y - mine.y));
      if (!told || loud <= 0) return;
      FORGED_BEATS.knocks.forEach((ms, i) => later(ms, () => sfxRef.current?.work("forgeHit", loud * (.55 + i * .2))));
      later(FORGED_BEATS.result, () => sfxRef.current?.work(told.out === "taken" ? told.from === 9 ? "forgeTop" : "forgeTaken" : told.out === "down" ? "forgeDown" : "forgeStays", loud));
    };
    return () => { session.onForged = null; for (const t of due) clearTimeout(t); };
  }, [session]);
  // ── the cloud ram's flock ── (got down from my lamb: where it is drawn; got down again because the flock was full: said, by the pasture's own note)
  useEffect(() => {
    if (!session) return;
    session.dropSpot = () => { const l = flocks.current.lamb(session.self.info.id); return l ? fromIso(l.at.x, l.at.y) : null; };
    session.onFlockFull = () => window.dispatchEvent(new CustomEvent("town:flock-full"));
    if (process.env.NODE_ENV !== "production") session.flockGhosts = () => flockGhosts.current;
    return () => { session.dropSpot = null; session.onFlockFull = null; session.flockGhosts = null; };
  }, [session]);
  /** How far the forest walker's lamp lights about me, in tiles, while I wear it (lib/town/gifts): none without it. And where I stand, for its light. */
  const lampRef = useRef(0), lampAt = useRef<Vec | null>(null);
  // (v325: my moon sight's level: at night the dark round me is lifted so many tiles farther, on every map; lib/town/special-uses)
  const moonRef = useRef(0);
  const dressRef = useRef<{ dress: Dress; skew: number } | null>(null);
  /** Where each familiar drawn is, by whom it follows: this page's own (lib/town/gifts). */
  const pets = useRef(new Map<string, { x: number; y: number; right: boolean }>());
  // ── gifts: forest ──
  /** Where my own familiar has been sent running, and until when (the squirrel fetching what lies on the ground: lib/town/forest). On my screen only. */
  const petErrand = useRef<{ x: number; y: number; until: number } | null>(null);
  const sendPet = useCallback((to: Vec) => { petErrand.current = { x: to.x, y: to.y, until: performance.now() + 1100 }; }, []);
  // Everybody's rank at the well (lib/town/well): the keeper's, read as it changes.
  useEffect(() => {
    if (!keeper) { ranksRef.current = { ranks: {}, titles: {}, me: "" }; setLinesTold(null); return; }
    const read = () => {
      ranksRef.current = { ranks: keeper.ranks(), titles: keeper.titles(), me: keeper.id };
      // (my lines, kept only as they change: the keeper tells of every little thing)
      const next = keeper.lines();
      setLinesTold((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
      const mine = { gifting: keeper.gifting(), given: ALL_GIFTS.filter((g) => keeper.gives(g.id)).map((g) => g.id as string), gifts: giftsOf(keeper.purse()) };
      setGiftsTold((was) => (JSON.stringify(was) === JSON.stringify(mine) ? was : mine));
      lampRef.current = mine.gifts.charms.includes("charmLamp") ? CHARMS.charmLamp : 0;
    };
    read();
    return keeper.watch(read);
  }, [keeper]);

  useSyncExternalStore(session?.subscribe ?? noSubscribe, () => session?.version ?? 0, () => 0);
  // This page showing the stay is what tells the others we are looking at the map.
  useEffect(() => session?.attachView(), [session]);

  useEffect(() => {
    fontRef.current = getComputedStyle(document.body).getPropertyValue("--font-body-face").trim() || "sans-serif";
    saidLayer.current = saidRootRef.current && new SaidLayer(saidRootRef.current);
    return () => { saidLayer.current = null; };
  }, []);

  // The dolls: one picture, fetched once per tab.
  useEffect(() => {
    let alive = true;
    // the Lalafell's at once (most people); other races' when somebody of theirs comes
    loadPixelKit(0).then((k) => { if (alive) kits.current.set(0, k); }).catch(() => { /* simple figures until a reload */ });
    // The ground, trees and fountain in pixel art, the same way; plain shapes until they come.
    loadScenery().then((k) => { if (alive) { sceneryRef.current = k; void k.loadTown2(); } }).catch(() => { /* plain shapes until a reload */ });
    void loadBoxes().catch(() => { /* the original chest until a reload */ });
    return () => { alive = false; };
  }, []);

  // A phone gets the compact layout: chat behind a button, smaller controls.
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setPhone(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // The page under the town does not scroll: the town is the page.
  useEffect(() => {
    const el = document.documentElement;
    const prev = el.style.overflow;
    el.style.overflow = "hidden";
    return () => { el.style.overflow = prev; };
  }, []);

  // Leaving the browser's fullscreen (Esc) leaves ours too.
  useEffect(() => {
    const onChange = () => { if (!document.fullscreenElement) setImmersive(false); };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // The hint goes once you have the hang of it, or after a while.
  useEffect(() => {
    const id = window.setTimeout(() => setHint(false), 12_000);
    return () => window.clearTimeout(id);
  }, []);

  // Typing on a phone: the keyboard covers the bottom of the screen; the chat
  // bar sits on top of it instead.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!chatOpen || !vv) { setLift(0); return; }
    const update = () => {
      setLift(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
      setVisibleH(Math.round(vv.height));
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => { vv.removeEventListener("resize", update); vv.removeEventListener("scroll", update); };
  }, [chatOpen]);

  const s = session && !session.closed ? session : null;
  const voiceOn = !!s && s.self.info.voice && s.voice.active;

  /* ── the stats panel, refreshed while it is open ─────────────────────── */
  useEffect(() => {
    if (!statsOpen || !s) return;
    let alive = true;
    const read = async () => { const r = await s.stats(); if (alive) setStats(r); };
    void read();
    const id = window.setInterval(read, 2000);
    return () => { alive = false; window.clearInterval(id); };
  }, [statsOpen, s]);

  // In voice, the list says how each line is doing; twice a second is often
  // enough to read and cheap enough to ignore. With chat, old lines leave the
  // log over the map without anybody typing.
  const chatting = !!s && s.shownChat.length > 0;
  useEffect(() => {
    if (!voiceOn && !chatting) return;
    const id = window.setInterval(() => setTick((n) => n + 1), voiceOn ? 500 : 2000);
    return () => window.clearInterval(id);
  }, [voiceOn, chatting]);

  const [sendingChat, setSendingChat] = useState(false);
  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!s || sendingChat) return;
    setSendingChat(true);
    const r = await s.sendMessage(draft);
    setSendingChat(false);
    if (r === "sent") { setDraft(current => current === draft ? "" : current); setChatNote(null); s.setTyping(false); }
    else if (r === "slow") setChatNote(w.slow);
    else if (r === "offline") setChatNote(w.offline);
    else if (r === "forbidden") setChatNote(w.th ? "คำสั่งประกาศใช้ได้เฉพาะ Ninenine" : "Only Ninenine can announce.");
    else if (r === "invalid") setChatNote(w.th ? "ใช้ /announce ตามด้วยข้อความ 1–280 ตัวอักษร" : "Use /announce followed by 1–280 characters.");
    else if (r === "unavailable") setChatNote(w.th ? "คำสั่งประกาศยังไม่พร้อมใช้งาน" : "Announcements are not available yet.");
    else {
      setChatNote(reachNote(r, w.th));
      if (r === "reach-town" || r === "reach-map" || r === "coins-added") setDraft(current => current === draft ? "" : current);
      // (`/coins`: the purse as the database has it now, so the coins show at once)
      if (r === "coins-added") keeper?.purseAgain?.();
    }
  };

  /* ── the camera ──────────────────────────────────────────────────────── */
  const camNow = (): Cam => ({ s: cam.current.s, cx: cam.current.cx, cy: cam.current.cy });
  // (a window over part of the screen, the wardrobe or Granny's rails, shows me in the part it leaves, `focus`: the map
  // may then run past its edge by as much, or in a small room on a phone I stay under the window)
  const setCam = (c: Cam) => {
    const v = cam.current, b = BOUNDS[placeRef.current], s = clampScale(c.s, v.cw, v.ch, b), f = focus.current;
    const ox = f ? f.x - v.cw / 2 : 0, oy = f ? f.y - v.ch / 2 : 0;
    const bounds = f ? { minX: b.minX - Math.max(0, ox) / s, maxX: b.maxX - Math.min(0, ox) / s, minY: b.minY - Math.max(0, oy) / s, maxY: b.maxY - Math.min(0, oy) / s } : b;
    const k = clampCam({ ...c, s }, v.cw, v.ch, bounds); v.s = k.s; v.cx = k.cx; v.cy = k.cy;
  };
  const zoomBy = useCallback((factor: number, px?: number, py?: number) => {
    const v = cam.current;
    if (mapRef.current) { mapRef.current.camera.current?.zoom(factor); return; }
    if (!v.cw) return;
    setCam(zoomAt(camNow(), v.s * factor, px ?? v.cw / 2, py ?? v.ch / 2, v.cw, v.ch, BOUNDS[placeRef.current]));
    // Zooming with the buttons keeps me in view; with the wheel or fingers, where you point.
    if (px === undefined) v.follow = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const recenter = () => { cam.current.follow = true; mapRef.current?.camera.current?.recenter(); };

  /** Look at somebody: the camera to them, and their card. */
  const showPerson = (id: string) => {
    const stay = sessionRef.current;
    const a = id === me.id ? stay?.self : stay?.avatars.get(id);
    if (!a) return;
    const v = cam.current;
    const iso = toIso(a.pos.x, a.pos.y);
    v.follow = id === me.id;
    setCam({ s: Math.max(v.s, 1.2), cx: iso.x, cy: iso.y - dollH(a) * 0.5 });
    const p = toScreen(camNow(), iso, v.cw, v.ch);
    setCard({ id, x: p.x, top: p.y - dollH(a) * v.s * 1.12, bottom: p.y + 22 });
    setPeopleOpen(false);
  };

  /* ── drawing, every frame ────────────────────────────────────────────── */
  useEffect(() => {
    const canvas = canvasRef.current!;
    const stage = stageRef.current!;
    const ctx = canvas.getContext("2d")!;
    let raf = 0;
    let last = performance.now();
    /** When a frame is next due (lib/town/pace). */
    let due = 0;
    let frames = 0;
    let fpsSince = last;
    /** The sleep before the next frame is asked for while the map rests (lib/town/pace's nap), and whether one was taken since the last frame. */
    let timer = 0, napped = false;
    /** When the page was last touched, and whether the map rests: drawn at fewer than the pace chosen. */
    let touchedAt = last, resting = false;

    const resize = () => {
      const r = stage.getBoundingClientRect();
      // Keep a large window's view, with at most a 2560×1440 image to repaint.
      // Phones retain their dense pixels; camera and input remain in CSS pixels.
      const dpr = canvasDpr(r.width, r.height, window.devicePixelRatio);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      canvas.style.width = `${r.width}px`;
      canvas.style.height = `${r.height}px`;
      const v = cam.current;
      v.cw = r.width; v.ch = r.height; v.dpr = dpr;
      if (v.ready) setCam(camNow());
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    /**
     * Ask for the next frame: at once, or while the map rests after sleeping till it is nearly due. (A frame asked
     * for and let go by is not free: the page, the compositor and the GPU's process are woken for it all the same.
     * Measured 2026-10-05 on a screen of 180: 180 wakings a second, for 20 frames drawn.)
     */
    const ask = () => {
      const ms = resting ? nap(performance.now(), due) : 0;
      if (ms <= 0) { raf = requestAnimationFrame(frame); return; }
      napped = true;
      timer = window.setTimeout(() => { timer = 0; raf = requestAnimationFrame(frame); }, ms);
    };
    const frame = (now: number) => {
      // No more often than the pace: a fast screen asks for frames the town does not draw (the owner, 2026-10-04:
      // "บางคนรันแล้ว fps สูงเกินไป แล้วคอมร้อน"). And fewer while nobody is at it (lib/town/pace's paceOf; the owner,
      // 2026-10-05: "คนใน cashtown เล่นแล้วใช้ CPU เยอะมาก"): the page not touched for a while, or its window behind
      // another. Not under the settings while they are read: what they say the map draws at is what was chosen there.
      const live = sessionRef.current && !sessionRef.current.closed ? sessionRef.current : null;
      const focused = document.hasFocus();
      const pace = settingsOpenRef.current && focused ? paceRef.current
        : paceOf(paceRef.current, { focused, idle: performance.now() - touchedAt, walking: !!live?.self.path.length });
      const slept = napped;
      napped = false;
      resting = pace < paceRef.current;
      paceNowRef.current = pace;
      // (the frame that comes after a sleep is the one slept for, whatever time it is told as: lib/town/pace)
      const after = slept && resting ? wokenFor(now, due, pace) : paced(now, last, due, pace);
      if (after === null) { ask(); return; }
      due = after;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      frames++;
      if (now - fpsSince >= 1000) {
        fpsRef.current = Math.round((frames * 1000) / (now - fpsSince)); frames = 0; fpsSince = now;
        // (a device the finish is too much for is let off it for this visit: eight seconds on end under half the pace, while the map is watched)
        // (and if it is still too slow without the finish, the 3D picture itself is lowered: to the shadows alone, then off;
        // for this visit only, what the settings keep is not changed)
        if (hdNow.current !== "off" && !resting && document.visibilityState === "visible" && fpsRef.current < pace * 0.5) {
          if (++finishSlow.current >= 8) {
            finishSlow.current = 0;
            if (finishRef.current) dropFinish("this device draws too slowly with it");
            else { const next: HdChoice = hdNow.current === "low" ? "off" : "low"; console.warn("[Cash Town] 3D picture lowered to", next, ": this device draws too slowly with it"); setHd(next); }
          }
        } else finishSlow.current = 0;
      }
      if (live) live.step(now, dt);
      if (mapRef.current) mapRef.current.camera.current?.frame?.(now);
      else {
        // The whole world drawn by the 3D town (lib/town-hd/capture, engine's `renderWorld`): on the editor's maps, where
        // its ground is raised. The frame is drawn with a context pointed at the bridge: what lies on the ground on one
        // picture, each standing thing a piece of a sheet; the 3D town puts them together. (`?hd3d=1`, while it is tried.)
        const use3d = hd3d.current && !!HILL && (placeRef.current === "town" || placeRef.current === "farm");
        world3d.current = use3d;
        if (use3d) (capRef.current ??= new Capture()).begin(ctx, cam.current.dpr);
        const st = hdStats.current, s0 = st ? performance.now() : 0;
        try { draw(use3d ? capRef.current!.ctx : ctx, canvas, now, dt); } finally { if (use3d) capRef.current!.end(); }
        // (`?hdstats=1`: where a frame's time goes, the graphics card waited for after each part, told every three seconds)
        const s1 = st ? performance.now() : 0;
        if (st) { const t = placeRef.current === "town" ? hdTowns.current.town : placeRef.current === "farm" ? hdTowns.current.farm : null; try { t?.sync(); } catch { /* no matter */ } }
        const s2 = st ? performance.now() : 0;
        const fin = finishRef.current;
        // (not gone with the finish when a slow device is let off that: the owner, 2026-11-18, "เดินแล้ว แสงที่ลอยๆในอากาศ
        // หายไป", of the fireflies gone with it)
        // The 3D town's air over the frame, on the editor's maps where its ground is raised: smoke, mist, motes, rain,
        // each hidden behind the buildings before it (lib/town-hd/engine's `renderAir`).
        let airDrawn = false;
        if (HILL && hdNow.current !== "low") {
          const here = placeRef.current, town = here === "town" ? hdTowns.current.town : here === "farm" ? hdTowns.current.farm : null;
          if (town?.ready()) {
            try {
              const c = cam.current, clock = new Date(Date.now() + 7 * 3600_000), stay = sessionRef.current, steps: Array<[number, number]> = [];
              for (const a of stay ? [stay.self, ...stay.avatars.values()] : []) if (a.path.length && a.byeAt === undefined) steps.push([a.pos.x, a.pos.y]);
              const pic = town.renderAir({ cx: c.cx, cy: c.cy, s: c.s, cw: c.cw, ch: c.ch, dpr: c.dpr, min: hdMinute.current ?? clock.getUTCHours() * 60 + clock.getUTCMinutes() }, reducedRef.current ? 0 : dt,
                { rain: effects.current?.rain ?? 0, inRoom: T2 && here === "town" && roofRef.current < 0.5, steps });
              if (pic) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(pic, 0, 0, canvas.width, canvas.height); ctx.restore(); airDrawn = true; }
            } catch (e) { console.warn("[Cash Town] 3D air stopped", e); }
          }
        }
        if (fin) {
          try {
            const c = cam.current, clock = new Date(Date.now() + 7 * 3600_000);
            fin.render(canvas, { cx: c.cx, cy: c.cy, s: c.s, cw: c.cw, ch: c.ch, dpr: c.dpr, min: hdMinute.current ?? clock.getUTCHours() * 60 + clock.getUTCMinutes() }, { indoors: underRoof(placeRef.current) || (T2 && placeRef.current === "town" && roofRef.current < 0.5), still: reducedRef.current, sunless: placeRef.current === "cave" || airDrawn, town: T2 && placeRef.current === "town", winter: winterNow().winter, clouds: false, rain: underRoof(placeRef.current) || placeRef.current === "cave" ? 0 : effects.current?.rain ?? 0, wetAt: (placeRef.current === "town" && T2 ? hdTowns.current.town : placeRef.current === "farm" && F2 ? hdTowns.current.farm : null)?.wetAt });
          } catch (e) { dropFinish("it failed", e); }
        }
        if (st) {
          const s3 = performance.now();
          try { fin?.sync(); } catch { /* no matter */ }
          const s4 = performance.now();
          st.n++; st.draw += s1 - s0; st.gpu += s2 - s1; st.fin += s3 - s2; st.finGpu += s4 - s3; st.worst = Math.max(st.worst, now - st.last); st.last = now;
          if (now - st.since > 3000) {
            const n = st.n, f = (x: number) => (x / n).toFixed(1);
            console.info(`[Cash Town] 3D ms a frame: ${use3d ? "world" : "hybrid"} ${hdNow.current} ${canvas.width}x${canvas.height} | ${(n * 1000 / (now - st.since)).toFixed(0)} fps, worst gap ${st.worst.toFixed(0)} | draw ${f(st.draw)} + card ${f(st.gpu)} | finish ${f(st.fin)} + card ${f(st.finGpu)}${fin ? "" : " (finish off)"}`);
            st.n = 0; st.draw = st.gpu = st.fin = st.finGpu = st.worst = 0; st.since = now;
          }
        }
      }
      ask();
    };
    // A touch of the page: the map is at the pace chosen again, and at once (the frame it was waiting for was a
    // slow pace's, as much as a twentieth of a second off).
    const touched = () => {
      touchedAt = performance.now();
      if (!resting) return;
      resting = false;
      due = 0;
      napped = false;
      if (timer) { window.clearTimeout(timer); timer = 0; raf = requestAnimationFrame(frame); }
    };
    const TOUCHES = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "focus"] as const;
    for (const e of TOUCHES) window.addEventListener(e, touched, { passive: true, capture: true });
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      for (const e of TOUCHES) window.removeEventListener(e, touched, { capture: true });
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Morning, noon, evening and night by the real clock (lib/town/daylight):
   * everything drawn so far is multiplied by the sky's tint, and from dusk the
   * lamps throw a warm light on the lanterns and the ground under them. In
   * `next dev`, `?townHour=21` shows any hour.
   */
  /** A point on the river: `t` how far down it (x + y), `across` from its middle. */
  function riverPoint(t: number, across: number): Vec {
    if (T2) return t2RiverPoint(t, across);
    const m = riverMiddle(t - 1) + across;
    return { x: (t - m) / 2, y: (t + m) / 2 };
  }

  /**
   * The river (the owner's call, 2026-10-02: "ให้เหมือนว่าน้ำไหล มีของลอยมาตามน้ำ
   * แบบ random หรือไม่ก็ปลาที่ว่ายน้ำมา"): streaks of current running down it,
   * glints, fish in the shallows and now and then a koi leaping, and things
   * drifting past, a leaf, a lily pad, a paper boat, a stick, a rubber duck.
   * All of it by the wall clock, so everybody sees the same duck go by.
   */
  /**
   * The city's canal (lib/town/city's river line): the current, fish nosing upstream and what drifts down, as drawRiver
   * draws the old towns' rivers, but each at its own water's place back to front (the canal is sunk: its near bank stands
   * in front of it), and only over the canal's water (not where a road crosses it).
   */
  function cityRiver(ctx: CanvasRenderingContext2D, push: (depth: number, draw: () => void) => void, scenery: SceneryKit, dpr: number) {
    const s = cam.current.s, still = reducedRef.current, sec = still ? 0 : Date.now() / 1000;
    const wet = (p: Vec) => ed.t2Tile(Math.floor(p.x), Math.floor(p.y)) === "~";
    const depth = (p: Vec) => Math.floor(p.x) + Math.floor(p.y) + 0.977;
    // (no current's streaks: the water drawn live moves of itself, lib/town/city-water)
    for (const f of FISH) {
      const t = 140 - (((f.t0 + sec * f.speed) % 150) + 5), across = f.across + 0.25 * Math.sin(sec * 0.6 + f.t0), p = riverPoint(t, across);
      if (!wet(p)) continue;
      const c = project(p);
      if (!onScreen(c)) continue;
      const ahead = project(riverPoint(t - 0.4, across)), ang = Math.atan2(ahead.y - c.y, ahead.x - c.x), wag = Math.sin(sec * 9 + f.t0) * 2 * s;
      push(depth(p), () => {
        ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(ang); ctx.fillStyle = "rgba(20,40,60,0.28)";
        ctx.beginPath(); ctx.ellipse(0, 0, 7 * s, 2.6 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-6 * s, 0); ctx.lineTo(-11 * s, -3 * s + wag); ctx.lineTo(-11 * s, 3 * s + wag); ctx.closePath(); ctx.fill(); ctx.restore();
      });
    }
    if (still) return;
    for (const d of DRIFT) {
      const t = ((d.t0 + sec * 0.32) % 170) - 15, p = riverPoint(t, d.across + 0.15 * Math.sin(sec * 0.4 + d.t0));
      if (!wet(p)) continue;
      const c = project(p);
      if (!onScreen(c)) continue;
      const bob = Math.sin(sec * 2 + d.t0) * 1.2 * s;
      push(depth(p), () => scenery.drawProp(ctx, d.name, c.x, c.y + bob, s * d.k, dpr, 0, d.flip));
    }
  }

  function drawRiver(ctx: CanvasRenderingContext2D, scenery: SceneryKit, dpr: number) {
    const s = cam.current.s, still = reducedRef.current, sec = still ? 0 : Date.now() / 1000;
    ctx.save();
    // the current
    ctx.lineWidth = Math.max(1, s);
    ctx.lineCap = "round";
    for (const r of STREAKS) {
      const t = ((r.t0 + sec * r.speed) % 140) - 6;
      const a = project(riverPoint(t, r.across));
      if (!onScreen(a)) continue;
      const b = project(riverPoint(t + r.len, r.across));
      ctx.strokeStyle = `rgba(225,242,255,${0.16 + 0.14 * Math.sin(sec * 1.3 + r.t0)})`;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    // glints
    for (const g of GLINTS) {
      const c = project(riverPoint(g.t, g.across));
      if (!onScreen(c)) continue;
      const k = Math.pow(Math.max(0, Math.sin(sec * 1.7 + g.ph)), 6);
      if (k < 0.05) continue;
      ctx.fillStyle = `rgba(255,255,255,${0.8 * k})`;
      const z = Math.max(1, s * 1.5);
      ctx.fillRect(c.x - z * 1.5, c.y - z / 2, z * 3, z);
      ctx.fillRect(c.x - z / 2, c.y - z * 1.5, z, z * 3);
    }
    // fish in the shallows: dark shapes nosing upstream, their tails going
    for (const f of FISH) {
      const t = 140 - (((f.t0 + sec * f.speed) % 150) + 5);
      const across = f.across + 0.25 * Math.sin(sec * 0.6 + f.t0);
      const c = project(riverPoint(t, across));
      if (!onScreen(c)) continue;
      const ahead = project(riverPoint(t - 0.4, across)), ang = Math.atan2(ahead.y - c.y, ahead.x - c.x);
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(ang);
      ctx.fillStyle = "rgba(20,40,60,0.28)";
      ctx.beginPath(); ctx.ellipse(0, 0, 7 * s, 2.6 * s, 0, 0, Math.PI * 2); ctx.fill();
      const wag = Math.sin(sec * 9 + f.t0) * 2 * s;
      ctx.beginPath(); ctx.moveTo(-6 * s, 0); ctx.lineTo(-11 * s, -3 * s + wag); ctx.lineTo(-11 * s, 3 * s + wag); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    if (still) return;
    // things drifting down
    for (const d of DRIFT) {
      const t = ((d.t0 + sec * 0.32) % 170) - 15;
      const p = riverPoint(t, d.across + 0.15 * Math.sin(sec * 0.4 + d.t0));
      const c = project(p);
      if (!onScreen(c)) continue;
      const bob = Math.sin(sec * 2 + d.t0) * 1.2 * s;
      scenery.drawProp(ctx, d.name, c.x, c.y + bob, s * d.k, dpr, 0, d.flip);
    }
    // now and then a koi leaps: up out of the water and back in, with a ring where it went
    const every = 23, n = Math.floor(sec / every), into = sec - n * every;
    if (into < 1.4) {
      const r = (x: number) => { const v = Math.sin((n + 1) * 12.9898 * x) * 43758.5453; return v - Math.floor(v); };
      const t = 20 + r(1) * 100, across = (r(2) - 0.5) * 4.4;
      const c = project(riverPoint(t, across)), c2 = project(riverPoint(t + 1.2, across));
      if (onScreen(c)) {
        const k = Math.min(1, into / 0.9);
        if (into < 0.9) {
          const x = c.x + (c2.x - c.x) * k, y = c.y + (c2.y - c.y) * k - Math.sin(Math.PI * k) * 26 * s;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate((k - 0.5) * 1.4);
          scenery.drawProp(ctx, "rv_koi", 0, 23 * s * 0.5, s * 0.5, dpr);
          ctx.restore();
        }
        for (const [at, from] of [[c, 0], [c2, 0.9]] as const) {
          const q = (into - from) / 0.5;
          if (q < 0 || q > 1) continue;
          ctx.strokeStyle = `rgba(235,245,255,${0.7 * (1 - q)})`;
          ctx.lineWidth = Math.max(1, s);
          ctx.beginPath(); ctx.ellipse(at.x, at.y, (4 + 10 * q) * s, (2 + 5 * q) * s, 0, 0, Math.PI * 2); ctx.stroke();
        }
      }
    }
  }

  /**
   * Birds in the trees and in the air, butterflies round the flowers, a cat or
   * a dog out for a run (lib/town/critters): none of them in the rain; birds
   * and butterflies by day, dogs till the evening, cats whenever they like.
   */
  function drawLife(things: Array<{ depth: number; draw: () => void }>, scenery: SceneryKit, dpr: number, now: number) {
    // (with the town's motion off the birds and the butterflies are kept where they were when it was turned off:
    // their wings were stopped before, but they went on gliding about by the clock)
    const v = cam.current, s = v.s, still = reducedRef.current, wall = still ? stillAt.current : Date.now();
    const e = effects.current;
    if (e.rain > 0.1) return;
    const phase = (forcedHour.current !== null ? daylightAt(forcedHour.current * 60) : daylight()).phase;
    const day = phase !== "night" && phase !== "evening";
    const sunny = phase === "morning" || phase === "noon" || phase === "afternoon";
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const [, treeH] = scenery.sizeOf("tree"), [, pineH] = scenery.sizeOf("pine");
    if (day) for (let i = 0; i < BIRDS; i++) {
      const b = birdAt(i, wall);
      if (!b) continue;
      const ground = project(b.pos);
      const up = b.lift * 0.78 * (b.lift >= 1 ? pineH : treeH) * s;
      const c = { x: ground.x, y: ground.y - up };
      if (!onScreen(c)) continue;
      const name = b.flying ? ["bird_up", "bird_mid", "bird_down", "bird_mid"][Math.floor((still ? 0 : now) / 90) % 4]
        : ["bird_sit", "bird_look", "bird_peck"][b.pose];
      // perched just in front of its tree; flying, over everything
      things.push({ depth: b.flying ? 1e6 : b.pos.x + b.pos.y - 0.11, draw: () => scenery.drawProp(ctx, name, c.x, c.y, s * 0.5, dpr, 0, !b.right) });
    }
    // (with a net in the hand, the butterflies about are only the ones that can be caught: lib/town/insects)
    // (none in the depth of winter: the ones that can be caught are the insects' own, lib/town/insects, and are as they were)
    if (sunny && winterNow().winter < 0.5 && !(gameRef.current && handRef.current === "bugNet")) for (let i = 0; i < BUTTERFLIES; i++) {
      const f = butterflyAt(i, wall);
      if (!f) continue;
      const g = project(f.pos), c = { x: g.x, y: g.y - f.height * s };
      if (!onScreen(c)) continue;
      const frame = [1, 2, 3, 2][Math.floor((still ? 0 : now) / 70 + i) % 4];
      things.push({ depth: f.pos.x + f.pos.y, draw: () => scenery.drawProp(ctx, `${f.yellow ? "bfy" : "bfb"}${frame}`, c.x, c.y, s * 0.5, dpr) });
    }
    if (still) return;
    for (const r of rompsNow(wall)) for (const p of petsOf(r, wall)) {
      if (p.pet === "dog" && !day && phase !== "evening") continue;
      const c = project(p.pos);
      if (!onScreen(c)) continue;
      const name = p.running ? `${p.pet}${1 + (Math.floor(now / 85) % 4)}`
        : p.pet === "cat" ? (Math.floor(wall / 2500) % 3 === 2 ? "cat_lick" : "cat_sit") : (Math.floor(wall / 2200) % 3 === 2 ? "dog_tilt" : "dog_sit");
      things.push({ depth: p.pos.x + p.pos.y, draw: () => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        scenery.drawProp(ctx, name, c.x, c.y, s * (p.pet === "cat" ? 0.55 : 0.6), dpr, 0, !p.right);
        ctx.restore();
      } });
    }
  }

  /** The mouse cursor, over everything (and the sky's tint): see `mouse`. */
  function placeCursor(now: number) {
    const m = mouse.current, img = iconImg.current, el = cursorRef.current;
    if (!el) return;
    if (!m?.inside || !img?.complete || !img.naturalWidth) { el.style.display = "none"; return; }
    const t = reducedRef.current ? 0 : now, pressed = now - m.pressAt < 170;
    const name: IconName = m.mode === "grab" ? "grab"
      : m.mode === "sit" ? (pressed ? "sit3" : (["sit1", "sit2"] as const)[Math.floor(t / 300) % 2])
      : m.mode === "hand" ? (pressed ? "hand2" : (["hand1", "hand1", "hand3", "hand1"] as const)[Math.floor(t / 260) % 4])
      : pressed ? "cur1" : (["cur1", "cur2", "cur3", "cur2", "cur1", "cur4"] as const)[Math.floor(t / 150) % 6];
    const [x, y, w, h] = ICON_ATLAS.icons[name], [hx, hy] = ICON_ATLAS.cursor[name] ?? [0, 0];
    // two CSS pixels to a picture pixel (the owner's call: "Cursor ขอขนาดใหญ่กว่านี้"), crisp on any screen; on the page
    // and not the canvas, so that it stays over what is said (lib/town/said-layer)
    const k = 2, ratio = window.devicePixelRatio || 1, style = el.style;
    style.display = "block";
    style.width = `${w * k}px`;
    style.height = `${h * k}px`;
    style.backgroundImage = `url("${img.src}")`;
    style.backgroundSize = `${img.naturalWidth * k}px ${img.naturalHeight * k}px`;
    style.backgroundPosition = `${-x * k}px ${-y * k}px`;
    style.transform = `translate(${Math.round((m.x - hx * k) * ratio) / ratio}px,${Math.round((m.y - hy * k) * ratio) / ratio}px)`;
  }

  /** How far a tree, a pine or a bush leans in the wind now: a steady lean and a sway of its own. */
  function swayOf(p: { kind: string; x: number; y: number }, now: number): number {
    if (reducedRef.current || !SWAYS.includes(p.kind)) return 0;
    const w = effects.current.wind, ph = (p.x * 12.9898 + p.y * 78.233) % (Math.PI * 2);
    const amp = p.kind === "bush" ? 0.035 : p.kind === "bamboo" ? 0.08 : p.kind === "oak" ? 0.04 : 0.06;
    return w * (amp * 0.5 + amp * Math.sin(now / (900 - 300 * w) + ph) * (0.6 + 0.4 * Math.sin(now / 2300 + ph * 2)));
  }

  /**
   * The weather over the town: wet ground and puddles in rain, falling rain,
   * leaves blowing in fine weather, grey light and mist. Nothing moves for
   * somebody who turned the town's motion off (lib/town/motion); the wet look
   * stays.
   */
  function drawWeather(ctx: CanvasRenderingContext2D, cw: number, ch: number, now: number, dt: number) {
    // ── to come ── (there is no weather under the ground)
    if (placeRef.current === "cave") return;
    // (nor under a roof: the clothes shop has no rain, no cloud's shadow and no leaves blowing in)
    if (underRoof(placeRef.current)) return;
    // (`dt` is seconds, as everywhere here. Until 2026-10-03 this took it for milliseconds: the rain hung in the
    // air, no leaf ever reached the ground, and a change in the weather took hours to come on.)
    const sec = Math.min(dt, 0.1);
    // (what every page draws at this moment of the database's clock: lib/town/weather's effectsAt)
    const e = effects.current = SKIES.effects();
    const still = reducedRef.current, s = cam.current.s;
    drawClouds(ctx, cw, ch, sec, e);
    ctx.save();
    // wet: puddles on the paths and the plaza that catch the light, and everything a touch bluer. No more than a
    // touch: light rain keeps the day's own light (the owner, 2026-10-03), and what darkens heavy rain is the sky
    // (drawDaylight, lib/town/daylight's overcast).
    if (e.wet > 0.02) {
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = `rgba(150,166,192,${0.07 * e.wet})`;
      ctx.fillRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = "source-over";
      // (each a small picture made for this zoom, one to a size, and the rings in them one to an age: lib/town/rain)
      const dpr = cam.current.dpr, wet = wetArt.current;
      const pools = wet.pools = puddlesFor(s, dpr, wet.pools), rings = wet.rings = puddleRingsFor(s, dpr, wet.rings);
      const seen: Array<[number, Vec]> = [];
      for (const [i, p] of PUDDLES.entries()) {
        const c = project(p);
        if (onScreen(c)) seen.push([i, c]);
      }
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = Math.min(1, e.wet);
      for (const [i, c] of seen) drawPicture(ctx, pools, i % PUDDLE_SIZES, c.x, c.y, s);
      // rings where the rain lands in them
      if (!still && e.rain > 0.05) {
        ctx.globalAlpha = Math.min(1, e.rain);
        for (const [i, c] of seen) drawPicture(ctx, rings, puddleRing(i % PUDDLE_SIZES, ((now + i * 377) % 1100) / 1100), c.x + ((i * 7) % 5 - 2) * s, c.y, s);
      }
      ctx.globalAlpha = 1;
    }
    // grey light under cloud and rain, and mist
    if (e.dim > 0.01) {
      ctx.globalCompositeOperation = "multiply";
      const g = Math.round(255 * (1 - e.dim));
      ctx.fillStyle = `rgb(${g},${g},${Math.min(255, g + 12)})`;
      ctx.fillRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = "source-over";
    }
    if (e.haze > 0.01) {
      ctx.fillStyle = `rgba(220,226,232,${e.haze})`;
      ctx.fillRect(0, 0, cw, ch);
    }
    if (!still) {
      // Rain: streaks falling at a slant with the wind, the near ones long, bright and fast, the far ones short and
      // faint. A shower's are few and fine; a downpour's many, longer and faster. (Laid from sheets drawn once, not
      // stroked line by line each frame, which cost the machine four times what a fine day does: lib/town/rain.)
      // (with the 3D town's finish on, the rain's streaks are its own pictures, falling in the air over everything: lib/town-hd/finish)
      if (!finishRef.current) rain.current.draw(ctx, cw, ch, cam.current.dpr, sec, e.rain, e.wind);
      // and where it lands: a ring on the ground of the town, gone in a quarter of a second
      const P = splashes.current, wantP = Math.round(e.rain * (cw * ch) / 9000), LAST = RING_MS;
      if (P.length > wantP) P.length = wantP;
      while (P.length < wantP) P.push({ x: -1, y: -1, at: now - Math.random() * LAST });
      if (P.length) {
        const v = cam.current;
        for (const p of P) {
          if (now - p.at < LAST) continue;
          // somewhere in view, if that is in the town at all
          const iso = toIsoPoint(v, Math.random() * cw, Math.random() * ch, cw, ch), t = tileUnder(iso.x, iso.y);
          const inTown = t.x >= 0 && t.y >= 0 && t.x < COLS && t.y < ROWS;
          p.x = inTown ? t.x : -1; p.y = t.y; p.at = now - Math.random() * 40;
        }
        // (each a small picture of a ring at its age, made for this zoom: lib/town/rain)
        const pics = wetArt.current.landed = ringsFor(s, v.dpr, wetArt.current.landed);
        ctx.imageSmoothingEnabled = true;
        for (const p of P) {
          if (p.x < 0) continue;
          const c = project(p);
          drawPicture(ctx, pics, ageOf((now - p.at) / LAST), c.x, c.y, s);
        }
      }
      // Leaves, in the town itself (not on the screen), two ways (the owner, 2026-10-02: "ใบไม้ร่วงจากต้นไม้ ใบไม้ที่
      // ปลิวมาตามลม ตอนนี้มันดูนิ่งเกินไป"): dropping from the trees in view, rocking down to the ground under them
      // and lying there a while; and blown in from the windward side, faster and spinning, most of them in gusts
      // that also stir the leaves lying on the ground (not the trees: they sway gently as before, the owner, 2026-10-02).
      const scenery = sceneryRef.current, dpr = window.devicePixelRatio || 1, v = cam.current;
      const L = leaves.current, G = gust.current;
      // (in winter a leaf or two still goes by, a quarter of the autumn's: lib/town/season)
      const leafy = e.leaves * (1 - 0.75 * winterNow().winter);
      if (!scenery?.has("lf1") || leafy <= 0.01) { L.length = 0; G.strength = 0; }
      else {
        const world = (sx: number, sy: number) => { const iso = toIsoPoint(v, sx, sy, cw, ch); return tileUnder(iso.x, iso.y); };
        // how much of the town is in view, against a 1280×800 window at the starting zoom: the leaves are in the
        // town, so a closer look shows fewer of them, not the same number crowded together
        const area = Math.max(0.3, Math.min(1.6, ((cw * ch) / (1280 * 800)) * (START_DESK / v.s) ** 2));
        const art = () => LEAVES[Math.floor(Math.random() * LEAVES.length)];
        // the gusts: every several seconds, sooner in more wind; one rises in half a second and dies away over three
        if (!G.next) G.next = now + 2500;
        if (now >= G.next) {
          G.at = now;
          G.next = now + (6000 + Math.random() * 9000) * (1.25 - 0.55 * e.wind);
          for (let k = Math.round((4 + Math.random() * 5) * area * leafy); k > 0 && L.length < LEAVES_MOST; k--) L.push(blown("gust", false));
        }
        const ga = now - G.at;
        G.strength = ga < 500 ? ga / 500 : Math.max(0, 1 - (ga - 500) / 3000);
        // from a tree in view: somewhere in its crown
        const [tw] = scenery.sizeOf("tree"), [, tay] = scenery.anchorOf("tree");
        const crowns = LEAF_TREES.filter((p) => { const c = project({ x: p.x + 0.5, y: p.y + 0.5 }); return c.x > -20 && c.x < cw + 20 && c.y > 20 && c.y < ch + tay * v.s; });
        function dropped(): Leaf | null {
          if (!crowns.length) return null;
          const p = crowns[Math.floor(Math.random() * crowns.length)];
          // across the crown (along the screen), and a little in front of or behind the trunk
          const across = (Math.random() - 0.5) * tw * 0.5 / TILE_W, deep = (Math.random() - 0.5) * 0.4;
          return { kind: "fall", x: p.x + 0.5 + across + deep, y: p.y + 0.5 - across + deep, h: tay * (0.4 + Math.random() * 0.4),
            ph: Math.random() * 6.28, k: 0.34 + Math.random() * 0.12, art: art(), flutter: 0.6 + Math.random() * 0.8,
            landed: 0, rest: 2 + Math.random() * 2.5, speed: 1, spin: 0 };
        }
        // on the wind: anywhere in view to begin with; after that, in from the left (where it comes from) or above
        function blown(kind: "wind" | "gust", anywhere: boolean): Leaf {
          const sx = anywhere ? Math.random() * cw : Math.random() < 0.7 ? -30 - Math.random() * 120 : Math.random() * cw * 0.7;
          const sy = anywhere ? Math.random() * ch : sx < 0 ? Math.random() * ch * 0.9 : -30;
          const p = world(sx, sy + 70 * v.s);
          return { kind, x: p.x, y: p.y, h: 25 + Math.random() * 75, ph: Math.random() * 6.28, k: 0.32 + Math.random() * 0.12,
            art: art(), flutter: 0.9 + Math.random() * 0.9, landed: 0, rest: 1 + Math.random() * 2,
            speed: 0.7 + Math.random() * 0.6, spin: (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 5) };
        }
        // how many, for the size of the view and how windy it is (a gust's own come on top and are not replaced);
        // a tree lets a leaf or two go at a time, never a heap (the owner, 2026-10-02: "ใบไม้กองรวมกันแบบนี้")
        const wk = 1 - 0.75 * winterNow().winter;
        const wantFall = Math.min(Math.round((3 + 7 * leafy) * area * wk), Math.round(crowns.length * 1.5));
        const wantWind = Math.round((2 + 4 * leafy) * area * wk);
        let fall = 0, wind = 0;
        for (const l of L) { if (l.kind === "fall") fall++; else if (l.kind === "wind") wind++; }
        const first = L.length === 0;
        for (; fall < wantFall; fall++) { const l = dropped(); if (!l) break; if (!first) l.h = Math.max(l.h, tay * 0.55); L.push(l); }
        for (; wind < wantWind; wind++) L.push(blown("wind", first));
        // the wind blows to the right of the screen: one way along x, the other along y
        // (a gust is as hard as the day is windy: on a still day it only hurries the leaves a little)
        const gs = G.strength, blow = Math.max(0, (e.wind - 0.3) / 0.7);
        for (let i = L.length - 1; i >= 0; i--) {
          const l = L[i];
          const t = now / 1000 * l.flutter + l.ph;
          // a pendulum's sway along the wind, falling faster at the bottom of each swing
          const swing = Math.sin(t * 1.6);
          if (l.landed) {
            l.landed += sec;
            // a gust takes the ones lying on the ground a little way along, tumbling
            if (gs > 0.25) { const go = (gs - 0.25) * 70 * l.speed * sec / TILE_W; l.x += go; l.y -= go; }
          } else if (l.kind === "fall") {
            const go = ((8 + 30 * e.wind + (40 + 80 * blow) * gs) * (0.75 + 0.25 * Math.sin(l.ph)) + swing * 26) * sec / TILE_W;
            l.x += go; l.y -= go;
            l.h -= (11 + 16 * (1 - Math.abs(swing))) * sec;
          } else {
            const go = ((70 + 150 * e.wind) * l.speed + (60 + 180 * blow) * gs + swing * 20) * sec / TILE_W;
            l.x += go; l.y -= go;
            // skimming along, rising a little on each lift of the wind, coming down as it drops
            l.h += (Math.sin(t * 2.2) * 14 - (l.kind === "gust" ? 2 + 5 * (1 - gs) : 6)) * sec;
          }
          if (!l.landed && l.h <= 0) { l.h = 0; l.landed = sec; }
          const g = project({ x: l.x, y: l.y }), c = { x: g.x, y: g.y - l.h * v.s };
          // gone: lain there its while, or blown well off the screen; the ones that fell from a tree, from another one
          const off = c.x > cw + 80 || c.y > ch + 140 || c.x < -200 || c.y < -160;
          if (l.landed > l.rest + 1.5 || off) {
            if (l.kind === "gust") { L.splice(i, 1); continue; }
            const next = l.kind === "fall" ? dropped() : blown("wind", false);
            if (!next) { L.splice(i, 1); continue; }
            L[i] = next;
            continue;
          }
          const fade = l.landed > l.rest ? Math.max(0, 1 - (l.landed - l.rest) / 1.5)
            : l.kind === "fall" ? Math.min(1, (now - (l.born ??= now)) / 400) : Math.min(1, (c.x + 30) / 50, (c.y + 30) / 50);
          ctx.save();
          ctx.globalAlpha = Math.max(0, fade);
          ctx.translate(Math.round(c.x), Math.round(c.y));
          if (!l.landed) {
            // fallen from a tree: rocking; on the wind: spinning as it goes
            ctx.rotate(l.kind === "fall" ? swing * 0.55 : t * l.spin * 0.3 + swing * 0.3);
            // turning over: squashed one way, then the other, never to nothing
            const flip = Math.cos(t * (l.kind === "fall" ? 0.9 : 1.8));
            ctx.scale(Math.sign(flip || 1) * (0.35 + 0.65 * Math.abs(flip)), 1);
          } else {
            if (gs > 0.25) ctx.rotate(Math.sin(t * 6) * 0.5 * gs);
            ctx.scale(1, 0.6);
          }
          scenery.drawProp(ctx, l.art, 0, 0, v.s * l.k, dpr);
          ctx.restore();
        }
      }
    } else {
      // (motion turned off while it rained or blew: what was in the air is not kept hanging there, unseen)
      rain.current.stop(); splashes.current.length = 0; leaves.current.length = 0;
    }
    ctx.restore();
  }

  /**
   * The winter now (lib/town/season; the owner, 2026-12-18, "ช่วยทำ บรรยากาศ ฤดูหนาวให้ทั้งเกม"): how wintry, how hard it
   * snows and how plainly breath shows, where I am. None under a roof or a room's ceiling, nor under the ground; where it
   * really rains (the weather is Bangkok's own) the snow waits. A look only: nothing of the game is changed by it.
   */
  function winterNow(): { winter: number; snow: number; cold: number } {
    const here = placeRef.current;
    if (here === "cave" || underRoof(here) || (T2 && here === "town" && roofRef.current < 0.5)) return { winter: 0, snow: 0, cold: 0 };
    // (with `?townHour`, the season's clock is today at that hour, so that the hour looked at snows as it would)
    const clock = forcedHour.current === null ? Date.now() : (() => { const d = new Date(Date.now() + 7 * 3_600_000); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - 7 * 3_600_000 + forcedHour.current * 3_600_000; })();
    const winter = forcedWinter.current ?? winterAt(clock);
    if (winter <= 0) return { winter: 0, snow: 0, cold: 0 };
    const rainNow = effects.current?.rain ?? 0;
    const falls = forcedSnow.current !== null ? forcedSnow.current * winter : snowAt(clock, winter);
    return { winter, snow: falls * Math.max(0, 1 - rainNow * 4), cold: coldAt(clock, winter) };
  }

  /**
   * The snow, over the town after the hour's light is laid (so that a flake at night is as pale as the lamps and the
   * snow make it, not as dark as the ground under it), under the names and what is said. A faint white over everything
   * while it falls thick, the air full of it. It stands still for somebody who turned the town's motion off.
   */
  function drawSnow(ctx: CanvasRenderingContext2D, cw: number, ch: number, now: number, dt: number) {
    const w = winterNow();
    if (w.snow <= 0.01 || reducedRef.current) { snow.current.stop(); return; }
    const day = skyNow(), lift = CITY && placeRef.current === "town" ? 0.3 : 0;
    const tint = winterTint(day.tint, w.winter, w.snow).map((c) => c + (255 - c) * lift);
    // (in the hour's own colour, and thinner by night: a veil of the night's light, not a grey wash over the dark)
    if (w.snow > 0.25) {
      ctx.fillStyle = `rgba(${tint.map((c) => Math.round(c)).join(",")},${(0.12 * (w.snow - 0.25) * (1 - 0.6 * day.lamps)).toFixed(3)})`;
      ctx.fillRect(0, 0, cw, ch);
    }
    const rgb = tint.map((c) => Math.round(c + (255 - c) * 0.62)).join(",");
    // (laid from where the town's corner is on the screen: it falls in the town, and goes by with it as the camera follows)
    const corner = toScreen(cam.current, { x: 0, y: 0 }, cw, ch);
    snow.current.draw(ctx, cw, ch, cam.current.dpr, cam.current.s, Math.min(dt, 0.1), now / 1000, w.snow, effects.current?.wind ?? 0.3, rgb, corner.x, corner.y);
  }

  /** The hour's light, under what the weather makes of it: heavy rain is as dark as night, the lamps lit. */
  function skyNow() {
    return overcast(forcedHour.current !== null ? daylightAt(forcedHour.current * 60) : daylight(), effects.current.gloom);
  }

  /**
   * The shadows of clouds drifting over the town by day (lib/town/clouds; the owner, 2026-10-03: "เงาเมฆเคลื่อนตัว
   * ตอนเช้า"): soft and a little blue, multiplied over everything under them, moving the way the wind blows the
   * leaves and faster in more wind. More of them under a cloudy sky; none by lamplight, in mist, or in the dark
   * of heavy rain, where there is no sun to cast one. They stand still for somebody who turned the town's motion off.
   */
  function drawClouds(ctx: CanvasRenderingContext2D, cw: number, ch: number, sec: number, e: Effects) {
    if (!reducedRef.current) cloudDrift.current += (12 + 34 * e.wind) * sec;
    const strength = 0.5 * sunOf(skyNow()) * Math.max(0, 1 - e.haze * 4);
    if (strength < 0.02 || e.clouds < 0.02) return;
    const art = (cloudArt.current ??= Array.from({ length: CLOUD_SHAPES }, (_, i) => cloudPicture(i)));
    const v = cam.current;
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.imageSmoothingEnabled = true;
    for (const c of cloudsAt(cloudDrift.current, e.clouds)) {
      const p = toScreen(v, c, cw, ch), w = c.w * v.s, h = c.h * v.s;
      if (p.x + w / 2 < 0 || p.x - w / 2 > cw || p.y + h / 2 < 0 || p.y - h / 2 > ch) continue;
      ctx.globalAlpha = strength * c.k;
      ctx.drawImage(art[c.shape], p.x - w / 2, p.y - h / 2, w, h);
    }
    ctx.restore();
  }

  /** How much of each of the editor's farm's scarecrows is drawn now (lib/town/farm2's F2_SCARECROWS). */
  const scareSeen = useRef(new Map<number, number>());
  /** The tile under the mouse, hovering (a scarecrow over it is seen through). */
  const pointerTile = useRef<Vec | null>(null);
  /**
   * How much of a scarecrow of the editor's farm is drawn: faded to see through while I stand at the beds behind it, up
   * the screen from it (the owner, 2026-11-07: "เอากลับมาแต่ทำให้ถ้าบังแปลงผัก ยังสามารถ interact กับแปลงผักข้างหลังได้"),
   * eased in and out. A tap goes through it to the ground in any case: it is no place to tap.
   */
  function scarecrowSeen(i: number, at: Vec | null): number {
    const sc = F2_SCARECROWS.find((q) => q.thing === i);
    if (!sc) return 1;
    // (a point is under its picture: up the screen from its foot, within its width; the picture is some 11 tiles of x + y tall
    // and two of x - y either side)
    const under = (p: Vec | null) => { if (!p) return false; const dx = p.x - (sc.x + 0.5), dy = p.y - (sc.y + 0.5); return Math.abs(dx - dy) <= 2.2 && dx + dy < 0.3 && dx + dy > -11.5; };
    const want = under(at) || under(pointerTile.current) ? 0.3 : 1;
    const was = scareSeen.current.get(i) ?? 1, now = reducedRef.current ? want : was + (want - was) * 0.12;
    scareSeen.current.set(i, now);
    return now;
  }

  /**
   * The camp fire's flames (the owner, 2026-10-03: "ไฟตรงกลางลานอาหาร ช่วยทำให้มี อนิเมชัน"): three tongues of square pixels,
   * one inside the next, licking and leaning by the clock, and a few sparks going up. (x, y) is the fire's foot.
   */
  function drawFlames(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, now: number) {
    drawPixelFlames(ctx, x, y, k, reducedRef.current ? 0 : now);
  }

  /** A soft round light at a point of the screen, added to what is there. */
  function glowAt(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alpha: number, flat = 1) {
    if (alpha <= 0.004) return;
    // (a picture of the light, made once for its colour and laid at its size and strength: not a gradient made anew
    // for every light of every frame, two to every lamp in sight)
    const was = ctx.globalAlpha;
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = was * Math.min(1, alpha);
    ctx.drawImage(glowPicture(rgb), x - r, y - r * flat, 2 * r, 2 * r * flat);
    ctx.globalAlpha = was;
  }

  /** The light of the forest camp's fire, on whoever sits round it: faint by day, warm at night, wavering a little. */
  function drawCampLight(ctx: CanvasRenderingContext2D, lamps: number, now: number) {
    if (placeRef.current !== "forest") return;
    const fire = project({ x: CAMP.fire.x + 0.5, y: CAMP.fire.y + 0.62 });
    if (!onScreen(fire)) return;
    const s = cam.current.s, lit = (0.15 + 0.85 * lamps) * (reducedRef.current ? 0.92 : 0.9 + 0.06 * Math.sin(now / 760) + 0.04 * Math.sin(now / 430 + 1.3));
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    glowAt(ctx, fire.x, fire.y - 14 * s, 150 * s, "255,170,90", 0.5 * lit);
    glowAt(ctx, fire.x, fire.y + 6 * s, 330 * s, "255,150,70", 0.2 * lit, 0.5);
    ctx.restore();
  }

  /**
   * The light of the forest walker's lamp (a charm, lib/town/gifts), about my own doll in the forest's dark: on my
   * screen and nobody else's (the owner, 2026-10-06: "เอาแค่พอให้ตัวเองเล่นง่ายขชึ้น"). A wide low pool on the ground as
   * far as the lamp reaches, and a small warm core at the hand.
   */
  function drawLampLight(ctx: CanvasRenderingContext2D, lamps: number, now: number) {
    // (v325: moon sight reaches so many tiles farther at night, the lamp's or, on any map with none, a cool pale light of its own: lib/town/special-uses)
    const lamp = placeRef.current === "forest" ? lampRef.current : 0, moon = moonRef.current, reach = lamp + moon, me = lampAt.current;
    if (reach <= 0 || !me || lamps < 0.02) return;
    const at = project({ x: me.x + 0.5, y: me.y + 0.5 }), s = cam.current.s;
    const lit = lamps * (reducedRef.current ? 0.95 : 0.93 + 0.05 * Math.sin(now / 900) + 0.02 * Math.sin(now / 370 + 0.8));
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    // (a light's picture fades to nothing at its rim: drawn half as wide again as the lamp reaches, so that what is in reach is lit)
    glowAt(ctx, at.x, at.y - 4 * s, reach * (TILE_W / 2) * 1.5 * s, lamp > 0 ? "255,214,150" : "196,214,255", (lamp > 0 ? 0.5 : 0.42) * lit, 0.55);
    if (lamp > 0) glowAt(ctx, at.x, at.y - 30 * s, 64 * s, "255,196,120", 0.34 * lit);
    ctx.restore();
  }

  /**
   * The rings on the ground at the gates (lib/town/decor), each under its gateway: the picture, and a few motes of
   * its light going up from it by the clock.
   */
  /**
   * Frost on a winter's dawn (the owner's winter, 2026-12-18; lib/town/season): the grass glitters, here and there a
   * point of ice catching the light, twinkling and going out, from before dawn until the sun is well up (03:00 coming,
   * 05:00 to 07:30 all of it, gone by 09:30). Drawn on the ground, under whoever and whatever stands on it; the points
   * are the tiles' own (the same on every screen), only on grass and the farm's and the wood's ground.
   */
  const frostSpots = useRef<{ key: string; spots: Array<[number, number, number]> }>({ key: "", spots: [] });
  function drawFrost(ctx: CanvasRenderingContext2D, now: number) {
    const w = winterNow();
    if (w.winter <= 0 || reducedRef.current) return;
    const m = forcedHour.current !== null ? forcedHour.current * 60 : ((Date.now() + 7 * 3_600_000) % 86_400_000) / 60_000;
    const frost = w.winter * (m < 180 || m >= 570 ? 0 : m < 300 ? (m - 180) / 120 : m < 450 ? 1 : 1 - (m - 450) / 120);
    if (frost < 0.03) return;
    const v = cam.current, { cw, ch } = v;
    // the tiles in view (and a little beyond, for what stands on them from below the screen)
    const corners = [[0, 0], [cw, 0], [0, ch + 80], [cw, ch + 80]].map(([sx, sy]) => { const iso = toIsoPoint(v, sx, sy, cw, ch); return tileUnder(iso.x, iso.y); });
    const x0 = Math.floor(Math.min(...corners.map((c) => c.x))), x1 = Math.ceil(Math.max(...corners.map((c) => c.x)));
    const y0 = Math.floor(Math.min(...corners.map((c) => c.y))), y1 = Math.ceil(Math.max(...corners.map((c) => c.y)));
    const key = `${placeRef.current}|${x0},${y0},${x1},${y1}`;
    if (frostSpots.current.key !== key) {
      const spots: Array<[number, number, number]> = [];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const g = groundAt(x, y);
        if (g !== "grass" && g !== "field" && g !== "wood") continue;
        for (let k = 0; k < 2; k++) {
          let h = Math.imul(x * 73856093 ^ y * 19349663 ^ (k + 1) * 83492791, 0x9e3779b1);
          h = (Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0) / 4294967296;
          if (h < 0.5) spots.push([x + ((h * 977) % 1), y + ((h * 7919) % 1), h]);
        }
      }
      frostSpots.current = { key, spots };
    }
    const s = v.s, u = Math.max(1, Math.round(s)), t = now / 1000;
    ctx.save();
    for (const [x, y, h] of frostSpots.current.spots) {
      // each twinkles on its own beat: bright for a moment now and then, a faint point otherwise
      const tw = Math.sin(t * (1.1 + h * 2.3) + h * 61);
      // (most of the time a point is not seen at all: only as it catches the light)
      if (tw < 0.35) continue;
      const c = project({ x, y });
      if (c.x < -8 || c.y < -8 || c.x > cw + 8 || c.y > ch + 8) continue;
      const px = Math.round(c.x), py = Math.round(c.y);
      if (tw > 0.82) {
        ctx.globalAlpha = frost * Math.min(1, (tw - 0.82) / 0.12);
        ctx.fillStyle = "rgb(250,253,255)";
        ctx.fillRect(px - u, py, 3 * u, u);
        ctx.fillRect(px, py - u, u, 3 * u);
      } else {
        ctx.globalAlpha = frost * 0.5 * Math.min(1, (tw - 0.35) / 0.2);
        ctx.fillStyle = "rgb(226,238,250)";
        ctx.fillRect(px, py, u, u);
      }
    }
    ctx.restore();
  }

  function drawRings(ctx: CanvasRenderingContext2D, scenery: SceneryKit, dpr: number, now: number) {
    const s = cam.current.s, dot = Math.max(1, Math.round(2 * s));
    for (const g of GATES) {
      const ring = gateLook(g).ring;
      // (the clothes shop's ring is its own picture, its door the townhouse's: lib/town/shop-room-art)
      if (g.from !== placeRef.current || !scenery.has(ring) || (T2 && g.from === "town") || g.from === "shop" || g.from === "casino") continue;
      const c = project(ringAt(g));
      if (!onScreen(c)) continue;
      // (the editor's farm's rings are its own pictures, drawn with its floor: only their motes here)
      if (!(F2 && g.from === "farm")) scenery.drawProp(ctx, ring, c.x, c.y, s, dpr);
      if (reducedRef.current) continue;
      for (let i = 0; i < 6; i++) {
        const life = (now / 2800 + i * 0.173) % 1, turn = i * 2.4 + 0.7, out = 8 + ((i * 37) % 19);
        ctx.fillStyle = `rgba(200,238,255,${(Math.sin(life * Math.PI) * 0.85).toFixed(3)})`;
        ctx.fillRect(Math.round(c.x + Math.cos(turn) * out * s), Math.round(c.y + (Math.sin(turn) * out * 0.5 - life * 34) * s), dot, dot);
      }
    }
  }

  /**
   * The light of what is only looked at (lib/town/decor), added after the sky has had its say: a ring's own, soft
   * by day and bright at night, breathing slowly; and a carved pumpkin's face, once the lamps are lit.
   */
  function drawDecorLights(ctx: CanvasRenderingContext2D, lamps: number, now: number) {
    const scenery = sceneryRef.current;
    if (!scenery) return;
    const s = cam.current.s, still = reducedRef.current;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const breath = still ? 0.9 : 0.8 + 0.2 * Math.sin(now / 1500);
    for (const g of GATES) {
      if (g.from !== placeRef.current || !scenery.has(gateLook(g).ring) || (T2 && g.from === "town") || g.from === "shop" || g.from === "casino") continue;
      const c = project(ringAt(g));
      if (!onScreen(c)) continue;
      const lit = (0.14 + 0.5 * lamps) * breath;
      glowAt(ctx, c.x, c.y - 2 * s, 50 * s, "120,205,255", lit, 0.55);
      glowAt(ctx, c.x, c.y - 10 * s, 84 * s, "110,180,255", lit * 0.4, 0.7);
    }
    // ── the city ── (its windows lit, a soft warm light about the largest, and those low on a building throwing their
    // light on the ground before it: the owner, 2026-11-24, "ดูมีไฟ สวยๆ cozyๆ ออกมาจากตึก")
    if (CITY && lamps > 0.02 && placeRef.current === "town" && town2Ref.current instanceof CityArt) {
      const city = town2Ref.current, cam0 = cam.current, warm = still ? 0.95 : 0.9 + 0.1 * Math.sin(now / 2300);
      ctx.save();
      city.shine(ctx, warm);
      ctx.globalCompositeOperation = "lighter";
      for (const [x, y, n, low, fire] of city.glowsSeen()) {
        const c = toScreen(cam0, { x, y }, cam0.cw, cam0.ch);
        if (c.x < -120 || c.y < -120 || c.x > cam0.cw + 120 || c.y > cam0.ch + 160) continue;
        glowAt(ctx, c.x, c.y, (9 + 5 * n) * s, "255,196,120", 0.3 * lamps * warm);
        if (low) glowAt(ctx, c.x, c.y + (16 + 6 * n) * s, (36 + 14 * n) * s, "255,168,88", 0.2 * lamps * warm, 0.42);
        // a fire's sparks, rising on its heat and going out (the Christmas market's barrels; the owner's winter, 2026-12-18)
        if (fire && !still) {
          const u = Math.max(1, Math.round(s)), wind = (effects.current?.wind ?? 0.3) * 12;
          for (let i = 0; i < 8; i++) {
            const life = 1.1 + (i % 3) * 0.4, age = ((now / 1000 + i * 0.59 + x * 0.013) % life) / life;
            const sx = c.x + (Math.sin(i * 12.9898 + x) * 6 + Math.sin(age * 7 + i * 2.1) * 3 + wind * age) * s, sy = c.y - (2 + 48 * age) * s;
            ctx.fillStyle = `rgba(255,${Math.round(214 - 100 * age)},${Math.round(130 - 90 * age)},${((1 - age) ** 1.3 * 0.95 * Math.min(1, lamps * 1.6)).toFixed(3)})`;
            ctx.fillRect(Math.round(sx), Math.round(sy), u, u);
          }
        }
      }
      ctx.restore();
    }
    // (the editor's town's lanterns and fires drawn in its pictures, warm at night, breathing slowly like the old hall's)
    if (T2 && lamps > 0.02 && town2Ref.current) {
      const cam0 = cam.current, warm = still ? 0.9 : 0.85 + 0.15 * Math.sin(now / 2100);
      const inside = placeRef.current === "town" && roofRef.current < 0.5;
      for (const [x, y, n] of town2Ref.current.lightsSeen(inside ? T2_HALL.thing : -1)) {
        const c = toScreen(cam0, { x, y }, cam0.cw, cam0.ch);
        glowAt(ctx, c.x, c.y, (10 + 6 * n) * s, "255,200,130", 0.7 * lamps * warm);
        glowAt(ctx, c.x, c.y + 8 * s, (40 + 18 * n) * s, "255,150,70", 0.28 * lamps * warm, 0.7);
      }
    }
    // Inside the kitchen hall by night the room is lit by its own fires: a wide warm light over its floor (the 3D town's
    // rooms are warm; the owner, 2026-11-18, of the roof's lanterns left glowing in mid-air over a dark floor: "แสงในครัว แปลกๆ").
    if (T2 && placeRef.current === "town" && roofRef.current < 0.5 && lamps > 0.02) {
      const F = T2_HALL.floor, c = project({ x: (F.x0 + F.x1 + 1) / 2, y: (F.y0 + F.y1 + 1) / 2 }), r = ((F.x1 - F.x0 + F.y1 - F.y0) / 2 + 3) * 32 * s;
      const fire = still ? 0.92 : 0.88 + 0.08 * Math.sin(now / 1700) + 0.04 * Math.sin(now / 430);
      glowAt(ctx, c.x, c.y - 24 * s, r * 0.95, "255,176,104", 0.3 * lamps * fire * (1 - roofRef.current * 2), 0.6);
      glowAt(ctx, c.x, c.y - 30 * s, r * 0.55, "255,196,130", 0.2 * lamps * fire * (1 - roofRef.current * 2), 0.6);
    }
    // (the editor's town's rings are its own pictures: their glow where each lies)
    if (T2 && placeRef.current === "town") for (const r of T2_RINGS) {
      const c0 = project(r.at), c = { x: c0.x, y: c0.y - r.lift * s };
      if (!onScreen(c)) continue;
      const lit = (0.14 + 0.5 * lamps) * breath;
      glowAt(ctx, c.x, c.y - 2 * s, 50 * s, "120,205,255", lit, 0.55);
      glowAt(ctx, c.x, c.y - 10 * s, 84 * s, "110,180,255", lit * 0.4, 0.7);
    }
    if (lamps > 0.02 && (forcedCarving.current ?? carving(Date.now()))) for (const d of DECOR) {
      if (!d.carved || !scenery.has(d.art) || (T2 && placeOf(d.x, d.y) === "town")) continue;
      const c = project(d);
      if (!onScreen(c)) continue;
      const k = s * (PROP_K[d.art] ?? 1), [fx, fy] = FACES[d.art as keyof typeof FACES];
      const flicker = still ? 0.9 : 0.86 + 0.09 * Math.sin(now / 310 + d.x * 7) + 0.05 * Math.sin(now / 130 + d.y * 5);
      const x = c.x + (d.mirror ? -fx : fx) * k, y = c.y - fy * k;
      glowAt(ctx, x, y, 13 * s, "255,214,120", 0.6 * lamps * flicker);
      glowAt(ctx, x, y + 6 * s, 46 * s, "255,150,60", 0.3 * lamps * flicker, 0.7);
    }
    ctx.restore();
  }

  /**
   * The cooking yard's own lights, added after the sky has had its say. Inside: the camp fire, which lights the whole
   * yard, and the stoves' mouths. Outside: the house's two lanterns, the fire's light in its windows (their bars left
   * dark) and its doorway, and what of it falls on the ground before them. Faint by day, warm at night; and slow
   * (the owner, 2026-10-03: "ช่วยทำให้แสงไฟที่มองจากข้างนอกอาคาร ทำอาหารดุดีกว่านี้ และ ช้ากว่านี้หน่อยครับ ตอนนี้เร็วไปไม่มีความ cozy เลย"):
   * the light from outside only breathes, over several seconds; by the fire itself it wavers a little more.
   */
  function drawYardLights(ctx: CanvasRenderingContext2D, lamps: number, now: number) {
    if (KITCHEN.stage !== 2 || T2) return;
    const feet = project(KITCHEN.foot);
    if (!onScreen(feet)) return;
    const s = cam.current.s, roof = roofSeen.current, L = KITCHEN.lights, still = reducedRef.current;
    const breath = still ? 0.95 : 0.93 + 0.05 * Math.sin(now / 2300) + 0.02 * Math.sin(now / 1270 + 1.3);
    const waver = still ? 0.92 : 0.9 + 0.06 * Math.sin(now / 760) + 0.04 * Math.sin(now / 430 + 1.3);
    const lit = 0.12 + 0.88 * lamps, at = ([x, y]: readonly [number, number]) => ({ x: feet.x + x * s, y: feet.y + y * s });
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    if (roof < 1) {
      const inside = (1 - roof) * lit * waver, fire = at(L.fire);
      glowAt(ctx, fire.x, fire.y - 14 * s, 150 * s, "255,170,90", 0.5 * inside);
      glowAt(ctx, fire.x, fire.y + 6 * s, 330 * s, "255,150,70", 0.2 * inside, 0.5);
      for (const m of L.mouths) { const p = at(m); glowAt(ctx, p.x, p.y, 46 * s, "255,150,70", 0.42 * inside); }
    }
    if (roof > 0 && lamps > 0.02) {
      const glow = roof * lamps * breath, ground = feet.y + 18 * s;
      /** A pane of lit glass: amber at the top, golden lower down. */
      const pane = (left: number, top: number, w: number, h: number, a: number) => {
        const g = ctx.createLinearGradient(0, top, 0, top + h);
        g.addColorStop(0, `rgba(255,146,60,${0.4 * a})`);
        g.addColorStop(1, `rgba(255,206,124,${0.6 * a})`);
        ctx.fillStyle = g;
        ctx.fillRect(left, top, w, h);
      };
      // the lanterns: a bright heart, a wide soft halo, and their light on the ground below
      for (const l of L.lanterns) {
        const p = at(l);
        glowAt(ctx, p.x, p.y, 20 * s, "255,232,180", 0.5 * roof * lamps);
        glowAt(ctx, p.x, p.y, 78 * s, "255,200,130", 0.3 * glow);
        glowAt(ctx, p.x, ground, 110 * s, "255,190,120", 0.13 * glow, 0.4);
      }
      // the windows: four panes each, the bars between them left dark; a halo round them, and their light on the grass
      for (const [x0, y0, x1, y1] of L.windows) {
        const left = feet.x + x0 * s, top = feet.y + y0 * s, w = (x1 - x0) * s, h = (y1 - y0) * s, bar = 3 * s;
        for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) pane(left + i * (w + bar) / 2, top + j * (h + bar) / 2, (w - bar) / 2, (h - bar) / 2, glow);
        glowAt(ctx, left + w / 2, top + h / 2, 104 * s, "255,170,90", 0.15 * glow);
        glowAt(ctx, left + w / 2, ground, 130 * s, "255,176,100", 0.1 * glow, 0.36);
      }
      // the doorway: the light inside, and a long pool of it out over the grass
      {
        const [x0, y0, x1, y1] = L.door, left = feet.x + x0 * s, top = feet.y + y0 * s, w = (x1 - x0) * s, h = (y1 - y0) * s;
        // (the sign post stands before its right side: lit only above the sign's board)
        const post = KITCHEN.posts[2], cut = Math.max(0, Math.min(w, (post[0] - x0) * s)), above = Math.max(0, Math.min(h, (post[1] - y0) * s));
        pane(left, top, cut, h, glow * 0.85);
        pane(left + cut, top, w - cut, above, glow * 0.85);
        glowAt(ctx, left + w / 2, top + h / 2, 96 * s, "255,176,96", 0.16 * glow);
        glowAt(ctx, left + w / 2, feet.y + 30 * s, 190 * s, "255,184,108", 0.2 * glow, 0.4);
      }
    }
    ctx.restore();
  }

  function drawDaylight(ctx: CanvasRenderingContext2D, cw: number, ch: number, now: number) {
    // (the lights of the gems in the tools held this frame: taken up here, whatever the place)
    const held = toolLights.current, auraLit = auraDark.current, platesLit = auraPlates.current, festLit = festAfter.current;
    festAfter.current = [];
    toolLights.current = [];
    auraDark.current = [];
    auraPlates.current = [];
    // ── to come ── (nor any sky: the cave's dark is its own, laid by the preview's module)
    if (placeRef.current === "cave") return;
    // (nor in the clothes shop, under its roof: its own warm light, whatever the hour, and its ring's glow)
    if (underRoof(placeRef.current)) {
      const v = cam.current;
      const screen = (ix: number, iy: number) => toScreen(v, { x: ix, y: iy }, cw, ch);
      if (placeRef.current === "casino") casinoArtRef.current?.light(ctx, screen, v.s, cw, ch, now, reducedRef.current);
      else shopArtRef.current?.light(ctx, screen, v.s, cw, ch, now, reducedRef.current);
      return;
    }
    const day = skyNow();
    // (the city's night less dark: lit windows, lamps and the glow of a town about one; the owner, 2026-11-24, "ให้ดูไม่มืดเกินไป")
    const lift = CITY && placeRef.current === "town" ? 0.3 : 0;
    // (in winter the hour's colour is a winter's: cooler, and greyer while it snows: lib/town/season)
    const cold = winterNow();
    const [r, g, b] = winterTint(day.tint, cold.winter, cold.snow).map((c) => Math.round(c + (255 - c) * lift));
    // ── the lamp relay ── (where a lit lamp is in sight the hour's dark is laid by the lamps' own hand, lifted in each
    // lamp's ring: TownLamps' `dark`. With none in sight it says no, and the dark is laid here as it always was)
    if ((r < 255 || g < 255 || b < 255) && !lampsHooks.current?.dark(ctx, cw, ch, [r, g, b] as typeof day.tint)) {
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(0, 0, cw, ch);
      ctx.restore();
    }
    drawYardLights(ctx, day.lamps, now);
    for (const w of auraLit) auraOverDark(ctx, w);
    for (const plate of platesLit) drawLimitedTitle(ctx, plate);
    drawCampLight(ctx, day.lamps, now);
    drawLampLight(ctx, day.lamps, now);
    drawDecorLights(ctx, day.lamps, now);
    // (Loy Krathong's float nights: the candles' reflections on the water and the fireflies over it, their light added)
    if (festLit.length && day.lamps >= 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const f of festLit) f(ctx);
      ctx.restore();
    }
    // a gem in a tool shines in the dark, in its own colour: a small light about the tool's head
    if (held.length && day.lamps >= 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const l of held) glowAt(ctx, l.x, l.y, l.reach * cam.current.s, l.rgb, 0.32 * l.strong * day.lamps, l.flat);
      ctx.restore();
    }
    if (day.lamps < 0.02) return;
    const s = cam.current.s;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const p of PROPS) {
      if (p.kind !== "lamp") continue;
      // (the editor's town's lanterns: at their own middle, their flame as high as each one's is)
      const t2 = T2 ? T2_LAMP_LIGHT.get(p) : undefined;
      const base = project(t2 ? t2.at : { x: p.x + 0.5, y: p.y + 0.62 });
      if (!onScreen(base)) continue;
      glowAt(ctx, base.x, base.y - (t2 ? t2.up : 78) * s, (t2 ? 34 : 44) * s, "255,196,120", 0.55 * day.lamps);
      // a pool of light on the ground
      glowAt(ctx, base.x, base.y, 70 * s, "255,180,100", 0.22 * day.lamps, 0.5);
    }
    ctx.restore();
  }

  /** Whether a point is near enough the screen to be worth drawing (props are culled; there are hundreds). */
  function onScreen(p: Vec): boolean {
    const { cw, ch, s } = cam.current;
    return p.x > -160 * s && p.x < cw + 160 * s && p.y > -60 * s && p.y < ch + 200 * s;
  }

  /** Whether a point is near enough the screen for its thing's shadow to fall into it (a tree's lies some tiles long). */
  function shadeNear(p: Vec): boolean {
    const { cw, ch, s } = cam.current;
    return p.x > -420 * s && p.x < cw + 420 * s && p.y > -260 * s && p.y < ch + 420 * s;
  }

  function project(t: Vec): Vec {
    const v = cam.current;
    return toScreen(v, isoUp(t.x, t.y), v.cw, v.ch);
  }

  function draw(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, now: number, dt: number) {
    const v = cam.current;
    const { cw, ch } = v;
    if (!cw || !ch) return;
    const dpr = canvas.width / cw;
    const stay = sessionRef.current && !sessionRef.current.closed ? sessionRef.current : null;
    const mine = stay?.self ?? null;
    lampAt.current = mine ? { x: mine.pos.x, y: mine.pos.y } : null;

    // The camera: where it starts, and following me (to the spot a panel leaves).
    if (!v.ready) {
      v.s = startScale(cw, ch);
      const iso = mine ? isoUp(mine.pos.x, mine.pos.y) : { x: 0, y: (ROWS + COLS) * TILE_H / 4 };
      v.cx = iso.x; v.cy = iso.y;
      v.ready = true;
      setCam(camNow());
    }
    // Which map I am on decides how far the camera may go. Through a gate it is put on me at once
    // (not swept across the nothing between the maps), and the screen comes up out of the dark.
    const place = (mine && placeOf(mine.pos.x, mine.pos.y)) || placeRef.current;
    if (place !== placeRef.current) {
      const was = placeRef.current;
      placeRef.current = place;
      // (the editor's farm is beside the forest: the one's ground is not shown from the other, lib/town/world)
      if (showGroundOf(place)) sceneryRef.current?.forgetGround();
      // (the clothes shop is small, and its camera may not go as far out as the outdoors': the outdoors' zoom is put
      // back on coming out, and its windows are shut)
      queueMicrotask(() => { setInCasino(place === "casino"); setInTownPlace(place === "town"); });
      if (underRoof(place) && !underRoof(was)) zoomOutdoors.current = v.s;
      else if (!underRoof(place) && underRoof(was)) {
        if (zoomOutdoors.current) v.s = zoomOutdoors.current;
        zoomOutdoors.current = null;
        queueMicrotask(() => setShopPanel(null));
      }
      if (mine) { const iso = isoUp(mine.pos.x, mine.pos.y); v.cx = iso.x; v.cy = iso.y - dollH(mine) * 0.45; }
      v.follow = true;
      setCam(camNow());
      warpedAt.current = now;
    }
    // The forest's picture: asked for by whoever is in the forest, or on the north path on the way to it.
    if (!forestHere.current && mine && now - forestAsked.current > FOREST_AGAIN_MS && (place === "forest" || (place === "town" && mine.pos.y < 14))) {
      forestAsked.current = now;
      loadForest().then(() => { forestHere.current = true; }).catch(() => { /* its trees are the town's until it comes */ });
    }
    // ── to come ── (another floor of the cave is another map to the camera: it is put on me at once, and the floor comes up out of the dark)
    if (moreArt.current?.moved(mine ? mine.pos : null) && mine) {
      const iso = isoUp(mine.pos.x, mine.pos.y);
      v.cx = iso.x; v.cy = iso.y - dollH(mine) * 0.45;
      v.follow = true;
      setCam(camNow());
      warpedAt.current = now;
    }
    if (v.follow && mine) {
      const iso = isoUp(mine.pos.x, mine.pos.y);
      const f = focus.current ?? { x: cw / 2, y: ch / 2 };
      let tx = iso.x - (f.x - cw / 2) / v.s;
      const ty = iso.y - dollH(mine) * 0.45 - (f.y - ch / 2) / v.s;
      // ── the Popoto Casino ── (on a wide screen the room nearly fits across: held at its middle, so that all five
      // machines are in sight; with the slot sheet open at the right, I am kept left of it, as the casino's own map did)
      if (placeRef.current === "casino" && cw >= 640) {
        if (casinoSheetRef.current) tx = iso.x + 180 / v.s;
        else if ((CASINO_ROOM.w + CASINO_ROOM.h) * (TILE_W / 2) * v.s <= cw + 160) tx = toIso(CASINO_ROOM.x + CASINO_ROOM.w / 2, CASINO_ROOM.y + CASINO_ROOM.h / 2).x;
      }
      const ease = Math.min(1, dt * 7);
      setCam({ s: v.s, cx: v.cx + (tx - v.cx) * ease, cy: v.cy + (ty - v.cy) * ease });
    }

    // The cooking yard's roof: off for whoever stands in the yard, on for everybody else; a quarter of a second either way.
    const indoors = !!mine && onYard(Math.floor(mine.pos.x), Math.floor(mine.pos.y));
    roofRef.current = reducedRef.current ? (indoors ? 0 : 1) : Math.max(0, Math.min(1, roofRef.current + (indoors ? -1 : 1) * dt * 4));

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sky = ctx.createLinearGradient(0, 0, 0, ch);
    sky.addColorStop(0, "#0d1520");
    sky.addColorStop(1, "#0a0f15");
    ctx.fillStyle = sky;
    // (not on the bridge's picture of what lies on the ground: the 3D town's own ground is under it)
    if (!world3d.current) ctx.fillRect(0, 0, cw, ch);

    benchBoxes.current = [];
    feastBoxes.current = [];
    storeBox.current = null;
    keeperBoxes.current = [];
    gateBoxes.current = [];
    // Whether a line can be dropped from where I stand, who is eating beside me, and whether it rains: told to the
    // page only when they change.
    if (gameRef.current && mine) {
      const tx = Math.floor(mine.pos.x), ty = Math.floor(mine.pos.y);
      // (aboard a lotus boat, my own cast is only the boat's at its anchor, never the bank's from its dock: the database
      // refuses those. Only mine: others' lines on that dock are drawn as ever, Codex's check 2026-11-04)
      const can = mine.path.length || (mine.info.sit ?? -1) !== -1 ? null : boatHolds(tx, ty) ? boatFishing(tx, ty) : fishFrom(tx, ty), was = fishAtRef.current;
      if (can ? !was || was.tile[0] !== tx || was.tile[1] !== ty : !!was) {
        fishAtRef.current = can ? { ...can, tile: [tx, ty] } : null;
        setFishAt(fishAtRef.current);
      }
      // Whoever eats in the cooking yard eats with everybody else who is eating in it, at whichever table and however
      // far along it (the owner, 2026-10-08: "ถ้ากินในห้องอาหาร จะนับทุกคนในห้องอาหารว่าเป็นคนที่กินอาหารร่วมกันด้วย",
      // and of who counts: "เฉพาะคนที่กำลังกิน"); anywhere else, with whoever sits eating within a few tiles, as before.
      // (What the table says a meal would have of company is who is eating now. Whoever is on their way out is nobody's
      // company.) And once my helping is begun, whoever was eating beside me goes on counting until it ends, for as
      // long as they stay seated there (the owner, the same day, of a member's "อยากให้ stack ยังอยู่ ถ้าคนที่กินเสร็จก่อน
      // กินหมดแล้ว": lib/town/company).
      const dining = inDiningYard(mine.info.sit, mine.pos.x, mine.pos.y), eating = !!mine.info.eat;
      let folk = 0;
      const by: Beside[] | null = eating ? [] : null;
      for (const a of sessionRef.current?.avatars.values() ?? []) {
        if ((a.info.sit ?? -1) === -1 || a.byeAt !== undefined) continue;
        const near = (dining && inDiningYard(a.info.sit, a.pos.x, a.pos.y)) || Math.hypot(a.pos.x - mine.pos.x, a.pos.y - mine.pos.y) <= EAT_NEAR;
        if (a.info.eat && near) folk++;
        by?.push({ id: a.info.id, eating: !!a.info.eat, seated: true, near, sat: a.sat ?? 0 });
      }
      let beside = 0;
      if (by) {
        if (helping.current !== ateFor.current) { ateFor.current = helping.current; if (ateWith.current.size) ateWith.current = new Map(); }
        const met = companyOf(by, ateWith.current, true);
        ateWith.current = met.ate;
        beside = met.n;
      } else if (ateWith.current.size) ateWith.current = new Map();
      if (beside !== companyRef.current) { companyRef.current = beside; setCompany(beside); }
      if (folk !== yardFolkRef.current) { yardFolkRef.current = folk; setYardFolk(folk); }
      // (whether it rains is the database's to say: what it keeps of the weather, not what is drawn here)
      const wet = SKIES.raining();
      if (wet !== rainRef.current) { rainRef.current = wet; setRaining(wet); }
      const onPlot = !mine.path.length && plotAt(tx, ty) ? `${tx},${ty}` : "";
      if (onPlot !== plotRef.current) { plotRef.current = onPlot; setPlotHere(onPlot ? [tx, ty] : null); }
      const byWell = !mine.path.length && atWell(tx, ty);
      if (byWell !== wellRef.current) { wellRef.current = byWell; setWellHere(byWell); }
      const stopped = !mine.path.length;
      if (stopped !== stoppedRef.current) { stoppedRef.current = stopped; if (stopped) setStops((n) => n + 1); }
      const byBox = !mine.path.length && (mine.info.sit ?? -1) === -1 && (byStorebox(tx, ty, BOX.reach) || /* mining: the foot yard's chest; the farm's two */ byMoreChest(tx, ty));
      if (byBox !== boxHereRef.current) { boxHereRef.current = byBox; setBoxHere(byBox); }
      // (the farm with its pasture, at negative y: lib/town/pasture)
      const farming = tx >= FARM_ALL.x - 2 && ty >= FARM_ALL.y - 2 && tx < FARM_ALL.x + FARM_ALL.w + 2 && ty < FARM_ALL.y + FARM_ALL.h + 2;
      if (farming !== onFarmRef.current) { onFarmRef.current = farming; setOnFarm(farming); }
      const foraging = placeOf(tx, ty) === "forest";
      if (foraging !== onForestRef.current) { onForestRef.current = foraging; setOnForest(foraging); }
      // ── felling ──
      const climbing = placeOf(tx, ty) === "mountain";
      if (climbing !== onMountainRef.current) { onMountainRef.current = climbing; setOnMountain(climbing); }
      const inYard = !mine.path.length && onYard(tx, ty) ? `${tx},${ty}` : "";
      if (inYard !== yardRef.current) { yardRef.current = inYard; setYardTile(inYard ? [tx, ty] : null); }
      // where I stand still (not sitting), for the kitchen; and what the others at the yard's places hold
      const spot = !mine.path.length && (mine.info.sit ?? -1) === -1 ? `${tx},${ty}` : "";
      // (beside the forest camp's fire is a place to cook at too: with a skewer or a pot in the hand, or by hand)
      const camp = atFire(tx, ty);
      if (spot !== standRef.current) { standRef.current = spot; setStanding(spot ? { tile: [tx, ty], place: yardPlace(tx, ty) ?? (camp ? "camp" : null) } : null); }
      let hands = "", who = "";
      // (whoever cooks with me is at the same fire as I am: the yard's places, or the camp's)
      for (const a of sessionRef.current?.avatars.values() ?? []) {
        const ax = Math.floor(a.pos.x), ay = Math.floor(a.pos.y);
        const at = a.path.length ? null : camp ? (atFire(ax, ay) ? "camp" : null) : yardPlace(ax, ay);
        if (at && at !== "wash") { hands += `${a.info.hold ?? ""},`; who += `${a.info.id},`; }
      }
      if (hands + who !== crewRef.current) {
        crewRef.current = hands + who;
        setCrew(hands ? hands.slice(0, -1).split(",") : []);
        setCooks(who ? who.slice(0, -1).split(",") : []);
      }
      // Other people's fishing is heard: a line dropped, a fish hooked, one landed or lost; softer than my own, and
      // fainter the further off they are.
      const sfx = sfxRef.current, seen = fishWas.current;
      for (const a of sessionRef.current?.avatars.values() ?? []) {
        const n = a.info.fish ?? 0, was = seen.get(a.info.id) ?? 0;
        if (n === was) continue;
        seen.set(a.info.id, n);
        const loud = heard(Math.hypot(a.pos.x - mine.pos.x, a.pos.y - mine.pos.y));
        if (!sfx || loud <= 0) continue;
        if (n === 2 && was < 2) sfx.play("cast", "common", loud);
        else if (n === 3) { sfx.play("strike", "common", loud); sfx.play("surge", "common", loud * 0.8); }
        else if (n === 4) sfx.play("landed", "common", loud);
        else if (was === 3) sfx.play("slipped", "common", loud);
      }
    }
    // The ground: the pixel-art picture of it, or plain tiles until it has come.
    const scenery = sceneryRef.current;
    // (on the editor's maps, where the 3D town has raised the ground: its own ground and water, with their heights)
    let raisedNow = false, raisedWild: Shade | null = null;
    const swayNow = { sec: reducedRef.current ? 0 : performance.now() / 1000, me: stay?.self && !reducedRef.current ? { x: stay.self.pos.x, y: stay.self.pos.y } : null };
    {
      // (the 3D town is the editor's town of 2026-10-22's: not the city's, whose ground stands at its own heights below)
      const here = placeRef.current, gp: HdPlace | null = here === "town" && T2 && !CITY ? "town" : here === "farm" && F2 ? "farm" : null;
      let town: HdTown | null = null;
      try { town = gp && hdMake.current && hdRaised.current && scenery ? (hdTowns.current[gp] ??= hdMake.current(gp)) : null; } catch (e) { hdMake.current = null; console.warn("[Cash Town] 3D shadows stopped", e); }
      raisedNow = !!town && town.ready();
      HILL = raisedNow ? town!.heightAt : null;
      // (the city's own ground: the park and the canals four steps down, the roads a kerb below the pavements; whatever
      // stands at a tile there stands at the ground's height, and a tap finds the tile under it, lib/town/city's t2Lift)
      if (CITY && here === "town") HILL = cityHill;
      // (the forest: its own ground, raised)
      if (here === "forest" && scenery && wildMake.current && hdRaised.current) { try { raisedWild = wildOf("forest"); HILL = raisedWild.heightAt; } catch (e) { wildMake.current = null; console.warn("[Cash Town] 3D shadows stopped", e); } }
      // (the world drawn whole by the 3D town: nothing of its ground here; this frame's dolls throw this frame's shadows)
      if (world3d.current && !raisedNow) { capRef.current?.end(); world3d.current = false; }
      if (world3d.current) {
        const clock = new Date(Date.now() + 7 * 3600_000), sheet = dollSheet.current;
        // (the dolls' sheet as fine as the screen: stood in the scene from it, a walker is as sharp as the live town drew
        // them; the owner, 2026-11-18: "ภาพตัวละครไม่ชัดเลย")
        const fine = Math.min(3, Math.max(1, Math.ceil(v.s * dpr * 2) / 2));
        // (and no taller than the walkers in sight need: it is sent to the graphics card every frame)
        const rows = Math.min(DOLL_CELLS.rows, Math.max(1, Math.ceil((dollsDrawn.current.length + 4) / DOLL_CELLS.cols)));
        if (sheet && (fine !== dollQ.current || rows !== dollRows.current)) { sheet.width = DOLL_CELLS.cols * DOLL_CELLS.w * fine; sheet.height = rows * DOLL_CELLS.h * fine; }
        else if (sheet) sheet.getContext("2d")!.clearRect(0, 0, sheet.width, sheet.height);
        dollQ.current = fine; dollRows.current = rows;
        dollsDrawn.current = [];
        castAt.current = now;
        rimNow.current = finishRef.current ? rimAt(hdMinute.current ?? clock.getUTCHours() * 60 + clock.getUTCMinutes()) : null;
        inShade.current.clear();
      } else if (raisedNow) {
        try {
          // The ground and the water with the shadows on them, in one picture (it was two drawings of the screen: the
          // ground, then the shadows laid over it). Whoever walked in the last frame throws a shadow from their own doll.
          const clock = new Date(Date.now() + 7 * 3600_000), sheet = dollSheet.current, Q = dollQ.current;
          const stands: Stand[] = dollsDrawn.current.filter((d) => d.cast).map((d) => ({ img: sheet!, sx: (d.cell % DOLL_CELLS.cols) * DOLL_CELLS.w * Q, sy: Math.floor(d.cell / DOLL_CELLS.cols) * DOLL_CELLS.h * Q, w: DOLL_CELLS.w * Q, h: DOLL_CELLS.h * Q, ax: (DOLL_CELLS.w / 2) * Q, ay: DOLL_CELLS.foot * Q, k: 1 / Q, x: d.a.pos.x, y: d.a.pos.y }));
          const view = { cx: v.cx, cy: v.cy, s: v.s, cw, ch, dpr, min: hdMinute.current ?? clock.getUTCHours() * 60 + clock.getUTCMinutes(), stands, sec: swayNow.sec, me: swayNow.me };
          // (whether each walker stands in a shadow: asked of the shadows' own picture every eighth frame, the answer eased towards)
          if (++shadeTick.current % 8 === 0 && dollsDrawn.current.length) {
            const asked = { ...view, probes: dollsDrawn.current.map((d): [number, number] => [d.a.pos.x, d.a.pos.y]), shades: undefined as number[] | undefined };
            town!.renderAt(asked);
            if (asked.shades) {
              const seen = new Set<string>();
              dollsDrawn.current.forEach((d, i) => { const id = d.a.info.id, was = inShade.current.get(id) ?? 1; seen.add(id); inShade.current.set(id, was + ((asked.shades![i] ?? 1) - was) * 0.5); });
              for (const id of inShade.current.keys()) if (!seen.has(id)) inShade.current.delete(id);
            }
          }
          ctx.drawImage(town!.renderAt({ ...view, ground: effects.current?.rain ?? 0 }), 0, 0, cw, ch);
          if (sheet) sheet.getContext("2d")!.clearRect(0, 0, sheet.width, sheet.height);
          dollsDrawn.current = [];
          castAt.current = now;
          rimNow.current = rimAt(view.min);
          if (hdDrawn.current !== here) { hdDrawn.current = here; console.info("[Cash Town] 3D ground and shadows drawn", here, canvas.width, canvas.height); }
        } catch (e) { raisedNow = false; HILL = null; hdRaised.current = false; console.warn("[Cash Town] 3D ground stopped", e); }
      }
    }
    if (raisedNow) { /* the 3D town's ground is down */ }
    else if (scenery) {
      if (raisedWild) {
        // The level ground's picture, the screen and a little below it (a hill shows ground that lies lower on the level
        // map), then that picture laid on the raised ground over it (lib/town-hd/shade's `renderGround`).
        const extra = Math.ceil(72 * v.s), wide = (groundWide.current ??= document.createElement("canvas"));
        const ww = Math.round(cw * dpr), wh = Math.round((ch + extra) * dpr);
        if (wide.width !== ww || wide.height !== wh) { wide.width = ww; wide.height = wh; }
        const g = wide.getContext("2d")!;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, cw, ch + extra);
        scenery.drawGround(g, { s: v.s, cx: v.cx, cy: v.cy + extra / (2 * v.s) }, cw, ch + extra, dpr);
        ctx.drawImage(wide, 0, 0, ww, Math.round(ch * dpr), 0, 0, cw, ch);
        try {
          const clock = new Date(Date.now() + 7 * 3600_000);
          const up = raisedWild.renderGround({ cx: v.cx, cy: v.cy, s: v.s, cw, ch, dpr, min: hdMinute.current ?? clock.getUTCHours() * 60 + clock.getUTCMinutes() }, wide, extra);
          if (up) ctx.drawImage(up, 0, 0, cw, ch);
        } catch (e) { HILL = null; hdRaised.current = false; console.warn("[Cash Town] 3D ground stopped", e); }
      } else {
        // (the city's water, live, under the ground, which leaves it out: lib/town/city-water; the owner, 2026-11-23,
        // "อยากทำกราฟฟิกใหม่ ให้มันดูเหมือนน้ำจริงๆเลย ไม่ใช่ jpg")
        if (CITY) drawCityWater(ctx, { x: v.cx - cw / 2 / v.s, y: v.cy - ch / 2 / v.s }, v.s, cw, ch, reducedRef.current ? 0 : Date.now() / 1000);
        // (Loy Krathong's float nights: the water a deep night blue under the town's own night, so the candles on it shine;
        // the ground, drawn next, keeps the city's night as it is. the owner, 2026-11-24: "ช่วยทำให้บรรยากาศสวย เป็นที่น่าจดจำ vibe ดีมากขึ้นได้ไหม")
        const lk = fest.live.current.f, lampsNow = CITY ? skyNow().lamps : 0;
        if (lk && lampsNow > 0.05 && festivalOpen(festivalWindow(lk, "float"), Date.now())) {
          const q = Math.min(1, lampsNow), mix = (c: number) => Math.round(255 - (255 - c) * q);
          ctx.save();
          ctx.globalCompositeOperation = "multiply";
          ctx.fillStyle = `rgb(${mix(58)},${mix(78)},${mix(132)})`;
          ctx.fillRect(0, 0, cw, ch);
          ctx.restore();
        }
        scenery.drawGround(ctx, v, cw, ch, dpr);
      }
      // Flowers lie flat: under whoever walks over them.
      for (const p of placeRef.current === "forest" ? FOREST_PROPS : T2 ? [] : PROPS) {
        if (p.kind !== "flowers") continue;
        const c = project({ x: p.x + 0.5, y: p.y + 0.62 });
        if (onScreen(c)) scenery.drawProp(ctx, "flowers", c.x, c.y, v.s, dpr);
      }
    } else for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const kind = groundAt(x, y);
        diamond(ctx, project({ x, y }), project({ x: x + 1, y }), project({ x: x + 1, y: y + 1 }), project({ x, y: y + 1 }));
        ctx.fillStyle = GROUND[kind][(x + y) % 2];
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.035)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // ── the editor's town ── (lib/town/town2-art: what of it is near the view, and what lies on its ground under everybody;
    // the kitchen hall's inside only while I am in it, when its roof is off)
    const art2 = scenery ? town2Ref.current : null, inHall = T2 && roofRef.current < 1;
    // (what grows on the editor's maps leans with the wind and from whoever walks by, as the 3D town's does: lib/town-hd/sway; with the 3D picture on)
    const swaying = hdMake.current ? swayNow : null;
    const iso2 = (ix: number, iy: number) => toScreen(v, { x: ix, y: iy }, cw, ch);
    if (art2) { art2.carving = forcedCarving.current ?? carving(Date.now()); art2.lit = null; art2.lift = HILL ? hillPx : null; art2.sway = swaying; art2.solid = world3d.current && placeRef.current === "town" ? solidOf(hdTowns.current.town) : null; }
    // (v325: the golden cloth on the hall's tables and cushions on its benches, while they last by the keeper's clock: lib/town/special-uses)
    if (art2) { const d = dressRef.current, t = Date.now() + (d?.skew ?? 0); art2.dressed = { cloth: !!d && laid(d.dress, "cloth", t), cushions: !!d && laid(d.dress, "cushions", t) }; }
    // (the city: which room I am in sees its inside; the chest I have open stands open, lib/town/city-art)
    if (art2 instanceof CityArt) {
      const me = stay?.self?.pos ?? null;
      art2.here = me;
      art2.opened = boxShown.current && me ? T2_CHESTS.reduce((a, c) => (Math.hypot(c.x - me.x, c.y - me.y) < Math.hypot(a.x - me.x, a.y - me.y) ? c : a)).shut : null;
    }
    if (art2 instanceof CityArt) {
      art2.woodsShown = placeRef.current === "town";
      // (its windows lit by night, laid in their turn among what stands: CityArt's `shine`, after the dark)
      art2.beginNight(placeRef.current === "town" ? skyNow().lamps : 0, cw, ch, dpr);
    }
    const seen2 = art2 ? art2.visible({ x0: v.cx - cw / 2 / v.s, y0: v.cy - ch / 2 / v.s, x1: v.cx + cw / 2 / v.s, y1: v.cy + ch / 2 / v.s }, now) : null;
    // ── the editor's farm ── (lib/town/farm2-art: what of it is near the view, while I am on the farm)
    const artF = scenery && F2 && placeRef.current === "farm" ? farm2Art() : null;
    if (artF) {
      artF.lift = HILL ? hillPx : null; artF.lit = null; artF.sway = swaying; artF.solid = null;
      // (the farm's own things in the 3D town's world: as the town's, `solidOf`; told again when a yard takes a thing's place)
      const town = world3d.current ? hdTowns.current.farm : undefined;
      if (town) {
        if (solidFarm.current?.town !== town || solidFarm.current.yards !== artF.yards) {
          const out = artF.liveOnly(town.kindOf);
          town.keepOut(out);
          solidFarm.current = { town, yards: artF.yards, is: (i) => { const k = town.kindOf(i); return (k === "card" || k === "built") && !out.has(i); } };
        }
        artF.solid = solidFarm.current.is;
      }
    }
    const seenF = artF ? artF.visible({ x0: v.cx - cw / 2 / v.s, y0: v.cy - ch / 2 / v.s, x1: v.cx + cw / 2 / v.s, y1: v.cy + ch / 2 / v.s }, now) : null;
    // ── Granny Twilla's clothes shop ── (lib/town/shop-room-art: nothing of it is fetched until it is near the view)
    const roomArt = scenery ? shopArtRef.current : null;
    const seenShop = roomArt ? roomArt.visible({ x0: v.cx - cw / 2 / v.s, y0: v.cy - ch / 2 / v.s, x1: v.cx + cw / 2 / v.s, y1: v.cy + ch / 2 / v.s }, now) : null;
    // The river flowing, and what floats and swims in it (in the editor's town, down its own river, under its decks). (Not
    // seen from a room.)
    // (over the 3D town's water too: the current's streaks, the fish, what drifts by)
    // (the city's water is its map's own pictures, drawn back to front with everything: its canal's current, fish and
    // what drifts down go there too, cityRiver below)
    if (scenery && !underRoof(placeRef.current) && !(CITY && placeRef.current === "town")) drawRiver(ctx, scenery, dpr);
    // What lives on the 3D town's water, over the river just drawn (lib/town-hd/engine's `renderWater`): foam along the
    // banks, the sun's glints, rings where rain falls. On the editor's maps, at "mid" and "high".
    {
      const here = placeRef.current, wp: HdPlace | null = here === "town" && T2 ? "town" : here === "farm" && F2 ? "farm" : null;
      // (the forest's pool and the mountain's stream: glints and rain's rings well inside their water)
      if ((here === "forest" || here === "mountain") && finishRef.current && wildMake.current && scenery) {
        try {
          const clock = new Date(Date.now() + 7 * 3600_000), box = here === "forest" ? FOREST : MOUNTAIN;
          ctx.drawImage(wildOf(here).renderWater({ cx: v.cx, cy: v.cy, s: v.s, cw, ch, dpr, min: hdMinute.current ?? clock.getUTCHours() * 60 + clock.getUTCMinutes() }, effects.current?.rain ?? 0, box, (x, y) => groundAt(x, y) === "water"), 0, 0, cw, ch);
        } catch (e) { console.warn("[Cash Town] 3D water stopped", e); wildMake.current = null; }
      }
      const town = wp && finishRef.current && !raisedNow ? hdTowns.current[wp] : null;
      if (town?.ready()) {
        try {
          const clock = new Date(Date.now() + 7 * 3600_000);
          ctx.drawImage(town.renderWater({ cx: v.cx, cy: v.cy, s: v.s, cw, ch, dpr, min: hdMinute.current ?? clock.getUTCHours() * 60 + clock.getUTCMinutes() }, effects.current?.rain ?? 0), 0, 0, cw, ch);
        } catch (e) { console.warn("[Cash Town] 3D water stopped", e); delete hdTowns.current[wp!]; }
      }
    }
    if (art2 && seen2) art2.drawFloor(ctx, seen2, iso2, v.s, dpr, reducedRef.current ? 0 : now, inHall);
    if (artF && seenF) artF.drawFloor(ctx, seenF, iso2, v.s, dpr, reducedRef.current ? 0 : now);
    if (roomArt && seenShop) roomArt.drawFloor(ctx, seenShop, iso2, v.s, dpr);
    // The 3D shadows (lib/town-hd): what stands in an editor's map throws its real shadow, by the hour, onto the ground
    // and the floors just painted (the same camera, so they lie where the things stand); everybody is drawn over them.
    {
      const here = placeRef.current;
      // (the city is not the editor's town of 2026-10-22: its own shadows, from its own pictures, below; the 3D town's were
      // that town's things', laid over the city where they were not)
      const hdPlace: HdPlace | null = here === "town" && T2 && !CITY ? "town" : here === "farm" && F2 ? "farm" : null;
      const city = CITY && here === "town" && art2 instanceof CityArt;
      const wild = (here === "forest" || here === "mountain" || city) && !!scenery && !!wildMake.current;
      const stood = wildStood.current;
      wildStood.current = [];
      if (!world3d.current && !raisedNow && ((hdPlace && hdMake.current) || wild)) {
        try {
          const town = hdPlace && hdMake.current ? (hdTowns.current[hdPlace] ??= hdMake.current(hdPlace)) : null;
          if (wild || town?.ready()) {
            const clock = new Date(Date.now() + 7 * 3600_000);
            // (`?hdmin=960` looks at another minute of the day: to see the day's shadows at night, while this is tried)
            // (whoever walks here throws a shadow too: not who sits, rides or has gone)
            const sheet = dollSheet.current, walkers: Stand[] = [];
            for (const d of dollsDrawn.current) walkers.push({ img: sheet!, sx: (d.cell % DOLL_CELLS.cols) * DOLL_CELLS.w * dollQ.current, sy: Math.floor(d.cell / DOLL_CELLS.cols) * DOLL_CELLS.h * dollQ.current, w: DOLL_CELLS.w * dollQ.current, h: DOLL_CELLS.h * dollQ.current, ax: (DOLL_CELLS.w / 2) * dollQ.current, ay: DOLL_CELLS.foot * dollQ.current, k: 1 / dollQ.current, x: d.a.pos.x, y: d.a.pos.y });
            const view = { cx: v.cx, cy: v.cy, s: v.s, cw, ch, dpr, min: hdMinute.current ?? clock.getUTCHours() * 60 + clock.getUTCMinutes(), stands: walkers, sec: swaying?.sec, me: swaying?.me,
              // (whether each walker stands in a shadow: asked every fourth frame, the answer eased towards)
              probes: hdNow.current !== "low" && ++shadeTick.current % 8 === 0 ? dollsDrawn.current.map((d): [number, number] => [d.a.pos.x, d.a.pos.y]) : undefined, shades: undefined as number[] | undefined };
            let pic: HTMLCanvasElement;
            let cast = "";
            if (town) pic = town.renderAt(view);
            else if (city) {
              const { stands, blocks } = (art2 as CityArt).casters();
              pic = wildOf("city").renderAt(view, stands, blocks);
              cast = `${stands.length} pictures, ${blocks.length} blocks`;
            } else {
              const stands: Stand[] = [];
              for (const t of stood) { const a = scenery!.pieceOf(t.name); if (a) stands.push({ img: a.img, sx: a.x, sy: a.y, w: a.w, h: a.h, ax: a.ax, ay: a.ay, k: t.k, x: t.x, y: t.y, mirror: t.mirror }); }
              pic = wildOf(here as "forest" | "mountain").renderAt(view, stands);
            }
            ctx.globalCompositeOperation = hdShow.current ? "source-over" : "multiply";
            ctx.drawImage(pic, 0, 0, cw, ch);
            ctx.globalCompositeOperation = "source-over";
            // What stands in the editor's town, as the 3D town lit it (its sun's side, the shadows falling across it): each
            // thing of it is laid over the live town's own picture of that thing, in its turn (lib/town/town2-art's `lit`).
            const litFor = hdPlace === "town" && !inHall ? art2 : hdPlace === "farm" ? artF : null;
            if (town && litFor && hdNow.current === "high" && litOn.current) {
              const lit = town.renderLit(), c = (litCopy.current ??= document.createElement("canvas"));
              if (c.width !== lit.width || c.height !== lit.height) { c.width = lit.width; c.height = lit.height; }
              const cg = c.getContext("2d")!;
              cg.clearRect(0, 0, c.width, c.height);
              cg.drawImage(lit, 0, 0);
              litFor.lit = { pic: c, k: c.width / cw };
            }
            if (view.shades) {
              const seen = new Set<string>();
              dollsDrawn.current.forEach((d, i) => { const id = d.a.info.id, was = inShade.current.get(id) ?? 1; seen.add(id); inShade.current.set(id, was + ((view.shades![i] ?? 1) - was) * 0.5); });
              for (const id of inShade.current.keys()) if (!seen.has(id)) inShade.current.delete(id);
            }
            castAt.current = now;
            rimNow.current = hdNow.current !== "low" ? rimAt(view.min) : null;
            // (the dolls' sheet is wiped for this frame's dolls, drawn on it as each walker is drawn)
            if (sheet) sheet.getContext("2d")!.clearRect(0, 0, sheet.width, sheet.height);
            dollsDrawn.current = [];
            if (hdDrawn.current !== here) { hdDrawn.current = here; console.info("[Cash Town] 3D shadows drawn", here, pic.width, pic.height, town ? "" : cast || `${stood.length} things`); }
          }
        } catch (e) { hdMake.current = null; wildMake.current = null; console.warn("[Cash Town] 3D shadows stopped", e); }
      }
    }
    // ── the Popoto Casino ── (its floor and walls, under everybody, while it is near the view)
    const casinoArt = scenery ? casinoArtRef.current : null;
    const seenCasino = !!casinoArt && casinoArt.near({ x0: v.cx - cw / 2 / v.s, y0: v.cy - ch / 2 / v.s, x1: v.cx + cw / 2 / v.s, y1: v.cy + ch / 2 / v.s }, now);
    if (casinoArt && seenCasino) casinoArt.drawFloor(ctx, iso2, v.s);
    // A ring of light on the ground at each gate, under its gateway and whoever walks onto it.
    if (scenery) drawRings(ctx, scenery, dpr, now);
    // (a winter's dawn: the grass glittering with frost, on the ground under everything that stands)
    drawFrost(ctx, now);
    /** Whether carved pumpkins are out (lib/town/decor), by the calendar or as `next dev` was asked. */
    const carvingNow = forcedCarving.current ?? carving(Date.now());

    // How far a voice carries, when distance matters at all.
    if (PROXIMITY && mine && stay?.voice.active) {
      const c = project(mine.pos);
      for (const [r, a] of [[FAR, 0.05], [NEAR, 0.1]] as const) {
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, r * Math.SQRT2 * (TILE_W / 2) * v.s, r * Math.SQRT2 * (TILE_H / 2) * v.s, 0, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(106,169,224,${a})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(106,169,224,${a * 3})`;
        ctx.setLineDash([6, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // (no mark where I am walking to: the owner, 2026-11-18, "ช่วยเอา วงๆ click แล้วเดิน ออกด้วย")

    // Everything that stands up, back to front. Signs and names go on top
    // afterwards, so nobody's name is ever behind a roof.
    type Thing = { depth: number; draw: () => void };
    const things: Thing[] = [];
    const signs: Array<() => void> = [];
    const names: Array<() => void> = [];
    plateQ.current.length = 0;
    // (over the names too: what a tap on the map asked to read, a floated krathong's maker and wish)
    const tops: Array<() => void> = [];
    const boxes: typeof hits.current = [];
    signBoxes.current = [];
    // While I am not connected, nobody can see me, so the others are drawn
    // faded: what I see of them is no longer live.
    const live = stay?.status === "ready";
    // Chat times are wall-clock; the frame's `now` is not.
    const wall = Date.now();
    for (const b of BUILDINGS) things.push({ depth: b.x + b.y + (b.w + b.h) / 2, draw: () => drawBuilding(ctx, b, signs) });
    // ── the editor's town ── (its things back to front with everybody: the chest open while my panel of it is; and where
    // its benches, its chest and its boards are on the screen, for taps)
    // ── the editor's farm ── (its things back to front with everybody: a chest's lid up while my panel is open and I stand
    // by it; a scarecrow see-through while I am at the beds behind it; where its chests and benches are, for taps)
    if (artF && seenF) {
      const at = mine?.pos ?? null, near = (t: { x: number; y: number }) => (at ? Math.hypot(t.x + 1 - at.x, t.y + 0.5 - at.y) : Infinity);
      const openChest = boxShown.current && at ? F2_CHESTS.find((c) => c.open !== null && c.tiles.some(([x, y]) => Math.max(Math.abs(Math.floor(at.x) - x), Math.abs(Math.floor(at.y) - y)) <= BOX.reach)) : undefined;
      const push = (depth: number, draw: () => void) => things.push({ depth, draw });
      artF.pushStanding(ctx, openChest ? seenF.filter((t) => t.i !== openChest.shut) : seenF, push, iso2, v.s, dpr, (i) => scarecrowSeen(i, at));
      if (openChest?.open != null) artF.pushThing(ctx, push, openChest.open, iso2, v.s, dpr);
      for (const c of F2_CHESTS) {
        const box = artF.boxOf(c.shut, iso2, v.s);
        if (box && (!storeBox.current?.at || near(c) < near(storeBox.current.at))) storeBox.current = { ...box, at: { x: c.x, y: c.y } };
      }
      for (const p of BENCHES) {
        if (p.of === undefined || p.of < F2_BENCH_OF) continue;
        const box = artF.boxOf(p.of - F2_BENCH_OF, iso2, v.s);
        if (!box) continue;
        // (a bench's picture shared between its places, left and right as they are on the screen)
        const xs = BENCHES.filter((q) => q.of === p.of && q.seat).map((q) => project(q.seat!).x).sort((a, b) => a - b);
        const sx = p.seat ? project(p.seat).x : 0, k = xs.indexOf(sx);
        const x0 = k > 0 ? (xs[k - 1] + sx) / 2 : box.x0, x1 = k >= 0 && k < xs.length - 1 ? (sx + xs[k + 1]) / 2 : box.x1;
        benchBoxes.current.push({ i: benchIndex.get(p) ?? -1, ...box, x0, x1, depth: p.x + p.y });
      }
    }
    if (art2 && seen2) {
      const hide = new Set(CITY ? (art2 instanceof CityArt && art2.opened !== null ? [art2.opened] : []) : [boxShown.current ? T2_CHEST_SHUT : T2_CHEST_OPEN]);
      art2.pushStanding(ctx, seen2.filter((t) => !hide.has(t.i)), (depth, draw) => things.push({ depth, draw }), iso2, v.s, dpr, inHall);
      // (the canal's current, fish and what drifts down: the owner, 2026-11-23, "ให้น้ำดูมีความเคลื่อนไหว มีคลื่น มากกว่านี้"; the
      // water itself is drawn live under the ground, above)
      if (CITY && placeRef.current === "town" && scenery) cityRiver(ctx, (depth, draw) => things.push({ depth, draw }), scenery, dpr);
      for (const p of PROPS) {
        if (p.kind !== "bench" && p.kind !== "storebox") continue;
        const box = art2.boxOf(T2_PROP_THING.get(p) ?? -1, iso2, v.s);
        if (!box) continue;
        // (the plaza's chest, unless one of the editor's farm's was found first: I am on the farm, and that one is the one tapped)
        if (p.kind === "storebox") { if (!storeBox.current?.at && !CITY) storeBox.current = box; continue; }
        // (a long bench's picture shared between its two places, left and right as they are on the screen)
        const xs = BENCHES.filter((q) => q.of !== undefined && q.of === p.of && q.seat).map((q) => project(q.seat!).x).sort((a, b) => a - b);
        const sx = p.seat ? project(p.seat).x : 0, k = xs.indexOf(sx);
        const x0 = k > 0 ? (xs[k - 1] + sx) / 2 : box.x0, x1 = k >= 0 && k < xs.length - 1 ? (sx + xs[k + 1]) / 2 : box.x1;
        benchBoxes.current.push({ i: benchIndex.get(p) ?? -1, ...box, x0, x1, depth: p.x + p.y });
      }
      // (the city's three chests, one box: the one nearest me is the one tapped, as the editor's farm's two are)
      if (CITY) {
        const at = stay?.self?.pos ?? null, near = (t: { x: number; y: number }) => (at ? Math.hypot(t.x + 0.5 - at.x, t.y + 0.5 - at.y) : Infinity);
        for (const c of T2_CHESTS) {
          const box = art2.boxOf(c.shut, iso2, v.s);
          if (box && (!storeBox.current?.at || near(c) < near(storeBox.current.at))) storeBox.current = { ...box, at: { x: c.x, y: c.y } };
        }
      }
      // the kitchen hall, from inside: its long tables for a tap that opens the feast table, each place at them for a tap
      // to sit down (as the old yard's: lib/town/town2's T2_KITCHEN)
      roofSeen.current = roofRef.current;
      if (roofRef.current < 0.5) {
        T2_THINGS.filter((q) => q.name === "dining_table").sort((a, b) => a.c.x - b.c.x).forEach((q, table) => {
          const box = art2.boxOf(q.i, iso2, v.s);
          if (box) feastBoxes.current.push({ table, ...box });
        });
        KITCHEN.seats.forEach((seat, i) => {
          const c = project(seat.at);
          benchBoxes.current.push({ i: YARD_SEATS + i, x0: c.x - 27 * v.s, y0: c.y - 30 * v.s, x1: c.x + 27 * v.s, y1: c.y + 14 * v.s, depth: seat.at.x + seat.at.y });
        });
      }
    }
    // ── Granny Twilla's clothes shop ── (its walls and things back to front with everybody; and its notice board on the
    // screen, for a tap that opens the week's auction, with its name over it)
    shopBoardBox.current = null;
    if (roomArt && seenShop) {
      roomArt.pushStanding(ctx, seenShop, (depth, draw) => things.push({ depth, draw }), iso2, v.s, dpr, reducedRef.current ? 0 : now);
      const bb = seenShop.some((t) => t.i === SHOP_BOARD) ? roomArt.boxOf(SHOP_BOARD, iso2, v.s) : null;
      if (bb) {
        shopBoardBox.current = bb;
        signs.push(() => label(ctx, words.current.th ? "ประมูลลิมิเต็ด" : "Limited auction", (bb.x0 + bb.x1) / 2, bb.y0 - 12 * v.s, "#e5cc80", "rgba(15,19,25,0.82)", null));
      }
    }
    // ── the Popoto Casino ── (its machines, stools and furniture back to front with everybody, the town's banker at its
    // counter; and over every head the marquee of each machine that is played or sat at)
    if (casinoArt && seenCasino) {
      casinoArt.pushStanding(ctx, (depth, draw) => things.push({ depth, draw }), iso2, v.s, now, reducedRef.current,
        (at, size) => {
          if (!scenery?.has("bk_stand")) return;
          scenery.drawProp(ctx, "bk_stand", at.x, at.y, size, dpr);
          const [, tall] = scenery.anchorOf("bk_stand");
          signs.push(() => label(ctx, words.current.th ? "พนักงาน Casino" : "Casino clerk", at.x, at.y - tall * size - 10, "#e5cc80", "rgba(15,19,25,0.82)"));
        });
      const sitter = (n: number) => {
        const s = sessionRef.current;
        if (s) for (const a of [s.self, ...s.avatars.values()]) if (sitting(a) && !a.path.length && stoolAt(a.pos) === n) return a.info.name;
        return null;
      };
      signs.push(() => casinoArt.drawSigns(ctx, iso2, v.s, reducedRef.current, sitter, cw));
    }
    for (const p of T2 ? [] : PROPS) {
      if (p.kind === "flowers") continue;
      const c = project({ x: p.x + 0.5, y: p.y + 0.62 });
      if (!onScreen(c)) continue;
      things.push({ depth: p.x + p.y + 1, draw: () => {
        if (p.kind === "bench" && scenery) {
          // drawn facing down-right (front) and up-right (back); mirrored for the left
          const back = p.facing === "NE" || p.facing === "NW", mirror = p.facing === "SW" || p.facing === "NW";
          const name = back ? "bench_back" : "bench";
          scenery.drawProp(ctx, name, c.x, c.y, v.s, dpr, 0, mirror);
          // where it is on the screen, a little larger, for taps and the cursor
          const [w, h] = scenery.sizeOf(name), [ax, ay] = scenery.anchorOf(name), pad = 6;
          const left = mirror ? c.x - (w - ax) * v.s : c.x - ax * v.s;
          benchBoxes.current.push({ i: benchIndex.get(p) ?? -1, x0: left - pad, y0: c.y - ay * v.s - pad, x1: left + w * v.s + pad, y1: c.y - (ay - h) * v.s + pad, depth: p.x + p.y });
        } else if (p.kind === "storebox" && scenery?.has("storebox")) {
          // the storage box: its lid is up while my own panel of it is open (nobody else's shows); and where it is on
          // the screen, for taps and the cursor (the shut one's place, so that it does not grow under the pointer)
          const k = v.s * (PROP_K.storebox ?? 1);
          const closed = boxSprite(boxSlots.current), opened = boxSprite(boxSlots.current, true);
          const name = scenery.has(closed) ? (boxShown.current && scenery.has(opened) ? opened : closed)
            : (boxShown.current && scenery.has("storeboxOpen") ? "storeboxOpen" : "storebox");
          scenery.drawProp(ctx, name, c.x, c.y, k, dpr);
          const hit = scenery.has(closed) ? closed : "storebox";
          const [w, h] = scenery.sizeOf(hit), [ax, ay] = scenery.anchorOf(hit);
          if (!storeBox.current?.at) storeBox.current = { x0: c.x - ax * k, y0: c.y - ay * k, x1: c.x + (w - ax) * k, y1: c.y + (h - ay) * k };
        } else if (scenery?.has(p.kind)) {
          const art = shown(scenery, p);
          scenery.drawProp(ctx, art, c.x, c.y, v.s * (PROP_K[art] ?? 1), dpr, 0, false, swayOf(p, now));
        } else if (p.kind === "tree" || p.kind === "pine") drawTree(ctx, p);
      } });
    }
    // Popoto Shop, being built: the site as it stands at its stage, and popoto workers at it.
    const shopArt = scenery?.has(`shop${SHOP.stage}`) ? `shop${SHOP.stage}` : "shop1";
    if (!T2 && scenery?.has(shopArt)) {
      const corner = project({ x: SHOP.x + SHOP.w - 0.1, y: SHOP.y + SHOP.h - 0.1 });
      things.push({ depth: SHOP.x + SHOP.y + SHOP.w + SHOP.h - 1, draw: () => {
        scenery.drawProp(ctx, shopArt, corner.x, corner.y, v.s, dpr);
        const t = reducedRef.current ? 0 : now;
        const hammer = `pw_h${[1, 2, 3, 2][Math.floor(t / 210) % 4]}`, carry = `pw_c${[1, 2, 3, 2][Math.floor(t / 170) % 4]}`;
        if (shopArt === "shop1") {
          // one hammering on the floor boards
          const h = project({ x: SHOP.x + 1.1, y: SHOP.y + 2.2 });
          scenery.drawProp(ctx, hammer, h.x, h.y, v.s, dpr);
          // one carrying a plank across the site and back
          const k = (t / 3200) % 2, along = k < 1 ? k : 2 - k;
          const w = project({ x: SHOP.x + 0.6 + along * 1.6, y: SHOP.y + 0.9 });
          scenery.drawProp(ctx, carry, w.x, w.y, v.s, dpr, 0, k >= 1);
        } else {
          // The walls are up: the workers are where the picture has room for them, measured in its own pixels
          // from its ground point. One hammers up on the scaffold; one carries planks along the front wall,
          // between the ladder and the doorway, and back.
          const at = (px: number, py: number) => ({ x: corner.x + px * v.s, y: corner.y + py * v.s });
          const h = at(-61, -101);
          scenery.drawProp(ctx, hammer, h.x, h.y, v.s, dpr);
          const k = (t / 3400) % 2, along = k < 1 ? k : 2 - k;
          const w = at(-84 + along * 70, -58 + along * 8);
          scenery.drawProp(ctx, carry, w.x, w.y, v.s, dpr, 0, k >= 1);
        }
        // its name, over the top of whatever stands there now
        const [, tall] = scenery.anchorOf(shopArt);
        signs.push(() => label(ctx, `Popoto Shop · ${words.current.th ? "กำลังสร้าง" : "being built"}`, corner.x, corner.y - (tall - 4) * v.s,
          "#e5cc80", "rgba(15,19,25,0.82)", popotoImg.current));
      } });
    }
    // The fishing deck at the river, as it stands at its stage: going up, with popoto builders in a hurry at it; or
    // finished, with its places to fish from.
    const pierArt = `pier${PIER.stage}`;
    if (!T2 && scenery?.has(pierArt)) {
      // The picture is stood by the platform's left corner post, out in the river (so its bare frame is over the water
      // and its boards on the bank); everything else is measured from the picture's ground point, in its own pixels.
      const post = project(PIER.post);
      const feet = { x: post.x + 216 * v.s, y: post.y + 170 * v.s };
      const t = reducedRef.current ? 0 : now;
      /** The hurrying builders came out a little smaller than the shop's: drawn up to their size. */
      const k = v.s * 1.2;
      // Behind whoever stands in front of its near edges, in front of whoever is behind its far ones: after the
      // nearest tile behind its far edge, before the nearest in front of its near one.
      // (Finished, it is walked on: it is drawn before anybody who stands on its boards, the furthest of which are out
      // on its upper jetty.)
      things.push({ depth: PIER.stage === 2 ? 50.9 : PIER.post.x + PIER.post.y + 1.1, draw: () => {
        scenery.drawProp(ctx, pierArt, feet.x, feet.y, v.s, dpr);
        if (PIER.stage === 1 && scenery.has("rush_h1")) {
          // three nailing boards down as fast as they can, where the platform's floor ends and out on each jetty,
          // each stopping now and then to wipe its brow
          for (const [px, py, lag] of [[-9, -173, 0], [-159, -148, 2700], [-159, -288, 1400]]) {
            const wiping = (t + lag) % 5200 > 4300;
            scenery.drawProp(ctx, wiping ? "rush_wipe" : `rush_h${1 + (Math.floor((t + lag) / 130) % 2)}`, feet.x + px * v.s, feet.y + py * v.s, k, dpr);
          }
        }
        const [, tall] = scenery.anchorOf(pierArt);
        const built = PIER.stage === 2;
        signs.push(() => label(ctx, words.current.th ? (built ? "ลานตกปลา" : "ลานตกปลา · กำลังสร้าง") : (built ? "Fishing deck" : "Fishing deck · being built"), feet.x + 91 * v.s, feet.y - (tall + 2) * v.s,
          "#e5cc80", "rgba(15,19,25,0.82)", popotoImg.current));
      } });
      // three running planks down the south path and across to where its steps will be, and back for more, one
      // after another
      if (PIER.stage === 1 && scenery.has("rush1")) for (const lag of [0, 0.67, 1.33]) {
        const trip = (t / 1550 + lag) % 2, d = (trip < 1 ? trip : 2 - trip) * 4.6;
        const at = d < 3.2 ? { x: 31.6 - 0.22 * d, y: 38.4 + 0.97 * d } : { x: 30.9 - (d - 3.2) * 0.93, y: 41.5 + (d - 3.2) * 0.1 }, c = project(at);
        things.push({ depth: at.x + at.y, draw: () =>
          scenery.drawProp(ctx, `rush${[1, 2, 3, 2][Math.floor(t / 90) % 4]}`, c.x, c.y, k, dpr, 0, trip < 1) });
      }
    }
    // Whoever has a line in the water: their float rides where it lands (mine twitches at a nibble and goes under at
    // the bite; the rod and the line are drawn with whoever holds them). Where I stand at a place to fish from with
    // no line out, a faint float shows where one would land.
    {
      const stay = sessionRef.current, floats: Array<{ at: Vec; state: LineState | "idle"; id: string }> = [];
      for (const a of stay ? [stay.self, ...stay.avatars.values()] : []) {
        const rod = rodOf(a, a === stay!.self);
        if (rod && rod.state !== "ready") floats.push({ at: rod.float, state: rod.state, id: a.info.id });
      }
      const here = isRod(handRef.current) ? fishAtRef.current : null;
      if (here && stay && !floats.some((fl) => fl.id === stay.self.info.id)) floats.push({ at: here.float, state: "idle", id: stay.self.info.id });
      for (const fl of floats) {
        if (!onScreen(project(fl.at))) continue;
        things.push({ depth: fl.at.x + fl.at.y, draw: () => {
          const at = floatOn(fl.at, fl.state, fl.id, now);
          ctx.save();
          ctx.globalAlpha = fl.state === "idle" || fl.state === "bite" ? 0.45 : 1;
          drawIcon(ctx, iconImg.current, "bobber", at.x, at.y, 13 * v.s);
          ctx.restore();
        } });
      }
    }
    // The cooking yard going up below the plaza, lying across the screen: the site, and popoto builders at it.
    const kitchenArt = `kitchen${KITCHEN.stage}`;
    if (!T2 && scenery?.has(kitchenArt)) {
      // stood by its ground point, the middle of its front by the way in; the builders are measured from it, in the
      // picture's own pixels
      const feet = project(KITCHEN.foot);
      const t = reducedRef.current ? 0 : now, k = v.s * 1.2;
      // It lies across the screen, so everybody behind its back kerb or beside it is further off than its front:
      // drawn as far forward as its front kerb, in front of them and behind whoever stands before it. Finished, it
      // is stood on: drawn as far back as its back kerb, behind everybody on its floor; and what stands on it is
      // drawn again over whoever stands behind it, each piece where its own foot is (its stoves and tables, the
      // fire, the jar and the tub; the posts of its front kerb).
      const built = KITCHEN.stage === 2, down = KITCHEN.foot.x + KITCHEN.foot.y;
      // From outside it is a house: its walls and its roof, and nothing of what is in it. The roof is on as far as
      // `roof` says; while it comes off or goes on, the yard shows through it.
      const house = built && scenery.has("kitchenHouse"), roof = house ? roofRef.current : 0;
      roofSeen.current = roof;
      if (built && roof < 1) {
        // the camp fire, burning: as far forward as its own foot
        const [fx, fy] = KITCHEN.lights.fire;
        things.push({ depth: down + fy / (TILE_H / 2) + 0.01, draw: () => drawFlames(ctx, feet.x + fx * v.s, feet.y + fy * v.s, v.s, now) });
        for (const st of KITCHEN.stands) if (st.rise) {
          const part: [number, number, number, number] = [st.box[0], st.box[1], st.box[2], st.box[1] + st.rise];
          things.push({ depth: down + (st.box[1] + st.rise) / (TILE_H / 2) + 0.01, draw: () => scenery.drawPart(ctx, kitchenArt, feet.x, feet.y, v.s, dpr, part) });
        }
        for (const post of KITCHEN.posts) things.push({ depth: down - 0.7, draw: () => scenery.drawPart(ctx, kitchenArt, feet.x, feet.y, v.s, dpr, post) });
        // each dining table's own top again, over whoever sits on the bench behind it
        for (const top of KITCHEN.tops) things.push({ depth: down + top[1] / (TILE_H / 2) + 0.03, draw: () => scenery.drawPart(ctx, kitchenArt, feet.x, feet.y, v.s, dpr, top) });
        // and each table's top, for a tap that opens the feast table
        if (roof < 0.5) KITCHEN.tops.forEach((top, table) => feastBoxes.current.push({ table, x0: feet.x + top[0] * v.s, y0: feet.y + top[1] * v.s, x1: feet.x + top[2] * v.s, y1: feet.y + top[3] * v.s }));
        // and each place at a table, for a tap to sit down at it
        if (roof < 0.5) KITCHEN.seats.forEach((seat, i) => {
          const c = project(seat.at);
          benchBoxes.current.push({ i: YARD_SEATS + i, x0: c.x - 27 * v.s, y0: c.y - 30 * v.s, x1: c.x + 27 * v.s, y1: c.y + 14 * v.s, depth: seat.at.x + seat.at.y });
        });
      }
      if (house && roof > 0) things.push({ depth: down - 0.75, draw: () => {
        ctx.save();
        ctx.globalAlpha *= roof;
        scenery.drawProp(ctx, "kitchenHouse", feet.x, feet.y, v.s, dpr);
        ctx.restore();
      } });
      {
        const [, tall] = scenery.anchorOf(roof > 0.5 ? "kitchenHouse" : kitchenArt), th = words.current.th;
        signs.push(() => label(ctx, th ? (built ? "ลานทำอาหาร" : "ลานทำอาหาร · กำลังสร้าง") : (built ? "Cooking yard" : "Cooking yard · being built"), feet.x, feet.y - (tall + 2) * v.s,
          "#e5cc80", "rgba(15,19,25,0.82)", popotoImg.current));
      }
      if (roof < 1) things.push({ depth: built ? down - 15.6 : down - 0.8, draw: () => {
        scenery.drawProp(ctx, kitchenArt, feet.x, feet.y, v.s, dpr);
        if (KITCHEN.stage === 1 && scenery.has("rush_h1")) {
          // one at a stove that is still half walled, one nailing a worktable's frame together, one on the bare
          // earth by the string line
          for (const [px, py, lag] of [[67, -172, 900], [54, -114, 3400], [199, -203, 2100]]) {
            const wiping = (t + lag) % 5200 > 4300;
            scenery.drawProp(ctx, wiping ? "rush_wipe" : `rush_h${1 + (Math.floor((t + lag) / 130) % 2)}`, feet.x + px * v.s, feet.y + py * v.s, k, dpr);
          }
        }
      } });
      // three running planks down from the east path to its right side, where the planks are stacked, and back for
      // more, one after another
      if (KITCHEN.stage === 1 && scenery.has("rush1")) for (const lag of [0, 0.67, 1.33]) {
        const trip = (t / 1700 + lag) % 2, along = trip < 1 ? trip : 2 - trip;
        const at = { x: 50.5 + 0.1 * along, y: 35.6 + 5 * along }, c = project(at);
        things.push({ depth: at.x + at.y, draw: () =>
          scenery.drawProp(ctx, `rush${[1, 2, 3, 2][Math.floor(t / 90) % 4]}`, c.x, c.y, k, dpr, 0, trip < 1) });
      }
    }
    // The gateways between the maps, each over its path's end: a tap on one walks there, and through.
    if (scenery?.has("gateway")) for (const g of GATES) {
      // (from the city, no other map's gateways: they stand where its surroundings are seen)
      if (CITY && placeRef.current === "town" && g.from !== "town") continue;
      const c = project(g.arch);
      if (!onScreen(c)) continue;
      // ── the Popoto Casino ── (down by the kura's door: its name over the door and the door to tap, only while it opens
      // for me (shut, the kura is a storehouse like any other); out by the carpet at the room's foot, its name under it)
      if (g.leads === "casino" || g.from === "casino") {
        const th = words.current.th, inward = g.leads === "casino";
        if (inward && !casinoDoorRef.current) continue;
        gateBoxes.current.push({ to: g.tiles[0], x0: c.x - (inward ? 26 : 40) * v.s, y0: c.y - (inward ? 64 : 24) * v.s, x1: c.x + (inward ? 26 : 40) * v.s, y1: c.y + (inward ? 4 : 18) * v.s, casino: inward });
        signs.push(() => label(ctx, inward ? "Popoto Casino" : (th ? "กลับออกไปในเมือง" : "Back to town"), c.x, c.y + (inward ? -78 : 34) * v.s,
          "#e5cc80", "rgba(15,19,25,0.82)", popotoImg.current));
        continue;
      }
      // ── Granny Twilla's clothes shop ── (in by the townhouse's door: its name over the door, and the door to tap; out by
      // the ring: its name under the ring, and the ring to tap. Both are the pictures' own, drawn with the rest)
      if (g.leads === "shop" || g.from === "shop") {
        const th = words.current.th, inward = g.leads === "shop";
        gateBoxes.current.push({ to: g.tiles[0], x0: c.x - (inward ? 22 : 34) * v.s, y0: c.y - (inward ? 70 : 24) * v.s, x1: c.x + (inward ? 22 : 34) * v.s, y1: c.y + (inward ? 4 : 14) * v.s });
        // (the ring's name under it: whoever comes in stands just above it, their own name under their feet)
        signs.push(() => label(ctx, inward ? (th ? "ร้านเสื้อผ้ายายทวิลล่า" : "Granny Twilla's clothes") : (th ? "กลับออกไปในเมือง" : "Back to town"), c.x, c.y + (inward ? -82 : 30) * v.s,
          "#e5cc80", "rgba(15,19,25,0.82)", popotoImg.current));
        continue;
      }
      // (the editor's town's gateways are its own pictures, drawn with the rest of it: only their names and taps here)
      if ((T2 && g.from === "town") || (F2 && g.from === "farm")) {
        const th = words.current.th, more = moreArt.current?.gateName(g, th) ?? null;
        const leads = more ?? (g.leads === "farm" ? (th ? "ไปแปลงผัก" : "To the farm") : g.leads === "forest" ? (th ? "ไปป่า" : "To the forest")
          : g.leads === "town" ? (th ? "กลับเข้าเมือง" : "Back to town") : (th ? "ไปภูเขา" : "To the mountain"));
        gateBoxes.current.push({ to: g.tiles[0], x0: c.x - 70 * v.s, y0: c.y - 150 * v.s, x1: c.x + 70 * v.s, y1: c.y + 10 * v.s });
        signs.push(() => label(ctx, leads, c.x, c.y - 150 * v.s, "#e5cc80", "rgba(15,19,25,0.82)", popotoImg.current));
        continue;
      }
      // (the forest's way has a torii at both its ends: lib/town/decor. The wooden gateway is drawn for a way that
      // runs along the map and turned for one that runs up it; the torii the other way about)
      const torii = gateLook(g).arch === "torii" && scenery.has("torii"), arch = torii ? "torii" : "gateway";
      things.push({ depth: g.arch.x + g.arch.y, draw: () => {
        scenery.drawProp(ctx, arch, c.x, c.y, v.s, dpr, 0, torii ? !g.across : !!g.across);
        const [gw, gh] = scenery.sizeOf(arch);
        gateBoxes.current.push({ to: g.tiles[0], x0: c.x - (gw / 2) * v.s, y0: c.y - gh * v.s, x1: c.x + (gw / 2) * v.s, y1: c.y });
        const th = words.current.th;
        // ── to come ── (a gateway of the preview's own maps is named by the preview's module)
        const more = moreArt.current?.gateName(g, th) ?? null;
        const leads = more ?? (g.leads === "farm" ? (th ? "ไปแปลงผัก" : "To the farm") : g.leads === "forest" ? (th ? "ไปป่า" : "To the forest") : (th ? "กลับเข้าเมือง" : "Back to town"));
        signs.push(() => label(ctx, leads, c.x, c.y - (gh + 4) * v.s, "#e5cc80", "rgba(15,19,25,0.82)", popotoImg.current));
      } });
    }
    // The farm, beyond the east gate (a map of its own): what stands about it. Its trees sway as the town's do.
    // The farm's plots: weeds, tilled soil, what grows (drawn by the farm's own code, once it has loaded).
    if (gameRef.current) {
      for (const burst of worldElements.current.alive(now)) {
        const at = { x: burst.x, y: burst.y };
        if (placeOf(at.x, at.y) !== placeRef.current) continue;
        const c = project(at);
        if (!onScreen(c)) continue;
        things.push({ depth: at.x + at.y + 1.7, draw: () => paintElementAction(ctx,
          { ...burst, x: c.x + 12 * v.s, y: c.y - 24 * v.s }, now, v.s * .8, reducedRef.current) });
      }
      const frame = {
        ctx, things, project, onScreen, s: v.s, now, img: iconImg.current, still: reducedRef.current, th: words.current.th,
        indoors: !(KITCHEN.stage === 2 && (T2 || !!scenery?.has("kitchenHouse")) && roofRef.current >= 1),
        self: mine ? { x: mine.pos.x, y: mine.pos.y } : null,
        dark: skyNow().lamps,
        over: (draw: () => void) => { signs.push(draw); },
        people: () => (stay ? [stay.self, ...stay.avatars.values()] : []).filter((a) => a.byeAt === undefined)
          .map((a) => ({ id: a.info.id, x: a.pos.x, y: a.pos.y, moving: a.path.length > 0, hold: ((a.info.hold || null) as ItemId | null) })),
        sign: (text: string, x: number, y: number) => { signs.push(() => label(ctx, text, x, y, "#e5cc80", "rgba(15,19,25,0.82)")); },
        // (a light of a map's layer: with the gems' lights, laid after the night, drawDaylight)
        light: (x: number, y: number, reach: number, rgb: string, strong = 1, flat = 1) => { if (toolLights.current.length < 120) toolLights.current.push({ x, y, rgb, reach, flat, strong }); },
      };
      picnicDraw.current?.(frame);
      boatsDraw.current?.(frame);
      crossingsDraw.current?.(frame);
      springsDraw.current?.(frame);
      relayDraw.current?.(frame);
      if (placeRef.current === "farm") farmDraw.current?.(frame);
      if (placeRef.current === "farm") wellGiftDraw.current?.(frame);   // ── gifts: well ── (the light at the well as a moon flask is poured)
      if (placeRef.current === "forest") forestDraw.current?.(frame);
      if (placeRef.current === "mountain") treesDraw.current?.(frame);   // ── felling ──
      if (placeRef.current === "mountain") streamDraw.current?.(frame);
      fieldworkDraw.current?.(frame);
      bugsDraw.current?.(frame);
      giantDraw.current?.(frame);
      boardDraw.current?.(frame);
      mineDraw.current?.(frame);   // ── mining ── (cracks on a rock being struck, a swing, what a peek said)
      // the pots of food that stand about, wherever they were set down
      cookDraw.current?.(frame);
      // what has been dropped on the ground, on whichever map
      groundDraw.current?.(frame);
      // ── the bridge built by hand ── (the pile of stone by the uncle's shop, and the sign at the bridge's foot)
      bridgeDraw.current?.(frame);
      // ── the lamp relay ── (the farm's brazier, the board by each fire, the lamp posts dark and lit, and what the night brings out)
      lampsHooks.current?.draw(frame);
      // ── the pasture ── (its buildings, animals, eggs, Uncle Popoto, the gate; and the hay wagon on whichever map it is)
      pastureHooks.current?.draw(frame);
    }
    if (scenery && placeRef.current === "farm" && !F2) for (const p of FARM_PROPS) {
      const c = project({ x: p.x + 0.5, y: p.y + 0.62 });
      if (!onScreen(c) || !scenery.has(p.kind)) continue;
      if (p.kind === "storebox") {
        // a chest of the farm's (lib/town/box's MORE_CHESTS) drawn as the plaza's: its picture as big as my box, its lid
        // up while my panel is open and I stand by this one; where it is on the screen, for taps (the one nearer me)
        const k = v.s * (PROP_K.storebox ?? 1), near = (t: { x: number; y: number }) => (mine ? Math.hypot(t.x + 0.5 - mine.pos.x, t.y + 0.5 - mine.pos.y) : Infinity);
        const closed = boxSprite(boxSlots.current), by = !!mine && Math.max(Math.abs(Math.floor(mine.pos.x) - p.x), Math.abs(Math.floor(mine.pos.y) - p.y)) <= BOX.reach;
        const opened = boxShown.current && by, name = scenery.has(closed) ? (opened && scenery.has(boxSprite(boxSlots.current, true)) ? boxSprite(boxSlots.current, true) : closed)
          : (opened && scenery.has("storeboxOpen") ? "storeboxOpen" : "storebox");
        const hit = scenery.has(closed) ? closed : "storebox", [w, h] = scenery.sizeOf(hit), [ax, ay] = scenery.anchorOf(hit);
        if (!storeBox.current?.at || near(p) < near(storeBox.current.at)) storeBox.current = { x0: c.x - ax * k, y0: c.y - ay * k, x1: c.x + (w - ax) * k, y1: c.y + (h - ay) * k, at: { x: p.x, y: p.y } };
        things.push({ depth: p.x + p.y + 1, draw: () => scenery.drawProp(ctx, name, c.x, c.y, k, dpr) });
        continue;
      }
      const art = shown(scenery, p);
      things.push({ depth: p.x + p.y + 1, draw: () =>
        scenery.drawProp(ctx, art, c.x, c.y, v.s * (PROP_K[art] ?? 1), dpr, 0, false, swayOf(p, now)) });
    }
    // Pumpkins (lib/town/decor): carved ones about the town in their season, great ones on the farm.
    if (scenery) for (const d of DECOR) {
      if ((d.carved && !carvingNow) || !scenery.has(d.art) || (T2 && placeOf(d.x, d.y) === "town")) continue;
      // (from the city, nothing of another map's)
      if (CITY && placeRef.current === "town" && placeOf(d.x, d.y) !== null) continue;
      const c = project(d);
      if (!onScreen(c)) continue;
      things.push({ depth: d.x + d.y, draw: () => scenery.drawProp(ctx, d.art, c.x, c.y, v.s * (PROP_K[d.art] ?? 1), dpr, 0, !!d.mirror) });
    }
    // The forest, beyond the north gate (a map of its own): its trees, bamboo and rocks, what lies and grows under
    // them, the camp and its fire, the great tree and the waterfall.
    if (scenery && placeRef.current === "forest") {
      // (whatever tall stands in front of me is drawn faint, so that nobody is lost to their own sight in the woods)
      const me = mine ? { at: project(mine.pos), depth: mine.pos.x + mine.pos.y } : null;
      const faint = (name: string, c: Vec, k: number, depth: number) => {
        if (!me || depth <= me.depth) return false;
        const [w, h] = scenery.sizeOf(name);
        return h * k > 60 * v.s && Math.abs(c.x - me.at.x) < (w / 2) * k && c.y - h * k < me.at.y - 12 * v.s;
      };
      const stand = (name: string, c: Vec, k: number, depth: number, draw: () => void) => things.push({ depth, draw: () => {
        const dim = faint(name, c, k, depth);
        if (dim) ctx.globalAlpha = 0.38;
        draw();
        if (dim) ctx.globalAlpha = 1;
      } });
      for (const p of FOREST_PROPS) {
        if (p.kind === "flowers") continue;
        const c = project({ x: p.x + 0.5, y: p.y + 0.62 });
        if (!shadeNear(c)) continue;
        const art = artOf(p), name = scenery.has(art) ? art : scenery.has(p.kind) ? p.kind : FOREST_STAND_IN[p.kind];
        if (!name || !scenery.has(name)) continue;
        if (wildMake.current && p.kind !== "campfire") wildStood.current.push({ name, x: p.x + 0.5, y: p.y + 0.62, k: PROP_K[name] ?? 1 });
        if (!onScreen(c)) continue;
        const k = v.s * (PROP_K[name] ?? 1);
        stand(name, c, k, p.x + p.y + 1, () => {
          scenery.drawProp(ctx, name, c.x, c.y, k, dpr, 0, false, swayOf(p, now));
          if (p.kind === "campfire") drawFlames(ctx, c.x, c.y - 7 * v.s, v.s, now);
          // a log by the fire is sat on like a bench: where it is on the screen, a little larger, for taps and the cursor
          if (p.kind === "logseat") {
            const [w, h] = scenery.sizeOf(name), [ax, ay] = scenery.anchorOf(name), pad = 8;
            benchBoxes.current.push({ i: benchIndex.get(p) ?? -1, x0: c.x - ax * k - pad, y0: c.y - ay * k - pad, x1: c.x + (w - ax) * k + pad, y1: c.y + (h - ay) * k + pad, depth: p.x + p.y });
          }
        });
      }
      // the woods beyond the forest's south edge, which its gate is in: trees to look at, where no map is
      for (const p of BEYOND_PROPS.south) {
        const c = project({ x: p.x + 0.5, y: p.y + 0.62 });
        if (!onScreen(c)) continue;
        const name = scenery.has(p.kind) ? p.kind : FOREST_STAND_IN[p.kind] ?? p.kind;
        if (scenery.has(name)) stand(name, c, v.s, p.x + p.y + 1, () => scenery.drawProp(ctx, name, c.x, c.y, v.s, dpr, 0, false, swayOf(p, now)));
      }
      if (scenery.has("greattree")) {
        if (wildMake.current) wildStood.current.push({ name: "greattree", x: GREAT_TREE.x + GREAT_TREE.w - 0.1, y: GREAT_TREE.y + GREAT_TREE.h - 0.1, k: PROP_K.greattree ?? 1 });
        const c = project({ x: GREAT_TREE.x + GREAT_TREE.w - 0.1, y: GREAT_TREE.y + GREAT_TREE.h - 0.1 }), k = v.s * (PROP_K.greattree ?? 1);
        stand("greattree", c, k, GREAT_TREE.x + GREAT_TREE.y + GREAT_TREE.w + GREAT_TREE.h - 1, () => scenery.drawProp(ctx, "greattree", c.x, c.y, k, dpr));
      }
      if (scenery.has("waterfall")) {
        const c = project(WATERFALL);
        things.push({ depth: WATERFALL.x + WATERFALL.y, draw: () => scenery.drawProp(ctx, "waterfall", c.x, c.y, v.s * (PROP_K.waterfall ?? 1), dpr, reducedRef.current ? 0 : now) });
      }
    }
    // The woods beyond the town's north edge, which the path runs on into: trees to look at, where no map is.
    if (scenery && placeRef.current === "town" && !CITY) for (const p of BEYOND_PROPS.north) {
      const c = project({ x: p.x + 0.5, y: p.y + 0.62 });
      if (!onScreen(c)) continue;
      const name = scenery.has(p.kind) ? p.kind : FOREST_STAND_IN[p.kind] ?? p.kind;
      if (scenery.has(name)) things.push({ depth: p.x + p.y + 1, draw: () => scenery.drawProp(ctx, name, c.x, c.y, v.s, dpr, 0, false, swayOf(p, now)) });
    }
    // The two who keep shop in front of the Popoto Shop: the uncle at his stall, the banker at his counter.
    if (scenery?.has("stall") && scenery.has("un_stand")) for (const kp of KEEPERS) {
      const uncle = kp.id === "uncle", stand = project(kp.stand), at = project(kp.at);
      if (!onScreen(stand)) continue;
      // ── Granny Twilla's clothes shop ── (behind her counter, drawn just before it so that its top hides her from the
      // waist down: lib/town/shop-room-art's keeperDepth. Her round, like the uncle's: she waves, holds up a shirt, laughs)
      if (kp.id === "granny") {
        const art = shopArtRef.current;
        if (!art || !scenery.has("gr_stand")) continue;
        const beat = reducedRef.current ? 0 : Math.floor(now / 700) % 14;
        const frame = beat === 3 ? "gr_wave" : beat === 7 || beat === 8 ? "gr_show" : beat === 12 ? "gr_laugh" : "gr_stand";
        things.push({ depth: art.keeperDepth, draw: () => {
          const size = v.s * 0.78;
          scenery.drawProp(ctx, frame, at.x, at.y, size, dpr);
          // a tap on her, or on the counter before her, opens a talk
          const [fw, fh] = scenery.sizeOf(frame), [, tall] = scenery.anchorOf("gr_stand");
          keeperBoxes.current.push({ id: kp.id, x0: at.x - (fw / 2) * size, y0: at.y - fh * size, x1: at.x + (fw / 2) * size, y1: at.y + 24 * v.s });
          const th = words.current.th;
          signs.push(() => label(ctx, th ? "ยายทวิลล่า" : "Granny Twilla", at.x, at.y - tall * size - 10, "#e5cc80", "rgba(15,19,25,0.82)"));
        } });
        continue;
      }
      // (the editor's town has their shop and counter in it: only themselves here)
      if (!T2) things.push({ depth: kp.stand.x + kp.stand.y, draw: () => scenery.drawProp(ctx, uncle ? "stall" : "bankdesk", stand.x, stand.y, v.s, dpr) });
      // Each has a little round of its own, by the clock: mostly standing; the uncle waves, holds up his wares and
      // laughs, the banker writes in his ledger, holds up a coin and bows.
      const beat = reducedRef.current ? 0 : Math.floor(now / 700) % 14;
      const frame = uncle
        ? (beat === 3 ? "un_wave" : beat === 7 || beat === 8 ? "un_show" : beat === 12 ? "un_laugh" : "un_stand")
        : (beat === 1 || beat === 2 ? "bk_write" : beat === 6 ? "bk_coin" : beat === 10 ? "bk_bow" : "bk_stand");
      things.push({ depth: kp.at.x + kp.at.y, draw: () => {
        // both came out about one and a half times a builder's size: drawn down to a popoto's
        const size = v.s * (uncle ? 0.78 : 0.72);
        scenery.drawProp(ctx, frame, at.x, at.y, size, dpr);
        // a tap on either of them, the popoto or what it stands at, opens a talk
        const [fw, fh] = scenery.sizeOf(frame), [sw, sh] = T2 ? [0, 0] : scenery.sizeOf(uncle ? "stall" : "bankdesk"), there = T2 ? at : stand;
        keeperBoxes.current.push({ id: kp.id,
          x0: Math.min(at.x - (fw / 2) * size, there.x - (sw / 2) * v.s), y0: Math.min(at.y - fh * size, there.y - sh * v.s),
          x1: Math.max(at.x + (fw / 2) * size, there.x + (sw / 2) * v.s), y1: Math.max(at.y, there.y) });
        const [, tall] = scenery.anchorOf(uncle ? "un_stand" : "bk_stand");
        const th = words.current.th;
        signs.push(() => label(ctx, uncle ? (th ? "ลุงขายของ" : "Uncle's stall") : (th ? "นายธนาคาร" : "The banker"), at.x, at.y - tall * size - 10,
          "#e5cc80", "rgba(15,19,25,0.82)"));
      } });
    }
    // The trade board: the members' notices to sell and to want, on its own in the plaza: a market board of its own
    // (pinned notes, goods tags, coins on its shelf), the Popoto Board's size, with its name over it
    tradeBoardBox.current = null;
    // (the editor's town's boards are its own pictures: their places on the screen, for taps, and their names)
    const board2 = (i: number) => (art2 && i >= 0 ? art2.boxOf(i, iso2, v.s) : null);
    const trade2 = T2 ? board2(T2_TRADE_THING) : null;
    if (trade2) {
      tradeBoardBox.current = trade2;
      const due = keeper?.notices()?.due ?? 0;
      signs.push(() => label(ctx, words.current.th ? "บอร์ดซื้อขาย" + (due > 0 ? " · " + due : "") : "Trade board" + (due > 0 ? " · " + due : ""), (trade2.x0 + trade2.x1) / 2, trade2.y0 - 12 * v.s, "#bfe3a0", "rgba(15,19,25,0.82)", null));
    } else if (!T2 && scenery?.has("tradeBoard")) {
      const feet = project({ x: TRADE_BOARD.x + TRADE_BOARD.w * 0.8, y: TRADE_BOARD.y + TRADE_BOARD.h * 0.8 });
      things.push({ depth: TRADE_BOARD.x + TRADE_BOARD.y + TRADE_BOARD.w + TRADE_BOARD.h - 1, draw: () => scenery.drawProp(ctx, "tradeBoard", feet.x, feet.y, v.s, dpr) });
      const [w, h] = scenery.sizeOf("tradeBoard");
      tradeBoardBox.current = { x0: feet.x - (w / 2) * v.s, y0: feet.y - h * v.s, x1: feet.x + (w / 2) * v.s, y1: feet.y };
      const y = feet.y - (h + 12) * v.s, due = keeper?.notices()?.due ?? 0;
      signs.push(() => label(ctx, words.current.th ? `บอร์ดซื้อขาย${due > 0 ? ` · ${due}` : ""}` : `Trade board${due > 0 ? ` · ${due}` : ""}`, feet.x, y, "#bfe3a0", "rgba(15,19,25,0.82)", null));
    }
    // The editor's farm's two vegetable vending machines are the same board (makoto's word: lib/town/farm2's
    // F2_TRADE_BOARDS): its name over each that is on the screen, and where it is for a tap (its picture, at least a
    // finger's width across)
    farmTradeBoxes.current = [];
    if (artF) {
      const due = keeper?.notices()?.due ?? 0, name = words.current.th ? `บอร์ดซื้อขาย${due > 0 ? ` · ${due}` : ""}` : `Trade board${due > 0 ? ` · ${due}` : ""}`;
      for (const b of F2_TRADE_BOARDS) {
        const box = artF.boxOf(b.thing, iso2, v.s);
        if (!box || box.x1 < 0 || box.x0 > cw || box.y1 < 0 || box.y0 > ch) continue;
        const mid = (box.x0 + box.x1) / 2, half = Math.max(22, (box.x1 - box.x0) / 2);
        farmTradeBoxes.current.push({ x0: mid - half, y0: Math.min(box.y0, box.y1 - 44), x1: mid + half, y1: box.y1 });
        signs.push(() => label(ctx, name, mid, box.y0 - 12 * v.s, "#bfe3a0", "rgba(15,19,25,0.82)", null));
      }
    }
    // The Popoto Board: the town's news and its vote, standing north of the fountain.
    boardBox.current = null;
    const popo2 = T2 ? board2(T2_BOARD_THING) : null;
    if (popo2) {
      boardBox.current = popo2;
      const x = (popo2.x0 + popo2.x1) / 2, y = popo2.y0 - 12 * v.s;
      signs.push(() => {
        label(ctx, "Popoto Board", x, y, "#e5cc80", "rgba(15,19,25,0.82)", popotoImg.current);
        if (!boardNews.current) return;
        const bob = reducedRef.current ? 0 : Math.sin(now / 260) * 2.5;
        ctx.beginPath();
        ctx.arc(x + 62, y - 9 + bob, 8, 0, Math.PI * 2);
        ctx.fillStyle = "#e5cc80";
        ctx.fill();
        ctx.font = "800 11px " + fontRef.current;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#151a22";
        ctx.fillText("!", x + 62, y - 8.5 + bob);
      });
    } else if (!T2 && scenery?.has("board")) {
      const feet = project({ x: BOARD.x + BOARD.w * 0.8, y: BOARD.y + BOARD.h * 0.8 });
      things.push({ depth: BOARD.x + BOARD.y + BOARD.w + BOARD.h - 1, draw: () => {
        scenery.drawProp(ctx, "board", feet.x, feet.y, v.s, dpr);
        // The news, written on its paper (too small to read when far off)
        if (v.s >= 1.1) {
          const th = words.current.th;
          ctx.save();
          ctx.translate(feet.x, feet.y);
          ctx.scale(v.s, v.s);
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "#5b3b22";
          ctx.font = `800 7.5px ${fontRef.current}`;
          ctx.fillText("Popoto Shop", 8, -67);
          ctx.font = `600 6px ${fontRef.current}`;
          ctx.fillText(th ? "กำลังสร้าง" : "being built", 8, -58);
          ctx.fillText(etaShort(BUILDING, new Date(wall), th), 8, -50);
          ctx.restore();
        }
        const [w, h] = scenery.sizeOf("board");
        boardBox.current = { x0: feet.x - (w / 2) * v.s, y0: feet.y - h * v.s, x1: feet.x + (w / 2) * v.s, y1: feet.y };
        const y = feet.y - (h + 12) * v.s;
        signs.push(() => {
          label(ctx, "Popoto Board", feet.x, y, "#e5cc80", "rgba(15,19,25,0.82)", popotoImg.current);
          if (!boardNews.current) return;
          // not voted yet: a small "!" bobbing beside the sign
          const bob = reducedRef.current ? 0 : Math.sin(now / 260) * 2.5;
          ctx.beginPath();
          ctx.arc(feet.x + 62, y - 9 + bob, 8, 0, Math.PI * 2);
          ctx.fillStyle = "#e5cc80";
          ctx.fill();
          ctx.font = `800 11px ${fontRef.current}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "#151a22";
          ctx.fillText("!", feet.x + 62, y - 8.5 + bob);
        });
      } });
    }
    // (v336) Loy Krathong on the editor's town: the stall beside the Popoto Board while the edition is on, the hall of
    // the year's krathongs once the results are out, and every floated krathong on the water (components/town/festival-map: each map its own places)
    stallBox.current = null; hallBox.current = null; riverHits.current = [];
    const fl = fest.live.current, lk = fl.f;
    if (popo2 && lk) {
      const stage = festivalStage(lk, wall);
      const fd: FestivalDraw = { ctx, s: v.s, now: wall, night: skyNow().lamps > 0.3, project, onScreen, th: words.current.th,
        phase: openPhases(lk, wall).filter((k) => k !== "results").map((k) => (words.current.th ? PHASE_NAME[k].th : PHASE_NAME[k].en)).join(" · "),
        hits: riverHits.current, picked: riverPicked.current && riverPicked.current.until > Date.now() ? riverPicked.current.id : null,
        push: (depth, draw) => things.push({ depth, draw }), sign: (draw) => signs.push(draw),
        label: (text, x, y) => label(ctx, text, x, y, "#e5cc80", "rgba(15,19,25,0.82)", null),
        note: (text, x, y) => noteBubble(ctx, text, x, y), top: (draw) => tops.push(draw),
        light: (x, y, reach, rgb, strong = 1, flat = 1) => { if (toolLights.current.length < 220) toolLights.current.push({ x, y, rgb, reach, flat, strong }); },
        after: (draw) => { if (festAfter.current.length < 300) festAfter.current.push(draw); } };
      if (stage === "on" || stage === "coming") stallBox.current = drawFestivalStall(fd);
      if (fl.awards?.length && hallUp(lk, wall)) hallBox.current = drawFestivalHall(fd, fl.awards);
      if (fl.river.length) drawKrathongRiver(fd, fl.river);
    }
    // Road works closing the north path, a popoto waving its flag there (the east path's are finished: it leads to the farm).
    if (scenery?.has("roadworks")) for (const w of ROADWORKS) {
      const c = project({ x: w.x, y: w.y + 0.2 });
      if (!onScreen(c)) continue;
      const flag = w.arm === "N" ? project({ x: w.x + 1.5, y: 1.85 }) : project({ x: 62.15, y: w.y + 1.5 });
      things.push({ depth: w.x + w.y + 0.2, draw: () => {
        scenery.drawProp(ctx, "roadworks", c.x, c.y, v.s, dpr, 0, w.arm === "E");
        signs.push(() => label(ctx, words.current.th ? "กำลังซ่อมทางเดิน" : "Path under repair", c.x, c.y - 150 * v.s,
          "#e5cc80", "rgba(15,19,25,0.82)", popotoImg.current));
      } });
      const t = reducedRef.current ? 0 : now;
      things.push({ depth: w.arm === "N" ? w.x + 1.5 + 1.85 : 62.15 + w.y + 1.5, draw: () =>
        scenery.drawProp(ctx, `pf${[1, 2, 3, 2][Math.floor(t / 260) % 4]}`, flag.x, flag.y, v.s * POPOTO_K, dpr, 0, w.arm === "E") });
    }
    // Birds, butterflies, cats and dogs (lib/town/critters), when the sky suits them.
    // (none of it in a room)
    const outdoors = !underRoof(placeRef.current);
    if (outdoors && scenery?.has("bird_sit")) drawLife(things, scenery, dpr, now);
    // Popoto out and about, as the hour suits (lib/town/popotos): the same on every screen.
    if (outdoors && scenery?.has("pr1")) for (const o of outingsNow(wall, forcedPopoto.current)) drawOuting(o, things);
    if (T2) fountainBox.current = board2(T2_FOUNTAIN_THING);
    else things.push({ depth: FOUNTAIN.x + FOUNTAIN.y + 2, draw: () => {
      // the basin's front edge on the bottom corner of its two-by-two tiles
      const c = project({ x: FOUNTAIN.x + FOUNTAIN.w - 0.12, y: FOUNTAIN.y + FOUNTAIN.h - 0.12 });
      if (scenery?.has("fountain")) {
        scenery.drawProp(ctx, "fountain", c.x, c.y, v.s, dpr, reducedRef.current ? 0 : now);
        const [fw, fh] = scenery.sizeOf("fountain");
        fountainBox.current = { x0: c.x - (fw / 2) * v.s, y0: c.y - fh * v.s, x1: c.x + (fw / 2) * v.s, y1: c.y };
      } else drawFountain(ctx, now);
    } });
    gathering.current.clear();   // ── gifts: well ──
    // ── the cloud ram's flock ── (where every lamb is this frame, before anybody is put in order to be drawn)
    if (stay && !mapRef.current) tickFlocks(stay, now, dt);
    if (stay) {
      // (whoever is under the cooking yard's roof is not seen from outside it, nor their name)
      const roofOn = KITCHEN.stage === 2 && (T2 || !!scenery?.has("kitchenHouse")) && roofRef.current >= 1;
      for (const a of stay.avatars.values()) {
        if (a.byeAt !== undefined || (roofOn && onYard(Math.floor(a.pos.x), Math.floor(a.pos.y)))) continue;
        // ── the pasture ── (nor whoever is inside a barn whose roof is on for me: lib/town/pasture's BARNS)
        if (placeRef.current === "farm" && pastureHooks.current?.hides(a.pos.x, a.pos.y)) continue;
        // (from the city, nobody on another map: its woods are seen where they stand)
        if (CITY && placeRef.current === "town" && placeOf(a.pos.x, a.pos.y) !== "town") continue;
        things.push({ depth: depthOf(a), draw: () => drawAvatar(ctx, a, false, names, boxes, !live, wall, now, dpr) });
        const pet = petOf(a, dt);
        if (pet) things.push({ depth: pet.at.x + pet.at.y, draw: () => drawPet(ctx, pet, now) });
        // ── gifts: well ── (under rain, the empty bucket of whoever a rain frog follows gathers it: drawHeld draws it)
        if (pet?.name === "famFrog" && rainGathers(a)) gathering.current.set(a.info.id, null);
      }
    }
    if (mine) things.push({ depth: depthOf(mine), draw: () => drawAvatar(ctx, mine, true, names, boxes, false, wall, now, dpr) });
    // ── the cloud ram's flock ── (lambs jumping back into the fleece, a cloud puffing away, as their riders get down; and,
    // in `next dev`, passengers who are not there: __townView.flock)
    for (const g of flockGhosts.current) if (g.info.seat) things.push({ depth: depthOf(g), draw: () => drawAvatar(ctx, g, false, names, boxes, false, wall, now, dpr) });
    // (only once the sheet is here: asking for it from here would fetch it for every page, ridden or not)
    { const kit = flockArt.current;
      if (kit && !mapRef.current) for (const g of flocks.current.leaving) {
        // (a cloud's puff where it floated, not on the ground)
        const part = popFrame(g.start, now), at = g.cloud ? { x: g.from.x, y: g.from.y - CLOUD_PUFF } : homeAt(g.from, g.to, part);
        // (a cloud leaves as the end of a jump home: the puff it goes into, shrinking)
        const name = popPicture("in", g.back, g.cloud ? 4 / 6 + part * (2 / 6) : part);
        things.push({ depth: at.y / (TILE_H / 2), draw: () => { const c = toScreen(cam.current, at, cam.current.cw, cam.current.ch); kit.drawProp(ctx, name, c.x, c.y, FLOCK_K * cam.current.s, dpr, 0, !g.right); } });
      } }
    // (`next dev`: a crowd of my own doll, each with a tool, in rows before me: __townView.crowd)
    if (process.env.NODE_ENV !== "production" && mine && crowd.current) {
      const c = crowd.current;
      for (let i = 0; i < c.n; i++) {
        const at = { x: mine.pos.x + ((i % 5) - 2) * 1.5, y: mine.pos.y + (Math.floor(i / 5) + 1) * 1.3 };
        const ghost: Avatar = { ...mine, info: { ...mine.info, id: `${mine.info.id}#${i}`, hold: c.hold, tool: c.word, sit: -1, eat: "", fish: 0 }, pos: at, path: c.walk ? [{ x: at.x + 3, y: at.y }] : [] };
        things.push({ depth: at.x + at.y, draw: () => drawAvatar(ctx, ghost, false, names, boxes, false, wall, now, dpr) });
      }
    }
    // ── gifts: farming ── (my familiar is not at my heels while it is off at work: the gnome going down a bed, drawn there by the farm's own code)
    const myPet = mine && performance.now() >= FAMILIAR_AWAY.until ? petOf(mine, dt) : null;
    if (myPet) things.push({ depth: myPet.at.x + myPet.at.y, draw: () => drawPet(ctx, myPet, now) });
    // ── gifts: well ── (…and my own, with how full it is by now)
    if (mine && myPet?.name === "famFrog" && rainGathers(mine) && rainFull.current !== null) gathering.current.set(mine.info.id, rainFull.current);
    // (a familiar whose member has gone is forgotten)
    if (pets.current.size > (stay?.avatars.size ?? 0) + 1) for (const id of pets.current.keys()) if (id !== mine?.info.id && !stay?.avatars.has(id)) pets.current.delete(id);
    // ── to come ── (what stands on the preview's maps: its own module adds it to what is drawn, back to front with the rest)
    const more = moreArt.current;
    const moreFrame: MoreFrame | null = more ? {
      ctx, things, signs, project, onScreen, s: v.s, cw, ch, dpr, now, scenery: scenery ?? null, still: reducedRef.current, th: words.current.th, place: placeRef.current,
      me: mine ? { id: mine.info.id, x: mine.pos.x, y: mine.pos.y } : null,
      others: stay ? [...stay.avatars.values()].filter((a) => a.byeAt === undefined).map((a) => ({ id: a.info.id, x: a.pos.x, y: a.pos.y })) : [],
      lamps: skyNow().lamps,
      box: { slots: boxSlots.current, open: boxShown.current },
      label: (text, x, y, icon) => label(ctx, text, x, y, "#e5cc80", "rgba(15,19,25,0.82)", icon ? popotoImg.current : null),
      flames: (x, y, k) => drawFlames(ctx, x, y, k, now),
      glow: (x, y, r, rgb, alpha, flat) => glowAt(ctx, x, y, r, rgb, alpha, flat),
      sway: (p) => swayOf(p, now),
      shade: wildMake.current && placeRef.current === "mountain" ? (name, at, k, mirror) => { if (shadeNear(project(at))) wildStood.current.push({ name, x: at.x, y: at.y, k, mirror }); } : undefined,
      benches: benchBoxes.current, benchOf: (p) => benchIndex.get(p) ?? -1, keepers: keeperBoxes.current,
    } : null;
    if (more && moreFrame) more.things(moreFrame);
    things.sort((a, b) => a.depth - b.depth);
    if (world3d.current) {
      // Every standing thing a piece of the bridge's sheet, in its turn; then the 3D town's picture of the whole world,
      // laid on the town's own canvas for what is drawn over everything.
      const cap = capRef.current!, town = hdTowns.current[placeRef.current as HdPlace];
      const t0 = performance.now();
      for (const t of things) cap.thing(t.depth, t.draw);
      cap.end();
      const t1 = performance.now();
      try {
        const clock = new Date(Date.now() + 7 * 3600_000), sheet = dollSheet.current;
        const stands: Stand[] = dollsDrawn.current.filter((d) => d.cast).map((d) => ({ img: sheet!, sx: (d.cell % DOLL_CELLS.cols) * DOLL_CELLS.w * dollQ.current, sy: Math.floor(d.cell / DOLL_CELLS.cols) * DOLL_CELLS.h * dollQ.current, w: DOLL_CELLS.w * dollQ.current, h: DOLL_CELLS.h * dollQ.current, ax: (DOLL_CELLS.w / 2) * dollQ.current, ay: DOLL_CELLS.foot * dollQ.current, k: 1 / dollQ.current, x: d.a.pos.x, y: d.a.pos.y }));
        const pic = town!.renderWorld({ cx: v.cx, cy: v.cy, s: v.s, cw, ch, dpr, min: hdMinute.current ?? clock.getUTCHours() * 60 + clock.getUTCMinutes(), stands, sec: swaying?.sec, me: swaying?.me }, effects.current?.rain ?? 0, cap.floor, cap.atlas, cap.cards, sheet, placeRef.current === "town" ? !!art2?.solid : !!artF?.solid);
        ctx.drawImage(pic, 0, 0, cw, ch);
        // (`?hdstats=1`: where a frame's time goes, told every two seconds)
        if (hdStats.current && now - hdStats.current.at > 2000) {
          hdStats.current.at = now;
          const runs = cap.cards.reduce((n, c, i) => n + (i === 0 || !!c.actor || !!cap.cards[i - 1].actor || (c.sprite?.img ?? null) !== (cap.cards[i - 1].sprite?.img ?? null) ? 1 : 0), 0);
          console.info(`[Cash Town] 3D world: things ${things.length}, cards ${cap.cards.length} (plain ${cap.cards.filter((c) => c.sprite).length}, walkers ${cap.cards.filter((c) => c.actor).length}), runs ${runs}, sheet ${cap.atlas.width}x${cap.atlas.height}, capture ${(t1 - t0).toFixed(1)} ms, world ${(performance.now() - t1).toFixed(1)} ms`);
        }
        if (cap.lost) console.warn("[Cash Town] 3D world: no room on the sheet for", cap.lost, "things this frame");
      } catch (e) { hd3d.current = false; console.warn("[Cash Town] 3D world stopped", e); }
    } else for (const t of things) t.draw();
    // The weather (lib/town/weather), then the time of day: the town multiplied by the
    // sky's colour, then the lamps' light.
    drawWeather(ctx, cw, ch, now, dt);
    drawDaylight(ctx, cw, ch, now);
    drawSnow(ctx, cw, ch, now, dt);
    // ── to come ── (the preview's own lights, after the sky has had its say)
    if (more && moreFrame) more.lights(moreFrame);
    for (const sign of signs) sign();
    saidLayer.current?.begin();
    layPlates(now);
    for (const n of names) n();
    for (const t of tops) t();
    saidLayer.current?.end();
    // ── to come ── (and the cave's dark, over everything: names too)
    if (more && moreFrame) more.darkness(moreFrame);
    hits.current = boxes;
    // Through a gate: the other map comes up out of the dark.
    const since = now - warpedAt.current, coming = since < 450 && !reducedRef.current;
    if (coming) {
      ctx.fillStyle = `rgba(10,13,18,${(1 - since / 450).toFixed(3)})`;
      ctx.fillRect(0, 0, cw, ch);
    }
    // (what is said on the page comes up with it)
    if (saidRootRef.current) saidRootRef.current.style.opacity = coming ? (since / 450).toFixed(3) : "";
    placeCursor(now);
  }

  function drawBuilding(ctx: CanvasRenderingContext2D, b: Building, signs: Array<() => void>) {
    const k = cam.current.s;
    const H = b.height * k;
    const top = project({ x: b.x, y: b.y });
    const right = project({ x: b.x + b.w, y: b.y });
    const bottom = project({ x: b.x + b.w, y: b.y + b.h });
    const left = project({ x: b.x, y: b.y + b.h });
    const up = (p: Vec) => ({ x: p.x, y: p.y - H });
    const lit = hover.current?.id === b.id;
    // Right wall, left wall, roof.
    poly(ctx, [right, bottom, up(bottom), up(right)], b.colors[1]);
    poly(ctx, [left, bottom, up(bottom), up(left)], b.colors[2]);
    poly(ctx, [up(top), up(right), up(bottom), up(left)], lit ? lighten(b.colors[0]) : b.colors[0]);
    // A door on the left wall, facing the plaza.
    const door = mid(left, bottom);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(door.x - 7 * k, door.y - 22 * k, 14 * k, 18 * k);
    // The sign.
    const roof = mid(up(top), up(bottom));
    signs.push(() => label(ctx, `${b.icon} ${words.current.th ? b.name.th : b.name.en}`, roof.x, roof.y - 14,
      lit ? "#e5cc80" : "#e3e8ef", "rgba(15,19,25,0.82)"));
  }

  function drawTree(ctx: CanvasRenderingContext2D, t: Vec) {
    const k = cam.current.s;
    const c = project({ x: t.x + 0.5, y: t.y + 0.5 });
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 16 * k, 7 * k, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#5b4130";
    ctx.fillRect(c.x - 3 * k, c.y - 26 * k, 6 * k, 26 * k);
    ctx.fillStyle = "#2f6b4f";
    ctx.beginPath();
    ctx.arc(c.x, c.y - 36 * k, 18 * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3d8562";
    ctx.beginPath();
    ctx.arc(c.x - 5 * k, c.y - 41 * k, 9 * k, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawFountain(ctx: CanvasRenderingContext2D, now: number) {
    const k = cam.current.s;
    const c = project({ x: FOUNTAIN.x + FOUNTAIN.w / 2, y: FOUNTAIN.y + FOUNTAIN.h / 2 });
    const rx = FOUNTAIN.w * (TILE_W / 2) * k * 0.92, ry = FOUNTAIN.h * (TILE_H / 2) * k * 0.92;
    ctx.fillStyle = "#59606e";
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2f6f9a";
    ctx.beginPath();
    ctx.ellipse(c.x, c.y - 2 * k, rx * 0.8, ry * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    const t = reducedRef.current ? 0.5 : (now / 900) % 1;
    ctx.strokeStyle = `rgba(160,210,240,${0.5 - t * 0.5})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y - 2 * k, rx * 0.8 * t, ry * 0.8 * t, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#8fc3e6";
    ctx.fillRect(c.x - 2 * k, c.y - 30 * k, 4 * k, 28 * k);
  }

  /** The bench somebody is sitting on (not just walking away from it), if any. */
  function seatOf(a: Avatar) {
    const i = a.info.sit ?? -1;
    return i >= 0 && !a.path.length ? BENCHES[i] : undefined;
  }

  /** The place at one of the cooking yard's tables somebody is sitting at (not just walking away from it), if any. */
  function tableSeatOf(a: Avatar) {
    return a.path.length ? undefined : yardSeat(a.info.sit);
  }

  /** Whether somebody is sitting, on a bench, at a table or on the ground (not while walking off). */
  function sitting(a: Avatar) {
    return !!seatOf(a) || !!tableSeatOf(a) || ((a.info.sit ?? -1) === SIT_HERE && !a.path.length);
  }

  /**
   * On a casino sofa, how far a sitter's name and title go down to clear the plates of whoever sits to their left (the
   * owner, 2026-10-27: three on one sofa, their names on one another): the plates step down the sofa, seat by seat.
   */
  function sofaDrop(a: Avatar): number {
    const seat = sitting(a) && !a.path.length ? sofaSeatAt(a.pos) : 0;
    if (!seat) return 0;
    const live = sessionRef.current, sofa = CASINO_SOFA_SEATS[seat - 1].sofa, people = live ? [live.self, ...live.people] : [a];
    let bottom = -Infinity;
    for (let i = 0; i < seat; i++) {
      if (CASINO_SOFA_SEATS[i].sofa !== sofa) continue;
      const who = i === seat - 1 ? a : people.find((o) => sitting(o) && !o.path.length && sofaSeatAt(o.pos) === i + 1);
      if (!who) continue;
      // (a plate a line of 18 under the name's, as the drawing lays them; the name's own line where it would be)
      const top = project(CASINO_SOFA_SEATS[i].at).y, at = Math.max(top, bottom);
      if (i === seat - 1) return at - top;
      const id = who === live?.self ? ranksRef.current.me : who.info.id;
      bottom = at + (ranksRef.current.titles[id] || (ranksRef.current.ranks[id] ?? 0) > 0 ? 36 : 18);
    }
    return 0;
  }

  /** Where somebody is drawn in the back-to-front order. */
  /**
   * Where somebody's familiar is now (lib/town/gifts: what the room was told follows them): it trails a little way
   * behind its member, catches up when they stand, and is beside them at once after a gate. Nothing of the game hangs
   * on where it is: each page walks the familiars it draws by itself.
   */
  function petOf(a: Avatar, dt: number): { at: Vec; right: boolean; moving: boolean; name: IconName; swims?: boolean; perched?: boolean; back?: boolean } | null {
    const name = a.info.pet;
    if (!name || !name.startsWith("fam") || (!(name in ICON_ATLAS.icons) && name !== RAM) || a.byeAt !== undefined) { pets.current.delete(a.info.id); return null; }
    // ── gifts: forest ── (a moss stag is ridden: it is under its member and drawn with them, see drawAvatar; here only
    // which way it goes is kept. Sat down, or got down to walk beside it, it follows like any familiar)
    if (rides(name, sitting(a) || !!a.info.seat, a.info.afoot)) {
      const at = pets.current.get(a.info.id) ?? { x: a.pos.x, y: a.pos.y, right: true }, mx = a.pos.x - at.x, my = a.pos.y - at.y;
      if (Math.abs(mx - my) > 0.01) at.right = mx - my > 0;
      at.x = a.pos.x; at.y = a.pos.y;
      pets.current.set(a.info.id, at);
      return null;
    }
    let p = pets.current.get(a.info.id);
    if (!p || Math.hypot(a.pos.x - p.x, a.pos.y - p.y) > 5) { p = { x: a.pos.x - 0.55, y: a.pos.y + 0.3, right: true }; pets.current.set(a.info.id, p); }
    // ── gifts: fishing ── the otter keeps by its member's float while their line is in the water, swimming round it
    // (what the room was told: which familiar follows them, and what their rod is doing)
    const rod = name === "famOtter" ? rodOf(a, a === sessionRef.current?.self) : null;
    if (rod && rod.state !== "ready") {
      const turn = reducedRef.current ? 0.6 : performance.now() / 1300 + a.info.id.charCodeAt(0);
      const tx = rod.float.x - 0.5 + Math.cos(turn) * 0.6 - p.x, ty = rod.float.y - 0.5 + Math.sin(turn) * 0.6 - p.y, far = Math.hypot(tx, ty), go = Math.min(far, 5 * dt);
      if (far > 0.001) { p.x += (tx / far) * go; p.y += (ty / far) * go; if (Math.abs(tx - ty) > 0.02) p.right = tx - ty > 0; }
      return { at: { x: p.x, y: p.y }, right: p.right, moving: far > 0.9, name: name as IconName, swims: far <= 0.9 };
    }
    // ── gifts: forest ── (my own familiar sent to fetch: it runs to the place, stays a moment, and runs back to my heels)
    // ── felling ── (a woodpecker flies to the nearest grown tree about its member and clings to its trunk, a little
    // in front of it so that the tree is drawn behind: components/town/TownTrees says which tree)
    const perch = name === "famWoodpecker" ? perchOf.current?.(a.pos) ?? null : null;
    if (perch) {
      const tx = perch.x + 0.55 - p.x, ty = perch.y + 0.55 - p.y, far = Math.hypot(tx, ty), go = Math.min(far, 7 * dt);
      if (far > 0.001) { p.x += (tx / far) * go; p.y += (ty / far) * go; if (far > 0.12 && Math.abs(tx - ty) > 0.02) p.right = tx - ty > 0; }
      return { at: { x: p.x, y: p.y }, right: far > 0.12 ? p.right : false, moving: far > 0.12, name: name as IconName, perched: far <= 0.12 };
    }
    const sent = a.info.id === me.id && petErrand.current && performance.now() < petErrand.current.until ? petErrand.current : null;
    // ── the lotus boat ── (its member aboard: a familiar that cannot fly waits on the dock; one that flies keeps by them over the water)
    const boat = ridingBoat(a.info.id), wait = boat && !FLIERS.has(name) ? BOAT_ROUTES[boat.site]?.dock : null;
    const goal = sent ?? (wait ? { x: wait[0] + 0.5, y: wait[1] + 0.5 } : a.pos);
    const dx = goal.x - p.x, dy = goal.y - p.y, d = Math.hypot(dx, dy), gap = sent ? 0.08 : name === STAG ? 1.15 : 0.72;
    if (sent && d <= gap + 0.05) sent.until = Math.min(sent.until, performance.now() + 160);
    let moving = false;
    if (d > gap) {
      const go = Math.min(d - gap, (sent ? 11 : d > 1.6 ? 9 : 4.4) * dt);
      p.x += (dx / d) * go; p.y += (dy / d) * go;
      moving = go > 0.004;
      // (which way it looks: the way it goes across the screen)
      if (Math.abs(dx - dy) > 0.05) p.right = dx - dy > 0;
    }
    return { at: { x: p.x, y: p.y }, right: p.right, moving, name: name as IconName, ...(name === STAG ? { back: facings.current.get(a.info.id)?.view === "back" } : {}) };
  }
  /** When the helpers' fairy last mended a beat on this screen (TownGardenHelp says so): she waves her wand a moment. */
  const mendAt = useRef(-1e9);
  useEffect(() => { const on = () => { mendAt.current = performance.now(); }; window.addEventListener("town:fairy-mend", on); return () => window.removeEventListener("town:fairy-mend", on); }, []);
  /** A familiar at its place: its picture out of the icons', turned the way it goes, hopping as it runs (a butterfly flies and never lands). */
  function drawPet(ctx: CanvasRenderingContext2D, pet: { at: Vec; right: boolean; moving: boolean; name: IconName; swims?: boolean; perched?: boolean; back?: boolean }, now: number) {
    const img = iconImg.current;
    // ── the pasture ── (a cloud ram not ridden, its rider sat down: at their heels, smaller; its stand-in only while its picture comes)
    if ((pet.name as string) === RAM) { const c = project({ x: pet.at.x + 0.5, y: pet.at.y + 0.5 }); if (onScreen(c)) drawRam(ctx, ramKit(), c, cam.current.s * 0.6, pet.right, 0, now, pet.moving && !reducedRef.current); return; }
    // ── gifts: forest ── (a moss stag walked beside: the same stag at the same size as under its rider, walking at their pace)
    const stag = pet.name === STAG ? stagKit() : null;
    if (stag) { const c = project({ x: pet.at.x + 0.5, y: pet.at.y + 0.5 }); if (onScreen(c)) drawStag(ctx, stag, c, cam.current.s, pet.right, pet.moving && !reducedRef.current ? "walk" : "idle", reducedRef.current ? 0 : now, !!pet.back); return; }
    if (!img?.complete || !img.naturalWidth) return;
    const c = project({ x: pet.at.x + 0.5, y: pet.at.y + 0.5 });
    if (!onScreen(c)) return;
    const [x, y, w, h] = ICON_ATLAS.icons[pet.name], sc = cam.current.s, k = petScale(pet.name) * sc, flies = pet.name === "famButterfly" || /* mining */ pet.name === "famBat" || /* felling: a woodpecker flies too */ pet.name === "famWoodpecker" || FLOATERS.has(pet.name), still = reducedRef.current;
    // ── gifts: fishing ── in the water (the otter by a float): no shadow, a ring going out on the water about it, and
    // only what is above the water drawn, rocking a little
    if (pet.swims) {
      const ring = still ? 0.4 : (now / 1100) % 1, up = 0.6, rock = still ? 0 : Math.sin(now / 240) * 1.2 * sc;
      ctx.save();
      ctx.strokeStyle = `rgba(235,248,255,${(0.6 * (1 - ring)).toFixed(3)})`;
      ctx.lineWidth = Math.max(1, sc);
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, (8 + 7 * ring) * sc, (3.5 + 3 * ring) * sc, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(c.x), Math.round(c.y + rock));
      if (!pet.right) ctx.scale(-1, 1);
      ctx.drawImage(img, x, y, w, Math.round(h * up), -Math.round((w * k) / 2), -Math.round(h * up * k), Math.round(w * k), Math.round(h * up * k));
      ctx.restore();
      return;
    }
    // (a familiar with frames of its own walks or beats its wings by them, and hops less: icons-fam-pairs-*; the helpers'
    // fairy flies by four and, a moment after she mends a beat on my screen, waves her wand by two: icons-fairy-a)
    const loop = petLoop(pet.name), mending = !!loop?.mend && now - mendAt.current < 1300;
    const frame = loop ? (mending ? loop.mend![Math.floor((now - mendAt.current) / 330) % 2] : (flies || pet.moving) && !still ? loop.go[Math.floor(now / (flies ? 110 : 160)) % loop.go.length] : loop.go[0]) : null;
    const bob = still ? 0 : flies ? Math.sin(now / 260) * 3 * sc : pet.moving ? Math.abs(Math.sin(now / 95)) * (loop ? 1.5 : 3.5) * sc : 0;
    // ── gifts: well ── (a frog hops: long hops as it follows, a small glad one in the rain; components/town/frog-art)
    const frog = pet.name === "famFrog", hop = frog && !still ? frogHop(now, pet.moving, SKIES.raining()) * sc : null;
    // ── felling ── (a woodpecker on a trunk: up it, with no shadow under it, knocking at the bark now and then)
    if (pet.perched) {
      const knock = still ? 0 : Math.floor(now / 120) % 8 < 2 ? -2.5 * sc : 0;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(c.x + knock), Math.round(c.y - (TILE_H * 0.49 + 26) * sc));
      ctx.scale(-1, 1);
      ctx.drawImage(img, x, y, w, h, -Math.round((w * k) / 2), -Math.round(h * k), Math.round(w * k), Math.round(h * k));
      ctx.restore();
      return;
    }
    const lift = (flies ? 14 * sc : 0) + (hop ?? bob);
    const [fx, fy, fw, fh] = frame ? ICON_ATLAS.icons[frame] : [x, y, w, h], fk = frame ? petScale(loop!.go[0]) * sc : k;
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.beginPath();
    // (its shadow as wide as it is drawn)
    ctx.ellipse(c.x, c.y, fw * fk * (flies ? 0.22 : 0.32), fw * fk * (flies ? 0.09 : 0.13), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(c.x), Math.round(c.y - lift));
    if (!pet.right) ctx.scale(-1, 1);
    ctx.drawImage(img, fx, fy, fw, fh, -Math.round((fw * fk) / 2), -Math.round(fh * fk), Math.round(fw * fk), Math.round(fh * fk));
    ctx.restore();
    // ── gifts: well ── (…and it croaks in the quarter hour before rain, by this page's own sky: for everybody who sees it)
    if (frog && croaksAt(SKIES.now(), (ms) => SKIES.sky(ms))) drawCroak(ctx, { x: c.x, y: c.y - lift }, sc, now, still, pet.right, Math.round(h * k), Math.round(pet.at.x * 7 + pet.at.y * 3));
  }
  // ── gifts: well ── (whether somebody's bucket gathers the rain: they hold one that is empty, and it rains)
  function rainGathers(a: Avatar): boolean { return isBucket(a.info.hold) && !a.info.wet && SKIES.raining(); }

  // ── gifts: forest ──
  /** Whose stride it is: two stags side by side do not step as one. */
  const stagClock = (a: Avatar, now: number) => now + a.info.id.charCodeAt(0) * 37;
  /** A moss stag under its rider (lib/town/riding): its gallop while they go, standing while they stop, turned the way they go; its picture out of the icons' only while its own sheet comes. */
  function drawSteed(ctx: CanvasRenderingContext2D, a: Avatar, at: Vec, hop: number, now: number) {
    // ── the pasture ── (a cloud ram: its own picture; the stand-in only while the pasture's sheets come, components/town/pasture-draw)
    if (a.info.pet === RAM) { drawRam(ctx, ramKit(), at, cam.current.s * 1.05, pets.current.get(a.info.id)?.right ?? true, hop, performance.now(), a.path.length > 0 && !reducedRef.current, 1, facingOf(a, a === sessionRef.current?.self, performance.now()).view === "back"); return; }
    const stag = stagKit();
    if (stag) { const still = reducedRef.current; drawStag(ctx, stag, at, cam.current.s, pets.current.get(a.info.id)?.right ?? true, a.path.length > 0 && !still ? "run" : "idle", still ? 0 : stagClock(a, now), facings.current.get(a.info.id)?.view === "back"); return; }
    const img = iconImg.current, cell = ICON_ATLAS.icons["famStag" as IconName];
    if (!img?.complete || !img.naturalWidth || !cell) return;
    const [x, y, w, h] = cell, sc = cam.current.s, k = STEED.k * sc, right = pets.current.get(a.info.id)?.right ?? true;
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(at.x, at.y, 19 * sc, 7 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(at.x), Math.round(at.y - hop));
    if (!right) ctx.scale(-1, 1);
    ctx.drawImage(img, x, y, w, h, -Math.round((w * k) / 2), -Math.round(h * k) + Math.round(5 * sc), Math.round(w * k), Math.round(h * k));
    ctx.restore();
  }

  // ── the cloud ram's flock ──
  /** How high a cloud's puff is drawn over the ground, where the cloud floats (map pixels). */
  const CLOUD_PUFF = 14;
  /** Every ram ridden here and who is on it, told to the flocks once a frame (lib/town/flock). */
  function tickFlocks(stay: TownSession, now: number, dt: number) {
    // (the flock's sheet is fetched only once somebody here rides a ram: nobody else pays for it)
    if (flockArt.current === undefined && ![stay.self, ...stay.avatars.values()].some((o) => o.info.pet === RAM && rides(o.info.pet, sitting(o), o.info.afoot))) return;
    if (!flockKit()) return;
    // (`next dev`: the ghosts sit where a passenger is put, on their rider's point)
    for (const g of flockGhosts.current) { const c = carrierOf(g); if (c && c.info.pet === RAM && rides(c.info.pet, sitting(c), c.info.afoot)) g.pos = { x: c.pos.x - 0.04, y: c.pos.y - 0.04 }; else g.info = { ...g.info, seat: "" }; }
    flockGhosts.current = flockGhosts.current.filter((g) => g.info.seat);
    const all = [stay.self, ...stay.avatars.values(), ...flockGhosts.current].filter((a) => a.byeAt === undefined);
    const seated = new Map<string, Boarded[]>();
    for (const a of all) { const r = riderOf(a.info.seat); if (r && r !== a.info.id) seated.set(r, [...(seated.get(r) ?? []), { id: a.info.id, at: a.info.seatAt }]); }
    const ins: FlockIn[] = [];
    for (const o of all) {
      if (o.info.pet !== RAM || riderOf(o.info.seat) || !rides(o.info.pet, sitting(o), o.info.afoot)) continue;
      const face = facingOf(o, o === stay.self, now);
      ins.push({ owner: o.info.id, at: toIso(o.pos.x, o.pos.y), moving: o.path.length > 0, back: face.view === "back", right: pets.current.get(o.info.id)?.right ?? true,
        pace: SPEED * RAM_PACE * (TILE_W * 0.7), riders: seated.get(o.info.id) ?? [] });
    }
    flocks.current.tick(now, dt, ins);
  }
  /**
   * A passenger's own mount on the screen (a lamb, or the magic ram's cloud): its point, where they sit on it, how to draw
   * it and (a lamb seen from the front) its head over their legs; `hidden` while it is still puffing out of the big
   * ram's fleece, with nobody on it yet.
   */
  function lambMount(ctx: CanvasRenderingContext2D, a: Avatar, now: number, dpr: number): { foot: Vec; p: Vec; draw: () => void; head?: () => void; hidden: boolean } | null {
    const kit = flockKit(), l = flocks.current.lamb(a.info.id);
    if (!kit || !l) return null;
    const v = cam.current, s = v.s, t = reducedRef.current ? 0 : now, scr = (q: Vec) => toScreen(v, q, v.cw, v.ch);
    const at = scr(l.at), part = reducedRef.current ? 1 : popPart(l, now);
    const pop = (name: string, where: Vec) => () => kit.drawProp(ctx, name, where.x, where.y, FLOCK_K * s, dpr, 0, !l.right);
    const on = (name: string) => riderOn(name, at, s, l.right, l.back, !l.right);
    if (l.cloud) {
      // (the spell: a puff where they are, and the cloud is under them)
      if (part < 2 / 6) return { foot: at, p: at, hidden: true, draw: pop(popPicture("out", l.back, part), { x: at.x, y: at.y - CLOUD_PUFF * s }) };
      const name = cloudSheepPicture(l.back, t, l.beat);
      return { foot: at, p: on(name), hidden: false, draw: () => drawMount(ctx, kit, name, at, s, l.right, dpr, [13, 4, 0.16]) };
    }
    if (part < 1) {
      const from = flocks.current.fleece(l.owner, l.at) ?? l.at, name = popPicture("out", l.back, part);
      if (part < POP_SEATED) return { foot: at, p: at, hidden: true, draw: pop(name, scr(popAt(from, l.at, part))) };
      // (landed, the last puffs about it: they are on it)
      return { foot: at, p: on(lambPicture(l.colour, l.back, false, false, 0, 0)), hidden: false, draw: pop(name, at) };
    }
    const name = lambPicture(l.colour, l.back, l.moving && !reducedRef.current, !reducedRef.current && grazing(l, now), t, l.beat);
    return { foot: at, p: on(name), hidden: false, draw: () => drawMount(ctx, kit, name, at, s, l.right, dpr, [15, 5, 0.26]), head: () => drawHead(ctx, kit, name, at, s, l.right, dpr) };
  }
  /** The owner's big ram under them, their hips in its saddle frame by frame, its head over their legs; null while its sheet comes (the ram it was stands in). */
  function bigMount(ctx: CanvasRenderingContext2D, a: Avatar, foot: Vec, now: number, dpr: number): { p: Vec; draw: () => void; head: () => void } | null {
    const kit = flockKit();
    if (!kit) return null;
    const face = facingOf(a, a === sessionRef.current?.self, now), back = face.view === "back", right = pets.current.get(a.info.id)?.right ?? true;
    const name = bigPicture(back, a.path.length > 0 && !reducedRef.current, reducedRef.current ? 0 : now);
    if (!flockHas(name)) return null;
    const s = cam.current.s;
    return { p: riderOn(name, foot, s, right, back, face.mirror), draw: () => drawMount(ctx, kit, name, foot, s, right, dpr, [27, 9, 0.3]), head: () => drawHead(ctx, kit, name, foot, s, right, dpr) };
  }

  /** The cloud ram's rider whose second seat somebody sits in, if they are here. */
  function carrierOf(a: Avatar): Avatar | null {
    const id = riderOf(a.info.seat);
    if (!id || id === a.info.id) return null;
    const c = (id === sessionRef.current?.self.info.id ? sessionRef.current?.self : sessionRef.current?.avatars.get(id)) ?? null;
    // (one who sits behind somebody carries nobody: no loop however the room tells it)
    return c && !riderOf(c.info.seat) ? c : null;
  }
  /** Whether a ram's passenger rides with their back to the viewer: then they sit nearer the viewer than the rider, drawn after them. */
  function pillionAway(a: Avatar): boolean {
    const carrier = carrierOf(a);
    return !!carrier && facingOf(carrier, carrier === sessionRef.current?.self, performance.now()).view === "back";
  }
  function depthOf(a: Avatar): number {
    // ── the lotus boat ── (aboard: where the boat is drawn, a little way out from where they are, just over its leaf)
    const afloat = !mapRef.current ? boatDrawShift(a.info.id) : null;
    if (afloat) return a.pos.x + afloat.x + a.pos.y + afloat.y;
    // (on one of the casino's sofas: just over it)
    const sofa = sitting(a) && !a.path.length ? sofaSeatAt(a.pos) : 0;
    if (sofa) return CASINO_SOFA_SEATS[sofa - 1].depth;
    // ── the pasture ── (behind a ram's rider: their seat is a little behind the rider's point (lib/town/seats), so they
    // are drawn first; going up the screen the seat behind is the nearer, and they are drawn after)
    // ── the cloud ram's flock ── (on a lamb of their own: where the lamb is)
    const lamb = riderOf(a.info.seat) && !mapRef.current ? flocks.current.lamb(a.info.id) : undefined;
    if (lamb) return lamb.at.y / (TILE_H / 2) + 0.01;
    if (pillionAway(a)) return a.pos.x + a.pos.y + 0.1;
    // at a table of the cooking yard: on its bench. On the far one that is behind the table's top, which is drawn
    // again over their legs (see where the yard is drawn)
    const place = tableSeatOf(a);
    // (the editor's town's hall: on its bench, just before the bench's picture)
    if (place && "over" in place && typeof place.over === "number") return place.over;
    if (place) return KITCHEN.foot.x + KITCHEN.foot.y + (place.back ? place.py : KITCHEN.tops[place.table][1]) / (TILE_H / 2) + 0.02;
    const b = seatOf(a);
    // (the city: the raised and sunk ground is drawn a row of tiles at a time, its place its row's front: whoever stands on
    // a tile is after their own row's ground and before the next one's, wherever on the tile, as the export's README says
    // of characters; the owner, 2026-11-23, of somebody near the back of a tile cut by its own row's ground, "พื้นบางส่วน
    // บังตัวละคร")
    if (!b) { const d = a.pos.x + a.pos.y; if (!CITY) return d; const row = Math.floor(a.pos.x) + Math.floor(a.pos.y); return Math.min(Math.max(d, row + 0.98), row + 1.96); }
    if (b.over !== undefined) return b.over;
    return b.x + b.y + 1 + (b.facing === "NE" || b.facing === "NW" ? -0.01 : 0.01);
  }

  /** On screen: the seat of the bench they sit on, or where they stand. */
  function spotOf(a: Avatar): Vec {
    if (mapRef.current) { const p = project(a.pos); return { x: p.x, y: p.y - (sitting(a) && Math.abs(a.pos.y - 3.5) < .1 ? 35 * cam.current.s : 0) }; }
    // ── the Popoto Casino ── (up on a machine's stool)
    if (sitting(a) && stoolAt(a.pos)) { const p = project(a.pos); return { x: p.x, y: p.y - 35 * cam.current.s }; }
    // (on one of its sofas, on the cushion)
    if (sitting(a) && !a.path.length && sofaSeatAt(a.pos)) return project(CASINO_SOFA_SEATS[sofaSeatAt(a.pos) - 1].at);
    const place = tableSeatOf(a);
    if (place) return project(place.at);
    const b = seatOf(a);
    // (on the editor's town's bridges, up on their boards)
    if (!b) { const p = project(a.pos), up = liftAt(a.pos.x, a.pos.y); return up ? { x: p.x, y: p.y - up * cam.current.s } : p; }
    // (a city seat says its own ground's height: laid on once, not again by the page's ground, lib/town/city)
    const c = b.rise !== undefined && b.seat ? (() => { const q = toIso(b.seat!.x, b.seat!.y), vv = cam.current; return toScreen(vv, { x: q.x, y: q.y - b.rise! }, vv.cw, vv.ch); })() : project(b.seat ?? { x: b.x + 0.5, y: b.y + 0.62 });
    return { x: c.x, y: c.y - (b.kind === "logseat" ? LOG_LIFT : SEAT_LIFT) * cam.current.s };
  }

  /** What somebody is doing with a rod, if anything: where their float lands (from where they stand), and what their line is doing. Mine is known to the moment; another's is what they told the room. */
  function rodOf(a: Avatar, isMe: boolean): { float: Vec; state: LineState | "ready" } | null {
    const n = a.info.fish ?? 0;
    if (!n || a.path.length) return null;
    const place = fishFrom(Math.floor(a.pos.x), Math.floor(a.pos.y));
    if (!place) return null;
    return { float: place.float, state: isMe ? lineRef.current ?? "ready" : n === 3 ? "fight" : n === 2 ? "wait" : "ready" };   // (4, one just landed: the rod is up again)
  }

  /** Where a float is drawn on the screen: where it lands, bobbing (each to its own beat), lower at a nibble and under at the bite. */
  function floatOn(at: Vec, state: string, id: string, now: number): Vec {
    const v = cam.current, w = project(at);
    const bob = reducedRef.current ? 0 : Math.sin(now / 420 + id.charCodeAt(0)) * 1.5 * v.s;
    return { x: w.x, y: w.y + bob + (state === "bite" ? 7 : state === "nibble" ? 3 : 0) * v.s - 13 * v.s * 0.3 };
  }

  /**
   * The rod somebody fishes with, and their line (the owner, 2026-10-03: "ตอนตกปลา อยากให้มีรูป คันเบ็ดที่ใช้ด้วย ตอนนี้เหมือน
   * มีแต่สาย"): a bamboo cane from the hands up and out towards the water, in the dolls' own pixels, and the line
   * from its tip to the float. Upright with no line out; leaning out over the water with one; dipping at the bite;
   * tilting and shaking with a fish on, keeping the detailed equipment intact.
   */
  function drawRod(ctx: CanvasRenderingContext2D, p: Vec, h: number, rod: { float: Vec; state: LineState | "ready" }, id: string, now: number, which: RodId = "rod", held?: 1 | -1, race = 0, skin?: ToolLook | null, sweep?: { from: Vec; to: Vec }): Vec {
    const wood = ROD_LOOKS[which];
    const v = cam.current, px = Math.max(1, v.s), still = reducedRef.current;
    // (only held, not fished with: on the side they face, with no float to lean towards)
    const to = held ? p : floatOn(rod.float, rod.state, id, now), side = held ?? (to.x >= p.x ? 1 : -1);
    const hand = held ? toolGrip(p, h, held, v.s, race) : { x: p.x + side * h * 0.2, y: p.y - h * 0.42 };
    const long = held ? Math.min(36 * v.s, h * 0.62) : 36 * v.s;
    // Pivot the complete rod at the hand so its reel and material details keep their shape.
    const lean = rod.state === "ready" ? 0.3 : rod.state === "fight" ? 0.85 : rod.state === "bite" ? 0.8 : 0.62;
    const shake = still ? 0 : rod.state === "fight" ? Math.sin(now / 55) * 0.05 : rod.state === "nibble" ? Math.sin(now / 45) * 0.04 : 0;
    const dir = (a: number, far: number) => ({ x: hand.x + side * Math.sin(a) * far, y: hand.y - Math.cos(a) * far });
    const at = (t: number) => dir(lean + shake, long * t);
    const steps = Math.ceil(long / px), snap = (n: number) => Math.round(n / px) * px;
    const material = rodElementMaterial(skin ?? null, side);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (material) {
      const scale = long / ROD_ART_GRIP[1], wide = material.width * scale;
      const gripX = side === 1 ? ROD_ART_GRIP[0] : material.width - ROD_ART_GRIP[0];
      ctx.save();
      ctx.translate(hand.x, hand.y);
      ctx.rotate(side * (lean + shake));
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(material, -gripX * wide / material.width, -long, wide, material.height * scale);
      ctx.restore();
    } else {
      // its dark edge first, then the cane: thicker at the grip, with a joint every few pixels
      ctx.fillStyle = wood.edge;
      for (let i = 0; i <= steps; i++) { const q = at(i / steps), w = i < steps * 0.45 ? 2 : 1; ctx.fillRect(snap(q.x) - px, snap(q.y) - px, (w + 2) * px, 3 * px); }
      for (let i = 0; i <= steps; i++) {
        const q = at(i / steps), w = i < steps * 0.45 ? 2 : 1;
        ctx.fillStyle = i < steps * 0.16 ? wood.grip : i % 6 === 0 ? wood.joint : wood.cane;
        ctx.fillRect(snap(q.x), snap(q.y), w * px, px);
      }
      const elements = skin ? skinElements(skin) : [];
      for (let e = 0; e < elements.length; e++) {
        const { element, stage } = elements[e];
        ctx.fillStyle = GEMS[element].hue;
        ctx.globalAlpha *= .5 + stage * .12;
        for (let i = 2 + e; i <= steps; i += Math.max(2, 6 - stage)) {
          const q = at(i / steps);
          ctx.fillRect(snap(q.x), snap(q.y), px, px);
        }
        ctx.globalAlpha /= .5 + stage * .12;
      }
      // A visible reel makes even the ordinary rod read as fishing equipment.
      {
        const q = at(0.2);
        ctx.fillStyle = wood.edge;
        ctx.fillRect(snap(q.x) + side * 2 * px - px, snap(q.y) - px, 4 * px, 4 * px);
        ctx.fillStyle = wood.reel ?? "#bfa170";
        ctx.fillRect(snap(q.x) + side * 2 * px, snap(q.y), 2 * px, 2 * px);
      }
    }
    // the line: slack while it waits, tight with a fish on
    if (rod.state !== "ready") {
      const end = at(1), sag = rod.state === "fight" || rod.state === "bite" ? 0 : 7 * v.s;
      ctx.strokeStyle = "rgba(240,240,235,0.9)";
      ctx.lineWidth = Math.max(1, v.s * 0.6);
      ctx.beginPath();
      ctx.moveTo(snap(end.x) + px / 2, snap(end.y));
      ctx.quadraticCurveTo((end.x + to.x) / 2, (end.y + to.y) / 2 + sag, to.x, to.y);
      ctx.stroke();
    }
    ctx.restore();
    // (its tip: what its gems show is about that)
    if (sweep) { sweep.from = hand; sweep.to = at(1); }
    return at(1);
  }

  /**
   * What somebody holds in their hand (the owner, 2026-10-03: "ของทุกชิ้นสามารถ กดใส่เพื่อถือในมือได้เช่น คันเบ็ดหรือปลา"): the
   * thing's own picture at their side, on the side they face, with their fist on it. (A rod is drawn as the rod it
   * is, upright; and while somebody fishes, the rod they fish with is what is seen.) **A bucket with water in it is
   * drawn full** (the owner, 2026-10-05: "ตอนถือถังน้ำ … ไม่ได้บอกว่าเป็นถังมีน้ำหรือถังว่าง"), as it is in the bag: its
   * own picture with water, and a drop over it, since at the map's size the two pictures are much alike.
   *
   * **A tool is in proportion to whoever holds it** (the owner, 2026-10-08: "ให้ขนาดสมส่วนกับตัวละคร … แบบเบ็ดตกปลา";
   * components/town/held): a long one (a pick, an axe, a hoe, a net, a sickle, shears) stands upright in the fist,
   * its head at the top, so much of the doll's own standing height (`tall`); a hand tool (a can, a bucket, cookware)
   * is its picture at a size that doll's hand carries, at the fist or hung from it, turned to the side faced.
   * Anything else held (a fish, a crop, a dish, a scroll) is as it was. Gives back where the thing's head is on the
   * screen (a long tool's head, a rod's tip, the middle of anything else): what a tool's gems show is about that;
   * and `more.under` is called with it just before a tool's own picture is laid, for what belongs behind it.
   * `more.rim`: a tool forged far is laid on its own outline in light. `more.spot`: nothing is drawn, only where the
   * head would be is given back (null for a rod, whose tip is known once it is drawn). `more.sweep` is told the way
   * a glint runs along the tool.
   */
  function drawHeld(ctx: CanvasRenderingContext2D, p: Vec, h: number, item: string, side: 1 | -1, look: Look, id: string, now: number, wet = false, tall = h, dpr = 1,
    more: { under?: (head: Vec) => void; rim?: Rim; spot?: boolean; sweep?: { from: Vec; to: Vec }; skin?: ToolLook | null } = {}): Vec | null {
    if (isRod(item)) {
      return more.spot ? null : drawRod(ctx, p, h, { float: { x: 0, y: 0 }, state: "ready" }, id, now, item, side, look.race, more.skin, more.sweep);
    }
    // (its picture is its own name's, but every scroll looks the same: lib/town/items' iconOf, without the catalog)
    const full = wet && `${item}Full` in ICON_ATLAS.icons;
    const icon = (item.startsWith("scroll") ? "scroll" : full ? `${item}Full` : item) as IconName;
    if (!(icon in ICON_ATLAS.icons)) return null;
    const v = cam.current, px = Math.max(1, v.s);
    const snap = (n: number) => Math.round(n / px) * px;
    // (a cart is not held up: it stands on the ground before them, their hands on it: lib/town/cart)
    // ── gifts: well ── (under rain, the empty bucket of whoever a rain frog follows gathers it: drawn falling into the bucket itself, and for my own how full it is by now)
    const gathers = gathering.current.has(id) && !wet ? gathering.current.get(id) ?? undefined : null;
    if (item === CART.item) {
      if (more.spot) return null;
      const wide = Math.round(30 * v.s);
      drawIcon(ctx, iconImg.current, icon, snap(p.x + side * h * 0.46), snap(p.y - wide * 0.42), wide);
      if (gathers !== null) drawRainGather(ctx, { x: snap(p.x + side * h * 0.46), y: snap(p.y - wide * 0.5) }, v.s, now, reducedRef.current, gathers, side);
      return null;
    }
    const hand = handOf(item);
    const { x, y } = hand ? toolGrip(p, h, side, v.s, look.race) : { x: snap(p.x + side * h * 0.27), y: snap(p.y - h * 0.36) };
    // the fist that holds it: a few pixels of their own skin, edged dark
    const fist = () => {
      ctx.save();
      ctx.fillStyle = "#2a1b12";
      ctx.fillRect(x - 2 * px, y - px, 4 * px, 4 * px);
      ctx.fillStyle = SKINS[look.skin]?.hex ?? "#e8b98f";
      ctx.fillRect(x - px, y, 2 * px, 2 * px);
      ctx.restore();
    };
    // a long tool: upright in the fist, its head at the top (until its picture has come, its bag picture as ever)
    if (isLongTool(item)) {
      const grip = { x, y: y + px }, head = more.spot ? (heldPicture() ? longHead(item, grip, tall, side, dpr) : null) : drawLongTool(ctx, item, grip, tall, side, dpr, more.under, more.rim,
        (img, cell) => elementAppearance(img, cell, more.skin ?? null));
      if (head) {
        if (more.sweep) { more.sweep.from = grip; more.sweep.to = head; }
        if (!more.spot) fist();
        return head;
      }
    }
    // a hand tool by the doll's size, at the fist or hung from it; anything else as it always was
    const size = hand ? handSize(hand, tall, v.s) : Math.round(15 * v.s);
    const cy = y - size * 0.25 + (hand ? hand.hang * size : 0);
    if (more.sweep) { more.sweep.from = { x: x - side * size * 0.38, y: cy + size * 0.3 }; more.sweep.to = { x: x + side * size * 0.38, y: cy - size * 0.34 }; }
    if (more.spot) return { x, y: cy };
    if (hand) more.under?.({ x, y: cy });
    const rim = hand ? more.rim : undefined;
    const picture = (cx: number) => {
      if (!hand || !drawElementIcon(ctx, iconImg.current, icon, more.skin ?? null, cx, cy, size)) drawIcon(ctx, iconImg.current, icon, cx, cy, size);
    };
    if (hand && (side === -1) !== !!hand.turn) {
      // (turned to the side faced: a can's spout and a pan's bowl are out before them)
      ctx.save();
      ctx.translate(x, 0);
      ctx.scale(-1, 1);
      if (rim) drawIconRim(ctx, iconImg.current, ICON_ATLAS.icons[icon], 0, cy, size, rim, dpr);
      picture(0);
      ctx.restore();
    } else {
      if (rim) drawIconRim(ctx, iconImg.current, ICON_ATLAS.icons[icon], x, cy, size, rim, dpr);
      picture(x);
    }
    if (gathers !== null) drawRainGather(ctx, { x, y: cy - size * 0.25 }, v.s, now, reducedRef.current, gathers, side);
    if (full) drawIcon(ctx, iconImg.current, "plotDrop", snap(x + side * size * 0.45), snap(cy - size * 0.55), Math.round(size * 0.47));
    fist();
    return { x, y: cy };
  }

  /**
   * ── the bridge built by hand ── What somebody carries in both hands (a stone: lib/town/bridge): its own picture
   * held before them, a fist on either side of it (`fists`: not of somebody seen from behind, whose body hides
   * most of it); it dips a little at every other step, for its weight. (The picture is the works' own,
   * lib/town/works-art: until it has come, nothing is drawn.)
   */
  function drawCarried(ctx: CanvasRenderingContext2D, p: Vec, h: number, look: Look, id: string, now: number, walking: boolean, px: number, fists: boolean) {
    const art = sceneryRef.current;
    if (!art?.has("stoneHeld")) return;
    const v = cam.current, unit = Math.max(1, v.s), snap = (n: number) => Math.round(n / unit) * unit;
    const dip = walking && !reducedRef.current ? (Math.floor(now / 280 + id.charCodeAt(0)) % 2) * unit : 0;
    const x = snap(p.x), y = snap(p.y - h * 0.22 + dip);
    art.drawProp(ctx, "stoneHeld", x, y, v.s * 0.85, px);
    if (!fists) return;
    ctx.save();
    for (const side of [-1, 1]) {
      const fx = x + side * 7 * unit;
      ctx.fillStyle = "#2a1b12";
      ctx.fillRect(fx - 2 * unit, y - 7 * unit, 4 * unit, 4 * unit);
      ctx.fillStyle = SKINS[look.skin]?.hex ?? "#e8b98f";
      ctx.fillRect(fx - unit, y - 6 * unit, 2 * unit, 2 * unit);
    }
    ctx.restore();
  }

  /**
   * ── Loy Krathong carried ── A krathong held before them in both hands (the room's `kt`: its parts and colours), as a
   * stone for the bridge is: a fist either side of it (not of somebody seen from behind), dipping a little at every
   * other step; its candle lit through the night's dark.
   */
  const carriedKrathongs = useRef(new Map<string, KrathongDesign | null>());
  function drawCarriedKrathong(ctx: CanvasRenderingContext2D, p: Vec, h: number, code: string, look: Look, id: string, now: number, walking: boolean, fists: boolean) {
    let d = carriedKrathongs.current.get(code);
    if (d === undefined) { d = designFromCode(code); carriedKrathongs.current.set(code, d); }
    if (!d) return;
    const v = cam.current, unit = Math.max(1, v.s), snap = (n: number) => Math.round(n / unit) * unit;
    const dip = walking && !reducedRef.current ? (Math.floor(now / 280 + id.charCodeAt(0)) % 2) * unit : 0;
    const kk = KRATHONG_SCALE * 0.8 * v.s, [w, hh] = KRATHONG_CANVAS;
    const x = snap(p.x), y = snap(p.y - h * 0.18 + dip);
    const x0 = snap(x - (w / 2) * kk), y0 = snap(y - (hh - 3) * kk);
    if (!drawKrathong(ctx, d, x0, y0, kk, Math.floor(now / 180) + id.charCodeAt(0))) return;
    if (skyNow().lamps > 0.3 && toolLights.current.length < 120) {
      const [fx, fy] = KRATHONG_FLAME[d.light[0]] ?? [32, 8];
      toolLights.current.push({ x: x0 + fx * kk, y: y0 + fy * kk, rgb: "255,196,120", reach: 18 * v.s, flat: 1, strong: 0.85 });
    }
    if (!fists) return;
    ctx.save();
    for (const side of [-1, 1]) {
      const fx = x + side * Math.round((w / 2 - 4) * kk);
      ctx.fillStyle = "#2a1b12";
      ctx.fillRect(fx - 2 * unit, y - 6 * unit, 4 * unit, 4 * unit);
      ctx.fillStyle = SKINS[look.skin]?.hex ?? "#e8b98f";
      ctx.fillRect(fx - unit, y - 5 * unit, 2 * unit, 2 * unit);
    }
    ctx.restore();
  }

  /** Which way somebody faces: the way they walk; after standing a while, towards you; with a rod out, towards their float. */
  /**
   * Breath in the cold (the owner's winter, 2026-12-18): from somebody's mouth, every few seconds standing and twice as
   * often walking, a small cloud that swells, rises and drifts the way they face, and is gone in a second. Each on their
   * own beat, as their blinks are. Facing away, it shows at the side of the head, fainter. `h` is their height on the
   * screen (lower sitting), `p` their feet, `mouth` where their picture says the mouth is from the feet (null facing away).
   */
  function breathe(ctx: CanvasRenderingContext2D, id: string, p: Vec, h: number, face: { view: View; mirror: boolean }, moving: boolean, now: number, mouth: Vec | null) {
    const cold = winterNow().cold;
    if (cold < 0.05) return;
    const k = cam.current.s, seed = seedOf(id) % 1000;
    const every = moving ? 1.4 : 2.8, life = moving ? 0.95 : 1.7;
    const age = ((now / 1000 + seed * 0.0137) % every) / life;
    if (age >= 1) return;
    const side = face.mirror ? -1 : 1, front = face.view === "front";
    // the mouth, as the picture has it; facing away, beside the head on the side faced
    const mx = mouth ? p.x + mouth.x + side * k : p.x + side * h * 0.24, my = mouth ? p.y + mouth.y : p.y - h * 0.62;
    const wind = (effects.current?.wind ?? 0.3) * 4;
    const x = mx + side * (3 + 10 * age) * k + wind * age * k, y = my - (1 + 8 * age) * k - (front ? 0 : 2 * k);
    const a = cold * (front ? 0.8 : 0.5) * Math.min(1, age / 0.12) * (1 - age);
    if (a < 0.02) return;
    ctx.save();
    ctx.fillStyle = "rgb(246,249,255)";
    const r = (2 + 5.5 * age) * k;
    // (three soft lobes, the front one leading: a puff, not a ball)
    for (const [dx, dy, rr, aa] of [[0, 0, 1, 1], [-side * 0.9, 0.35, 0.72, 0.8], [side * 0.8, -0.3, 0.6, 0.7]] as const) {
      ctx.globalAlpha = a * aa;
      ctx.beginPath();
      ctx.arc(x + dx * r, y + dy * r, r * rr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function facingOf(a: Avatar, isMe: boolean, now: number): { view: View; mirror: boolean } {
    if (isMe && wardrobeOpenRef.current) return TURNS[((turn.current % TURNS.length) + TURNS.length) % TURNS.length];
    // ── the pasture ── (behind a cloud ram's rider: facing the way the rider faces)
    const carrier = carrierOf(a);
    // (── the cloud ram's flock ── on a lamb of their own: the way the lamb faces)
    const lamb = carrier && !mapRef.current ? flocks.current.lamb(a.info.id) : undefined;
    if (lamb) return { view: lamb.back ? "back" : "front", mirror: !lamb.right };
    if (carrier) return facingOf(carrier, carrier === sessionRef.current?.self, now);
    if ((mapRef.current && sitting(a) && Math.abs(a.pos.y - 3.5) < .1) || (sitting(a) && stoolAt(a.pos))) return { view: "back", mirror: false };
    // (on a casino sofa: facing the room, the way the sofa faces)
    if (sitting(a) && !a.path.length && sofaSeatAt(a.pos)) return facingFor(0, 1);
    const rod = rodOf(a, isMe);
    if (rod) return facingFor(rod.float.x - a.pos.x, rod.float.y - a.pos.y);
    // (whoever sits and has turned to a side, lib/town/session's turnTo, faces that side, whatever their seat)
    const turned = (f: { view: View; mirror: boolean }) => (a.info.turn === 1 || a.info.turn === 2 ? { view: f.view, mirror: a.info.turn === 2 } : f);
    // Eating on the ground: towards the viewer, the way they last faced.
    if (a.info.eat && (a.info.sit ?? -1) === SIT_HERE && !a.path.length) return turned({ view: "front", mirror: facings.current.get(a.info.id)?.mirror ?? false });
    const seat = seatOf(a);
    if (seat?.facing) return turned(FACINGS[seat.facing]);
    // at a table: towards it, and a little towards the fire in the middle of the yard
    const place = tableSeatOf(a);
    if (place) return turned({ view: place.back ? "back" : "front", mirror: place.table === 1 });
    // on the ground: as they last faced, and to the side they have turned to
    if ((a.info.sit ?? -1) === SIT_HERE && !a.path.length && a.info.turn) return turned({ view: facings.current.get(a.info.id)?.view ?? "front", mirror: false });
    const id = a.info.id;
    let f = facings.current.get(id);
    if (a.path.length) {
      const next = a.path[0];
      const dx = next.x - a.pos.x, dy = next.y - a.pos.y;
      if (Math.abs(dx) + Math.abs(dy) > 0.01) {
        f = { ...facingFor(dx, dy), at: now };
        facings.current.set(id, f);
      }
    }
    if (!f) return { view: "front", mirror: false };
    // Standing still for a few seconds: turn towards the viewer, like an idle pose.
    if (!a.path.length && now - f.at > 4000) return { view: "front", mirror: f.mirror };
    return f;
  }

  const defaults = useRef(new Map<string, Look>());
  function lookOf(a: Avatar): Look {
    const chosen = decodeLook(a.info.look);
    if (chosen) return chosen;
    let d = defaults.current.get(a.info.id);
    if (!d) { d = defaultLook(a.info.id); defaults.current.set(a.info.id, d); }
    return d;
  }

  function drawAvatar(ctx: CanvasRenderingContext2D, a: Avatar, isMe: boolean, names: Array<() => void>,
    boxes: typeof hits.current, faded: boolean, wall: number, now: number, dpr: number) {
    const v = cam.current;
    const k = v.s;
    // ── gifts: forest ── (on a moss stag's back, lib/town/riding: lifted onto it, sat, and stepping with it; the stag is drawn under them)
    // ── the pasture ── (on a cloud ram's back, x1.5 and lower than a stag's; behind its rider in its second seat; or sat on the hay wagon's bed)
    const behindOf = riderOf(a.info.seat), wagonOf = runOf(a.info.seat), ram = a.info.pet === RAM;
    // ── the cloud ram's flock ── (a passenger on a lamb or a cloud of their own behind the big ram; not drawn till it has puffed out of the fleece)
    const mount = behindOf && !mapRef.current ? lambMount(ctx, a, now, dpr) : null;
    if (mount?.hidden) { mount.draw(); return; }
    // (sat on somebody's ram or on the wagon, a steed of their own is got off, as on a bench: their stag is not drawn under their lamb)
    const foot = mount ? mount.foot : mapRef.current ? project(a.pos) : spotOf(a), riding = !behindOf && !wagonOf && rides(a.info.pet, sitting(a), a.info.afoot) && (ram || "famStag" in ICON_ATLAS.icons);
    // (…and the owner on the big ram's saddle, rising and falling with its steps)
    const big = riding && ram && !mapRef.current ? bigMount(ctx, a, foot, now, dpr) : null;
    const perched = riding || !!behindOf || !!wagonOf;
    const stag = riding && !ram ? stagKit() : null;
    const ride = riding ? (ram ? RAM_LIFT : stag ? STAG_SEAT : STEED.lift) * k : behindOf ? RAM_LIFT * k : wagonOf ? WAGON_LIFT * k : 0;
    const carrier = behindOf ? carrierOf(a) : null, backSeat = !!behindOf && pillionAway(a);
    const stepping = (riding ? a.path.length > 0 : !!carrier?.path.length) && !reducedRef.current;
    // (on a stag, with its stride: the rider stays on its moss in every frame)
    const hop = !stepping ? 0 : stag ? riderLift(stagClock(a, now)) * k : Math.abs(Math.sin(now / 105)) * 2.5 * k;
    // (behind the rider, the way they face; on the wagon's bed, each in their place along it)
    const run = wagonOf ? wagonRun(wagonOf) : null, place = run ? wagonPlace(run, a.info.id) : 0;
    const shift = behindOf ? ((pets.current.get(behindOf)?.right ?? true) ? -11 : 11) * k : run ? ((place % 4) - 1.5) * 9 * k : 0;
    // ── the lotus boat ── (aboard: standing on the leaf, rising and falling with it: components/town/boat-draw)
    const afloat = !mapRef.current && !perched && !!ridingBoat(a.info.id);
    const p = mapRef.current ? spotOf(a) : mount ? mount.p : big ? big.p : perched ? { x: foot.x + shift, y: foot.y - ride - hop - (run ? Math.floor(place / 4) * 4 * k : 0) + (backSeat ? 5 * k : 0) } : afloat ? (() => { const sh = boatDrawShift(a.info.id) ?? { x: 0, y: 0 }, at = project({ x: a.pos.x + sh.x, y: a.pos.y + sh.y }); return { x: at.x, y: at.y - (BOAT_LIFT + boatBob(Date.now(), reducedRef.current)) * cam.current.s }; })() : foot;
    const look = lookOf(a);
    const kit = kitFor(look.race);
    // sitting, the name and the tap box come down with the head
    const tall = (kit?.heightOf(look) ?? DOLL_H) * k, h = tall * (sitting(a) || perched ? SIT_HEIGHT : 1);
    const voice = sessionRef.current?.voice;
    const level = voice?.active ? voice.level(isMe ? "me" : a.info.id) : 0;
    const talking = a.info.voice && !a.info.muted && level > 0.06;
    // On another page of the site: still here, still talking, not watching.
    const away = !isMe && a.info.away;
    const moving = a.path.length > 0;
    // The dolls' steps carry their own bounce; the stand-in figure bobs.
    const bob = !kit && moving && !reducedRef.current ? Math.abs(Math.sin(now / 1000 * Math.PI * 2.4)) * 3.2 * k : 0;
    ctx.save();
    if (faded) ctx.globalAlpha = 0.4;
    else if (away) ctx.globalAlpha = 0.6;

    // A shadow (not on a bench: the bench has the ground), and a ring at the feet while they speak.
    if (riding) { if (big) big.draw(); else drawSteed(ctx, a, foot, hop, now); }
    else if (mount) mount.draw();
    // (a walker whose real shadow was thrown this frame by the 3D town has no round one under them as well)
    else if (mapRef.current?.shadows !== false && !seatOf(a) && !tableSeatOf(a) && !behindOf && !wagonOf && !(castAt.current === now && !perched)) {
      ctx.fillStyle = "rgba(0,0,0,0.32)";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 15 * k, 6 * k, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (talking) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, (17 + level * 8) * k, (7 + level * 3) * k, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(79,184,168,${0.45 + level * 0.5})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    const face = facingOf(a, isMe, now);
    // Blinks, now and then, each on their own clock.
    let blink = false;
    if (!reducedRef.current) {
      const next = blinks.current.get(a.info.id) ?? now + 1500 + Math.random() * 3000;
      if (now > next + BLINK_MS) blinks.current.set(a.info.id, now + 2600 + Math.random() * 3400);
      else blinks.current.set(a.info.id, next);
      blink = now >= next && now <= next + BLINK_MS;
    }
    // Eating (the owner, 2026-10-03: "อนิเมชั่นการนั่งกิน แบบง่ายๆ … ของทุกเผ่า ทุกเพศ … ขนาดตัวที่ทำไว้ต้องไม่เปลี่ยนแปลง"): the
    // sitting doll they have already, with its own mouth; a bite every few seconds, each on their own beat: a morsel
    // goes up from the dish, the mouth opens for it, and chews.
    const eats = !!a.info.eat && a.info.eat in ICON_ATLAS.icons && sitting(a);
    const bite = eats && !reducedRef.current ? ((now + a.info.id.charCodeAt(0) * 173) % BITE_MS) / BITE_MS : -1;
    const chew = bite >= 0.3 && (bite < 0.42 || (bite < 0.9 && Math.floor(now / 170) % 2 === 0));
    const talk = eats ? chew : talking && Math.floor(now / 150) % 2 === 1;
    // (the owner, 2026-10-17: "การกินอาหาร ช่วยทำให้ดูเหมือน ถือแล้วกินมากกว่านี้"): where the doll has eating frames, the
    // dish is held at the chest and brought up to the mouth for each bite, the mouth opening as it arrives
    const eatPose: 0 | 1 | undefined = eats && kit?.eatsInHand(look) ? (bite >= 0.1 && bite < 0.42 ? 1 : 0) : undefined;
    // A rod in their hands, or whatever else they hold: behind them when they face away; in front otherwise.
    // (what is held is held walking too: the owner, "ตอนนี้ถือแล้ว เดินของที่ถือจะหายไป")
    // (a krathong held fills both hands: nothing else is drawn in them, whatever the room says a moment)
    const rod = rodOf(a, isMe), held = !rod && !a.info.kt ? a.info.hold || null : null;
    const carriesTool = !!held && (isRod(held) || !!handOf(held));
    const heldTall = carriesTool ? (kit?.bodyHeightOf(look) ?? tall / k) * k : tall;
    const heldH = heldTall * (sitting(a) || perched ? SIT_HEIGHT : 1);
    const handSide = (face.view === "back") !== face.mirror ? -1 : 1;
    const fishesWith: RodId = isRod(a.info.hold) ? a.info.hold : "rod";
    // ── forging ── (a tool forged far has a light of its own, +7 and grander at the top, and its gems show as their
    // elements about its head whatever its level: components/town/held, from what the room is told of the tool, so
    // everybody sees it. The level's light is soft and added: its pool, halo and rays are laid before anything of the
    // doll, so that none of it lies over a face; the tool's picture on a rim of light; the glint, motes and sparks
    // after it. The gems' light and what stands behind the head are laid just before the tool's picture, their
    // pieces after it, over the level's. All of the tool's own behind the body or before it as the tool is. A rod is
    // drawn by code and its tip known only then: it keeps a shadow of light for a rim, and all of its light goes
    // after it.)
    const gems = a.info.hold ? readToolWord(a.info.tool) : null, forgedFar = gems?.glow ? gems : null, seed = seedOf(a.info.id);
    const quietSkin = !!a.info.hold && !!gems?.gems.length;
    const glow = a.info.hold ? glowOf(a.info.tool) : null, byCode = !!rod || (!!held && isRod(held));
    const lit = (draw: () => void) => {
      if (!glow || !byCode || quietSkin) { draw(); return; }
      ctx.save();
      ctx.shadowColor = glow.hue;
      ctx.shadowBlur = (glow.glow === 2 ? 11 + (reducedRef.current ? 0 : 3 * Math.sin(now / 320 + a.info.id.charCodeAt(0))) : 6) * dpr;
      draw();
      if (glow.glow === 2) draw();
      ctx.restore();
    };
    const tool: { head: Vec | null; under: boolean; back: boolean } = { head: null, under: false, back: false }, sweep = { from: p, to: p };
    // (how they walk on the screen, in pixels a second: the sparks a tool at the top leaves are behind it)
    let walks: Vec | null = null;
    if (forgedFar?.glow === 2 && moving && a.path[0] && !reducedRef.current) {
      const far = Math.hypot(a.path[0].x - a.pos.x, a.path[0].y - a.pos.y), to = project(a.path[0]), from = project(a.pos);
      if (far > 0.01) walks = { x: ((to.x - from.x) / far) * SPEED, y: ((to.y - from.y) / far) * SPEED };
    }
    const levelAt = (head: Vec): LevelAt => ({ head, from: sweep.from, to: sweep.to, feet: p, tall: heldTall, zoom: k, dpr, now, seed, still: reducedRef.current, mine: isMe, vel: walks });
    const rim = forgedFar && !byCode ? rimFor(forgedFar, now, seed, reducedRef.current) : undefined;
    if (forgedFar && held) {
      const spot = drawHeld(ctx, p, heldH, held, handSide, look, a.info.id, now, !!a.info.wet, heldTall, dpr, { spot: true, sweep, skin: gems });
      if (spot) { drawLevel(ctx, forgedFar, "back", levelAt(spot)); tool.back = true; }
    }
    const gem = (layer: "under" | "over", head: Vec) => drawGems(ctx, gems, layer, head, p.y, heldTall, k, dpr, now, seed, reducedRef.current, isMe, quietSkin);
    const under = gems?.gems.length ? (head: Vec) => { if (!tool.under) { tool.under = true; gem("under", head); } } : undefined;
    const shine = () => {
      const head = tool.head;
      if (!head || !gems || (!forgedFar && !gems.gems.length)) return;
      if (forgedFar) {
        if (!tool.back) { drawLevel(ctx, forgedFar, "back", { ...levelAt(head), late: true }); }
        drawLevel(ctx, forgedFar, "over", levelAt(head));
      }
      if (gems.gems.length) {
        under?.(head); gem("over", head);
      }
      if (!faded && toolLights.current.length < 60) for (const l of gemLights(gems, quietSkin)) toolLights.current.push({ x: l.ground ? p.x : head.x, y: l.ground ? p.y : head.y, rgb: l.rgb, reach: l.reach, flat: l.ground ? 0.38 : 1, strong: l.strong });
    };
    if (rod && face.view === "back") { lit(() => { tool.head = drawRod(ctx, p, h, rod, a.info.id, now, fishesWith, undefined, look.race, gems, sweep); }); shine(); }
    if (held && face.view === "back") { lit(() => { tool.head = drawHeld(ctx, p, heldH, held, handSide, look, a.info.id, now, !!a.info.wet, heldTall, dpr, { under, rim, sweep, skin: gems }); }); shine(); }
    // ── the bridge built by hand ── (a stone carried in both hands: before them, so behind whoever faces away)
    if (a.info.carry && face.view === "back") drawCarried(ctx, p, h, look, a.info.id, now, moving, dpr, false);
    if (a.info.kt && !a.info.carry && face.view === "back") drawCarriedKrathong(ctx, p, h, a.info.kt, look, a.info.id, now, moving, false);
    // ── the lamp relay ── (a flame borne from a fire to a lamp post: the ring of embers at their feet that says what is
    // left of it, under them; and the flame before them, so behind whoever faces away. Its light is drawn over the night's dark)
    const flame = a.info.flame ? lampsHooks.current?.flame : undefined;
    if (flame) flame(ctx, a.info.flame!, p, h, face.view === "back" ? "both" : "feet", dpr, names);
    if (kit) {
      // Everybody on their own foot: a step offset from their id.
      const step = moving && !perched ? Math.floor(now / 1000 * WALK_FPS) + (a.info.id.charCodeAt(0) & 3) : undefined;
      const mood = a.info.mood ?? 0, seen = moodSeen.current.get(a.info.id);
      if (!seen || seen.mood !== mood) moodSeen.current.set(a.info.id, { mood, at: now });
      const expr = mood && now - (moodSeen.current.get(a.info.id)?.at ?? now) < EXPRESSION_MS + 1500 ? expressionOf(mood) : null;
      // ── a limited outfit's aura (lib/town/limited, components/town/limited-aura): what it is made of about its wearer, at
      // rest and walking; what circles passes behind the doll and before it
      // (only on a copy really won, never on a try in the shop: the owner, 2026-10-31, "ตอนลองชุดในร้าน ไม่เห็น vfx พิเศษ")
      const lim = reducedRef.current ? null : limitedOf(look.outfit);
      const wonIt = !!lim && !a.info.trying && !!limitedOwners.current.get(isMe ? me.id : a.info.id)?.some((o) => o.outfit === lim.base);
      let wearer: Wearer | null = null;
      if (lim && wonIt) {
        const st = limitedAuras.current.get(a.info.id) ?? auraState();
        limitedAuras.current.set(a.info.id, st);
        wearer = { id: a.info.id, kind: lim.look.kind, dye: lim.dye, x: p.x, y: p.y, cell: k * DOLL_PX, s: k * DOLL_PX * 1.8, step, sat: sitting(a) || perched, ground: a.pos, screen: (at) => toScreen(cam.current, at, cam.current.cw, cam.current.ch), minimal: limitedMinimalRef.current || lim.quiet, night: skyNow().lamps, now, state: st };
        auraBehind(ctx, wearer);
      }
      // (in the 3D town's own world a walker on their feet is stood in the scene by it, from the dolls' sheet: below)
      const staged = world3d.current && castAt.current === now && !mapRef.current && dollsDrawn.current.length < DOLL_CELLS.cols * dollRows.current;
      if (!staged) kit.draw(ctx, look, face.view, face.mirror, p.x, p.y, k, { step, blink, talk, expr, eat: eatPose, sit: sitting(a) || perched, perch: !!tableSeatOf(a)?.back }, dpr);
      // (whoever is on their feet, for their shadow; in the 3D town's world everybody, sitting and riding too, to be stood in the scene)
      // (and whoever sits, on the ground or a bench: sat, they had no shadow at all; the owner, 2026-11-18, "ตัวละคร นั่งแล้วเงาหาย")
      if (staged || (castAt.current === now && !perched && !mapRef.current && dollsDrawn.current.length < DOLL_CELLS.cols * dollRows.current)) {
        const Q = dollQ.current, sheet = (dollSheet.current ??= Object.assign(document.createElement("canvas"), { width: DOLL_CELLS.cols * DOLL_CELLS.w * Q, height: dollRows.current * DOLL_CELLS.h * Q }));
        const cell = dollsDrawn.current.length, g = sheet.getContext("2d")!;
        g.save();
        g.beginPath(); g.rect((cell % DOLL_CELLS.cols) * DOLL_CELLS.w * Q, Math.floor(cell / DOLL_CELLS.cols) * DOLL_CELLS.h * Q, DOLL_CELLS.w * Q, DOLL_CELLS.h * Q); g.clip();
        kit.draw(g, look, face.view, face.mirror, (cell % DOLL_CELLS.cols + 0.5) * DOLL_CELLS.w * Q, (Math.floor(cell / DOLL_CELLS.cols) * DOLL_CELLS.h + DOLL_CELLS.foot) * Q, Q, { step, blink, talk, expr, eat: eatPose, sit: sitting(a) || (staged && perched), perch: !!tableSeatOf(a)?.back }, 1);
        g.restore();
        dollsDrawn.current.push({ a, cell, cast: !perched });
        if (staged) capRef.current!.actor(p.x - (DOLL_CELLS.w / 2) * k, p.y - DOLL_CELLS.foot * k, DOLL_CELLS.w * k, DOLL_CELLS.h * k, (cell % DOLL_CELLS.cols) * DOLL_CELLS.w * Q, Math.floor(cell / DOLL_CELLS.cols) * DOLL_CELLS.h * Q, DOLL_CELLS.w * Q, DOLL_CELLS.h * Q, a.pos.x, a.pos.y);
        // The light on their sunward edge (the 3D town's doll wears it): what of the doll is not covered by itself moved
        // a pixel and a half from the sun, in the sun's colour, laid on light.
        // In a shadow they are dimmed whole (the 3D town's doll is): a cool dark laid over their own shape.
        const lit = inShade.current.get(a.info.id) ?? 1;
        if (!staged && lit < 0.85 && rimNow.current) {
          const W = DOLL_CELLS.w, H = DOLL_CELLS.h, cx0 = (cell % DOLL_CELLS.cols) * W, cy0 = Math.floor(cell / DOLL_CELLS.cols) * H;
          const dim = (rimScratch.current ??= Object.assign(document.createElement("canvas"), { width: W, height: H })), e = dim.getContext("2d")!;
          e.globalCompositeOperation = "source-over";
          e.clearRect(0, 0, W, H);
          e.drawImage(sheet, cx0 * Q, cy0 * Q, W * Q, H * Q, 0, 0, W, H);
          e.globalCompositeOperation = "source-in";
          e.fillStyle = "rgb(28,34,62)";
          e.fillRect(0, 0, W, H);
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          // (less by night: the night has darkened them already, and a walker in the moon's shadow was hard to find)
          ctx.globalAlpha *= Math.min(0.42, (1 - lit) * 0.8) * Math.min(1, (rimNow.current?.a ?? 0.48) / 0.48);
          ctx.drawImage(dim, 0, 0, W, H, p.x - (W / 2) * k, p.y - DOLL_CELLS.foot * k, W * k, H * k);
          ctx.restore();
        }
        const R = staged || lit < 0.7 ? null : rimNow.current;
        if (R && R.a > 0.01) {
          const W = DOLL_CELLS.w, H = DOLL_CELLS.h, cx0 = (cell % DOLL_CELLS.cols) * W, cy0 = Math.floor(cell / DOLL_CELLS.cols) * H;
          const edge = (rimScratch.current ??= Object.assign(document.createElement("canvas"), { width: W, height: H })), e = edge.getContext("2d")!;
          e.globalCompositeOperation = "source-over";
          e.clearRect(0, 0, W, H);
          e.drawImage(sheet, cx0 * Q, cy0 * Q, W * Q, H * Q, 0, 0, W, H);
          e.globalCompositeOperation = "destination-out";
          e.drawImage(sheet, cx0 * Q, cy0 * Q, W * Q, H * Q, -R.x * 1.6, R.y * 1.6, W, H);
          e.globalCompositeOperation = "source-in";
          e.fillStyle = `rgb(${R.rgb})`;
          e.fillRect(0, 0, W, H);
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha *= Math.min(1, R.a * 1.6);
          ctx.drawImage(edge, 0, 0, W, H, p.x - (W / 2) * k, p.y - DOLL_CELLS.foot * k, W * k, H * k);
          ctx.restore();
        }
      }
      // ── the cloud ram's flock ── (a mount seen from the front: its head over the rider's legs)
      if (big) big.head(); else mount?.head?.();
      // ── Granny Twilla's limited outfits ── (now and then what the outfit is made of shows: bats slip out of the
      // count's cape, the pumpkin's ghost flames flicker off; a one-shot of PixelLab's, in the doll's own pixels)
      const design = outfitBaseId(look.outfit);
      if (design && design in LIMITED_FX && !reducedRef.current && !limitedMinimalRef.current && !limitedOf(look.outfit)?.quiet) limitedFx(ctx, a.info.id, design as keyof typeof LIMITED_FX, p.x, p.y, k, face.mirror, now, sitting(a) || perched);
      if (wearer) {
        auraFront(ctx, wearer);
        if (wearer.night > 0.2) {
          if (auraDark.current.length < 24) auraDark.current.push(wearer);
          if (toolLights.current.length < 110) for (const l of auraLights(wearer)) toolLights.current.push({ ...l, flat: 1 });
        }
      }
    } else {
      // Until the dolls arrive: a simple figure.
      ctx.fillStyle = "#6aa9e0";
      roundRect(ctx, p.x - 9 * k, p.y - h * 0.55 - bob, 18 * k, h * 0.5, 8 * k);
      ctx.fill();
      ctx.fillStyle = "#e5b48a";
      ctx.beginPath();
      ctx.arc(p.x, p.y - h * 0.72 - bob, h * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }
    if (rod && face.view !== "back") { lit(() => { tool.head = drawRod(ctx, p, h, rod, a.info.id, now, fishesWith, undefined, look.race, gems, sweep); }); shine(); }
    if (held && face.view !== "back") { lit(() => { tool.head = drawHeld(ctx, p, heldH, held, handSide, look, a.info.id, now, !!a.info.wet, heldTall, dpr, { under, rim, sweep, skin: gems }); }); shine(); }
    if (a.info.carry && face.view !== "back") drawCarried(ctx, p, h, look, a.info.id, now, moving, dpr, true);
    if (a.info.kt && !a.info.carry && face.view !== "back") drawCarriedKrathong(ctx, p, h, a.info.kt, look, a.info.id, now, moving, true);
    if (flame && face.view !== "back") flame(ctx, a.info.flame!, p, h, "hands", dpr, names);   // ── the lamp relay ──

    const top = p.y - h * 1.12 - bob;
    ctx.font = `10px ${fontRef.current}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // The microphone, when they are in voice.
    if (a.info.voice) {
      const bx = p.x + h * 0.34, by = p.y - h * 0.86 - bob;
      ctx.beginPath();
      ctx.arc(bx, by, 8, 0, Math.PI * 2);
      ctx.fillStyle = a.info.muted ? "#d14b3a" : "#2a7d6f";
      ctx.fill();
      drawIcon(ctx, iconImg.current, a.info.muted ? "muted" : "mic", bx, by, 11);
    }
    // Looking at another page.
    if (away) {
      const bx = p.x - h * 0.34, by = p.y - h * 0.86 - bob;
      ctx.beginPath();
      ctx.arc(bx, by, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#36414f";
      ctx.fill();
      drawIcon(ctx, iconImg.current, "away", bx, by, 11);
    }
    // What they are eating: the dish set down before them, on the side they face, and a morsel on its way up to
    // their mouth (when they face the viewer, and their picture says where the mouth is).
    if (eats && eatPose !== undefined) {
      // held: in the hands, in front of the doll; seen from behind it is before them, out of sight
      const hand = kit?.handOf(look, face.view, face.mirror, k, eatPose);
      if (hand) { drawIcon(ctx, iconImg.current, a.info.eat as IconName, p.x + hand.x, p.y + hand.y, 12 * k); kit?.drawFingers(ctx, look, face.view, face.mirror, p.x, p.y, k, eatPose, dpr); }
    } else if (eats) {
      const side = face.mirror ? -1 : 1, size = 17 * k, px = Math.max(1, k);
      const dish = { x: p.x + side * h * 0.5, y: p.y - size * 0.3 };
      drawIcon(ctx, iconImg.current, a.info.eat as IconName, dish.x, dish.y, size);
      const mouth = kit?.mouthOf(look, face.view, face.mirror, k, true);
      if (mouth && bite >= 0 && bite < 0.34) {
        const t = bite / 0.34, from = { x: dish.x, y: dish.y - size * 0.35 }, to = { x: p.x + mouth.x, y: p.y + mouth.y };
        // up in an arc, a little towards the viewer
        const mx = from.x + (to.x - from.x) * t, my = from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 5 * k;
        const snap = (n: number) => Math.round(n / px) * px;
        ctx.fillStyle = "#3d2913";
        ctx.fillRect(snap(mx) - 2 * px, snap(my) - 2 * px, 4 * px, 4 * px);
        ctx.fillStyle = "#f6e7c4";
        ctx.fillRect(snap(mx) - px, snap(my) - px, 2 * px, 2 * px);
      }
    }
    ctx.restore();
    // In the cold, their breath (lib/town/season): a small cloud from the mouth now and then, more often walking.
    if (!reducedRef.current && !afloat) breathe(ctx, a.info.id, p, h, face, moving, now, kit?.mouthOf(look, face.view, face.mirror, k, sitting(a) || perched) ?? null);

    boxes.push({ id: a.info.id, x0: p.x - h * 0.38, y0: top, x1: p.x + h * 0.38, y1: foot.y + 22 });
    const name = isMe ? `${a.info.name} (${words.current.you})` : a.info.name;
    const said = a.said && wall - a.said.at < BUBBLE_MS ? a.said : null;
    const typing = !said && (isMe ? !!a.info.typing : !!sessionRef.current?.isTyping(a));
    const sign = signOf(a.info.sign);
    // Nameplates share their owner's depth: a character in front covers the plate behind.
    // (── the cloud ram's flock ── a passenger's plate rests while the flock walks: eight plates bobbing in a crowd of
    // lambs hide the lambs; they are back as it stops)
    // (the city: a nameplate goes over everything, as what they say does: its ground's steps and kerbs in front of whoever
    // stands lower would hide it, the owner, 2026-11-23, "ชื่อตัวละครโดนพื้นบัง"; elsewhere it shares its owner's depth)
    // (on a casino sofa, below the plates of whoever sits to the left)
    const fy = foot.y + sofaDrop(a);
    const plate = (nameA = 1, restA = 1) => {
      if (!(mount && carrier?.path.length)) {
        ctx.save();
        const base = faded || away ? 0.6 : 1;
        ctx.globalAlpha = base * nameA;
        label(ctx, name, p.x, fy + 13, isMe ? "#e5cc80" : "#e3e8ef", "rgba(15,19,25,0.78)");
        ctx.globalAlpha = base * nameA * restA;
        if (ctx.globalAlpha < 0.02) { ctx.restore(); return; }
        // the title somebody chose to wear, under their name (lib/town/lines); and for whoever has chosen none, the
        // name the well has for those who carried enough water to it, as before there were lines
        const who = isMe ? ranksRef.current.me : a.info.id, worn = ranksRef.current.titles[who], title = worn ? titleOf(worn.line, worn.rank) : null;
        const rank = ranksRef.current.ranks[who] ?? 0;
        if (title) drawTitlePlate(ctx, { text: words.current.th ? title.th : title.en, line: worn.line, rank: worn.rank, x: p.x, y: fy + 31, now, seed: seedOf(a.info.id), img: iconImg.current, font: fontRef.current, reduced: reducedRef.current });
        else if (rank > 0) tag(ctx, RANK_TITLES[rank - 1][words.current.th ? 0 : 1], p.x, fy + 31, RANK_INK[rank - 1]);
        // (Granny Twilla's: a try is said to be one; a limited copy worn by its winner says its number)
        const below = fy + (title || rank > 0 ? 49 : 31);
        if (a.info.trying) tag(ctx, words.current.th ? "ลองชุด" : "Trying on", p.x, below, "#9fd0ff");
        else {
          const lim = limitedOwners.current.get(isMe ? me.id : a.info.id)?.find((o) => o.outfit === outfitBaseId(look.outfit)), worn = limitedOf(look.outfit);
          if (lim && worn) {
            const plate: LimitedTitle = { text: words.current.th ? worn.look.title.th : worn.look.title.en, number: `#${lim.edition}/${lim.copies}`, kind: worn.look.kind, dye: worn.dye, x: p.x, y: below, now, seed: seedOf(a.info.id), font: fontRef.current, reduced: reducedRef.current || limitedMinimalRef.current || worn.quiet };
            drawLimitedTitle(ctx, plate);
            // (after dark it shines through, as a lamp does)
            if (skyNow().lamps >= 0.2 && auraPlates.current.length < 24) auraPlates.current.push(plate);
          } else if (lim) tag(ctx, `LIMITED #${lim.edition}/${lim.copies}`, p.x, below, "#e9c6ff");
        }
        ctx.restore();
      }
    };
    // (the city: every nameplate of the frame is laid out together, so none covers another: the owner, 2026-11-24,
    // "ชื่อมันบังดูรกเกินไป มีวิธีที่ดีกว่านี้ไหม ในการแสดงชื่อให้ไม่ทับ")
    if (CITY && !(mount && carrier?.path.length)) {
      ctx.save();
      ctx.font = `600 12px ${fontRef.current}`;
      const nameW = ctx.measureText(name).width + 14;
      const who = isMe ? ranksRef.current.me : a.info.id, worn = ranksRef.current.titles[who], title = worn ? titleOf(worn.line, worn.rank) : null;
      const rank = ranksRef.current.ranks[who] ?? 0;
      let restW = 0, restH = 0;
      if (title) { restW = plateSize(ctx, words.current.th ? title.th : title.en, worn.rank, fontRef.current).w + 28; restH = 20; }
      else if (rank > 0) { ctx.font = `600 10px ${fontRef.current}`; restW = ctx.measureText(RANK_TITLES[rank - 1][words.current.th ? 0 : 1]).width + 12; restH = 18; }
      if (a.info.trying || limitedOwners.current.get(isMe ? me.id : a.info.id)?.length) { restW = Math.max(restW, 130); restH += 18; }
      ctx.restore();
      const dx = p.x - cam.current.cw / 2, dy = fy - cam.current.ch / 2;
      plateQ.current.push({ id: a.info.id, me: isMe, x: p.x, y: fy, nameW, restW, restH, prio: isMe ? -1e9 : (said || typing ? -1e6 : 0) + Math.hypot(dx, dy), draw: plate });
    } else plate();
    names.push(() => {
      // The sign they hold up: its pole in their hand, its board over their head; what they say goes over the board.
      const board = sign ? drawSign(ctx, a, p, h, top, sign, handSide, look, isMe, faded, now) : top;
      // Their try at the forge (lib/town/forge-show): a plate over their head, the knocks, and what came of it.
      const over = a.forged ? drawForged(ctx, iconImg.current, a.forged, p.x, board - 2, wall, { reduced: reducedRef.current, font: fontRef.current, th: words.current.th }) : board;
      // What they just typed, over their head; it fades in its last moment.
      if (said) bubble(ctx, a.info.id, said.text, p.x, over - 2, Math.min(1, (BUBBLE_MS - (wall - said.at)) / 800));
      else if (typing) dots(ctx, a.info.id, p.x, over - 2, now);
    });
  }

  /**
   * A sign held up (lib/town/sign; the owner, 2026-10-06: "อยากให้เหมือนกำลังชูป้ายอยู่"): a pole in the fist, raised
   * beside the head, and a wooden board over the head that says what it is: a chat room (and how many are in it), or
   * a stall (whether it sells, buys, or both), then its title. It sways a little, each on their own beat. Where the
   * board is on the screen is kept, for a tap on it. Returns the board's top, for whatever else goes over a head.
   */
  function drawSign(ctx: CanvasRenderingContext2D, a: Avatar, p: Vec, h: number, top: number, sign: Sign, side: 1 | -1, look: Look, isMe: boolean, faded: boolean, now: number): number {
    const th = words.current.th, px = Math.max(1, Math.round(cam.current.s));
    const sway = reducedRef.current ? 0 : Math.sin(now / 560 + a.info.id.charCodeAt(0) * 1.7) * 1.6;
    const marks: Array<{ text: string; ink: string }> = sign.kind === "chat" ? [] : [
      ...(sign.sells ? [{ text: th ? "ขาย" : "SELL", ink: SIGN_INK.sell }] : []), ...(sign.buys ? [{ text: th ? "รับซื้อ" : "BUY", ink: SIGN_INK.buy }] : []),
    ];
    const title = sign.title || (sign.kind === "chat" ? (th ? "ห้องแชท" : "Chat room") : marks.length ? "" : (th ? "ร้าน" : "Stall"));
    const count = sign.kind === "chat" ? `${sign.n}/${SIGN.cap}` : "";
    const small = `700 10px ${fontRef.current}`, big = `700 12px ${fontRef.current}`;
    ctx.save();
    if (faded) ctx.globalAlpha = 0.45;
    ctx.textBaseline = "middle";
    ctx.font = small;
    const markW = marks.map((m) => Math.ceil(ctx.measureText(m.text).width) + 8), countW = count ? Math.ceil(ctx.measureText(count).width) + 8 : 0;
    ctx.font = big;
    const titleW = title ? Math.ceil(ctx.measureText(title).width) : 0, badge = sign.kind === "chat" ? 16 : 0;
    const parts = [badge, ...markW, titleW, countW].filter((n) => n > 0), gap = 5, pad = 8, bh = 24;
    const w = parts.reduce((t, n) => t + n, 0) + gap * (parts.length - 1) + pad * 2;
    const bx = Math.round(p.x + sway - w / 2), by = Math.round(top - 10 - bh);
    // the pole: from their fist, raised beside their head, up to the board
    const hx = Math.round(p.x + side * h * 0.3), hy = Math.round(p.y - h * 0.5), tx = Math.round(p.x + sway + side * 5), ty = by + bh;
    for (const [ink, wide] of [["#2a1b12", 3 + 2 * px], ["#9a6b3c", 1 + px]] as const) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.moveTo(hx, hy + 5);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }
    // the fist that holds it: a few pixels of their own skin, edged dark
    ctx.fillStyle = "#2a1b12";
    ctx.fillRect(hx - 2 * px, hy - px, 4 * px, 4 * px);
    ctx.fillStyle = SKINS[look.skin]?.hex ?? "#e8b98f";
    ctx.fillRect(hx - px, hy, 2 * px, 2 * px);
    // the board: a dark edge, planks with a seam between them, a light top and a shaded foot, a nail at each corner
    ctx.fillStyle = "#2a1b12";
    ctx.fillRect(bx - 2, by - 2, w + 4, bh + 4);
    ctx.fillStyle = isMe ? "#d9aa63" : "#c8975a";
    ctx.fillRect(bx, by, w, bh);
    ctx.fillStyle = "#e9c78b";
    ctx.fillRect(bx, by, w, 2);
    ctx.fillStyle = "#a47238";
    ctx.fillRect(bx, by + bh - 3, w, 3);
    ctx.fillStyle = "rgba(90,58,28,0.3)";
    ctx.fillRect(bx, by + 12, w, 1);
    ctx.fillStyle = "#5b3a1c";
    for (const [nx, ny] of [[bx + 2, by + 3], [bx + w - 4, by + 3], [bx + 2, by + bh - 6], [bx + w - 4, by + bh - 6]]) ctx.fillRect(nx, ny, 2, 2);
    // what it says, left to right
    let x = bx + pad;
    const cy = by + bh / 2;
    if (badge) {
      ctx.fillStyle = SIGN_INK.dark;
      ctx.beginPath();
      ctx.arc(x + badge / 2, cy, badge / 2, 0, Math.PI * 2);
      ctx.fill();
      drawIcon(ctx, iconImg.current, "chat", x + badge / 2, cy, 11);
      x += badge + gap;
    }
    ctx.textAlign = "center";
    ctx.font = small;
    marks.forEach((m, i) => {
      ctx.fillStyle = m.ink;
      roundRect(ctx, x, cy - 7, markW[i], 14, 3);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillText(m.text, x + markW[i] / 2, cy + 0.5);
      x += markW[i] + gap;
    });
    if (title) {
      ctx.font = big;
      ctx.textAlign = "left";
      ctx.fillStyle = SIGN_INK.text;
      ctx.fillText(title, x, cy + 0.5);
      x += titleW + gap;
    }
    if (count) {
      ctx.font = small;
      ctx.textAlign = "center";
      ctx.fillStyle = SIGN_INK.dark;
      roundRect(ctx, x, cy - 7, countW, 14, 3);
      ctx.fill();
      ctx.fillStyle = SIGN_INK.pale;
      ctx.fillText(count, x + countW / 2, cy + 0.5);
    }
    ctx.restore();
    signBoxes.current.push({ id: a.info.id, x0: bx - 2, y0: by - 2, x1: bx + w + 2, y1: by + bh + 2 });
    return by - 2;
  }

  /** "…" over somebody typing: a small bubble, its three dots rising one after another. */
  function dots(ctx: CanvasRenderingContext2D, id: string, x: number, bottom: number, now: number) {
    const page = saidOn(ctx);
    if (page) {
      page.typing(id, x, bottom, (i) => reducedRef.current ? 0 : Math.max(0, Math.sin(now / 160 - i * 0.9)) * 3);
      return;
    }
    const w = 38, h = 20, top = bottom - h - 6;
    ctx.save();
    ctx.fillStyle = "rgba(227,232,239,0.96)";
    roundRect(ctx, x - w / 2, top, w, h, 10);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 5, top + h - 1);
    ctx.lineTo(x, top + h + 5);
    ctx.lineTo(x + 5, top + h - 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#0f1319";
    for (let i = 0; i < 3; i++) {
      const lift = reducedRef.current ? 0 : Math.max(0, Math.sin(now / 160 - i * 0.9)) * 3;
      ctx.beginPath();
      ctx.arc(x - 9 + i * 9, top + h / 2 - lift, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** What is said goes on the page, sharp on any window (lib/town/said-layer); but on a test map's own canvas there, and in the cave, whose dark falls over everything on its map, this too. */
  function saidOn(ctx: CanvasRenderingContext2D) {
    return ctx.canvas === canvasRef.current && placeRef.current !== "cave" ? saidLayer.current : null;
  }

  function bubble(ctx: CanvasRenderingContext2D, id: string, text: string, x: number, bottom: number, alpha: number) {
    const page = saidOn(ctx);
    if (page) {
      page.said(id, text, x, bottom, alpha, fontRef.current, (t, width, measure) => wrapLines(t, width, measure, 3), cam.current.cw);
      return;
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `500 12px ${fontRef.current}`;
    const lines = wrapLines(text, 168, (t) => ctx.measureText(t).width, 3);
    const lh = 16;
    const width = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 18;
    const height = lines.length * lh + 10;
    const top = bottom - height - 6;
    ctx.fillStyle = "rgba(227,232,239,0.96)";
    roundRect(ctx, x - width / 2, top, width, height, 10);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 6, top + height - 1);
    ctx.lineTo(x, top + height + 6);
    ctx.lineTo(x + 6, top + height - 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#0f1319";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    lines.forEach((l, i) => ctx.fillText(l, x, top + 5 + lh / 2 + i * lh + 0.5));
    ctx.restore();
  }

  /**
   * A popoto outing (lib/town/popotos), pushed into the frame's back-to-front
   * list. Everything moves by the wall clock, so a ball kicked on one screen
   * is in the air on everybody's.
   */
  function drawOuting(o: Outing, things: Array<{ depth: number; draw: () => void }>) {
    const scenery = sceneryRef.current, v = cam.current, ctx = canvasRef.current?.getContext("2d");
    if (!scenery || !ctx) return;
    const wall = Date.now(), still = reducedRef.current, dpr = window.devicePixelRatio || 1;
    // reduced motion: only the picnic, sitting still
    if (still && o.activity !== "lunch") return;
    const alpha = presence(o, wall), t = still ? 0 : wall - o.start, k = v.s * POPOTO_K;
    const put = (name: string, at: { x: number; y: number }, mirror: boolean, lift = 0) => {
      const c = project(at);
      if (!onScreen(c)) return;
      things.push({ depth: at.x + at.y, draw: () => {
        ctx.save();
        ctx.globalAlpha = alpha;
        scenery.drawProp(ctx, name, c.x, c.y - lift * v.s, k, dpr, 0, mirror);
        ctx.restore();
      } });
    };
    if (o.route) {
      const at = alongRoute(o, wall);
      if (!at) return;
      // drawn facing right; mirrored when heading left on the screen
      const left = at.dir.x - at.dir.y < 0;
      const name = o.activity === "rush" ? `pr${1 + (Math.floor(t / 90) % 4)}` : `pt${[1, 2, 3, 2][Math.floor(t / 320) % 4]}`;
      put(name, at.pos, left);
      return;
    }
    const spots = o.spots ?? [];
    if (o.activity === "lunch") {
      put(`pe${[1, 1, 2, 3, 3, 2][Math.floor(t / 380) % 6]}`, spots[0], false);
      return;
    }
    // two playing: the one on the left faces right, the other is mirrored; the ball or the
    // shuttlecock goes from one to the other and back, hit as it arrives
    const [a, b] = spots, football = o.activity === "football", period = football ? 2400 : 2800;
    const phase = (t % period) / period, toB = phase < 0.5, k2 = (phase % 0.5) * 2;
    const swing = (mine: boolean) => {
      // ms since this one last hit it, and until it next does
      const since = ((t + (mine ? 0 : period / 2)) % period), until = period - since;
      const n = football ? "pk" : "pb";
      return since < 260 ? `${n}3` : until < 340 ? `${n}2` : `${n}1`;
    };
    put(swing(true), a, false);
    put(swing(false), b, true);
    const from = toB ? a : b, to = toB ? b : a, reach = football ? 0.45 : 0.6;
    const dx = Math.sign(to.x - from.x) * reach;
    const p = { x: from.x + dx + (to.x - from.x - 2 * dx) * k2, y: from.y + 0.02 };
    const lift = football ? 4 + 10 * Math.sin(Math.PI * k2) : 30 + 70 * Math.sin(Math.PI * k2);
    put(football ? "ball" : "shuttle", p, !toB, lift);
  }

  /** A sign over the map: text in a pill, with a small picture before it if given (the site's popoto). */
  function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, fg: string, bg: string, icon?: HTMLImageElement | null) {
    ctx.font = `600 12px ${fontRef.current}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const tw = ctx.measureText(text).width, iw = icon?.complete && icon.naturalWidth ? 18 : 0;
    const w = tw + 14 + iw;
    ctx.fillStyle = bg;
    roundRect(ctx, x - w / 2, y - 10, w, 20, 10);
    ctx.fill();
    if (iw) ctx.drawImage(icon!, x - w / 2 + 5, y - 8, 16, 16);
    ctx.fillStyle = fg;
    ctx.fillText(text, x + iw / 2, y + 0.5);
  }

  /**
   * A few lines of somebody's words in a bubble whose foot is at (x, y), wrapped by word to a width, five lines at most
   * (a floated krathong's wish, for everybody: the owner, 2026-11-24).
   */
  function noteBubble(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW = 220) {
    ctx.save();
    ctx.font = `500 12px ${fontRef.current}`;
    const Seg = (Intl as unknown as { Segmenter?: new (l: string, o: { granularity: string }) => { segment: (t: string) => Iterable<{ segment: string }> } }).Segmenter;
    const words = Seg ? [...new Seg("th", { granularity: "word" }).segment(text)].map((s) => s.segment) : text.split(/(s+)/);
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      if (line && ctx.measureText(line + w).width > maxW) { lines.push(line.trim()); line = w.trimStart(); } else line += w;
    }
    if (line.trim()) lines.push(line.trim());
    const shown = lines.slice(0, 5);
    if (lines.length > 5) shown[4] = shown[4].replace(/s*S?$/, "…");
    const lh = 16, w = Math.max(...shown.map((l) => ctx.measureText(l).width)) + 16, h = shown.length * lh + 10;
    // (kept on the screen: a krathong by its edge says its wish inward)
    const cw = ctx.canvas.width / (ctx.getTransform().a || 1);
    x = Math.min(Math.max(x, w / 2 + 6), Math.max(w / 2 + 6, cw - w / 2 - 6));
    // (solid, with a gold edge: over a nameplate it hides it whole for the moment it is read, nothing showing through; Codex)
    ctx.fillStyle = "#0f1319";
    roundRect(ctx, x - w / 2, y - h, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = "rgba(229,204,128,0.6)";
    ctx.lineWidth = 1;
    roundRect(ctx, x - w / 2 + 0.5, y - h + 0.5, w - 1, h - 1, 8);
    ctx.stroke();
    ctx.fillStyle = "#f3e3c3";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    shown.forEach((l, i) => ctx.fillText(l, x, y - h + 5 + lh * i + lh / 2));
    ctx.restore();
  }

  /** A few small words under a name: what somebody is called for what they have done. */
  /** A limited outfit's one-shot over its wearer, every eight to fourteen seconds (half as often sitting). */
  function limitedFx(ctx: CanvasRenderingContext2D, id: string, design: keyof typeof LIMITED_FX, x: number, y: number, k: number, mirror: boolean, now: number, sat: boolean) {
    const fx = LIMITED_FX[design], img = limitedImgs.current[design] ??= Object.assign(new Image(), { src: fx.src });
    const st = limitedAt.current.get(id) ?? { next: now + 1500 + Math.random() * 5000, start: null as number | null };
    limitedAt.current.set(id, st);
    if (st.start === null && now >= st.next) st.start = now;
    if (st.start === null || !img.complete || !img.naturalWidth) return;
    const f = Math.floor((now - st.start) / fx.ms);
    if (f >= fx.frames) { st.start = null; st.next = now + (8000 + Math.random() * 6000) * (sat ? 2 : 1); return; }
    const s = k * DOLL_PX;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    if (mirror) ctx.scale(-1, 1);
    ctx.drawImage(img, (f % fx.columns) * fx.w, Math.floor(f / fx.columns) * fx.h, fx.w, fx.h, Math.round(fx.ox * s), Math.round(fx.oy * s), Math.round(fx.w * s), Math.round(fx.h * s));
    ctx.restore();
  }

  function tag(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, fg: string) {
    ctx.font = `600 10px ${fontRef.current}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const w = ctx.measureText(text).width + 12;
    ctx.fillStyle = "rgba(15,19,25,0.72)";
    roundRect(ctx, x - w / 2, y - 8, w, 16, 8);
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.fillText(text, x, y + 0.5);
  }

  /* ── input ───────────────────────────────────────────────────────────── */
  const local = (clientX: number, clientY: number) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: clientX - r.left, y: clientY - r.top };
  };

  const tileAt = (x: number, y: number): Vec => {
    const v = cam.current;
    const iso = toIsoPoint(v, x, y, v.cw, v.ch);
    const t = tileUnder(iso.x, iso.y);
    return { x: Math.floor(t.x), y: Math.floor(t.y) };
  };

  /** A building under the pointer: its footprint, or its walls above it. */
  const buildingAt = (x: number, y: number): Building | null => {
    const v = cam.current;
    for (const b of BUILDINGS) {
      // Walk down from the pointer through the wall's height: if any point
      // lands on the footprint, the pointer is on the building.
      for (let lift = 0; lift <= b.height; lift += 6) {
        const iso = toIsoPoint(v, x, y, v.cw, v.ch);
        const t = tileUnder(iso.x, iso.y + lift);
        if (t.x >= b.x && t.x < b.x + b.w && t.y >= b.y && t.y < b.y + b.h) return b;
      }
    }
    return null;
  };

  /** Somebody under the pointer, the one in front first. */
  const personAt = (x: number, y: number) => personHitAt(hits.current, x, y,
    gameRef.current && boxKnown() ? storeBox.current : null);
  /**
   * Somebody else under the pointer: my own doll is gone through, to whoever stands behind me or to the tile, rock or
   * plot under me (members, 2026-10-15: "ขอให้เอาการคลิกโดนตัวเองออก มันขัดขวางการเดินมากๆ"; a step beside me and a
   * swing at a rock behind me both opened my own card). Dressing and my own page are in the menu and on their keys.
   */
  const otherAt = (x: number, y: number) => personHitAt(hits.current, x, y,
    gameRef.current && boxKnown() ? storeBox.current : null, sessionRef.current?.self.info.id ?? null);

  const tap = (x: number, y: number) => {
    setHint(false);
    setHistoryOpen(false);
    boxWant.current = false;
    feastWant.current = false;
    signWant.current = null;
    // a sign held up: what it is for (its board is over a head, and over whatever is behind it)
    const board = signBoxes.current.find((b) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1);
    if (board) { setPopover(null); setCard(null); openSign(board.id); return; }
    // (my own doll drawn over a plot, a rock or a step behind me is no reason that cannot be tapped: a tap on me is for
    // what is under me, the owner's ask of 2026-10-15 that every plot of a bed be reachable)
    const who = otherAt(x, y);
    // (a thing lying at somebody's feet is drawn over them: a tap on it is for the thing, not for who stands there)
    // ── the pasture ── (and an egg laid out, or a forage spot: small things on the ground, taken before whoever stands over them)
    const atFeet = !!who && gameRef.current && (!!groundTap.current?.(x, y, true) || !!pastureHooks.current?.feet(x, y));
    // (and so is an insect that is over somebody, my own doll too: with a net in the hand a tap on one within reach is
    // a swing at it, not a look at who stands behind it. Until 2026-10-08 the person was asked first, and an insect
    // that came to where its hunter stood, as one called by nectar does, could not be swung at at all: every tap
    // opened the hunter's own card. A member: "กดหลายรอบแล้วแต่ก็ยังจับไม่ได้". Whoever sits or holds a sign up swings
    // at nothing, as before: for them the net is never asked.)
    if (who && !atFeet && gameRef.current && bugsTap.current && !sessionRef.current?.stuck() && !sessionRef.current?.seated) {
      const v = cam.current, iso = toIsoPoint(v, x, y, v.cw, v.ch);
      if (bugsTap.current(tileUnder(iso.x, iso.y), true)) { setPopover(null); setCard(null); return; }
    }
    if (who && !atFeet) { setPopover(null); setCard({ id: who.id, x: (who.x0 + who.x1) / 2, top: who.y0, bottom: who.y1 }); return; }
    setCard(null);
    const b = buildingAt(x, y);
    if (b) { setPopover({ b, x, y }); return; }
    const bb = boardBox.current;
    if (bb && x >= bb.x0 && x <= bb.x1 && y >= bb.y0 && y <= bb.y1) { setPopover(null); openBoard(); return; }
    // (v336) Loy Krathong's stall, and the hall of the year's krathongs: the stall's panel, in the board's place
    for (const fb of [stallBox.current, hallBox.current]) if (gameRef.current && fb && x >= fb.x0 && x <= fb.x1 && y >= fb.y0 && y <= fb.y1) { setPopover(null); openStall(null); return; }
    // a floated krathong: whose it is, over it (the nearest drawn last, so the one on top)
    for (let i = riverHits.current.length - 1; i >= 0; i--) {
      const h = riverHits.current[i];
      if (x >= h.x0 && x <= h.x1 && y >= h.y0 && y <= h.y1) { setPopover(null); riverPicked.current = { id: h.id, until: Date.now() + 6000 }; return; }
    }
    // the trade board: the members' notices, opened as the Popoto Board is (where the game is open to me)
    const tb = tradeBoardBox.current;
    if (gameRef.current && tb && x >= tb.x0 && x <= tb.x1 && y >= tb.y0 && y <= tb.y1) { setPopover(null); openTrade("board"); return; }
    // (and the editor's farm's two vegetable vending machines, the same board: lib/town/farm2's F2_TRADE_BOARDS)
    if (gameRef.current && farmTradeBoxes.current.some((f) => x >= f.x0 && x <= f.x1 && y >= f.y0 && y <= f.y1)) { setPopover(null); openTrade("board"); return; }
    // ── Granny Twilla's clothes shop ── (the notice board on her wall: the week's auction)
    const sbb = shopBoardBox.current;
    if (sbb && x >= sbb.x0 && x <= sbb.x1 && y >= sbb.y0 && y <= sbb.y1) { setPopover(null); openShopPanel("auction"); return; }
    // the fountain: a wish (the game's: until it is open to me, the fountain is only a fountain)
    const fb = fountainBox.current;
    if (gameRef.current && fb && x >= fb.x0 && x <= fb.x1 && y >= fb.y0 && y <= fb.y1) { setPopover(null); openFountain(); return; }
    // ── the Popoto Casino ── (a machine or its stool: walked to, sat at, and its sheet opened; the counter: the casino's desk)
    const machine = placeRef.current === "casino" ? casinoArtRef.current?.hit(x, y) ?? null : null;
    if (machine !== null && casinoTap.current) { setPopover(null); setPeopleOpen(false); casinoTap.current(machine); return; }
    // a shopkeeper: a talk; a gateway: walk to it, and through
    const keeper = keeperBoxes.current.find((k) => x >= k.x0 && x <= k.x1 && y >= k.y0 && y <= k.y1);
    if (keeper) { setPopover(null); openTalk(keeper.id); return; }
    // ── the pasture ── (Uncle Popoto, the nest, a trough, an animal of mine or one I may care for: done or opened at once;
    // an egg of mine, a forage spot, the gate, the wagon at its stop: walked up to first)
    if (gameRef.current && pastureHooks.current && !sessionRef.current?.stuck()) {
      const hit = pastureHooks.current.tap(x, y);
      if (hit) { setPopover(null); setPeopleOpen(false); if (hit !== true && sessionRef.current?.walkTo(hit.walk)) cam.current.follow = true; return; }
    }
    // Whoever holds a sign up, is in a chat room or looks at a stall stays where they are: a tap that would walk
    // them (to a gate, a bench, a thing, the chest, a tile) says why instead, and nothing is put down by a slip.
    const stuck = sessionRef.current?.stuck();
    if (stuck) { setPopover(null); setPeopleOpen(false); sayStuck(stuck); return; }
    // Whoever sits stays sat (the owner, 2026-10-08: a slip of the finger on the map walked somebody off their seat and
    // out of their meal: "ช่วยทำให้การนั่งแล้วคลิกเป็นการหันหน้าก็พอ"): a tap that would have walked them turns them to
    // that side. They get up by the key or by the button that is there while they sit. A dining table's top still
    // opens the feast table from one's place at it.
    const sat = sessionRef.current;
    if (sat?.seated) {
      setPopover(null); setPeopleOpen(false);
      const table = gameRef.current ? feastBoxes.current.find((k) => x >= k.x0 && x <= k.x1 && y >= k.y0 && y <= k.y1) : null;
      if (table && openFeast(table.table)) return;
      sat.turnTo(x < spotOf(sat.self).x);
      return;
    }
    const gate = gateBoxes.current.find((k) => x >= k.x0 && x <= k.x1 && y >= k.y0 && y <= k.y1);
    if (gate) {
      setPopover(null); setPeopleOpen(false);
      // (the casino's door asks again on the way: shut since the last read, it is a storehouse's by the time I reach it)
      if (gate.casino) window.dispatchEvent(new Event("cashtown:casino-door"));
      if (sessionRef.current?.walkTo({ x: gate.to[0], y: gate.to[1] })) cam.current.follow = true;
      return;
    }
    // a bench, anywhere on its picture: walk up to it and sit down
    const seat = benchUnder(x, y);
    if (seat >= 0) { setPopover(null); setPeopleOpen(false); if (sessionRef.current?.sitOn(seat)) cam.current.follow = true; return; }
    setPopover(null);
    setPeopleOpen(false);
    // with a net in the hand, a tap on an insect within reach is a swing at it
    if (gameRef.current && bugsTap.current) {
      const v = cam.current, iso = toIsoPoint(v, x, y, v.cw, v.ch);
      if (bugsTap.current(tileUnder(iso.x, iso.y))) return;
    }
    // a thing lying on the ground: picked up if I stand by it, walked to and picked up otherwise. (Asked after the
    // net: an insect is drawn over whatever lies under it, and a swing aimed at one is not to turn into something else.)
    if (gameRef.current && groundTap.current) {
      const thing = groundTap.current(x, y);
      if (thing) { if (thing.walk && sessionRef.current?.walkTo(thing.walk)) cam.current.follow = true; return; }
    }
    // ── the far side ── (a tree, a rock, a ladder, a lift, the mine's mouth, the yard's chest: whoever has asked the far
    // side's module for taps on one has this one; none answers while the far side is shut. With nobody asking, it is a step, as anywhere)
    if (isFar() && moreArt.current?.tap(x, y)) return;
    // ── the bridge built by hand ── (its pile and its sign: done from where I stand, or walked up to first)
    if (gameRef.current && bridgeTap.current) {
      const hit = bridgeTap.current(x, y);
      if (hit) { if (hit.walk && sessionRef.current?.walkTo(hit.walk)) cam.current.follow = true; return; }
    }
    // ── the lamp relay ── (the farm's brazier, a board, a lamp post: done from where I stand, or walked up to first)
    if (gameRef.current && lampsHooks.current) {
      const hit = lampsHooks.current.tap(x, y);
      if (hit) { if (hit.walk && sessionRef.current?.walkTo(hit.walk)) cam.current.follow = true; return; }
    }
    // the storage box: walk up to it, and open it (until whoever keeps the game knows of one, the chest is only a
    // chest). Asked after the net, for the same reason, and after a thing lying before it, which is drawn over it.
    const sb = storeBox.current;
    if (gameRef.current && sb && x >= sb.x0 && x <= sb.x1 && y >= sb.y0 && y <= sb.y1 && openBox(sb.at)) return;
    // a top of the yard's dining tables: the feast table's panel, from where I stand in the yard, or walked up to first
    // (a place at a bench was asked before this: its box is over the top's edge)
    const top = gameRef.current ? feastBoxes.current.find((k) => x >= k.x0 && x <= k.x1 && y >= k.y0 && y <= k.y1) : null;
    if (top && openFeast(top.table)) return;
    const t = tileAt(x, y);
    if (walkable(t.x, t.y) && sessionRef.current?.walkTo(t)) cam.current.follow = true;
    // A bench: walk up to it and sit down.
    else if (benchAt(t.x, t.y) >= 0 && sessionRef.current?.sitOn(benchAt(t.x, t.y))) cam.current.follow = true;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    sfxRef.current?.wake();
    const p = local(e.clientX, e.clientY);
    if (e.pointerType === "mouse") { mouseAt(e.currentTarget, p, mouse.current?.mode ?? "arrow"); mouse.current!.pressAt = performance.now(); }
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, p);
    const g = gesture.current;
    // ── gifts: insects ── (another finger down calls the wind net's aim off; a first one on an insect within reach may begin one)
    if (bugsAimOn.current) { bugsAimOn.current = false; bugsAim.current?.loose(null); }
    // (over somebody too, for whoever stands: the aim begins only on an insect within reach, and that is what the
    // press is for then. Whoever sits aims over nobody, as before: a tap there is theirs to turn by.)
    if (pointers.current.size === 1 && gameRef.current && !sessionRef.current?.stuck() && !(sessionRef.current?.seated && personAt(p.x, p.y))) bugsAimOn.current = !!bugsAim.current?.press(bugsAt(p));
    // ── mining ── (one finger down on the map, on nobody: a press that may be held on a rock; a second finger calls it off)
    if (pointers.current.size === 1 && gameRef.current && !otherAt(p.x, p.y) && !sessionRef.current?.stuck() && !sessionRef.current?.seated) mineHold.current?.down(p.x, p.y); else mineHold.current?.up();
    if (pointers.current.size === 1) {
      Object.assign(g, { mode: "tap", sx: p.x, sy: p.y, lx: p.x, ly: p.y, slop: e.pointerType === "mouse" ? SLOP_MOUSE : SLOP_TOUCH });
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const v = cam.current;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      Object.assign(g, { mode: "pinch", d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, s0: v.s, iso: toIsoPoint(v, mx, my, v.cw, v.ch) });
      v.follow = false;
    }
  };

  /** The mouse over the map: where, and which cursor; the system's hidden once ours can be drawn. */
  const mouseAt = (canvas: HTMLCanvasElement, p: { x: number; y: number }, mode: CursorMode) => {
    const was = mouse.current;
    mouse.current = { x: p.x, y: p.y, mode, inside: true, pressAt: was?.pressAt ?? -1e9 };
    const ours = !!iconImg.current?.complete && !!iconImg.current.naturalWidth;
    canvas.style.cursor = ours ? "none" : mode === "hand" ? "pointer" : mode === "grab" ? "grabbing" : "grab";
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = local(e.clientX, e.clientY);
    const g = gesture.current;
    const v = cam.current;
    if (!pointers.current.has(e.pointerId)) {
      // Just hovering: a hand over what can be clicked.
      if (e.pointerType === "mouse") {
        const b = otherAt(p.x, p.y) ? null : buildingAt(p.x, p.y);
        hover.current = b;
        const bb = boardBox.current, t = tileAt(p.x, p.y);
        pointerTile.current = { x: t.x + 0.5, y: t.y + 0.5 };
        const someone = !!otherAt(p.x, p.y);
        // ── the Popoto Casino ── (a sofa is sat on, as a bench is; a machine and the counter are clicked)
        const casinoHit = placeRef.current === "casino" ? casinoArtRef.current?.hit(p.x, p.y) ?? null : null;
        const seat = !someone && ((casinoHit !== null && casinoHit >= 100) || benchUnder(p.x, p.y) >= 0 || benchAt(t.x, t.y) >= 0);
        const sb = gameRef.current && boxKnown() ? storeBox.current : null;
        const clickable = !!b || someone || casinoHit !== null || (!!bb && p.x >= bb.x0 && p.x <= bb.x1 && p.y >= bb.y0 && p.y <= bb.y1)
          || signBoxes.current.some((k) => p.x >= k.x0 && p.x <= k.x1 && p.y >= k.y0 && p.y <= k.y1)
          || (!!sb && p.x >= sb.x0 && p.x <= sb.x1 && p.y >= sb.y0 && p.y <= sb.y1)
          || (!!gameRef.current && !!keeper?.feast() && feastBoxes.current.some((k) => p.x >= k.x0 && p.x <= k.x1 && p.y >= k.y0 && p.y <= k.y1))
          || [...keeperBoxes.current, ...gateBoxes.current].some((k) => p.x >= k.x0 && p.x <= k.x1 && p.y >= k.y0 && p.y <= k.y1)
          || (!!gameRef.current && !!bridgeTap.current?.(p.x, p.y, true))   // ── the bridge built by hand ── (its pile and its sign)
          || (!!gameRef.current && !!lampsHooks.current?.tap(p.x, p.y, true))   // ── the lamp relay ── (the brazier, a board, a lamp post)
          || (!!gameRef.current && !!pastureHooks.current?.tap(p.x, p.y, true));   // ── the pasture ──
        mouseAt(e.currentTarget, p, seat ? "sit" : clickable ? "hand" : "arrow");
      }
      return;
    }
    pointers.current.set(e.pointerId, p);
    if (g.mode === "pinch" && pointers.current.size >= 2 && g.iso) {
      const [a, b] = [...pointers.current.values()];
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const ns = clampScale(g.s0 * (Math.hypot(a.x - b.x, a.y - b.y) / g.d0), v.cw, v.ch, BOUNDS[placeRef.current]);
      // The spot under the fingers stays under the fingers, as they move and spread.
      setCam({ s: ns, cx: g.iso.x - (mx - v.cw / 2) / ns, cy: g.iso.y - (my - v.ch / 2) / ns });
      return;
    }
    // ── gifts: insects ── (the wind net's aim: dragged, the press is neither a tap nor a pull at the map)
    if (bugsAimOn.current) {
      if (g.mode === "tap" && Math.hypot(p.x - g.sx, p.y - g.sy) > g.slop) g.mode = "none";
      if (g.mode === "none") { bugsAim.current?.move(bugsAt(p)); g.lx = p.x; g.ly = p.y; return; }
    }
    if (g.mode === "tap" && Math.hypot(p.x - g.sx, p.y - g.sy) > g.slop) g.mode = "pan";
    if (g.mode === "pan") {
      mineHold.current?.up();   // ── mining ── (a press that pulls at the map is held on no rock)
      setCam({ s: v.s, cx: v.cx - (p.x - g.lx) / v.s, cy: v.cy - (p.y - g.ly) / v.s });
      v.follow = false;
      if (e.pointerType === "mouse") mouseAt(e.currentTarget, p, "grab");
      else e.currentTarget.style.cursor = "grabbing";
    }
    g.lx = p.x; g.ly = p.y;
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gesture.current;
    const had = pointers.current.delete(e.pointerId);
    if (!had) return;
    // ── gifts: insects ── (the wind net let go: where, if it was dragged there; a plain tap is handed over as ever)
    if (bugsAimOn.current) { bugsAimOn.current = false; bugsAim.current?.loose(g.mode === "none" && e.type === "pointerup" ? bugsAt(local(e.clientX, e.clientY)) : null); }
    // ── mining ── (a press held on a rock has swung the pick already: letting it go is no tap besides)
    if (mineHold.current?.up() && g.mode === "tap") g.mode = "none";
    if (pointers.current.size === 0) {
      if (g.mode === "tap" && e.type === "pointerup") tap(g.sx, g.sy);
      g.mode = "none";
      if (e.pointerType === "mouse") mouseAt(e.currentTarget, local(e.clientX, e.clientY), "arrow");
    } else if (g.mode === "pinch") {
      // One finger left after a pinch: it pans from here, it is not a tap.
      const [rest] = [...pointers.current.values()];
      Object.assign(g, { mode: "pan", lx: rest.x, ly: rest.y });
    }
  };

  // The wheel zooms where the pointer is; a trackpad's pinch arrives as a wheel with ctrl.
  useEffect(() => {
    const canvas = canvasRef.current!;
    // Pointer-up performs the map action. Suppress the touch's extra compatibility click on a newly opened card.
    const onTouchStart = (e: TouchEvent) => e.preventDefault();
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = local(e.clientX, e.clientY);
      const step = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      zoomBy(Math.exp(-step * (e.ctrlKey ? 0.01 : 0.0015)), p.x, p.y);
      cam.current.follow = false;
      setHint(false);
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("touchstart", onTouchStart, { passive: false });
    return () => { canvas.removeEventListener("wheel", onWheel); canvas.removeEventListener("touchstart", onTouchStart); };
  }, [zoomBy]);

  const wardrobeOpenRef = useRef(false);
  /** What the I key does now (my bag, opened or shut): null while there is no bag to open. */
  const bagKey = useRef<(() => void) | null>(null);
  // (C's deed, and whether anything lies open over the map: both said anew at every render, read by the keys)
  const meKey = useRef<(() => void) | null>(null);
  /** V opens the wardrobe and shuts it (the owner, 2026-10-17: a button for it in the HUD below, with a key). */
  const wardrobeKey = useRef<(() => void) | null>(null);
  const openRef = useRef(false);
  useEffect(() => { wardrobeOpenRef.current = wardrobeOpen; }, [wardrobeOpen]);

  // For the test scripts (fc-cash-town's town-e2e and friends): where somebody
  // stands on the screen. Never in a production build.
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const handle = {
      // (a tester stood somewhere else at once, on the dev server only: to look at another map without walking there)
      elementVfx: async (canvas: HTMLCanvasElement, key: string, progress = .32, still = false) => {
        const look = readElementAction(key), ctx = canvas.getContext('2d');
        if (!look || !ctx) return false;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        paintElementAction(ctx, { look, born: 0, seed: 1, x: canvas.width / 2, y: canvas.height / 2, soft: false },
          progress * 1050, canvas.height / 100, still);
        return true;
      },
      elementSound: (key: string) => { const look = readElementAction(key); return look ? measureElement(look) : null; },
      effect: (key: string) => { const look = readElementAction(key); if (look) { sfxRef.current?.wake(); announceElementAction(look); } },
      effectsHeard: () => heardElements.current,
      /** Draw the actual held sprite for local equipment QA, including its grip. */
      equipment: (canvas: HTMLCanvasElement, item: string, word: string) => {
        const ctx = canvas.getContext("2d");
        if (ctx && isRod(item)) return drawRod(ctx, { x: canvas.width / 2, y: canvas.height * .8 }, canvas.height,
          { float: { x: 0, y: 0 }, state: "ready" }, "equipmentQA", 0, item, 1, 0, readToolWord(word));
        return ctx ? drawElementSkin(ctx, item, readToolWord(word), { x: canvas.width / 2, y: canvas.height * .8 }, canvas.height, 1) : null;
      },
      rodEquipment: (canvas: HTMLCanvasElement, word: string, state: LineState | "ready", side: 1 | -1 = 1) => {
        const ctx = canvas.getContext("2d");
        return ctx ? drawRod(ctx, { x: canvas.width / 2, y: canvas.height * .8 }, canvas.height,
          { float: { x: 0, y: 0 }, state }, "equipmentQA", 0, "rod", side, 0, readToolWord(word)) : null;
      },
      screenOf: (id: string) => {
        const stay = sessionRef.current;
        const a = id === me.id ? stay?.self : stay?.avatars.get(id);
        if (!a) return null;
        const p = project(a.pos);
        return { x: p.x, y: p.y - dollH(a) * cam.current.s * 0.5 };
      },
      cam: () => ({ s: cam.current.s, cx: cam.current.cx, cy: cam.current.cy, follow: cam.current.follow }),
      /** So many more of my own doll about me, each holding `hold` with a tool's word (lib/town/tools' toolWord: "2", "2fff2"), walking or not; 0 for none. To look at many forged tools at once. */
      /** This page's own doll as the winner of a limited outfit (its aura's shots). */
      won: (outfit: string) => { limitedOwners.current.set(me.id, [{ outfit, edition: 1, copies: 3 }]); },
      /**
       * ── the cloud ram's flock ── `n` passengers who are not there, sat on `owner`'s ram (mine by default), in the order
       * they got on; `clouds` the places that ride the magic ram's cloud (their moments of getting on chosen to roll so);
       * 0 for none; `since`, the moment the first got on (the rest a second apart). `flockOff(i)` lets the i-th of them
       * down (the line moves up, its lamb jumps home).
       */
      flock: (n: number, owner?: string, clouds: number[] = [1, 5], since?: number) => {
        const who = owner ?? sessionRef.current?.self.info.id ?? "", base = since ?? Date.now();
        flockGhosts.current = Array.from({ length: Math.max(0, Math.min(12, Math.floor(n))) }, (_, i) => {
          const id = `flockghost${i}`;
          let at = base + i * 1000;
          while (onCloud(who, id, at) !== clouds.includes(i)) at++;
          return { info: { id, name: `Lamb ${i + 1}`, seat: ramSeat(who), seatAt: at, sit: -1, x: 0, y: 0 }, pos: { x: 0, y: 0 }, path: [], img: null, placed: true } as unknown as Avatar;
        });
        return flockGhosts.current.map((g) => ({ id: g.info.id, cloud: onCloud(who, g.info.id, g.info.seatAt) }));
      },
      flockOff: (i: number) => { const g = flockGhosts.current[i]; if (g) g.info = { ...g.info, seat: "" }; return !!g; },
      /** Where each lamb of the flocks is drawn now, and what rides it (for the checks). */
      flockAt: () => [...(sessionRef.current ? [sessionRef.current.self, ...sessionRef.current.avatars.values(), ...flockGhosts.current] : [])].map((a) => { const l = flocks.current.lamb(a.info.id); return l ? { id: a.info.id, owner: l.owner, ...fromIso(l.at.x, l.at.y), cloud: l.cloud, colour: l.colour, moving: l.moving, back: l.back, right: l.right } : null; }).filter(Boolean),
      crowd: (n: number, hold = "pick", word = "2", walk = false) => { crowd.current = n > 0 ? { n: Math.min(60, Math.floor(n)), hold, word, walk } : null; return crowd.current?.n ?? 0; },
      /** A title plate drawn where asked, into any canvas (components/town/title-plate): to look at every rank and line at once. */
      plate: (ctx: CanvasRenderingContext2D, text: string, line: Worn["line"], rank: number, x: number, y: number, now: number, seed = 1, reduced = false) =>
        drawTitlePlate(ctx, { text, line, rank, x, y, now, seed, img: iconImg.current, font: fontRef.current, reduced }),
      /** The map at a zoom (as far as the camera allows), where it looks now. */
      zoom: (s: number) => { setCam({ s, cx: cam.current.cx, cy: cam.current.cy }); return cam.current.s; },
      /** My doll as another race and gender (the first hairstyle of theirs), to look at each size of doll. */
      race: (race: number, gender = 0) => {
        const stay = sessionRef.current;
        if (!stay) return false;
        const was = lookOf(stay.self);
        stay.setLook({ ...was, race, gender, hair: hairsFor(gender, race)[0] ?? 0, skin: Math.min(was.skin, skinsOf(race).length - 1) });
        return true;
      },
      /** (v325) Open Granny Twilla's window as her talk's choice does, for checks of her rails. */
      shop: (panel: "tailor" | "auction") => openShopPanel(panel),
      /** Look at a tile without walking there (the camera stops following me). */
      lookAt: (x: number, y: number) => { const p = toIso(x, y); cam.current.follow = false; setCam({ s: cam.current.s, cx: p.x, cy: p.y }); },
      /** Stand at a tile of either map at once, without walking to a gate. */
      warp: (x: number, y: number) => sessionRef.current?.warpTo({ x: x + 0.5, y: y + 0.5 }) ?? false,
      // (v336) the festival, for the browser check: the board's calendar, the stall's panel, the boxes for taps, the river read again
      festival: () => ({ kit: () => (fest.keeper.current as unknown as { krathongKit?: () => void } | null)?.krathongKit?.(), open: openBoard, stall: () => openStall(null), stallBox: stallBox.current, hallBox: hallBox.current, riverHits: riverHits.current, live: fest.live.current, river: () => fest.readRiver(), awards: () => fest.readAwards() }),
      /** Walk to a tile, as a tap on it does; and where I am now, and whether I am walking. */
      walk: (x: number, y: number) => sessionRef.current?.walkTo({ x, y }) ?? false,
      /** Where a point of the map is on the page (client pixels), and where I am walking to (its tile): for checks that tap. */
      tileScreen: (x: number, y: number) => { const p = toScreen(cam.current, toIso(x, y), cam.current.cw, cam.current.ch), r = canvasRef.current?.getBoundingClientRect(); return { x: p.x + (r?.left ?? 0), y: p.y + (r?.top ?? 0) }; },
      goal: () => { const path = sessionRef.current?.self?.path ?? [], last = path[path.length - 1]; return last ? { x: Math.floor(last.x), y: Math.floor(last.y) } : null; },
      self: () => { const a = sessionRef.current?.self; return a ? { x: a.pos.x, y: a.pos.y, moving: a.path.length > 0 } : null; },
      /** Where somebody else is as this page has them, and whether they are walking. */
      at: (id: string) => { const a = sessionRef.current?.avatars.get(id); return a ? { x: a.pos.x, y: a.pos.y, moving: a.path.length > 0 } : null; },
      /** The shopkeepers and the gateways on the screen this frame. */
      keepers: () => keeperBoxes.current.map((k) => ({ ...k })),
      // (where the trade board stands on the screen, for a script that taps it)
      tradeBoard: () => (tradeBoardBox.current ? { ...tradeBoardBox.current } : null),
      /** The editor's farm's vending machines that are trade boards, on the screen this frame. */
      farmTradeBoards: () => farmTradeBoxes.current.map((f) => ({ ...f })),
      /** The place to fish from that I stand at, if it is one: its tile, where its float lands, and whether that is deep water. */
      fishAt: () => fishAtRef.current,
      // ── gifts: fishing ── where each familiar this page draws is now, by its member (the otter by a float)
      pets: () => Object.fromEntries([...pets.current].map(([id, p]) => [id, { x: p.x, y: p.y }])),
      /** Whether the deck and the cooking yard are finished on this page, and whether a tile can be stood on. */
      built: () => isBuilt(),
      walkable: (x: number, y: number) => walkable(x, y),
      /** The editor's town: which town this page has, and how much of its pictures it holds now (lib/town/town2-art). */
      town2: () => ({ on: T2, ...(town2Ref.current?.memory() ?? {}) }),
      gates: () => gateBoxes.current.map((k) => ({ ...k })),
      /** Every gate of this town's maps, on the screen or not: where it stands and where it leads (for a check that walks through one). */
      gateList: () => GATES.map((g) => ({ from: g.from, leads: g.leads, tiles: g.tiles.map(([x, y]) => [x, y]), to: { ...g.to } })),
      // ── the Popoto Casino ── (which map I am on, whether the kura's door opens for me, and its machines' tap boxes on the screen)
      casino: () => ({ place: placeRef.current, door: casinoDoorRef.current, boxes: (casinoArtRef.current?.boxes ?? []).map((b) => ({ ...b })) }),
      /** The popoto out now: what, and where. */
      outings: () => outingsNow(Date.now(), forcedPopoto.current).map((o) => ({ activity: o.activity, at: o.spots?.[0] ?? alongRoute(o, Date.now())?.pos })),
      /** The benches on the screen this frame, and what the mouse cursor shows now. */
      benches: () => benchBoxes.current.map((b) => ({ ...b })),
      /** (the city) Every seat of the map's, its number to sit on (BENCHES, then the kitchen's after YARD_SEATS), its tile, where one stands to sit and where the sitter is. */
      seats: () => [...BENCHES.map((b, i) => ({ i, x: b.x, y: b.y, stand: b.stand ?? null, seat: b.seat ?? null, rise: b.rise ?? null, facing: b.facing ?? null })).filter((b) => b.rise !== null),
        ...KITCHEN.seats.map((k, n) => ({ i: YARD_SEATS + n, x: Math.floor(k.at.x), y: Math.floor(k.at.y), stand: { x: k.stand[0], y: k.stand[1] }, seat: k.at, rise: 0, facing: null }))],
      /** Sit on a seat by its number (as a tap on it does). */
      sit: (i: number) => sessionRef.current?.sitOn(i) ?? false,
      /** The tops of the yard's dining tables on the screen this frame (a tap on one is for the feast table). */
      tables: () => feastBoxes.current.map((k) => ({ ...k })),
      cursor: () => mouse.current?.mode ?? null,
      /** The leaves now: how many of each kind, and how many lie on the ground. */
      leaves: () => ({ fall: leaves.current.filter((l) => l.kind === "fall").length, wind: leaves.current.filter((l) => l.kind === "wind").length, gust: leaves.current.filter((l) => l.kind === "gust").length, down: leaves.current.filter((l) => l.landed > 0).length }),
      /** The sky: what the weather draws now, the light, and each cloud's shadow with its middle on the screen. */
      sky: () => ({
        weather: SKIES.weather(), raining: SKIES.raining(), known: SKIES.knows(), clock: SKIES.now(),
        effects: effects.current, day: skyNow(), fps: fpsRef.current, pace: paceRef.current, paceNow: paceNowRef.current, moving: !reducedRef.current, drops: rain.current.drops, splashes: splashes.current.filter((p) => p.x >= 0).length,
        clouds: cloudsAt(cloudDrift.current, effects.current.clouds).map((c) => ({ ...c, at: toScreen(cam.current, c, cam.current.cw, cam.current.ch) })),
      }),
      /** The Popoto Board's middle on the screen, if it is drawn. */
      board: () => (boardBox.current ? { x: (boardBox.current.x0 + boardBox.current.x1) / 2, y: (boardBox.current.y0 + boardBox.current.y1) / 2 } : null),
      /** The fountain's middle on the screen, if it is drawn. */
      fountain: () => (fountainBox.current ? { x: (fountainBox.current.x0 + fountainBox.current.x1) / 2, y: (fountainBox.current.y0 + fountainBox.current.y1) / 2 } : null),
      /** Why I cannot walk just now, if I cannot; and what a tap that would have walked me said instead. */
      stuck: () => sessionRef.current?.stuck() ?? null,
      /** Whose doll a point of the screen is on, if anybody's (the one in front). */
      who: (x: number, y: number) => personAt(x, y)?.id ?? null,
      /** The signs held up, each board's middle on the screen this frame, with whose it is. */
      signs: () => signBoxes.current.map((b) => ({ id: b.id, x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, w: b.x1 - b.x0, h: b.y1 - b.y0 })),
      /** The storage box's middle on the screen, if it is drawn; and whether its lid is drawn up. */
      storebox: () => (storeBox.current ? { x: (storeBox.current.x0 + storeBox.current.x1) / 2, y: (storeBox.current.y0 + storeBox.current.y1) / 2, open: boxShown.current, art: boxSprite(boxSlots.current, boxShown.current) } : null),
    };
    (window as unknown as { __townView?: unknown }).__townView = handle;
    return () => { delete (window as unknown as { __townView?: unknown }).__townView; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      // Escape shuts whatever lies open; with nothing open it opens the menu, as F2 does at any time.
      if (e.key === "Escape") {
        const was = openRef.current || !!document.querySelector('[data-foot="board"], [role="dialog"], [aria-modal="true"], [aria-labelledby^="town-"]');
        setCard(null); setPopover(null); setPeopleOpen(false); setHistoryOpen(false); setTrade(null); setVoiceTray(false); setEmoteOpen(false); setMenuOpen(!was);
        return;
      }
      if (e.key === "F2") { e.preventDefault(); setMenuOpen((o) => !o); return; }
      // Enter starts typing, as in a game; Esc in the box gives the keys back to walking.
      if (e.key === "Enter" && !(target && /^(BUTTON|A|SUMMARY)$/.test(target.tagName))) {
        e.preventDefault();
        setChatOpen(true);
        window.setTimeout(() => chatRef.current?.focus(), 0);
        return;
      }
      if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomBy(1.25); return; }
      if (e.key === "-" || e.key === "_") { e.preventDefault(); zoomBy(1 / 1.25); return; }
      if (e.key === "0") { e.preventDefault(); cam.current.follow = true; return; }
      // X (or Insert) sits down where I am, on the nearest seat if one is beside me, and gets up again (by the key's
      // place on the keyboard, so that it is the same key with a Thai layout)
      // I opens my bag and shuts it (a member, 2026-10-08: "กด i เพื่อเปิดปิดช่องเก็บของ"; by the key's place, as X is)
      if (e.code === "KeyI" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {
        if (!bagKey.current) return;
        // (not while a piece of work's game is played: the bag opening gives the work up. The rod's panel is not
        // such a one: a line stays out with the bag open.)
        const playing = document.querySelector('[data-foot="board"] [data-town-game]');
        if (playing && !playing.closest('[aria-labelledby="town-fish-h"]')) return;
        e.preventDefault();
        bagKey.current();
        return;
      }
      // E does what the place offers: its deed, or else the first other thing to do here. The button itself is
      // pressed, so whatever it would refuse it refuses. Not while a board, a talk or a sheet has the keys.
      if (e.code === "KeyE" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {
        if (document.querySelector('[data-foot="board"], [aria-labelledby^="town-"]')) return;
        const dock = document.querySelector("[data-foot-dock]");
        const offer = dock?.querySelector<HTMLButtonElement>('[data-foot="main"] button:not(:disabled)')
          ?? [...(dock?.querySelectorAll<HTMLButtonElement>('[data-foot="chip"] button:not(:disabled)') ?? [])].find((b) => !b.closest("[data-town-hand]"));
        if (!offer) return;
        e.preventDefault();
        offer.click();
        return;
      }
      // C opens "ตัวฉัน" and shuts it. M is mute and unmute, and only while in voice: no key opens a microphone.
      if (e.code === "KeyC" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {
        if (!meKey.current) return;
        e.preventDefault();
        meKey.current();
        return;
      }
      if (e.code === "KeyV" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {
        if (!wardrobeKey.current) return;
        e.preventDefault();
        wardrobeKey.current();
        return;
      }
      if (e.code === "KeyM" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {
        const mic = document.querySelector<HTMLButtonElement>('[data-town-mic="live"], [data-town-mic="muted"]');
        if (!mic) return;
        e.preventDefault();
        mic.click();
        return;
      }
      if ((e.code === "KeyX" || e.key === "Insert") && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {
        const me_ = sessionRef.current;
        if (!me_ || me_.closed) return;
        e.preventDefault();
        if ((me_.self.info.sit ?? -1) !== -1) me_.standUp(); else me_.sitHere();
        return;
      }
      // W A S D and the arrows walk for as long as they are held, two of them together along the tiles' own lines, as on
      // the 3D town's trial page (the owner, 2026-11-17: "ช่วยเอาการบังคับแบบ wasd มาด้วย"). By the key's place on the
      // keyboard, so that they are the same keys with a Thai layout.
      const step = WALK_CODES[e.code] ?? KEYS[e.key];
      const stay = sessionRef.current;
      if (!step || !stay || stay.closed || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (e.repeat) return;
      boxWant.current = false;
      const stuck = stay.stuck();
      if (stuck) { sayStuck(stuck); return; }
      // (whoever sits stays sat: left and right turn them, up and down do nothing)
      if (stay.seated) { if (step[0] !== step[1]) stay.turnTo(step[0] < step[1]); return; }
      walking.set(e.code, step);
      go(true);
      // (asked again every frame: the way is always a little ahead of the feet. Asked fourteen times a second, the feet
      // came to the way's end between askings and stopped a moment each time; the owner, 2026-11-18: "กระตุกมาก")
      if (!timer) { const again = () => { timer = requestAnimationFrame(again); go(false); }; timer = requestAnimationFrame(again); }
    };
    const walking = new Map<string, [number, number]>();
    let timer = 0;
    const rest = () => { if (walking.size) sessionRef.current?.halt(); walking.clear(); if (timer) { cancelAnimationFrame(timer); timer = 0; } };
    /** On, the way the held keys point, from where I stand (lib/town/session's `stride`): asked again while they are held. */
    const go = (first: boolean) => {
      const stay = sessionRef.current;
      if (!stay || stay.closed || !walking.size || stay.seated || stay.stuck()) { if (!first) rest(); return; }
      let sx = 0, sy = 0;
      for (const [x, y] of walking.values()) { sx += x; sy += y; }
      if (!sx && !sy) { stay.halt(); return; }
      if (stay.stride(sx, sy)) cam.current.follow = true;
    };
    const onKeyUp = (e: KeyboardEvent) => { if (!walking.delete(e.code)) return; if (!walking.size) { sessionRef.current?.halt(); rest(); } else go(false); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", rest);
    return () => { rest(); window.removeEventListener("keydown", onKey); window.removeEventListener("keyup", onKeyUp); window.removeEventListener("blur", rest); };
  }, [zoomBy]);

  /* ── fullscreen and the wardrobe ─────────────────────────────────────── */
  const toggleImmersive = async () => {
    const el = stageRef.current;
    if (!immersive) {
      setImmersive(true);
      // The browser's own fullscreen where there is one (not on an iPhone);
      // the town covering the site's header and tab bar either way.
      try { await el?.requestFullscreen?.({ navigationUI: "hide" }); } catch { /* ours is enough */ }
    } else {
      setImmersive(false);
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
    }
  };

  const openBoard = () => {
    if (wardrobeOpenRef.current) closeWardrobe();
    setFountainOpen(false); setStallOpen(false);
    setCard(null); setPeopleOpen(false); setChatOpen(false); setHistoryOpen(false); setTalk(null); setTrade(null); setShopPanel(null);
    setBoardOpen(true);
  };
  /** (v336) Loy Krathong's stall: its panel takes the board's place. */
  const openStall = (edition: number | null = null, tab: "float" | null = null) => { openBoard(); setStallFestival(edition); setStallTab(tab); setStallOpen(true); };
  // (my krathong carried: kept on this device, told to the room while carried and not yet floated)
  const CARRY_KEY = "cashtown.krathong.carry";
  const setCarry = useCallback((c: { f: number; code: string; floated: boolean; carry: boolean } | null) => {
    setCarryState(c);
    try { if (c) localStorage.setItem(CARRY_KEY, JSON.stringify(c)); else localStorage.removeItem(CARRY_KEY); } catch { /* this page only */ }
  }, []);
  useEffect(() => { try { const c = JSON.parse(localStorage.getItem(CARRY_KEY) ?? "null"); if (c && typeof c.code === "string") setCarryState(c); } catch { /* none kept */ } }, []);
  const carrying = !!carry && carry.carry && !carry.floated && fest.live.current.f?.id === carry.f;
  useEffect(() => { session?.setKrathong(carrying && carry ? carry.code : null); }, [carrying, carry, session]);
  // (both hands on the krathong, nothing else in them: the owner, 2026-11-24, "ตอนถือกระทงอยู่ไม่ควรถืออย่างอื่นได้":
  // a thing taken in hand (the hotbar, the bag, a pot) puts the krathong away; the krathong taken up lets the hand go.
  // The hand the purse is first read with is no taking: then the krathong wins)
  const purseReads = useRef(0);
  useEffect(() => { purseReads.current++; }, [purse]);
  const handWas = useRef<string | null>(null), carryWas = useRef(false), handSeen = useRef(false);
  useEffect(() => {
    const took = handSeen.current && !!purse.hand && purse.hand !== handWas.current, lifted = carrying && !carryWas.current;
    handWas.current = purse.hand; carryWas.current = carrying;
    if (purseReads.current >= 2) handSeen.current = true;
    if (!carrying || !purse.hand) return;
    if (took && !lifted) { if (carry) setCarry({ ...carry, carry: false }); }
    else void keeper?.hold(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [purse.hand, carrying]);
  const onMineKrathong = useCallback((f: number, mine: KrathongView | null) => {
    setCarryState((was) => {
      const next = mine ? { f, code: designCode(mine.design), floated: !!mine.floated, carry: was && was.f === f ? was.carry : true } : null;
      try { if (next) localStorage.setItem(CARRY_KEY, JSON.stringify(next)); else localStorage.removeItem(CARRY_KEY); } catch { /* this page only */ }
      return next;
    });
  }, []);
  // (the water I stand by, every so often: of the town's water within three tiles of mine, one with water on its near
  // side (so a krathong set there never sits over the bank in front of it); the nearest, a tile with land behind it
  // counted a little farther, so it floats clear of a wall's foot)
  useEffect(() => {
    if (!T2 || !game) return;
    const wet = (x: number, y: number) => ed.t2Tile(x, y) === "~";
    const t = setInterval(() => {
      const me = sessionRef.current?.self.pos;
      let best: { x: number; y: number } | null = null, top = -1, far = 99;
      if (me) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        const tx = Math.floor(me.x) + dx, ty = Math.floor(me.y) + dy;
        if (!wet(tx, ty) || !wet(tx + 1, ty) || !wet(tx, ty + 1) || !wet(tx + 1, ty + 1)) continue;
        let round = 0;
        for (const [ox, oy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [-1, 1]]) if (wet(tx + ox, ty + oy)) round++;
        const d2 = (tx + 0.5 - me.x) ** 2 + (ty + 0.5 - me.y) ** 2;
        if (d2 > 12.5) continue;
        const cost = d2 + 1.5 * (5 - round);
        if (cost < far - 0.01 || (Math.abs(cost - far) <= 0.01 && round > top)) { top = round; far = cost; best = { x: tx + 0.5, y: ty + 0.5 }; }
      }
      setFloatSpot((was) => (was?.x === best?.x && was?.y === best?.y ? was : best));
    }, 700);
    return () => clearInterval(t);
  }, [game]);

  /**
   * One of the clothes shop's windows (Granny Twilla's clothes, from a talk with her; the week's auction, from the
   * board on her wall), in the Popoto Board's place, over whatever else was open.
   */
  const openShopPanel = (panel: ShopPanel) => {
    if (wardrobeOpenRef.current) closeWardrobe();
    setCard(null); setPopover(null); setPeopleOpen(false); setChatOpen(false); setHistoryOpen(false); setBoardOpen(false); setTalk(null); setTrade(null);
    setFishing(false);
    // (her clothes are tried on my own avatar: the camera comes close to me, in the part of the screen the window
    // leaves, as the wardrobe's does; it goes back as the window shuts)
    if (panel === "tailor" && shopZoomBefore.current === null) {
      shopZoomBefore.current = cam.current.s;
      const v = cam.current;
      focus.current = phone ? { x: v.cw / 2, y: v.ch * 0.2 } : { x: (v.cw - 368) / 2, y: v.ch / 2 };
      setCam({ s: clampScale(WARDROBE_ZOOM, v.cw, v.ch, BOUNDS[placeRef.current]), cx: v.cx, cy: v.cy });
      v.follow = true;
    }
    setShopPanel(panel);
  };
  const shopZoomBefore = useRef<number | null>(null);
  // the limited outfits' one-shots (each wearer's next and current), their pictures, and who won which copy (asked of
  // the auction's rounds as the town opens, every ten minutes, and as the shop's windows shut)
  const limitedAt = useRef(new Map<string, { next: number; start: number | null }>());
  const limitedImgs = useRef<Record<string, HTMLImageElement>>({});
  const limitedAuras = useRef(new Map<string, AuraState>());
  const auraDark = useRef<Wearer[]>([]);
  const auraPlates = useRef<LimitedTitle[]>([]);
  /** The city's nameplates of the frame, laid out together (`layPlates`), and how far each is shown, eased. */
  const plateQ = useRef<Array<{ id: string; me: boolean; x: number; y: number; nameW: number; restW: number; restH: number; prio: number; draw: (nameA: number, restA: number) => void }>>([]);
  const plateFade = useRef(new Map<string, { a: number; full: number; at: number }>());
  /**
   * The city's nameplates, none over another (the owner, 2026-11-24, a crowd on the beach dock: "ชื่อมันบังดูรกเกินไป"):
   * mine first, then whoever is talking or typing, then the nearer the middle of the screen (where I am) the sooner, one
   * shown a moment ago a little sooner still (so a crowd does not flicker). Each gets its whole plate where it fits, its
   * name alone where only that fits, and nothing where its name would cover another's; it fades between them.
   */
  function layPlates(now: number) {
    const q = plateQ.current, fade = plateFade.current, placed: Array<[number, number, number, number]> = [];
    const hit = (r: [number, number, number, number]) => placed.some((o) => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]);
    for (const e of q) if ((fade.get(e.id)?.a ?? 0) > 0.5) e.prio -= 80;
    q.sort((a, b) => a.prio - b.prio);
    const shown: Array<[typeof q[number], number, number]> = [];
    for (const e of q) {
      const nameR: [number, number, number, number] = [e.x - e.nameW / 2 - 3, e.y + 2, e.x + e.nameW / 2 + 3, e.y + 24];
      const restR: [number, number, number, number] | null = e.restH ? [e.x - e.restW / 2, e.y + 22, e.x + e.restW / 2, e.y + 24 + e.restH] : null;
      const want = e.me || !hit(nameR) ? (restR && (e.me || !hit(restR)) ? 2 : 1) : 0;
      if (want) placed.push(nameR);
      if (want === 2 && restR) placed.push(restR);
      const f = fade.get(e.id) ?? { a: want ? 1 : 0, full: want === 2 ? 1 : 0, at: now };
      const ease = reducedRef.current ? 1 : Math.min(1, Math.max(0, now - f.at) / 180);
      f.a += ((want ? 1 : 0) - f.a) * ease; f.full += ((want === 2 ? 1 : 0) - f.full) * ease; f.at = now;
      fade.set(e.id, f);
      if (f.a > 0.02) shown.push([e, f.a, f.full]);
    }
    for (const id of [...fade.keys()]) if (!q.some((e) => e.id === id)) fade.delete(id);
    // (the most wanted last, over whatever fades out under it)
    for (let i = shown.length - 1; i >= 0; i--) shown[i][0].draw(shown[i][1], shown[i][2]);
    q.length = 0;
  }
  const limitedOwners = useRef(new Map<string, Array<{ outfit: string; edition: number; copies: number }>>());
  useEffect(() => {
    if (!keeper || shopPanel) return;
    let on = true;
    const ask = () => void keeper.auctions().then((b) => {
      if (!on || !b) return;
      const m = new Map<string, Array<{ outfit: string; edition: number; copies: number }>>();
      for (const o of b.owners ?? []) m.set(o.member, [...(m.get(o.member) ?? []), { outfit: o.outfit, edition: o.edition, copies: o.copies }]);
      limitedOwners.current = m;
    });
    ask();
    const id = window.setInterval(ask, 600_000);
    return () => { on = false; window.clearInterval(id); };
  }, [keeper, shopPanel]);
  useEffect(() => {
    if (shopPanel || shopZoomBefore.current === null) return;
    const v = cam.current, s0 = shopZoomBefore.current;
    shopZoomBefore.current = null;
    focus.current = null;
    setCam({ s: clampScale(s0, v.cw, v.ch, BOUNDS[placeRef.current]), cx: v.cx, cy: v.cy });
  }, [shopPanel]); // eslint-disable-line react-hooks/exhaustive-deps

  /** The wishing fountain: its panel takes the board's place. */
  const openFountain = () => {
    openBoard();
    setFountainOpen(true);
  };

  /** Whether whoever keeps the game knows of a storage box (the database before v134 does not). */
  const boxKnown = () => !!keeper?.box();
  /**
   * The feast table (lib/town/cooking): its panel, if I stand still on the yard's floor; otherwise I walk to the
   * nearest place one stands at to sit at that table, and the panel is asked for on arriving. False where whoever
   * keeps the game has no feast table: the tables are then only tables.
   */
  const openFeast = (table: number): boolean => {
    const stay = sessionRef.current;
    if (!stay || !keeper?.feast()) return false;
    if (wardrobeOpenRef.current) closeWardrobe();
    setCard(null); setPeopleOpen(false); setChatOpen(false); setHistoryOpen(false); setTalk(null); setTrade(null); setBoardOpen(false); setFishing(false);
    const at = stay.self.pos;
    if (!stay.self.path.length && onYard(Math.floor(at.x), Math.floor(at.y))) { setFeastAsk((n) => n + 1); return true; }
    const far = (t: [number, number]) => Math.hypot(t[0] + 0.5 - at.x, t[1] + 0.5 - at.y);
    const stands = KITCHEN.seats.filter((seat) => seat.table === table).map((seat) => seat.stand).sort((a, b) => far(a) - far(b));
    for (const t of stands) if (stay.walkTo({ x: t[0], y: t[1] })) { feastWant.current = true; cam.current.follow = true; break; }
    return true;
  };
  /**
   * The storage box: open its panel if I stand by it; otherwise walk up to it (the nearest tile beside it that can
   * be stood on) and open it on arriving. False when there is no box to open.
   */
  const openBox = (chest: { x: number; y: number } = STOREBOX): boolean => {   // (mining: or the chest in the mountain's foot yard, the same box's second door; or one of the farm's)
    const stay = sessionRef.current;
    if (!stay || !boxKnown()) return false;
    if (wardrobeOpenRef.current) closeWardrobe();
    setCard(null); setPeopleOpen(false); setChatOpen(false); setHistoryOpen(false); setTalk(null); setTrade(null); setBoardOpen(false); setFishing(false);
    if (boxHereRef.current) { setBoxAsk((n) => n + 1); return true; }
    const from = stay.self.pos, far = (t: Vec) => Math.hypot(t.x + 0.5 - from.x, t.y + 0.5 - from.y);
    const beside = [[1, 1], [1, 0], [0, 1], [-1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1]].map(([dx, dy]) => ({ x: chest.x + dx, y: chest.y + dy }))
      .filter((t) => walkable(t.x, t.y)).sort((a, b) => far(a) - far(b));
    for (const t of beside) if (stay.walkTo(t)) { boxWant.current = true; cam.current.follow = true; break; }
    return true;
  };
  openBoxRef.current = openBox;   // ── mining ──

  /**
   * A sign was tapped (lib/town/sign). My own: its panel. Somebody's chat room: I ask to be let in, from within its
   * reach; somebody's stall: its panel, from beside it. From further off they are walked up to first, and the sign is
   * asked again when I get there (`arrived`: no second walk).
   */
  /**
   * Whoever sits stays sat, whatever asks them to walk (`tap` holds the map's taps to that; this is for what is not
   * a tap on the ground: a sign out of reach, tapped or asked for from its holder's card, and the card's walk over,
   * each of which walked somebody off their seat and out of their meal). They turn to whom they asked for and are
   * told to get up first. True when they sit.
   */
  const staysSat = (to: Avatar): boolean => {
    const stay = sessionRef.current;
    if (!stay?.seated) return false;
    stay.turnTo(spotOf(to).x < spotOf(stay.self).x);
    sayStuck("seat");
    return true;
  };
  const openSign = (id: string, arrived = false) => {
    const stay = sessionRef.current;
    if (!stay) return;
    if (wardrobeOpenRef.current) closeWardrobe();
    setCard(null); setPeopleOpen(false); setHistoryOpen(false); setTalk(null); setTrade(null); setBoardOpen(false); setFishing(false);
    if (id === me.id) { if (stay.sign) setSignView("mine"); return; }
    const a = stay.avatars.get(id), sign = signOf(a?.info.sign);
    if (!a || a.byeAt !== undefined || !sign) return;
    // (whoever holds a sign of their own, or is in another room, is at what that is for: put down or left first)
    const stuck = stay.stuck();
    if (stuck === "sign" || (stuck === "room" && stay.circle?.host !== id)) { sayStuck(stuck); return; }
    const from = stay.self.pos;
    const near = sign.kind === "chat" ? inReach(from, a.pos)
      : placeOf(from.x, from.y) === placeOf(a.pos.x, a.pos.y) && Math.max(Math.abs(Math.floor(from.x) - Math.floor(a.pos.x)), Math.abs(Math.floor(from.y) - Math.floor(a.pos.y))) <= STALL_RULES.reach;
    if (near) {
      if (sign.kind === "shop") { if (gameRef.current) setSignView({ who: id, name: a.info.name }); return; }
      // (a stall I was looking at is left for the room)
      setSignView((v) => (v && typeof v === "object" ? null : v));
      stay.askIn(id);
      return;
    }
    if (arrived) return;
    // (looking at a stall, I stay by it: another sign further off is walked to once its panel is closed)
    if (stuck) { sayStuck(stuck); return; }
    if (staysSat(a)) return;
    const tx = Math.floor(a.pos.x), ty = Math.floor(a.pos.y), far = (t: Vec) => Math.hypot(t.x + 0.5 - from.x, t.y + 0.5 - from.y);
    const beside: Vec[] = [];
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx || dy) beside.push({ x: tx + dx, y: ty + dy });
    beside.sort((p, q) => far(p) - far(q));
    for (const t of beside) if (walkable(t.x, t.y) && stay.walkTo(t)) { signWant.current = id; cam.current.follow = true; break; }
  };
  /** The emote window's own way to a sign: mine if I hold one up, or the panel that holds one up. */
  const openSignPanel = () => {
    const stay = sessionRef.current;
    if (!stay) return;
    if (wardrobeOpenRef.current) closeWardrobe();
    setCard(null); setPopover(null); setPeopleOpen(false); setHistoryOpen(false); setTalk(null); setTrade(null); setBoardOpen(false); setFishing(false);
    setSignView(stay.sign ? "mine" : "setup");
  };

  /**
   * Talk to a shopkeeper. While their stall or counter is closed: a greeting, and their next conversation, in turn.
   * Open (the trial): a greeting, what they ask, and what one came for to choose from.
   */
  const openTalk = (asked: Speaker | "smith" | "popoto") => {
    if (wardrobeOpenRef.current) closeWardrobe();
    setCard(null); setPeopleOpen(false); setChatOpen(false); setHistoryOpen(false); setBoardOpen(false); setTrade(null); setShopPanel(null);
    setFishing(false);
    const hour = Math.floor(bangkokMinute(new Date()) / 60), n = ++talks.current, th = words.current.th;
    // ── the pasture ── (Uncle Popoto: what one came for, where whoever keeps the game has a pasture; else that it opens soon)
    if (asked === "popoto") {
      // (his own portraits, from the pasture's sheet once it has come; the uncle's until then)
      const as: TalkAs = { name: POPOTO_WHO.name, job: POPOTO_WHO.job, art: sceneryRef.current?.has(POPOTO_TALK[0]) ? POPOTO_TALK : ["tk_uncle", "tk_uncle_o"] };
      if (!gameRef.current || !keeper?.animalWorld()) { setTalk({ who: asked, n, as, lines: [popotoHello(hour), ...POPOTO_SOON] }); return; }
      // (no barn yet: buying one comes first, "การทำฟาร์มต้องซื้อ ฟาร์มกับ ลุง popoto เลี้ยงสัตว์ก่อน")
      const barnless = !keeper.animalWorld()?.herds.some((h) => h.owner === keeper.id && h.barn !== null);
      setTalk({ who: asked, n, as, lines: [popotoHello(hour), barnless ? POPOTO_BARN : POPOTO_ASK], choices: [
        ...(barnless ? [{ id: "barn", label: th ? "เลือกซื้อโรงเลี้ยงสัตว์" : "Choose a barn to buy" }] : []),
        { id: "shop", label: th ? "รับลูกสัตว์ ซื้ออาหาร เครื่องมือ" : "Young animals, feed and tools" },
        ...(barnless ? [] : [{ id: "mine", label: th ? "ดูโรงและสัตว์ของฉัน" : "My barn and animals" }]),
        { id: "pen", label: th ? "คอกฝาก · ส่งต่อสัตว์ให้เพื่อน" : "The pen · hand animals on" },
        { id: "nest", label: th ? "รังผสมพันธุ์ · ขอยืมสัตว์เพื่อน" : "The nest · ask a friend's animal" },
        { id: "chat", label: th ? "คุยเล่น" : "Just chatting" },
      ] });
      return;
    }
    // ── the far side ── (the blacksmith: his lines, his name and his portrait are the far side's module's; he only
    // talks, whether the game is open or not. Where no smith is kept for me (the database's, until his file has run) he
    // says that his forge is not open yet, and has no screen to offer)
    if (asked === "smith") {
      const art = moreArt.current;
      if (!art) return;
      if (!keeper?.smith()) { setTalk({ who: asked, n, ...art.closed() }); return; }
      // ── forging ── (where the game is open and whoever keeps it has a smith, he asks what one came for and offers
      // his screen's leaves (TownSmith's smithChoices; the screen's own module is asked for here, as it is about to be
      // opened); with no smith kept, he only talks, as before)
      if (gameRef.current && keeper?.smith()) {
        void import("./TownSmith").then(({ smithChoices }) => {
          if (talks.current !== n) return;
          const choices = smithChoices(keeper, th);
          setTalk(choices.length ? { who: asked, n, ...art.ask(hour), choices } : { who: asked, n, ...art.talk(hour) });
        });
        return;
      }
      setTalk({ who: asked, n, ...art.talk(hour) });
      return;
    }
    const who = asked as Speaker;
    if (!gameRef.current) { setTalk({ who, n, lines: talkFor(who, hour, talkTurns.current[who]++) }); return; }
    const chat: TalkChoice = { id: "chat", label: th ? "คุยเล่น" : "Just chatting" };
    // ── Granny Twilla's clothes shop ── (what she asks, then her clothes, the week's auction, or a chat: the shop's windows
    // are panel `tailor` and `auction`, openShopPanel)
    if (who === "granny") {
      setTalk({ who, n, lines: askFor(who, hour), choices: [
        { id: "tailor", label: th ? "ดูเสื้อผ้า" : "Browse the clothes" },
        { id: "auction", label: th ? "ประมูลลิมิเต็ด" : "The limited auction" },
        chat,
      ] });
      return;
    }
    const buy: TalkChoice = { id: "buy", label: th ? "ซื้อของ" : "Buy" };
    // (his order of the day is where things are left with him: the same panel, asked for by its own name)
    const order: TalkChoice = { id: "order", label: th ? "ลุงอยากได้อะไร" : "What do you want today?" };
    // (the notice board beside his stall, where members sell to one another: asked for by its own name too, once the
    // keeper has been told there is one; with what waits there for me, when something does. The owner looked for it
    // here, 2026-10-05: "ผมยังไม่เห็นกระดานเลยนะ")
    const pinned = who === "uncle" ? keeper?.notices() ?? null : null;
    // (2026-10-15: the board stands on its own in the plaza now, lib/town/world's TRADE_BOARD; the uncle no longer keeps it)
    const board: TalkChoice[] = [];
    void pinned;
    const choices: TalkChoice[] = who === "banker"
      ? [{ id: "bank", label: th ? "แลก popoto" : "Exchange popoto" }, { id: "casinoBack", label: th ? "แลก Casino Coin" : "Change Casino Coins" }, chat]
      : purse.waiting > 0
        ? [{ id: "sell", label: th ? "รับเงิน" : "Collect", note: String(purse.waiting) }, buy, ...board, order, chat]
        : [buy, { id: "sell", label: th ? "ฝากขาย" : "Sell" }, ...board, order, chat];
    setTalk({ who, n, lines: askFor(who, hour, purse.waiting > 0), choices });
  };
  // Walking off my place to fish from puts the rod away, and so does letting go of it; and the room is told what I do
  // with it, and what I am eating.
  const rodInHand = isRod(purse.hand);
  useEffect(() => { handRef.current = purse.hand; }, [purse.hand]);
  useEffect(() => { if (!fishAt || !rodInHand) setFishing(false); }, [fishAt, rodInHand]);
  useEffect(() => {
    if (!fishing) lineRef.current = null;
    sessionRef.current?.setFishing(fishing ? 1 : 0);
  }, [fishing]);
  const eatingNow = purse.eating?.dish ?? null;
  useEffect(() => { sessionRef.current?.setEating(eatingNow); }, [eatingNow]);
  // "Ladle one and eat", from the kitchen table (TownCook): the helping is in the bag already. I walk to the nearest
  // place to sit (the ground where I stand, if none is near), and the meal begins when I am sat. Forgotten if I am
  // not sat within a while: I went somewhere else.
  // And a helping of a pot on the feast table, out of the table's own bowl (lib/town/cooking's feastEat): there is
  // nothing in the bag; once I am sat the keeper is asked for it, by the pot and the tile I stand on.
  const eatWhenSat = useRef<{ dish: DishId; till: number; pot?: string } | null>(null);
  /** The meal I sat down to begins: the helping in my bag, or one out of the feast table's own bowl. */
  const beginMeal = useCallback(() => {
    const want = eatWhenSat.current;
    eatWhenSat.current = null;
    if (!want || !keeper || Date.now() > want.till) return;
    if (want.pot) {
      const at = sessionRef.current?.self.pos;
      void keeper.feastEat(want.pot, at ? [Math.floor(at.x), Math.floor(at.y)] : null, true).then((did) => {
        if (!did.ok) window.dispatchEvent(new CustomEvent("cashtown:feast-refused", { detail: did.why }));
      });
      return;
    }
    const slot = keeper.purse().bag.findIndex((b) => b?.item === want.dish);
    if (slot >= 0) void keeper.sitDown(slot, true);
  }, [keeper]);
  const eatNow = useCallback((dish: DishId, pot?: string) => {
    const sess = sessionRef.current;
    if (!sess) return;
    eatWhenSat.current = { dish, till: Date.now() + 30_000, ...(pot ? { pot } : {}) };
    // (sat already, at the table whose panel this came from or anywhere else: the meal begins where I sit)
    if (sess.seated) { beginMeal(); return; }
    const seat = seatNear(sess.self.pos);
    if (seat === null || !sess.sitOn(seat)) sess.sitHere();
    cam.current.follow = true;
  }, [beginMeal]);
  const satNow = (s?.self.info.sit ?? -1) !== -1, satAt = s?.self.info.sit ?? -1;
  useEffect(() => {
    if (!satNow || !keeper) return;
    if (eatWhenSat.current) { beginMeal(); return; }
    // Sat down at one of the yard's tables with food on the feast table and no meal of mine begun: the table's
    // panel comes up by itself (the owner, 2026-10-08: "เมื่อนั่งที่โต๊ะ แล้วถ้ามีอาหารให้หน้าจอขึ้นมาเลย").
    if (yardSeat(satAt) && keeper.feast() && !keeper.purse().eating && keeper.pots().some((o) => o.feast)) setFeastAsk((n) => n + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [satNow, keeper]);
  useEffect(() => { sessionRef.current?.setHolding(purse.hand, purse.wet); }, [purse.hand, purse.wet]);
  // ── forging ── (what the tool in my hand carries: everybody's page draws its glow, and walks me by the wind in it)
  useEffect(() => { sessionRef.current?.setTool(purse.hand ? purse.tool ?? "" : ""); }, [purse.hand, purse.tool]);
  // (whether I have no stamina left: handing water on is a game only where somebody has none, lib/town/handing)
  const spentNow = purse.stamina <= 0;
  useEffect(() => { sessionRef.current?.setSpent(spentNow); }, [spentNow]);
  // (v325: how many tiles farther my moon sight lifts the dark round me now, none by day: drawLampLight)
  moonRef.current = purse.moon ?? 0;
  // (v325: what is laid on the feast table, and how far the keeper's clock is from the wall's: the hall's tables drawn with it)
  dressRef.current = keeper?.specialUses() ? { dress: keeper.tableDress(), skew: keeper.now() - Date.now() } : null;
  // (v325: my featherlight's level: everybody's page walks me so much faster on foot, lib/town/special-uses)
  useEffect(() => { sessionRef.current?.setFleet(purse.fleet ?? 0); }, [purse.fleet, session]);
  // (and which familiar follows me, lib/town/gifts: everybody's page draws it at my heels)
  useEffect(() => { sessionRef.current?.setPet(giftsTold.gifts.familiar); }, [giftsTold.gifts.familiar, session]);
  const landedAt = useRef(0);
  const onLine = useCallback((state: LineState | null) => {
    lineRef.current = state;
    // (for a moment after a landing the room is still being told of it)
    if (state || performance.now() - landedAt.current > 1500) sessionRef.current?.setFishing(state === "fight" ? 3 : state ? 2 : 1);
  }, []);
  /** Something landed: the room is told for a moment, so that those near enough hear it. */
  const onLanded = useCallback(() => {
    landedAt.current = performance.now();
    sessionRef.current?.setFishing(4);
    window.setTimeout(() => { if (sessionRef.current?.self.info.fish === 4) sessionRef.current.setFishing(1); }, 1500);
  }, []);

  /** One of the trade's panels: the uncle's stall, the bank, or my bag. */
  const openTrade = (view: TradeView) => {
    // (my own bag is looked into with the line still in the water: a member, 2026-10-08, "กำลังรอให้ปลาติดเบ็ดเผลอไป
    // กดเปิดกระเป๋าแล้วมันหลุดเลย". The rod put away there, or anything else opened, takes the line up as before.)
    if (view !== "bag") setFishing(false);
    if (wardrobeOpenRef.current) closeWardrobe();
    setCard(null); setPopover(null); setPeopleOpen(false); setChatOpen(false); setHistoryOpen(false); setBoardOpen(false); setTalk(null); setShopPanel(null);
    setTrade(view);
  };
  // (which helping I am at, for the frame that counts my company: the moment it began)
  helping.current = purse.eating?.from ?? 0;
  // (the I key's: my bag opened or shut, where the game is open to me. Said anew at every render, so that the key is
  // never a step behind what is on the screen.)
  bagKey.current = game && keeper ? () => (trade === "bag" ? setTrade(null) : openTrade("bag")) : null;
  /** What was chosen at the end of a talk: a chat (their next one, in turn), or one of the trade's panels. */
  // ── forging ── (open the blacksmith's screen at one of its leaves, over whatever else was open; for his talk's
  // choices (TownSmith's smithChoices) and, in `next dev`, for scripts and the test window)
  const openSmith = (view: SmithView | null) => {
    // (no smith kept for me: no screen, whoever asks, the talk's choices and the test window's handle included)
    if (view && !keeper?.smith()) return;
    if (view) { if (wardrobeOpenRef.current) closeWardrobe(); setCard(null); setPopover(null); setPeopleOpen(false); setHistoryOpen(false); setTalk(null); setTrade(null); setBoardOpen(false); setFishing(false); }
    setSmith(view);
  };
  const openSmithRef = useRef(openSmith);
  useEffect(() => { openSmithRef.current = openSmith; });
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const w = window as unknown as { __townSmith?: unknown };
    // (`show`: a try over my head as if it had just been made, told to the room: for looking at the show, which chance decides otherwise)
    w.__townSmith = { open: (view: SmithView = "smelt") => openSmithRef.current(view), close: () => openSmithRef.current(null), show: (told: Parameters<TownSession["forgeShown"]>[0]) => sessionRef.current?.forgeShown(told) };
    return () => { delete w.__townSmith; };
  }, []);
  /** Who stands by the forge with me: within a few tiles of the forge itself (lib/town/world's SMITH), on their feet, here and not on another page. */
  const smithNear = useCallback(() => {
    const all = standers(), mine = all.find((p) => p.id === me.id);
    return mine ? all.filter((p) => p.id !== me.id && !p.away && Math.hypot(p.x - SMITH.stand.x, p.y - SMITH.stand.y) <= SMITH.reach).map((p) => ({ id: p.id, name: p.name })) : [];
  }, [standers, me.id]);
  /**
   * What a move of what the smith put into a tool is asked with (lib/town/forge's `moveForging`): the tile I stand on,
   * and whether a game's board is open on this page (as the I key asks it: a piece of work being played; the rod's
   * panel is not such a one, and a rod has no fellow to trade with).
   */
  const smithWhere = useCallback(() => {
    const mine = standers().find((p) => p.id === me.id), board = document.querySelector('[data-foot="board"] [data-town-game]');
    return { at: mine ? ([Math.floor(mine.x), Math.floor(mine.y)] as [number, number]) : null, playing: !!board && !board.closest('[aria-labelledby="town-fish-h"]') };
  }, [standers, me.id]);
  // ── the Popoto Casino ── (from anywhere in the town to its door, as a tap on the door does)
  const goToCasino = () => {
    const sess = sessionRef.current;
    if (!sess) return;
    setPopover(null); setPeopleOpen(false);
    window.dispatchEvent(new Event("cashtown:casino-door"));
    if (sess.seated) sess.standUp();
    if (sess.walkTo({ x: T2_CASINO_DOOR.tile[0], y: T2_CASINO_DOOR.tile[1] })) cam.current.follow = true;
  };
  const pickTalk = (who: Speaker | "smith" | "popoto", id: string) => {
    // ── forging ── (the blacksmith's choices are his screen's leaves)
    if (who === "smith") { openSmith(id as SmithView); return; }
    // ── the pasture ── (Uncle Popoto's are his panel's leaves; a chat is his next one, in turn)
    if (who === "popoto") {
      if (id === "chat") { setTalk((was) => (was ? { ...was, n: ++talks.current, lines: popotoChat(popotoTurn.current++), choices: undefined } : was)); return; }
      setTalk(null);
      pastureHooks.current?.open(id as AnimalsView);
      return;
    }
    if (id === "chat") setTalk({ who, n: ++talks.current, lines: chatFor(who, talkTurns.current[who]++) });
    // ── Granny Twilla's clothes shop ── (her clothes, or the week's auction)
    else if (who === "granny") openShopPanel(id === "auction" ? "auction" : "tailor");
    else openTrade(id === "order" ? "sell" : (id as TradeView));
  };

  const openWardrobe = () => {
    setCard(null); setPopover(null); setPeopleOpen(false); setChatOpen(false); setHistoryOpen(false); setBoardOpen(false); setTalk(null); setTrade(null);
    turn.current = 0;
    zoomBefore.current = cam.current.s;
    const v = cam.current;
    // Close to me, in the part of the screen the panel leaves.
    focus.current = phone ? { x: v.cw / 2, y: v.ch * 0.24 } : { x: (v.cw - 384) / 2, y: v.ch / 2 };
    setCam({ s: clampScale(WARDROBE_ZOOM, v.cw, v.ch, BOUNDS[placeRef.current]), cx: v.cx, cy: v.cy });
    v.follow = true;
    setWardrobeOpen(true);
  };
  const closeWardrobe = () => {
    setWardrobeOpen(false);
    focus.current = null;
    const v = cam.current;
    if (zoomBefore.current !== null) setCam({ s: zoomBefore.current, cx: v.cx, cy: v.cy });
    zoomBefore.current = null;
    sessionRef.current?.settleLook();
  };

  const onVoted = useCallback((choice: number | null) => { boardNews.current = choice === null; }, []);
  const boardArt = useCallback((name: string) => sceneryRef.current?.sprite(name) ?? null, []);

  /* ── what the panels show ────────────────────────────────────────────── */
  const left = !!session && session.closed;
  const status = s?.status ?? "connecting";
  const everReady = s?.everReady ?? false;
  const muted = !!s?.self.info.muted;
  const others = s ? s.people : [];
  // A banner only for what needs a person: the first wait, or a door that
  // will not open. Reconnecting is a pill; the town goes on meanwhile.
  const banner =
    left ? null
    : status === "connecting" && !everReady ? w.connecting
    : status === "needs-migration" ? w.needsMigration
    : status === "denied" ? w.denied
    : status === "full" ? w.full(s?.cap ?? cap)
    : status === "error" ? w.error
    : null;
  const live = status === "ready";
  const lines = stats.length;
  const linesUp = stats.filter((l) => l.state === "connected").length;
  const nameOf = (id: string) => s?.avatars.get(id)?.info.name ?? id.slice(0, 6);
  const micProblem = s?.micProblem === "denied" ? w.micDenied : s?.micProblem === "no-mic" ? w.noMic
    : s?.micProblem === "failed" ? w.micFailed : null;
  const shownChat = s?.shownChat ?? [];
  const chatHere = s ? placeOf(s.self.info.x, s.self.info.y) : null;
  const townHears = s?.chatReach === "town";
  const recent = shownChat.filter((l) => Date.now() - l.at < LOG_SHOWN_MS).slice(phone ? -3 : -5);
  const myLook = s ? (decodeLook(s.self.info.look) ?? defaultLook(me.id)) : defaultLook(me.id);
  // Everybody is the one model now (lib/town/look's ONE_MODEL): whoever chose another race is told once that their
  // hairstyle and skin were chosen for them, to choose their own in the wardrobe (the owner, 2026-10-17)
  // (the race this device's saved look was of, read as it is kept and once: the session reads it as the one model
  // already, lib/town/look's decodeLook, and saves it so as soon as anything is changed)
  const [wasRace] = useState(() => { try { return readLook(localStorage.getItem(`cashTown:look:${me.id}`))?.race ?? 0; } catch { return 0; } });
  // (dev only) the TEST panel's "every wearable thing had, here"
  const [wearAll, setWearAll] = useState(false);
  useEffect(() => {
    const read = () => setWearAll(wearAllHere());
    read();
    window.addEventListener(WEAR_ALL_EVENT, read);
    return () => window.removeEventListener(WEAR_ALL_EVENT, read);
  }, []);
  // what is bought or found (v276: the keeper's `dressed`), or everything with the TEST switch; asked again when I wear
  // one from the bag and whenever my lines change (a drop comes as a line's points are counted, v277), and a thing
  // newly dropped is marked as new until the wardrobe is opened (the owner: "ตอนปลดล็อค (โชคดี ดรอป จะมีอะไรแจ้งเตือน
  // ผู้เล่นไหม)"; the town shows no passing notices over the game: components/town/TownFoot's "toast")
  const [dressed, setDressed] = useState<string[] | null>(null);
  useEffect(() => {
    if (!keeper) return;
    let on = true;
    const ask = () => { void keeper.dressed().then((d) => { if (on) setDressed((prev) => (JSON.stringify(prev) === JSON.stringify(d) ? prev : d)); }); };
    ask();
    window.addEventListener("cashtown:dressed", ask);
    return () => { on = false; window.removeEventListener("cashtown:dressed", ask); };
  }, [keeper, linesTold]);
  // What dropped that I have not seen in the wardrobe yet (kept per member in this browser), and what was new when I
  // opened it (marked on the cards while it is open); the one model told once, on the wardrobe's own page
  const seenKey = `cashTown:wearSeen.${me.id}`;
  const [wearSeen, setWearSeen] = useState<string[] | null>(null);
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(seenKey) ?? "[]"); setWearSeen(Array.isArray(v) ? v.filter((x) => typeof x === "string") : []); } catch { setWearSeen([]); } }, [seenKey]);
  const wearFresh = useMemo(() => !dressed || !wearSeen ? [] : dressed.filter((id) => !wearSeen.includes(id)
    && [OUTFITS, HATS, FACE_WEAR, NECK_WEAR, HAIR_WEAR].some((l) => l.some((x) => x.id === id && !!x.from && "drop" in x.from))), [dressed, wearSeen]);
  const [freshShown, setFreshShown] = useState<ReadonlySet<string>>(new Set());
  const [oneModelNew, setOneModelNew] = useState(false);
  useEffect(() => { if (!wasRace) return; try { if (!localStorage.getItem("cashTown:oneModel")) setOneModelNew(true); } catch { /* told nowhere: a private window */ } }, [wasRace]);
  const [oneModelShown, setOneModelShown] = useState(false);
  useEffect(() => {
    if (!wardrobeOpen) { setFreshShown(new Set()); setOneModelShown(false); return; }
    if (wearFresh.length) {
      setFreshShown(new Set(wearFresh));
      const seen = [...(wearSeen ?? []), ...wearFresh];
      setWearSeen(seen);
      try { localStorage.setItem(seenKey, JSON.stringify(seen)); } catch { /* a private window: new again next time */ }
    }
    if (oneModelNew) { setOneModelShown(true); setOneModelNew(false); try { localStorage.setItem("cashTown:oneModel", "1"); } catch { /* as above */ } }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- marked once, as the wardrobe opens
  }, [wardrobeOpen]);
  const wardrobeNew = wearFresh.length > 0 || oneModelNew;
  const wearHad = useMemo(() => new Set<string>(wearAll ? [OUTFITS, HATS, FACE_WEAR, NECK_WEAR, HAIR_WEAR].flatMap((l) => l.map((x) => x.id)) : dressed ?? []), [wearAll, dressed]);
  const wearPoints = wearAll ? Object.fromEntries(Object.keys(linesTold?.lines ?? {}).concat(["farming", "fishing", "kitchen", "forest", "mining", "felling", "insects", "well", "helpers"]).map((id) => [id, 1e9]))
    : Object.fromEntries(Object.entries(linesTold?.lines ?? {}).map(([id, l]) => [id, l.points]));
  // What I wear and have not had from the game (worn in the trial, before things were had from ranks) comes off, once
  // my lines are known; the test room keeps whatever its scripts put on
  useEffect(() => {
    // (nor while clothes are tried on at Granny's: the look is not mine yet, and goes back when the try ends)
    if (!s || !linesTold || testTopic || wearAll || dressed === null || s.self.info.trying) return;
    const points = Object.fromEntries(Object.entries(linesTold.lines).map(([id, l]) => [id, l.points]));
    const had = onlyOwnedHair(onlyOwned(myLook, points, new Set(dressed)), new Set(dressed));
    if (had !== myLook) s.setLook(had);
  }, [s, linesTold, myLook, testTopic, wearAll, dressed]);

  // The card's person, if they are still here.
  const cardWho = card && s ? (card.id === me.id ? s.self : s.avatars.get(card.id) ?? null) : null;
  // ── gifts: well ── (where somebody's head is on the screen now: what a drink gave rises from there)
  const headOf = (id: string): { x: number; y: number } | null => {
    const stay = sessionRef.current, a = id === me.id || id === keeper?.id ? stay?.self : stay?.avatars.get(id);
    if (!a || a.byeAt !== undefined) return null;
    const p = project(a.pos);
    return onScreen(p) ? { x: p.x, y: p.y - dollH(a) * cam.current.s } : null;
  };
  const headRef = useRef(headOf);
  headRef.current = headOf;
  const headSpot = useCallback((id: string) => headRef.current(id), []);
  /** Whether I have the flask of living water, where whoever keeps the game gives it. */
  const hasFlask = giftsTold.gifts.had.includes("thingFlask") && giftsTold.given.includes("thingFlask");
  /** Whether the rain frog follows me: its member's page keeps the sky an hour ahead, and asks for it as the frog comes. */
  const hasFrog = giftsTold.gifts.familiar === "famFrog" && giftsTold.given.includes("famFrog");
  useEffect(() => { skyWant.current = hasFrog ? 60 : 20; if (hasFrog) skyLook.current?.(); }, [hasFrog]);
  /** Whether I have the moon flask. */
  const hasMoon = giftsTold.gifts.had.includes("thingMoon") && giftsTold.given.includes("thingMoon");
  /** Whether a gift of a rank I have reached waits to be taken (lib/town/gifts): a dot on the lines' button. */
  const giftDue = !!linesTold && giftsTold.gifting && dueOf(Object.fromEntries(ALL_LINE_IDS.map((id) => [id, linesTold.lines[id].points])), { gifts: giftsTold.gifts }).some((g) => giftsTold.given.includes(g.id));
  // A dining table that was tapped from outside the yard: its panel is asked for now that I have stopped in it.
  useEffect(() => {
    if (!feastWant.current || !stops) return;
    feastWant.current = false;
    const at = sessionRef.current?.self.pos;
    if (at && onYard(Math.floor(at.x), Math.floor(at.y))) setFeastAsk((n) => n + 1);
  }, [stops]);
  // A sign that was tapped from far off: asked again now that I have stopped walking.
  useEffect(() => {
    const id = signWant.current;
    if (!id || !stops) return;
    signWant.current = null;
    openSign(id, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stops]);
  // My sign has come down (I walked off, or took it down): a stall under it is shut with whoever keeps it.
  useEffect(() => {
    if (!session) return;
    session.onSignDown = (kind) => { if (kind === "shop") void keeper?.shopClose(); };
    return () => { session.onSignDown = null; };
  }, [session, keeper]);

  const cardNote = (a: Avatar) => noted([
    a.info.voice ? (a.info.muted ? ["muted", w.mutedNote] : ["mic", w.inVoice]) : null,
    a.info.id !== me.id && a.info.away ? ["away", w.away] : null,
    a.info.eat ? ["meal", w.th ? "กำลังกินข้าว" : "Eating"] : null,
  ]);

  const walkOver = (a: Avatar) => {
    const stay = sessionRef.current;
    if (!stay) return;
    const held = stay.stuck();
    if (held) { sayStuck(held); setCard(null); return; }
    if (staysSat(a)) { setCard(null); return; }
    const tx = Math.floor(a.info.x), ty = Math.floor(a.info.y);
    const spots: Vec[] = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) spots.push({ x: tx + dx, y: ty + dy });
    spots.sort((p, q) => distance(p, stay.self.pos) - distance(q, stay.self.pos));
    for (const t of spots) if (walkable(t.x, t.y) && stay.walkTo(t)) { cam.current.follow = true; break; }
    setCard(null);
  };

  // Phones and the tab bar: the map runs under the bar, the controls stay above it.
  // (the map over the site's header and tab bar, unless they were asked back: the browser's own fullscreen is one more step)
  const covered = immersive || (!bars && !!s);
  const tabbar = phone && !covered;
  const hudBottom = tabbar ? "calc(4.5rem + env(safe-area-inset-bottom) + 0.75rem)" : "calc(env(safe-area-inset-bottom) + 0.75rem)";
  const chatBottom = lift > 40 ? `${lift + 8}px` : hudBottom;
  wardrobeKey.current = s ? () => { if (wardrobeOpen) closeWardrobe(); else openWardrobe(); } : null;
  meKey.current = game && keeper && linesTold ? () => { setCard(null); setPopover(null); setPeopleOpen(false); setMenuOpen(false); setLinesOpen((o) => (o === "me" ? false : "me")); } : null;
  openRef.current = !!(card || popover || peopleOpen || historyOpen || trade || talk || wardrobeOpen || linesOpen || testOpen || boardOpen || signView || scroll || menuOpen || voiceTray || emoteOpen || statsOpen);
  // Forty-four pixel targets, grouped in quiet frames so the map keeps the attention.
  const hudBtn = "pressable tk tk-slot town-hud-button grid shrink-0 place-items-center text-read";
  /** A button of the menu's, with its word under it. */
  const menuTile = (label: string, button: React.ReactNode) => (
    <span className="flex min-w-0 flex-col items-center gap-1 text-center font-data text-meta leading-normal text-ink">{button}<span aria-hidden className="line-clamp-2 max-w-full">{label}</span></span>
  );
  // How far down the top row reaches: a phone's has the plate of what I have over the plaque of where this is.
  const hudTop = `calc(max(12px, env(safe-area-inset-top)) + ${phone && game ? "4.75rem" : "3.75rem"})`;
  const hudTier = hudTierFor(purse.coins);
  const hudMenuRoom = `calc(100dvh - ${covered ? "0px" : "var(--nav-h)"} - max(12px, env(safe-area-inset-top)) - 3.75rem - ${hudBottom})`;

  return (
    <div ref={stageRef} data-town-hud-tier={hudTier.id}
         style={{ ["--hud-b" as string]: hudBottom, ["--hud-t" as string]: hudTop, ["--hud-menu-room" as string]: hudMenuRoom }}
         className={`${covered ? "fixed inset-0 z-[55]" : "fixed inset-x-0 bottom-0 top-[var(--nav-h)] z-[30]"} overflow-hidden overscroll-none bg-[#0b1016]`}>
     <TownElementProvider keeper={keeper} reduced={!moving}>
     <TownFootContext.Provider value={footPlaces}>
      {/* The town: above the page (z-30), under the header (40) and the phone's
          tab bar (50); in fullscreen at 55, over both and under every dialog (60+). */}
      <canvas ref={canvasRef} role="img" aria-label={w.canvasLabel}
              style={{ visibility: mapAddon ? "hidden" : undefined }} className="absolute inset-0 touch-none select-none"
              onPointerDown={onPointerDown} onPointerMove={onPointerMove}
              onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
              onPointerLeave={() => { hover.current = null; if (mouse.current) mouse.current.inside = false; }} />
      {/* The 3D finish of the frame under it (lib/town-hd/finish), when it is on: the same picture, glowing, in the hour's colour */}
      <canvas ref={finishCanvas} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" style={{ display: finishOn && !mapAddon ? undefined : "none" }} />
      <div aria-hidden className="pointer-events-none absolute inset-0 isolate overflow-hidden">
        <div ref={saidRootRef} className="absolute inset-0 isolate" />
        <div ref={cursorRef} className="absolute left-0 top-0 hidden [image-rendering:pixelated] [will-change:transform]" />
      </div>

      {/* ── the Popoto Casino ── (its slot sheet, the room's results and its desk, while I am in its room) */}
      {!mapAddon && session && inCasino && casinoArtRef.current && (
        <Suspense fallback={null}><CasinoInTown session={session} art={casinoArtRef.current} tap={casinoTap} bench={casinoBench} onSheet={setCasinoSheet} onCoins={() => keeper?.purseAgain?.()} onChips={setCasinoChips} /></Suspense>
      )}
      {mapAddon?.render({ session, camera: mapAddon.camera, person: (x, y) => { const who = personAt(x, y); if (!who) return false; setPopover(null); setCard({ id: who.id, x: (who.x0 + who.x1) / 2, top: who.y0, bottom: who.y1 }); return true; }, view: (view, width, height) => { Object.assign(cam.current, view, { cw: width, ch: height, ready: true }); hits.current = []; }, avatar: (ctx, a, stamp, dpr) => { const names: Array<() => void> = []; drawAvatar(ctx, a, a.info.id === me.id, names, hits.current, false, Date.now(), stamp, dpr); for (const name of names) name(); } })}
      {/* The top of the map, one row: on the left where this is, whether we are connected and who is here (a tap lists
          them), on the right the buttons. One row, so that the left gives way to the right and neither lies on the
          other (until 2026-10-08 each was placed by itself, and on a phone the clock lay under the wardrobe's button). */}
      <div className="town-hud-top pointer-events-none absolute z-[35] flex items-start justify-between gap-2">
       <div className="tk tk-plate town-hud-surface town-hud-overview flex min-w-0 flex-col items-stretch sm:flex-row sm:items-center">
        {/* What I have: stamina, coins, and the meal I am at. Until 2026-10-09 these were two small numbers on the
            bag's button at the foot; stamina decides how hard every game is, so it is the first thing on the screen
            (the owner, of the new layout shown him: "ตามที่คุณแนะนำ ลงมือเลยครับ"). */}
        {s && game && (
          <div data-town-status role="status" aria-label={`${w.th ? "แรงกาย" : "Stamina"} ${purse.stamina} / ${STAMINA.max} · ${w.th ? "เหรียญ" : "coins"} ${purse.coins}`}
               className="town-hud-status pointer-events-auto flex h-8 items-center gap-3 px-2.5">
            <span className="flex min-w-0 flex-1 items-center gap-1.5" title={`${w.th ? "แรงกาย" : "Stamina"} ${purse.stamina}/${STAMINA.max}`}>
              <TownIcon name="stamina" size={15} />
              <span aria-hidden className="tk-bar min-w-0 flex-1" data-low={purse.stamina ? undefined : ""}><i style={{ width: `${Math.max(purse.stamina ? 3 : 0, Math.min(100, (purse.stamina / STAMINA.max) * 100))}%` }} /></span>
              <span data-stamina className={`w-6 text-right font-data text-meta font-semibold leading-none tabular-nums ${purse.stamina ? "text-ink" : "text-chili"}`}>{purse.stamina}</span>
            </span>
            <span className="flex items-center gap-1.5 leading-none">
              <TownIcon name="coin" size={14} /><span data-coins title={purse.coins.toLocaleString(w.th ? "th-TH" : "en-US")} className="font-data text-meta font-semibold leading-none tabular-nums text-gold">{new Intl.NumberFormat(w.th ? "th-TH" : "en-US", { notation: "compact", maximumFractionDigits: 1 }).format(purse.coins)}</span>
              {/* In the casino, its own coins beside the purse's (the owner, 2026-10-27) */}
              {inCasino && casinoChips !== null && (
                <span data-casino-chips className="relative ml-1 flex items-center gap-1 leading-none" title={`Casino Coin ${casinoChips.toLocaleString(w.th ? "th-TH" : "en-US")}`}>
                  <CasinoChipIcon size={16} /><span className="sr-only">Casino Coin</span>
                  <span className="font-data text-meta font-semibold leading-none tabular-nums text-ink">{new Intl.NumberFormat(w.th ? "th-TH" : "en-US", { notation: "compact", maximumFractionDigits: 1 }).format(casinoChips)}</span>
                  {casinoPlus && <span key={casinoPlus.key} className="casino-plus is-under" aria-hidden>+{casinoPlus.n.toLocaleString("en-US")}</span>}
                </span>
              )}
              {/* The meal I am at: how far through it I am */}
              {purse.eating && (
                <span data-town-meal className="ml-auto flex items-center gap-1">
                  <TownIcon name="meal" size={14} /><span className="sr-only">{w.th ? "กำลังกิน" : "Eating"}</span>
                  <span aria-hidden className="tk-bar w-9" data-gold=""><i style={{ width: `${Math.round(purse.eating.progress * 100)}%` }} /></span>
                  {company > 0 && <span className="font-data text-label font-semibold leading-none text-gold">+{company}</span>}
                </span>
              )}
            </span>
          </div>
        )}
        {/* Where this is: whether we are connected, who is here (a tap lists them), and the town's hour (the word that
            we are reconnecting stands in the hour's place). */}
        <div className="town-hud-place pointer-events-auto flex h-7 min-w-0 items-center gap-2 px-2.5">
          <button type="button" onClick={() => { setPeopleOpen((o) => !o); setCard(null); setStatsOpen(false); setMenuOpen(false); }}
                  aria-expanded={peopleOpen} disabled={!s} aria-label={`Cash Town · ${w.peopleBtn(others.length + 1)}`}
                  className="pressable relative flex shrink-0 items-center gap-1.5 after:absolute after:inset-x-0 after:-inset-y-2 after:content-['']">
            <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${live ? "bg-jade" : "bg-gold"}`} />
            <TownIcon name="people" size={15} /><span className="font-data text-meta font-semibold leading-none tabular-nums text-ink">{others.length + 1}</span>
          </button>
          <span aria-hidden className="hidden h-3 w-px shrink-0 bg-current opacity-30 sm:block" />
          {s && everReady && !live
            ? <span className="flex shrink-0 items-center gap-1 text-label text-gold"><TownIcon name="signal" size={13} className="animate-pulse" />{w.reconnecting}</span>
            : <button type="button" data-town-out-now onClick={() => { setOutNow(placeRef.current); setPeopleOpen(false); setMenuOpen(false); }} disabled={!keeper}
                      aria-label={w.th ? "ดูว่าตอนนี้มีอะไรออกแถวนี้" : "See what is out around here now"} title={w.th ? "ออกตอนนี้" : "Out now"}
                      className="pressable relative flex shrink-0 items-center after:absolute after:-inset-x-1 after:-inset-y-3.5 after:content-['']">
                <TownClock th={w.th} compact={phone} bare hour={forcedHour.current} />
              </button>}
        </div>
        <span role="status" className="sr-only">{s && everReady ? (live ? w.online : w.reconnecting) : ""}</span>
        {outNow && keeper && <TownOutNow keeper={keeper} th={w.th} place={outNow} hour={forcedHour.current} onClose={() => setOutNow(null)} />}
       </div>
       {/* On the right, the menu. Behind it everything that is the machine's and not the game's (the wardrobe, the music,
           the settings, the numbers, fullscreen, the zoom, bug reports, the site's own bars, the way out): until
           2026-10-09 six buttons here and three more down the right edge, sixteen round the screen of a phone; bug reports
           went in with them on 2026-10-18 (a member: "มันไม่ค่อยได้ใช้ไม่ต้องอยู่บนจอตลอดเวลา มันรกสำหรับจอเล็ก").
           Its panel is always there and only put away, so that the music, which its button keeps, plays on. */}
       {s && (
        <div className="flex shrink-0 items-start gap-2">
         <div ref={menuBox} className="relative shrink-0 [&>*]:pointer-events-auto">
           <button type="button" data-town-menu onClick={() => { setMenuOpen((o) => !o); setCard(null); setPopover(null); setPeopleOpen(false); }}
                   aria-expanded={menuOpen} aria-label={w.th ? "เมนู" : "Menu"} title={w.th ? "เมนู" : "Menu"} className={hudBtn}>
             <span aria-hidden className="flex h-4 w-5 flex-col justify-between">
               {[0, 1, 2].map((i) => <i key={i} className="block h-1 bg-[#f5dab7] shadow-[0_2px_0_#1a0e06]" />)}
             </span>
             {!phone && <kbd aria-hidden className="tk-key town-hud-key absolute -bottom-1 -left-1">Esc</kbd>}
           </button>
           <div hidden={!menuOpen} data-town-menu-panel role="group" aria-label={w.th ? "เมนู" : "Menu"}
                onKeyDown={(e) => {
                  if (e.key !== "Escape" || e.defaultPrevented) return;
                  e.preventDefault(); e.stopPropagation(); setMenuOpen(false);
                  menuBox.current?.querySelector<HTMLButtonElement>("[data-town-menu]")?.focus({ preventScroll: true });
                }}
                className="tk tk-window town-hud-surface town-hud-menu absolute right-0 top-full z-30 mt-2 w-[22rem] max-w-[calc(100vw-1.5rem)]">
             <div style={{ maxHeight: "max(5rem, calc(var(--hud-menu-room) - 2.25rem))" }} className="-m-1 overflow-y-auto overscroll-contain p-1">
             <p className="town-hud-menu-heading mb-3 flex items-baseline gap-2 font-display text-title font-semibold text-ink">Cash Town
               <span className="font-data text-label font-normal uppercase tracking-wider text-muted">{w.beta}</span>
               {testTopic && <span className="font-data text-label font-normal uppercase tracking-wider text-gold">dev</span>}
             </p>
             <div className="grid grid-cols-3 gap-x-2 gap-y-3 sm:grid-cols-4">
               {menuTile(w.wardrobe,
                 <button type="button" onClick={() => { setMenuOpen(false); if (wardrobeOpen) closeWardrobe(); else openWardrobe(); }} aria-pressed={wardrobeOpen} title={w.wardrobe} className={hudBtn}>
                   <TownIcon name="wardrobe" size={20} /><span className="sr-only">{w.wardrobe}</span>
                 </button>)}
               {menuTile(w.th ? "เพลง" : "Music", <TownMusicButton th={w.th} hour={forcedHour.current} under className={hudBtn} />)}
               {menuTile(w.th ? "ตั้งค่า" : "Settings", <TownSettingsButton th={w.th} pace={pace} onPace={choosePace} drawn={fpsRef} onShown={settingsShown} hd={hd} onHd={chooseHd} moving={moving} onMoving={chooseMoving} limitedMinimal={limitedMinimal} onLimitedMinimal={chooseLimitedMinimal} under className={hudBtn} />)}
               {menuTile(immersive ? w.exitFullscreen : w.fullscreen,
                 <button type="button" onClick={() => void toggleImmersive()} aria-pressed={immersive} title={immersive ? w.exitFullscreen : w.fullscreen} className={hudBtn}>
                   <TownIcon name={immersive ? "exitFullscreen" : "fullscreen"} size={18} /><span className="sr-only">{immersive ? w.exitFullscreen : w.fullscreen}</span>
                 </button>)}
               {menuTile(w.zoomIn,
                 <button type="button" onClick={() => zoomBy(1.25)} title={w.zoomIn} className={hudBtn}>
                   <TownIcon name="zoomIn" size={20} /><span className="sr-only">{w.zoomIn}</span>
                 </button>)}
               {menuTile(w.zoomOut,
                 <button type="button" onClick={() => zoomBy(1 / 1.25)} title={w.zoomOut} className={hudBtn}>
                   <TownIcon name="zoomOut" size={20} /><span className="sr-only">{w.zoomOut}</span>
                 </button>)}
               {menuTile(w.recenter,
                 <button type="button" onClick={() => { recenter(); setMenuOpen(false); }} title={w.recenter} className={hudBtn}>
                   <TownIcon name="recenter" size={20} /><span className="sr-only">{w.recenter}</span>
                 </button>)}
               {!phone && menuTile(w.stats,
                 <button type="button" onClick={() => { setStatsOpen((o) => !o); setMenuOpen(false); }} aria-pressed={statsOpen} title={w.stats} className={hudBtn}>
                   <TownIcon name="stats" size={20} /><span className="sr-only">{w.stats}</span>
                 </button>)}
               {menuTile(w.th ? "แจ้งบั๊ก" : "Report bug",
                 <a href="/feedback#cash-town" target="_blank" rel="noopener noreferrer" data-town-bug-report onClick={() => setMenuOpen(false)}
                    aria-label={w.th ? "แจ้งบั๊ก (เปิด Feedback ในแท็บใหม่)" : "Report a bug (opens Feedback in a new tab)"}
                    title={w.th ? "แจ้งบั๊ก · Feedback" : "Report a bug · Feedback"} className={hudBtn}>
                   <TownIcon name="note" size={18} />
                 </a>)}
               {/* The test window's button (the trial's, in `next dev` only): look at every thing there is, and conjure it */}
               {TownTest && keeper?.trial && menuTile("Test",
                 <button type="button" onClick={() => { setMenuOpen(false); setCard(null); setPopover(null); setPeopleOpen(false); setHistoryOpen(false); if (phone) { setTrade(null); setChatOpen(false); } setTestOpen((o) => !o); }}
                         aria-expanded={testOpen} title={w.th ? "หน้าต่างทดสอบ: ดูและเสกของทุกอย่าง" : "The test window: look at everything, and conjure it"} className={hudBtn}>
                   <TownIcon name="test" size={18} /><span className="sr-only">Test</span>
                 </button>)}
             </div>
             {!phone && (
               <ul aria-label={w.th ? "ปุ่มลัด" : "Keys"} data-town-keys className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t-2 border-line pt-3 text-label leading-normal text-muted">
                 {([["E", w.th ? "ทำกิจกรรมตรงนี้" : "Do what this place offers"], ["Space", w.th ? "กิจกรรมประจำจุด" : "This place's work"], ["I", w.th ? "กระเป๋า" : "Bag"], ["C", w.th ? "ตัวฉัน" : "Me"], ["V", w.th ? "แต่งตัว" : "Wardrobe"],
                    ["Q · 1–9", w.th ? "ของในมือ" : "In the hand"], ["X", w.th ? "นั่ง / ลุก" : "Sit / get up"], ["Enter", w.th ? "แชท" : "Chat"], ["M", w.th ? "ปิด/เปิดเสียงตัวเอง" : "Mute / unmute"],
                    ["Esc · F2", w.th ? "ปิด / เมนู" : "Close / menu"], ["+ − 0", w.th ? "ซูม / กลับมาที่ตัวเรา" : "Zoom / back to me"]] as const).map(([k, what]) => (
                   <li key={k} className="flex items-center gap-1.5"><kbd className="tk-key shrink-0">{k}</kbd><span className="min-w-0">{what}</span></li>
                 ))}
               </ul>
             )}
             <div className="mt-3 flex flex-col gap-2 border-t-2 border-line pt-3">
               {/* The site's own header and tab bar: put away while in town (the owner, 2026-10-09: "ได้ครับ"), and
                   back for whoever wants them here. */}
               <button type="button" role="switch" aria-checked={bars} data-town-bars onClick={() => chooseBars(!bars)}
                       className="pressable flex min-h-11 items-center justify-between gap-2 px-1 text-left text-ui text-ink">
                 <span>{w.th ? "แถบเมนูของเว็บ" : "The site's own bars"}</span>
                 <span className={`shrink-0 px-2.5 py-1 font-data text-label font-semibold ${bars ? "bg-accent text-bg" : "border-2 border-line-strong text-muted"}`}>{bars ? (w.th ? "แสดงอยู่" : "Shown") : (w.th ? "ซ่อนอยู่" : "Hidden")}</span>
               </button>
               {voiceOn && (
                 <button type="button" onClick={() => { s.leaveVoice(); setMenuOpen(false); }} title={w.leave}
                         className="pressable tk tk-btn-wood town-hud-surface flex min-h-11 items-center justify-center gap-2 px-4 font-display text-ui font-medium">
                   <TownIcon name="muted" size={18} />{w.leave}
                 </button>
               )}
               <button type="button" onClick={() => s.close()} title={w.leaveTown}
                       className="pressable tk tk-btn-wood town-hud-surface flex min-h-11 items-center justify-center gap-2 px-4 font-display text-ui font-medium">
                 <TownIcon name="leave" size={18} />{w.leaveTown}
               </button>
             </div>
             </div>
           </div>
         </div>
        </div>
       )}
      </div>

      {/* Who is here: names only; a tap shows them on the map */}
      {s && peopleOpen && (
        <aside style={{ top: hudTop }} className="pop-in tk tk-window absolute left-3 z-10 flex max-h-[min(60%,26rem)] w-64 max-w-[calc(100%-1.5rem)] flex-col p-3 text-ui" data-state="open">
          <div className="border-b border-line px-3 py-2 font-data text-label uppercase tracking-wider text-muted"><span className="flex items-center gap-1.5"><TownIcon name="people" size={15} />{w.here} · {others.length + 1}</span></div>
          <ul className="min-h-0 flex-1 overflow-y-auto p-1.5">
            <PersonRow name={`${me.name} (${w.you})`} voice={voiceOn} muted={muted} onClick={() => showPerson(me.id)} />
            {others.map((a) => {
              const p = a.info;
              const state = voiceOn && p.voice ? s.voice.connectionState(p.id) : null;
              const gain = PROXIMITY && voiceOn && p.voice ? hearing(distance(s.self.pos, a.pos)) : null;
              const voiceNote: Note = state === "failed" ? ["warning", w.iceFailed]
                : state && state !== "connected" ? w.connectingVoice
                : gain !== null ? w.hearing(Math.round(gain * 100))
                : state === "connected" ? w.connected : null;
              const note = noted([voiceNote, p.away ? ["away", w.away] : null]);
              return (
                <PersonRow key={p.id} name={p.name} voice={p.voice} muted={p.muted} away={p.away} onClick={() => showPerson(p.id)}
                  note={note ?? undefined} />
              );
            })}
          </ul>
          {BUILDINGS.length > 0 && <div className="border-t border-line px-3 py-2">
            <div className="font-data text-label uppercase tracking-wider text-muted">{w.places}</div>
            <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5">
              {BUILDINGS.map((b) => (
                <Link key={b.id} href={b.href} className="text-meta text-accent no-underline hover:underline">
                  {b.icon} {(w.th ? b.name.th : b.name.en).split(" · ")[0]}
                </Link>
              ))}
            </div>
          </div>}
        </aside>
      )}

      {/* The stats: what the network is doing to each voice line */}
      {s && statsOpen && (
        <div className="absolute left-3 top-14 z-10 max-h-[40%] w-[min(30rem,calc(100%-1.5rem))] overflow-auto rounded-xl border border-line bg-bg/92 p-2 text-meta text-ink backdrop-blur-sm">
          <div className="mb-1 text-muted">{w.statsHead(others.length + 1, linesUp, lines, fpsRef.current)}</div>
          {stats.length === 0 ? <div className="text-muted">{w.statsNone}</div> : (
            <table className="w-full font-data">
              <thead className="text-muted">
                <tr>{w.statsCols.map((c) => <th key={c} className="px-1 text-left font-normal">{c}</th>)}</tr>
              </thead>
              <tbody>
                {stats.map((l) => (
                  <tr key={l.id}>
                    <td className="max-w-[8rem] truncate px-1">{nameOf(l.id)}</td>
                    <td className={`px-1 ${l.state === "connected" ? "text-jade" : "text-gold"}`}>{l.state}</td>
                    <td className="px-1">{l.rtt ?? "–"}</td>
                    <td className="px-1">{l.jitter ?? "–"}</td>
                    <td className={`px-1 ${(l.loss ?? 0) > 3 ? "text-chili" : ""}`}>{l.loss === null ? "–" : `${l.loss}%`}</td>
                    <td className="px-1">{l.kbpsIn ?? "–"}</td>
                    <td className="px-1">{l.path === "relay" ? w.relay : l.path === "direct" ? w.direct : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Somebody's card: their picture, and what they are up to */}
      {card && cardWho && (
        <div className="pop-in absolute z-10 w-60 rounded-2xl border border-line-lit bg-surface p-3 shadow-xl shadow-black/40" data-state="open"
             style={card.top - 130 > 56
               ? { left: Math.max(8, Math.min(card.x - 120, (cam.current.cw || 300) - 248)), top: card.top - 6, transform: "translateY(-100%)" }
               : { left: Math.max(8, Math.min(card.x - 120, (cam.current.cw || 300) - 248)), top: Math.min(card.bottom + 6, (cam.current.ch || 400) - 140) }}>
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cardWho.info.face || popotoArt.src} alt="" className="size-12 shrink-0 rounded-full border border-line-strong bg-card object-cover" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-read font-semibold text-ink">{cardWho.info.name}{card.id === me.id ? ` (${w.you})` : ""}</div>
              {cardNote(cardWho) && <div className="truncate text-meta text-muted">{cardNote(cardWho)}</div>}
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            {card.id === me.id ? (
              <button type="button" onClick={openWardrobe}
                      className="pressable rounded-lg bg-accent/15 px-3 py-1.5 text-ui text-accent hover:bg-accent/25"><span className="flex items-center gap-1.5"><TownIcon name="wardrobe" size={16} />{w.wardrobe}</span></button>
            ) : (
              <button type="button" onClick={() => walkOver(cardWho)}
                      className="pressable rounded-lg bg-accent/15 px-3 py-1.5 text-ui text-accent hover:bg-accent/25"><span className="flex items-center gap-1.5"><TownIcon name="walk" size={16} />{w.walkTo}</span></button>
            )}
            {/* what I wear of my ranks' gifts: where whoever keeps the game gives them */}
            {card.id === me.id && game && keeper && linesTold && giftsTold.gifting && (
              <button type="button" onClick={() => { setCard(null); setPopover(null); setPeopleOpen(false); if (phone) { setTrade(null); setChatOpen(false); } setLinesOpen("me"); }} data-town-me-button
                      className="pressable rounded-lg bg-gold/15 px-3 py-1.5 text-ui text-gold hover:bg-gold/25"><span className="flex items-center gap-1.5"><TownIcon name="rosette" size={16} />{w.th ? "ตัวฉัน" : "Me"}</span></button>
            )}
            {/* a deal, with somebody who stands near (the trial's) */}
            {game && card.id !== me.id && s && Math.hypot(cardWho.pos.x - s.self.pos.x, cardWho.pos.y - s.self.pos.y) <= DEAL_NEAR && (
              <button type="button" onClick={() => { openDeal.current?.(cardWho.info.id, cardWho.info.name); setCard(null); }}
                      className="pressable rounded-lg bg-gold/15 px-3 py-1.5 text-ui text-gold hover:bg-gold/25"><span className="flex items-center gap-1.5"><TownIcon name="handshake" size={16} />{w.th ? "แลกของ" : "Trade"}</span></button>
            )}
            {/* ── gifts: well ── a drink of the flask of living water, held out to somebody who stands near */}
            {game && hasFlask && card.id !== me.id && s && drinkNear(cardWho.pos, s.self.pos) && (
              <button type="button" onClick={() => { offerDrink.current?.(cardWho.info.id, cardWho.info.name); setCard(null); }} data-card-drink
                      className="pressable rounded-lg bg-[#4aa3d8]/15 px-3 py-1.5 text-ui text-[#8fd0f5] hover:bg-[#4aa3d8]/25"><span className="flex items-center gap-1.5"><TownIcon name={"thingFlask" as IconName} size={16} />{w.th ? "รินน้ำให้" : "A drink"}</span></button>
            )}
            {/* the sign they hold up: their chat room, or their stall */}
            {card.id !== me.id && signOf(cardWho.info.sign) && (
              <button type="button" onClick={() => { const id = cardWho.info.id; setCard(null); openSign(id); }}
                      className="pressable rounded-lg bg-gold/15 px-3 py-1.5 text-ui text-gold hover:bg-gold/25"><span className="flex items-center gap-1.5"><SignIcon size={16} />{signOf(cardWho.info.sign)?.kind === "chat" ? (w.th ? "เข้าห้อง" : "Join") : (w.th ? "ดูร้าน" : "Stall")}</span></button>
            )}
            <button type="button" onClick={() => setCard(null)} className="ml-auto px-2 py-1.5 text-ui text-muted hover:text-ink">{w.close}</button>
          </div>
        </div>
      )}

      {/* A building's door */}
      {popover && (
        <div className="pop-in absolute z-10 w-56 rounded-2xl border border-line-lit bg-surface p-3 shadow-xl shadow-black/40" data-state="open"
             style={{ left: Math.max(8, Math.min(popover.x - 112, (cam.current.cw || 300) - 232)), top: Math.max(56, popover.y - 100) }}>
          <div className="text-read font-semibold text-ink">{popover.b.icon} {w.th ? popover.b.name.th : popover.b.name.en}</div>
          <div className="mt-2 flex items-center gap-2">
            <Link href={popover.b.href}
                  className="rounded-lg bg-accent/15 px-3 py-1.5 text-ui text-accent no-underline hover:bg-accent/25">{w.go}</Link>
            <button type="button" onClick={() => setPopover(null)} className="ml-auto px-2 py-1.5 text-ui text-muted hover:text-ink">{w.close}</button>
          </div>
        </div>
      )}

      {/* Status */}
      {banner && (
        <div className="absolute inset-x-0 top-1/2 mx-auto w-fit max-w-[90%] -translate-y-1/2 rounded-xl border border-line bg-bg/90 px-4 py-3 text-center text-read text-ink">
          {banner}
        </div>
      )}

      {/* Left: the empty town behind, and the way back in */}
      {left && (
        <div className="absolute inset-x-0 top-1/2 mx-auto flex w-fit max-w-[90%] -translate-y-1/2 flex-col items-center gap-2 rounded-xl border border-line bg-bg/90 px-5 py-4 text-center">
          <div className="text-read text-ink">{w.left}</div>
          <button type="button" onClick={enter}
                  className="rounded-full bg-jade px-5 py-2 text-read font-semibold text-bg">
            {w.reenter}
          </button>
        </div>
      )}

      {/* How to play, until you have played */}
      {!mapAddon && s && hint && !wardrobeOpen && !boardOpen && !trade && !talk && !signView && !testOpen && (
        <TownFoot rank="toast" order={1}>
          <div className="tk tk-plate pointer-events-none w-fit max-w-full px-3.5 py-2 text-center text-meta text-muted">
            {phone ? w.hintPhone : w.hintDesk}
          </div>
        </TownFoot>
      )}

      {/* Everything under the top row, as one grid (./TownFoot, where the layout is said): at the head what stays under
          the clock and what is told for a moment; at the foot the chat's lines, what the town offers where I stand,
          what is under the left thumb, and the buttons on the right. One grid, so that each takes the room it needs
          and none lies on another (until 2026-10-08 each stood at a height of its own, and "get up" lay on the
          chat's lines, the zoom under the lines of work's button, a long line of chat under the bag). */}
      <style href="town-foot" precedence="medium">{FOOT_CSS}</style>
      <style href="town-skin" precedence="medium">{SKIN_CSS}</style>
      <style href="town-hud" precedence="medium">{HUD_CSS}</style>
      {s && (() => {
        // (a phone's talk box lies across the foot: the foot's last row is put away under it)
        const chatShown = !wardrobeOpen && !(phone && (boardOpen || !!trade || !!talk));
        const showHistory = phone ? chatOpen : historyOpen;
        // A phone's history fits between the top bar and the box over the keyboard.
        const screenH = visibleH || cam.current.ch;
        const room = phone ? Math.max(140, Math.min(screenH * 0.5, screenH - 150)) : undefined;
        const openHistory = () => {
          if (phone) { setChatOpen(true); window.setTimeout(() => chatRef.current?.focus(), 0); }
          else setHistoryOpen(true);
        };
        // What is for talking, at the foot's left: the microphone and the emotes, each with what opens over it.
        // The microphone is never opened by one tap on a small picture: the first tap says what it is and offers
        // it. (Until 2026-10-09 it was the largest button on the screen, with its words on it; a small one, tapped
        // to see what it does, would have opened a microphone on the whole town.) In voice a tap is mute and
        // unmute; the way out of voice is in the menu.
        const micPiece = (
          <div className="relative" data-town-voice>
            {(voiceTray && !voiceOn) || micProblem || (voiceOn && s.voice.audioBlocked) ? (
              <div className="absolute bottom-full left-0 z-20 mb-2 flex w-60 max-w-[calc(100vw-1.5rem)] flex-col items-start gap-2">
                {micProblem && <div className="tk tk-plate px-3.5 py-2.5 text-meta leading-snug">{micProblem}</div>}
                {voiceOn && s.voice.audioBlocked && (
                  <button type="button" onClick={() => s.voice.resumeAudio()}
                          className="pressable tk tk-btn flex min-h-11 items-center gap-1.5 whitespace-nowrap px-4 font-display text-ui font-medium">
                    <TownIcon name="speaker" size={18} />{w.tapToHear}
                  </button>
                )}
                {voiceTray && !voiceOn && (
                  <div role="group" aria-label={w.joinLong} data-state="open" data-town-voice-tray className="pop-in tk tk-window flex w-full flex-col gap-2.5 p-4">
                    <p className="text-meta leading-snug text-ink">{w.th ? "เปิดไมค์แล้วทุกคนในเมืองจะได้ยินคุณ ปิดเสียงตัวเองได้ทุกเมื่อ" : "With the microphone on, everybody in town hears you. You can mute yourself at any time."}</p>
                    <button type="button" onClick={() => { setVoiceTray(false); void s.joinVoice(); }} disabled={!everReady || status === "full"} title={w.joinLong}
                            className="pressable tk tk-btn flex min-h-11 items-center justify-center gap-1.5 px-4 font-display text-ui font-medium disabled:opacity-40">
                      <TownIcon name="mic" size={20} />{w.join}
                    </button>
                  </div>
                )}
              </div>
            ) : null}
            {!voiceOn ? (
              <button type="button" data-town-mic="off" onClick={() => { setVoiceTray((o) => !o); setEmoteOpen(false); }} aria-expanded={voiceTray}
                      aria-label={w.th ? "ไมค์" : "Microphone"} title={w.th ? "ไมค์" : "Microphone"} className={`${hudBtn}${phone ? " town-hud-labelled" : ""}`}>
                <TownIcon name="mic" size={22} className="opacity-60" />
                {phone && <span aria-hidden className="town-hud-label">{w.th ? "ไมค์" : "Mic"}</span>}
              </button>
            ) : (
              <button type="button" data-town-mic={muted ? "muted" : "live"} data-plain="" onClick={() => s.toggleMute()} aria-pressed={muted}
                      aria-label={muted ? w.unmute : w.mute} title={muted ? w.unmute : w.mute}
                      className={`${muted ? hudBtn : hudBtn.replace("tk-slot", "tk-slot-on")}${phone ? " town-hud-labelled" : ""}`}>
                <TownIcon name={muted ? "muted" : "mic"} size={22} />
                {phone && <span aria-hidden className="town-hud-label">{w.th ? "ไมค์" : "Mic"}</span>}
                {!phone && <kbd aria-hidden className="tk-key absolute -bottom-2 -left-2">M</kbd>}
              </button>
            )}
            {PROXIMITY && voiceOn && <div className="tk tk-plate absolute bottom-full left-0 mb-2 whitespace-nowrap px-3 py-1 text-meta text-muted">{w.near}</div>}
          </div>
        );
        const emotePiece = (
          <div className="relative">
            {/* The emote window (the owner, 2026-10-02: "ช่วยทำหน้าต่าง Emote ให้สามารถกดท่านั่งได้"): sit down on the ground
                where I stand, or get up; walking anywhere gets up too. It hangs over its own button, so that opening
                it moves nothing else. */}
            {emoteOpen && (() => {
              const down = (s.self.info.sit ?? -1) !== -1;
              return (
                <div role="menu" aria-label={w.emote} className="pop-in tk tk-window absolute bottom-full left-0 z-20 mb-2 flex flex-col gap-2 p-3.5" data-state="open">
                  {/* faces made for a moment (the owner, 2026-10-17): the player's own head making each */}
                  <TownFaces look={myLook} kit={kits.current.get(0) ?? null} th={w.th} onPick={(mood) => { s.express(mood); setEmoteOpen(false); }} />
                  <div className="flex gap-1.5 border-t border-line pt-2">
                  <button type="button" role="menuitem" onClick={() => { if (down) s.standUp(); else s.sitHere(); setEmoteOpen(false); }}
                          className="pressable flex w-16 flex-col items-center gap-1 px-1 py-1.5 text-ui text-ink hover:bg-card">
                    <TownIcon name={down ? "standUp" : "sitDown"} size={30} />{down ? w.standUp : w.sitDown}
                    <kbd aria-hidden className="tk-key hidden sm:inline-grid">X</kbd>
                  </button>
                  {/* a sign held up over my head: a chat room, or a stall (the owner, 2026-10-06) */}
                  <button type="button" role="menuitem" onClick={() => { setEmoteOpen(false); openSignPanel(); }} data-emote-sign
                          className="pressable flex w-16 flex-col items-center gap-1 px-1 py-1.5 text-ui text-ink hover:bg-card">
                    <SignIcon size={30} />{s.self.info.sign ? (w.th ? "ป้ายของฉัน" : "My sign") : (w.th ? "ชูป้าย" : "Sign")}
                  </button>
                  </div>
                </div>
              );
            })()}
            <button type="button" onClick={() => { setEmoteOpen((o) => !o); setVoiceTray(false); }} aria-expanded={emoteOpen} title={w.emote} className={`${hudBtn}${phone ? " town-hud-labelled" : ""}`}>
              <TownIcon name="emote" size={22} /><span className="sr-only">{w.emote}</span>
              {phone && <span aria-hidden className="town-hud-label">{w.th ? "ท่าทาง" : "Emote"}</span>}
            </button>
          </div>
        );
        return (
          <div className="town-foot pointer-events-none absolute inset-x-3" data-typing={phone && chatOpen ? "" : undefined}
               style={{ top: hudTop, bottom: chatOpen || !phone ? chatBottom : "var(--hud-b)" }}>
            {/* The head, under the top row: on the left what stays under the clock, and in the middle what the town tells me
                for a moment, each under the last (until 2026-10-08 each stood at a height of its own: three of them at
                the same one). The corner is under the list of who is here (z-10); what is told is over every sheet
                (z-20), so that it is seen whatever is open. */}
            <div data-head-corner className="z-[5] flex min-w-0 max-w-full flex-col items-start gap-1.5 pb-1.5">
              {/* ── gifts: well ── Under the clock: what the well's gifts show their member (the rain frog's sky, and what the moon flask keeps) */}
              {game && keeper && (hasFrog || hasMoon) && (
                <div className="pointer-events-none flex max-w-full flex-col items-start gap-1.5" data-well-gifts>
                  <Suspense fallback={null}>
                    {hasFrog && <TownFrog keeper={keeper} th={w.th} compact={phone} reduced={!moving} sfx={sfxRef.current} gauge={rainFull} onWant={askSky} />}
                    {hasMoon && <TownMoon keeper={keeper} th={w.th} compact={phone} reduced={!moving} sfx={sfxRef.current} register={registerWellGift}
                                          at={wellHere && !talk && !trade && !boardOpen && !wardrobeOpen && !(phone && testOpen) ? standing?.tile ?? null : null}
                                          bottom={phone && tabbar ? "calc(4.75rem + env(safe-area-inset-bottom))" : "0.75rem"} />}
                  </Suspense>
                </div>
              )}
              {/* (and whatever else stays there puts itself here: a chat room folded away) */}
              <div ref={setFootCorner} data-foot-corner className="flex max-w-full flex-col items-start gap-1.5 empty:hidden" />
            </div>
            {/* The powers of the gifts worn and of the place (the gnome's watering, the moon lantern, the cloud jar …): under
                the clock on a narrow screen; on a wide one at the foot, over the bag's buttons and beside the hand's bar,
                where the eye already is (a member, 2026-10-15: "พอปุ่มอยู่ข้างบน มันไม่ทันสังเกต"). */}
            <div ref={setFootPowers} data-foot-powers className="z-[5] empty:hidden" />
            <div ref={setFootHead} data-head-toast className="z-30 flex min-w-0 flex-col items-center gap-2 pb-1.5 empty:hidden" />
            {/* What is used by hand, over the chat: the hunter's belt (it puts itself here), and while I sit the way to
                get up (a tap on the map only turns me; at a meal it says what getting up costs). Over the chat and not
                inside it (the owner, 2026-10-08, of "get up" between the chat's history and its box: "ปุ่มลุกขึ้นควรจะอยู่
                ด้านบนแชทนะครับ"): the chat's lines and its box are one thing. */}
            <div data-foot-hand className="flex w-full max-w-[26rem] flex-col items-start">
              <div ref={setFootSide} className={`flex flex-col items-start gap-2 pb-2 empty:hidden ${phone && chatOpen ? "hidden" : ""}`} />
              {!mapAddon && satNow && !s.self.path.length && !talk && !trade && !boardOpen && !wardrobeOpen && !(phone && chatOpen) && !(inCasino && casinoSheet) && (
                <button type="button" data-stand-up onClick={() => s.standUp()}
                        className="pop-in pressable tk tk-plate pointer-events-auto mb-2 flex min-h-12 max-w-full items-center gap-2 pl-3.5 pr-4 text-left text-ui font-semibold text-ink" data-state="open">
                  <TownIcon name="standUp" size={22} />
                  <span className="flex min-w-0 flex-col items-start leading-tight">
                    <span>{purse.eating ? (w.th ? "เลิกกินแล้วลุก" : "Leave the meal") : w.standUp}</span>
                    {purse.eating && purse.eating.progress < 1 && (
                      <span className="text-meta font-normal text-muted" data-stand-cost>
                        {DISHES[purse.eating.dish].buff ? (w.th ? "ได้ stamina เท่าที่กินไป ไม่ได้บัฟ" : "Keeps the stamina so far, no buff") : (w.th ? "ได้ stamina เท่าที่กินไป" : "Keeps the stamina so far")}
                      </span>
                    )}
                  </span>
                  <kbd aria-hidden className="tk-key hidden sm:inline-grid">X</kbd>
                </button>
              )}
            </div>
            {/* The chat's lines: its history, or while that is shut the last few said, over the map. */}
            <div data-foot-said className="flex w-full max-w-[26rem] flex-col items-start gap-1 pb-1 empty:hidden">
              {!chatShown ? null : showHistory ? (
                <div className={`pop-in tk tk-window pointer-events-auto flex flex-col p-3 ${phone ? "" : "max-h-[min(42vh,24rem)]"}`}
                     style={room ? { maxHeight: room } : undefined} data-state="open">
                  <div className="flex items-center gap-2 border-b border-line py-1 pl-3 pr-1">
                    <span className="font-data text-label uppercase tracking-wider text-muted"><span className="flex items-center gap-1.5"><TownIcon name="chat" size={14} />{w.history} · {shownChat.length}</span></span>
                    <button type="button" onClick={() => { if (phone) setChatOpen(false); else setHistoryOpen(false); }}
                            aria-label={w.historyClose} title={w.historyClose}
                            className="pressable ml-auto grid size-11 shrink-0 place-items-center rounded-full text-read text-muted hover:bg-card hover:text-ink"><TownIcon name="chevron" size={14} /></button>
                  </div>
                  <ChatHistory lines={shownChat} here={chatHere} th={w.th} className="min-h-0 flex-1" />
                </div>
              ) : recent.length > 0 && (
                <ul aria-label={w.chatLog} title={w.historyOpen}
                    className="pointer-events-auto flex max-h-[min(28dvh,14rem)] max-w-full cursor-pointer flex-col items-start gap-0.5 overflow-y-auto overscroll-contain"
                    onClick={openHistory}>
                  {recent.map((l) => (
                    <li key={l.key} className="max-w-full whitespace-pre-wrap break-words bg-[#2a180c]/95 px-2 py-0.5 text-meta leading-normal shadow-[0_0_0_2px_#1a0e06] [overflow-wrap:anywhere]">
                      <ChatPlace line={l} here={chatHere} th={w.th} />
                      <span className={l.announcement ? "font-semibold text-gold" : l.mine ? "text-gold" : "text-accent"}>{l.mine ? w.you : l.name}</span>
                      <span className="text-muted">: </span>
                      <span className="text-ink">{l.text}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {/* What the town offers where I stand: each piece puts itself here (TownFoot). Over somebody's card (z-10),
                under every panel (z-20). */}
            <div ref={setFootDock} data-foot-dock className="z-[15] flex min-w-0 flex-col items-center gap-2 empty:hidden max-lg:pb-2" />
            {/* At the foot's left, under the left thumb, what is for talking: the chat, the microphone, the emotes. */}
            <div data-foot-ctrl className="flex w-full max-w-[30rem] flex-col items-start gap-2">
              {chatShown && (
                <div className="flex w-full flex-col gap-1">
                  {chatNote && <div role="status" className="tk tk-plate w-fit px-3 py-1 text-label text-gold">{chatNote}</div>}
                  {phone && !chatOpen ? (
                    <div className="tk tk-plate town-hud-surface town-hud-cluster pointer-events-auto relative flex w-fit items-end gap-1">
                      <button type="button" onClick={openHistory}
                              aria-label={w.chat} className={`${hudBtn} town-hud-labelled`}><TownIcon name="chat" size={22} /><span aria-hidden className="town-hud-label">{w.th ? "แชท" : "Chat"}</span></button>
                      {micPiece}
                      {emotePiece}
                    </div>
                  ) : (
                    <div className="tk tk-plate town-hud-surface town-hud-cluster town-hud-chat-row pointer-events-auto flex w-full items-center gap-1">
                      <form onSubmit={sendChat} className="flex min-w-0 flex-1 items-center gap-1.5">
                        {!phone && (
                          <button type="button" onClick={() => setHistoryOpen((o) => !o)} aria-pressed={historyOpen}
                                  title={historyOpen ? w.historyClose : w.history} className={hudBtn}>
                            <TownIcon name="history" size={20} /><span className="sr-only">{historyOpen ? w.historyClose : w.history}</span>
                          </button>
                        )}
                        <span className="tk tk-plate town-hud-surface town-hud-input flex h-11 min-w-0 flex-1 items-center px-3">
                          <input ref={chatRef} value={draft} maxLength={600} enterKeyHint="send"
                                 onChange={(e) => { setDraft(e.target.value); setChatNote(null); s.setTyping(e.target.value.trim().length > 0); }}
                                 onKeyDown={(e) => { if (e.key === "Escape") { e.currentTarget.blur(); setHistoryOpen(false); if (phone) setChatOpen(false); } }}
                                 onBlur={(e) => {
                                   s.setTyping(false);
                                   // On a phone the open chat closes with the keyboard, unless the
                                   // tap that took the focus was in the history (to scroll it).
                                   const next = e.relatedTarget as HTMLElement | null;
                                   if (phone && !draft && !next?.closest("[role=log]")) setChatOpen(false);
                                 }}
                                 placeholder={townHears ? (phone ? w.chatPlaceholderTownPhone : w.chatPlaceholderTown) : phone ? w.chatPlaceholderPhone : w.chatPlaceholder}
                                 aria-label={townHears ? w.chatPlaceholderTownPhone : w.chatPlaceholderPhone}
                                 className="h-full min-w-0 flex-1 bg-transparent text-read text-ink outline-none placeholder:text-muted" />
                        </span>
                        <button type="submit" disabled={sendingChat} className="pressable tk tk-btn town-hud-send h-11 shrink-0 px-3 font-display text-ui font-medium">
                          {w.send}
                        </button>
                      </form>
                      {!phone && micPiece}
                      {!phone && emotePiece}
                    </div>
                  )}
                </div>
              )}
            </div>
            {/* At the foot's right, under the right thumb, what is for doing: the thing in the hand, the lines of work,
                the bag. (Until 2026-10-09 a column up the right edge, with the zoom, the emotes and the microphone
                in it: on a short phone its buttons were squeezed to thirty-five pixels.) */}
            <div data-foot-right className="flex items-end justify-end gap-1 [&>*]:pointer-events-auto">
              {game && !wardrobeOpen && !(phone && (chatOpen || boardOpen || !!trade || !!talk || testOpen)) && (
                <>
                 <div className="tk tk-plate town-hud-surface town-hud-cluster flex items-end gap-1">
                  {/* What is in the hand, changed without the bag: a phone's quick bar unfolds over this corner */}
                  {phone && game && keeper && (
                    <Suspense fallback={null}>
                      <TownHand keeper={keeper} th={w.th} phone hidden={!!talk || boardOpen || wardrobeOpen || !!linesOpen || !!scroll || testOpen} className={hudBtn} />
                    </Suspense>
                  )}
                  {/* The wardrobe (the owner, 2026-10-17: "เพิ่มปุ่มแต่งตัวใน HUD ด้านล่าง พร้อม hot key"): V opens and shuts it */}
                  {s && (
                    <button type="button" onClick={() => { setMenuOpen(false); if (wardrobeOpen) closeWardrobe(); else openWardrobe(); }}
                            aria-expanded={wardrobeOpen} title={w.wardrobe} aria-keyshortcuts="V" data-town-wardrobe-button
                            className={`${hudBtn} town-hud-labelled`}>
                      <TownIcon name="wardrobe" size={20} /><span aria-hidden className="town-hud-label">{w.th ? "แต่งตัว" : "Wardrobe"}</span><span className="sr-only">{w.wardrobe}{wardrobeNew ? (w.th ? " (มีของใหม่)" : " (something new)") : ""}</span>
                      {/* (something new to wear: a lucky drop not seen yet, or the one model, as the lines' button tells a gift) */}
                      {wardrobeNew && <span aria-hidden data-wardrobe-new className="tk-dot" />}
                      {!phone && <kbd aria-hidden className="tk-key town-hud-key absolute -top-1 -left-1">V</kbd>}
                    </button>
                  )}
                  {/* The lines of work and their ladders: where whoever keeps the game has them */}
                  {game && keeper && linesTold && (
                    <button type="button" onClick={() => { setCard(null); setPopover(null); setPeopleOpen(false); setMenuOpen(false); if (phone) { setTrade(null); setChatOpen(false); } setLinesOpen((o) => (o ? false : "lines")); }}
                            aria-expanded={!!linesOpen} title={w.th ? "สายอาชีพ" : "Lines of work"} data-town-lines-button data-due={giftDue ? "" : undefined}
                            className={`${hudBtn} town-hud-labelled`}>
                      <TownIcon name="rosette" size={20} /><span aria-hidden className="town-hud-label">{w.th ? "อาชีพ" : "Skills"}</span><span className="sr-only">{w.th ? "สายอาชีพ" : "Lines of work"}</span>
                      {/* (a gift of a rank reached waits to be taken) */}
                      {giftDue && <span aria-hidden className="tk-dot" />}
                      {!phone && <kbd aria-hidden className="tk-key town-hud-key absolute -top-1 -left-1">C</kbd>}
                    </button>
                  )}
                  {/* My bag: how many of its slots are taken (the coins and the stamina are at the top left now) */}
                  {game && (
                    <button type="button" onClick={() => (trade === "bag" ? setTrade(null) : openTrade("bag"))} aria-expanded={trade === "bag"} title={w.th ? "กระเป๋า" : "Bag"} aria-keyshortcuts="I"
                            className="pressable tk tk-slot town-hud-button town-hud-bag town-hud-labelled grid shrink-0 place-items-center">
                      <TownIcon name="bag" size={25} /><span className="sr-only">{w.th ? "กระเป๋า" : "Bag"}</span>
                      <span aria-hidden data-bag-count className="town-hud-label font-semibold tabular-nums">{purse.slots[0]}/{purse.slots[1]}</span>
                      {/* (its key, on a wide screen: I opens the bag and shuts it) */}
                      {!phone && <kbd aria-hidden className="tk-key town-hud-key absolute -right-1 -top-1">I</kbd>}
                    </button>
                  )}
                 </div>
                </>
              )}
            </div>
          </div>
        );
      })()}

      {/* The wardrobe: a panel at the side, or a sheet from the bottom on a phone */}
      {s && wardrobeOpen && (
        <div className={`pop-in absolute z-20 overflow-hidden border border-line-lit bg-surface/97 shadow-xl shadow-black/40 backdrop-blur-sm ${phone
               ? "inset-x-0 h-[min(62%,34rem)] rounded-t-2xl"
               : "right-3 top-16 w-[22rem] rounded-2xl"}`}
             style={phone ? { bottom: tabbar ? "calc(4.5rem + env(safe-area-inset-bottom))" : 0 } : { bottom: "0.75rem" }}
             data-state="open">
          <Wardrobe look={myLook} th={w.th} kit={kits.current.get(0) ?? null}
                    points={wearPoints} had={wearHad} fresh={freshShown}
                    note={oneModelShown ? (w.th ? "ตัวละครของคุณเปลี่ยนเป็นโมเดลใหม่แล้ว เลือกทรงผมและสีผิวของคุณเองได้ที่นี่" : "Everybody is one model now: choose your own hairstyle and skin here") : null}
                    onChange={(l) => s.setLook(l)}
                    onTurn={(d) => { turn.current += d; }}
                    onClose={closeWardrobe} />
        </div>
      )}
      {/* The Popoto Board: where the wardrobe goes */}
      {s && boardOpen && (
        <div className={`pop-in absolute z-20 overflow-hidden border border-line-lit bg-surface/97 shadow-xl shadow-black/40 backdrop-blur-sm ${phone
               ? "inset-x-0 h-[min(62%,34rem)] rounded-t-2xl"
               : `right-3 top-16 ${stallOpen ? "w-[26rem]" : "w-[22rem]"} rounded-2xl`}`}
             style={phone ? { bottom: tabbar ? "calc(4.5rem + env(safe-area-inset-bottom))" : 0, ...(stallOpen ? { height: "min(78%, 40rem)" } : {}) } : { bottom: "0.75rem" }}
             data-state="open">
          {stallOpen && game && keeper && (stallFestival ?? fest.live.current.f?.id) != null
            ? <Suspense fallback={null}><TownKrathong key={stallFestival ?? fest.live.current.f?.id} keeper={keeper} th={w.th} festival={(stallFestival ?? fest.live.current.f?.id)!} admin={realAdmin || LK_ADMIN_IN_DEV} me={me.id} phone={phone}
                startTab={stallTab} floatAt={inTownPlace ? floatSpot : null} carrying={carrying}
                onMine={(mine) => onMineKrathong((stallFestival ?? fest.live.current.f?.id)!, mine)}
                onCarry={(on) => { if (carry) setCarry({ ...carry, carry: on }); }}
                onClose={() => setBoardOpen(false)}
                onFloated={() => { void fest.readRiver(); setBoardOpen(false); if (carry) setCarry({ ...carry, floated: true, carry: false }); }} /></Suspense>
            : fountainOpen && game && keeper
            ? <Suspense fallback={null}><TownFountain keeper={keeper} th={w.th} onClose={() => setBoardOpen(false)} /></Suspense>
            : <TownBoard th={w.th} onClose={() => setBoardOpen(false)} onVoted={onVoted} art={boardArt}
                         festivals={game ? fest.festivals : null} onFestival={(f) => { setStallFestival(f.id); setStallOpen(true); }} />}
        </div>
      )}
      {/* Granny Twilla's clothes shop: her clothes, or the week's auction (each its own window: TownTailor, TownAuction), in
          the Popoto Board's place */}
      {s && shopPanel && (
        <div className={`pop-in absolute z-20 overflow-hidden border border-line-lit bg-surface/97 shadow-xl shadow-black/40 backdrop-blur-sm ${phone
               ? "inset-x-0 h-[min(62%,34rem)] rounded-t-2xl"
               : "right-3 top-16 w-[22rem] rounded-2xl"}`}
             style={phone ? { bottom: tabbar ? "calc(4.5rem + env(safe-area-inset-bottom))" : 0 } : { bottom: "0.75rem" }}
             data-state="open" data-shop-panel={shopPanel}>
          <Suspense fallback={null}>
            {(() => {
              const props: ShopWindowProps = { th: w.th, keeper: keeper ?? null, art: boardArt, phone, onClose: () => setShopPanel(null),
                dressMannequin: (draw) => { if (shopArtRef.current) shopArtRef.current.onMannequin = draw; },
                look: decodeLook(s.self.info.trying ? undefined : s.self.info.look) ?? savedLook(me.id) ?? defaultLook(me.id),
                kit: kits.current.get(0) ?? null, had: wearHad, points: wearPoints, coins: purse.coins,
                tryOn: (l) => s.tryLook(l),
                // (what was bought is had at once, before the wardrobe's own answer comes, so the look is not taken off)
                wear: (l) => { s.tryLook(null); s.setLook(l); },
                onDressed: (ids) => { if (ids?.length) setDressed((d) => [...new Set([...(d ?? []), ...ids])]); window.dispatchEvent(new Event("cashtown:dressed")); },
                switchTo: (panel) => openShopPanel(panel) };
              return shopPanel === "auction" ? <TownAuction {...props} /> : <TownTailor {...props} />;
            })()}
          </Suspense>
        </div>
      )}
      {/* A talk with a shopkeeper: across the foot of the map, like a story game's box */}
      {s && talk && (
        <div className="pointer-events-none absolute inset-x-0 z-20 flex justify-center px-2"
             style={{ bottom: phone && tabbar ? "calc(4.75rem + env(safe-area-inset-bottom))" : "0.75rem" }}>
          <div className="pop-in pointer-events-auto w-full max-w-[44rem]" data-state="open">
            <TownTalk key={talk.n} who={talk.who} as={talk.as} lines={talk.lines} choices={talk.choices} onPick={(id) => pickTalk(talk.who, id)}
                      th={w.th} phone={phone} reduced={reducedRef.current} art={boardArt} onClose={() => setTalk(null)} />
          </div>
        </div>
      )}
      {/* At a place to fish from (the deck where a line reaches water, or the town's bank), with the rod in my hand
          (the owner: "ตกปลาตรงนี้ ช่วยทำให้ขึ้นมาเฉพาะตอนถือเบ็ดตกปลา"): the way to begin, and then the rod's own panel, across
          the foot of the map */}
      {s && game && keeper && fishAt && rodInHand && !talk && (!trade || (trade === "bag" && fishing)) && !boardOpen && !wardrobeOpen && !(phone && testOpen) && (
        <TownFoot rank={fishing ? "board" : "main"} wide>
          {fishing ? (
            <div className="pop-in pointer-events-auto w-full max-w-[30rem]" data-state="open">
              <Suspense fallback={null}>
                <TownFish me={keeper.id} keeper={keeper} th={w.th} rain={raining} place={fishAt} reduced={reducedRef.current} sfx={sfxRef.current!} onClose={() => setFishing(false)} onLine={onLine} onLanded={onLanded} onGiant={(hook) => { setGiantStruck(hook); setFishing(false); }} />
              </Suspense>
            </div>
          ) : (
            <button type="button" onClick={() => { setCard(null); setPopover(null); setPeopleOpen(false); setChatOpen(false); setHistoryOpen(false); setFishing(true); }}
                    className="pop-in pressable pointer-events-auto flex min-h-12 items-center gap-2 rounded-full bg-accent px-6 text-read font-semibold text-bg shadow-xl shadow-black/40" data-state="open">
              <TownIcon name="hook" size={20} />{w.th ? "ตกปลาตรงนี้" : "Fish here"}
            </button>
          )}
        </TownFoot>
      )}
      {/* The test window (the trial's, the owner's): every thing there is, to look at and to conjure. On the left, so
          that the bag can be open beside it. */}
      {s && TownTest && keeper?.trial && testOpen && (
        <div className={`pop-in absolute z-20 overflow-hidden border border-gold/50 bg-surface/97 shadow-xl shadow-black/40 backdrop-blur-sm ${phone
               ? "inset-x-0 h-[min(78%,42rem)] rounded-t-2xl"
               : "left-3 top-16 w-[24rem] rounded-2xl"}`}
             style={phone ? { bottom: tabbar ? "calc(4.5rem + env(safe-area-inset-bottom))" : 0 } : { bottom: "0.75rem" }}
             data-state="open">
          <Suspense fallback={null}>
            <TownTest me={me.id} name={me.name} th={w.th} onClose={() => setTestOpen(false)} />
          </Suspense>
        </div>
      )}
      {/* The farm: its plots on the map, and what the thing in my hand can do to the one I stand on */}
      {s && game && keeper && (
        <Suspense fallback={null}>
          {/* ── gifts: helpers ── (`people`, `here`: who stands near me, and where I stand still: the ring of shared strength is for a friend beside one, anywhere in town) */}
          <TownFarm keeper={keeper} name={me.name} th={w.th} tile={!talk && !trade && !boardOpen && !wardrobeOpen && !(phone && testOpen) ? plotHere : null}
                    people={standers} here={!talk && !trade && !boardOpen && !wardrobeOpen && !(phone && testOpen) && !fishing && !signView ? standing?.tile ?? null : null}
                    at={wellHere ? standing?.tile ?? null : fishAt?.tile ?? null} near={onFarm}
                    water={talk || trade || boardOpen || wardrobeOpen || (phone && testOpen) ? null : wellHere ? "well" : fishAt ? "river" : null} sfx={sfxRef.current}
                    bottom={phone && tabbar ? "calc(4.75rem + env(safe-area-inset-bottom))" : "0.75rem"} register={registerFarm} registerRelay={registerRelay} registerSprings={registerSprings} registerCrossings={registerCrossings} registerBoats={registerBoats} registerPicnic={registerPicnic} sayPull={sayPull} hour={forcedHour.current} sitPicnic={()=>{if(s.self.path.length)return false;s.sitHere();return s.seated;}} walkTrail={(x,y)=>s.walkTo({x,y})} />
        </Suspense>
      )}
      {/* The forest: what lies and grows there, and gathering what is at the place I stand by */}
      {s && game && keeper && standing && bySmith(standing.tile[0]+.5,standing.tile[1]+.5) && !talk && !trade && !smith && (
        <Suspense fallback={null}><TownResourceBench keeper={keeper} th={w.th} at={()=>standing?.tile??null} place="smith"/></Suspense>
      )}
      {s && game && keeper && (
        <Suspense fallback={null}>
          <TownForest keeper={keeper} th={w.th} tile={!talk && !trade && !boardOpen && !wardrobeOpen && !(phone && testOpen) ? standing?.tile ?? null : null} near={onForest} sfx={sfxRef.current} art={boardArt} walk={walkToTile}
                      bottom={phone && tabbar ? "calc(4.75rem + env(safe-area-inset-bottom))" : "0.75rem"} register={registerForest} sendPet={sendPet} />
        </Suspense>
      )}
      {/* ── felling ── The mountain's trees: felled with an axe in the hand, on a board of their own */}
      {s && game && keeper && farOn && (
        <Suspense fallback={null}>
          <TownTrees keeper={keeper} th={w.th} name={me.name} tile={!talk && !trade && !boardOpen && !wardrobeOpen && !(phone && testOpen) ? standing?.tile ?? null : null} near={onMountain}
                     look={myLook} reduced={reducedRef.current} sfx={sfxRef.current} busy={!!talk || !!trade || boardOpen || wardrobeOpen || fishing || (phone && testOpen)}
                     walk={walkToTile} register={registerTrees} registerPerch={registerPerch} tell={tellFelling} others={fellers} />
        </Suspense>
      )}
      {/* The insects: out on every map, and caught with a net */}
      {s && game && keeper && (
        <Suspense fallback={null}>
          <TownGiantFish me={keeper.id} myName={me.name} keeper={keeper} th={w.th} here={mineHere} hour={forcedHour.current} pairing={giantPairing} registerDraw={registerGiant} walkTo={walkToTile} struck={giantStruck} />
          <TownBoardInsects me={keeper.id} myName={me.name} keeper={keeper} th={w.th} here={mineHere} hour={forcedHour.current} pairing={shakePairing} registerDraw={registerBoards} walkTo={walkToTile} />
        </Suspense>
      )}
      {s && game && keeper && (
        <Suspense fallback={null}>
          <TownBugs keeper={keeper} th={w.th} name={me.name} sfx={sfxRef.current} busy={!!talk || !!trade || boardOpen || wardrobeOpen || fishing || (phone && testOpen)}
                    bottom={phone && tabbar ? "calc(4.75rem + env(safe-area-inset-bottom))" : "0.75rem"} register={registerBugs} registerTap={registerBugsTap} registerAim={registerBugsAim} />
        </Suspense>
      )}
      {/* ── mining ── the mountain's rocks and the cave: struck on the map, with a pick (`next dev` only) */}
      {s && game && keeper && farOn && (
        <Suspense fallback={null}>
          <TownMine keeper={keeper} th={w.th} name={me.name} sfx={sfxRef.current} busy={!!talk || !!trade || boardOpen || wardrobeOpen || fishing || (phone && testOpen)} reduced={reducedRef.current}
                    register={registerMine} here={mineHere} warp={mineWarp} walk={mineWalk} openChest={mineChest} tellLight={mineLit} lightOfOther={mineLitOf} registerHold={registerMineHold} />
        </Suspense>
      )}
      {/* The well's book: offered to whoever stands at the farm's well */}
      {s && game && keeper && <Suspense fallback={null}><TownStream keeper={keeper} th={w.th} mountain={onMountain && farOn} register={registerStream} tile={standing?.tile ?? null} busy={!!talk || !!trade || boardOpen || wardrobeOpen || fishing || (phone && testOpen)} /></Suspense>}
      {s && game && keeper && <Suspense fallback={null}><TownFieldwork sfx={sfxRef.current} keeper={keeper} th={w.th} far={farOn} register={registerFieldwork} tile={standing?.tile??null} busy={!!talk||!!trade||boardOpen||wardrobeOpen||fishing||(phone&&testOpen)} /></Suspense>}
      {s && game && keeper && (
        <Suspense fallback={null}>
          <TownWell keeper={keeper} name={me.name} th={w.th} at={wellHere && !talk && !trade && !boardOpen && !wardrobeOpen && !(phone && testOpen)} well={wellHere && standing ? Math.max(0, wellBy(standing.tile[0], standing.tile[1])) : 0} phone={phone} tabbar={tabbar}
                    bottom={phone && tabbar ? "calc(12rem + env(safe-area-inset-bottom))" : "8rem"} sfx={sfxRef.current} />
        </Suspense>
      )}
      {/* A bucket line: water handed on to whoever stands within sight with a bucket, nearer the well */}
      {s && game && keeper && (
        <Suspense fallback={null}>
          <TownLine keeper={keeper} me={keeper.id} th={w.th} people={standers} pair={pairing} art={boardArt}
                    here={!talk && !trade && !boardOpen && !wardrobeOpen && !(phone && testOpen) && !fishing && !signView ? standing?.tile ?? null : null}
                    bottom={phone && tabbar ? "calc(15.5rem + env(safe-area-inset-bottom))" : "11.5rem"} sfx={sfxRef.current} />
        </Suspense>
      )}
      {/* ── gifts: well ── The flask of living water: a drink held out to a friend, and one held out to me */}
      {s && game && keeper && (
        <Suspense fallback={null}>
          <TownDrink keeper={keeper} me={keeper.id} th={w.th} people={standers} pair={drinking} where={whereAmI} spot={headSpot} register={registerDrink} sfx={sfxRef.current} reduced={!moving}
                     here={!fishing && !signView ? standing?.tile ?? null : null} hidden={!!talk || !!trade || boardOpen || wardrobeOpen || (phone && testOpen)} />
        </Suspense>
      )}
      {/* Why a tap did not walk me: I hold a sign up, am in a chat room, or look at a stall. Among what is told at the
          head: that is over every sheet, and a stall's panel is one */}
      {s && stuckNote && (
        <TownFoot rank="toast" order={2}>
          <p role="status" data-stuck-note className="pop-in flex min-h-10 items-center gap-2 rounded-full border border-gold/60 bg-surface/95 px-4 text-ui font-semibold text-ink shadow-lg shadow-black/40 backdrop-blur-sm">
            <SignIcon size={18} />{stuckNote}
          </p>
        </TownFoot>
      )}
      {/* A sign held up: holding one up, my own, somebody's stall; and the chat room under one, for whoever is in it */}
      {s && (
        <Suspense fallback={null}>
          <TownSign keeper={game ? keeper : null} session={s} th={w.th} phone={phone} tabbar={tabbar} view={signView} onView={setSignView} where={whereAmI} sfx={sfxRef.current}
                    hidden={!!talk || !!trade || boardOpen || wardrobeOpen || fishing || (phone && testOpen)}
                    bottom={phone && tabbar ? "calc(8.25rem + env(safe-area-inset-bottom))" : "4.25rem"} />
          {/* ── the Popoto Casino ── (the way to its door while it opens for me: from the fountain nothing shows where it is. The owner, 2026-10-31) */}
          {T2 && casinoDoor && inTownPlace && !talk && !trade && !boardOpen && !wardrobeOpen && !fishing && !(phone && (testOpen || !!signView || chatOpen)) && (
            <TownFoot rank="corner">
              <button type="button" onClick={goToCasino} data-town-casino-way className="pop-in pressable pointer-events-auto flex min-h-11 max-w-full items-center gap-2 border-2 border-[#2a1b12] bg-[#c8975a] px-3 text-ui font-bold text-[#2b1a0c] shadow-[inset_0_2px_0_#e9c78b,inset_0_-3px_0_#a47238]">
                <CasinoChipIcon size={20} /><span className="truncate">{w.th ? "ไป Popoto Casino" : "To the Popoto Casino"}</span>
              </button>
            </TownFoot>
          )}
          <TownCircle session={s} th={w.th} phone={phone} tabbar={tabbar} hidden={!!talk || !!trade || boardOpen || wardrobeOpen || fishing || (phone && (testOpen || !!signView || chatOpen))} />
          {/* ── Loy Krathong carried to the water ── (my krathong not yet floated, the float open, and water beside me: float it here) */}
          {T2 && game && inTownPlace && floatSpot && carry && !carry.floated && fest.live.current.f?.id === carry.f
            && festivalOpen(festivalWindow(fest.live.current.f, "float"), Date.now())
            && !talk && !trade && !boardOpen && !wardrobeOpen && !fishing && !(phone && (testOpen || !!signView || chatOpen)) && (
            <TownFoot rank="chip">
              <button type="button" onClick={() => openStall(null, "float")} data-float-here
                      className="pop-in pressable pointer-events-auto flex min-h-11 items-center gap-2 rounded-full border border-gold/60 bg-surface/95 px-4 text-ui font-semibold text-ink shadow-lg shadow-black/40">
                <TownIcon name={"floatKrathong" as IconName} size={22} />{w.th ? "ลอยกระทงที่นี่" : "Float it here"}
              </button>
            </TownFoot>
          )}
          {/* ── Loy Krathong's phases ── (what is open now, under the clock, and a card when a phase opens: components/town/FestivalPhase) */}
          {T2 && game && <FestivalPhase f={fest.live.current.f} session={s} th={w.th} onOpen={() => openStall(null)}
                                        hidden={!inTownPlace || !!talk || !!trade || boardOpen || wardrobeOpen || fishing || (phone && (testOpen || !!signView || chatOpen))} />}
        </Suspense>
      )}
      {/* The storage box in the plaza: offered to whoever stands by it; a tap on the chest walks up to it and opens it */}
      {s && game && keeper && (
        <Suspense fallback={null}>
          <TownBox keeper={keeper} th={w.th} at={boxHere && standing && !talk && !trade && !boardOpen && !wardrobeOpen && !(phone && testOpen) ? standing.tile : null} ask={boxAsk} phone={phone} tabbar={tabbar}
                   bottom={phone && tabbar ? "calc(8.25rem + env(safe-area-inset-bottom))" : "4.25rem"} art={boardArt} sfx={sfxRef.current} onShown={onBoxShown} />
        </Suspense>
      )}
      {/* Things dropped on the ground: drawn where they lie, and offered to whoever stands by one */}
      {s && game && keeper && (
        <Suspense fallback={null}>
          <TownGround keeper={keeper} th={w.th} here={!talk && !trade && !boardOpen && !wardrobeOpen && !(phone && testOpen) && !fishing ? standing?.tile ?? null : null}
                      bottom={phone && tabbar ? "calc(12rem + env(safe-area-inset-bottom))" : "8rem"} sfx={sfxRef.current} register={registerGround} registerTap={registerGroundTap} />
        </Suspense>
      )}
      {/* ── the bridge built by hand ── a stone lifted at the pile, handed on, laid at the foot; and the sign's panel (not in the
          editor's town, whose bridges stand built: the owner, 2026-10-22, "ไม่ต้องมีเกมสร้างสะพานแล้วในเมือง") */}
      {s && game && keeper && !T2 && (
        <Suspense fallback={null}>
          <TownBridge keeper={keeper} me={me.id} th={w.th} people={hands}
                      here={!talk && !trade && !boardOpen && !wardrobeOpen && !(phone && testOpen) && !fishing && !signView ? standing?.tile ?? null : null}
                      sfx={sfxRef.current} phone={phone} tabbar={tabbar} register={registerBridge} registerTap={registerBridgeTap} carry={carryTold} />
        </Suspense>
      )}
      {/* ── the lamp relay ── a flame taken at a fire, handed on, a lamp post lit; the board's panel; and what the night becomes */}
      {s && game && keeper && (
        <Suspense fallback={null}>
          <TownLamps keeper={keeper} me={me.id} th={w.th} people={bearers} place={onForest ? "forest" : onFarm ? "farm" : null}
                     here={!talk && !trade && !boardOpen && !wardrobeOpen && !(phone && testOpen) && !fishing && !signView ? standing?.tile ?? null : null}
                     sfx={sfxRef.current} phone={phone} tabbar={tabbar} register={registerLamps} bear={flameTold} />
        </Suspense>
      )}
      {/* ── the pasture ── the farm's new rows: Uncle Popoto, the animals and what is done with them, the gifts' buttons, the games */}
      {s && game && keeper && (
        <Suspense fallback={null}>
          <TownPasture keeper={keeper} th={w.th} phone={phone} tabbar={tabbar} reduced={!moving} myName={me.name}
                       place={onFarm ? "farm" : onForest ? "forest" : onMountain ? "mountain" : "town"}
                       here={!talk && !trade && !boardOpen && !wardrobeOpen && !(phone && testOpen) && !fishing && !signView ? standing?.tile ?? null : null}
                       self={() => { const m = sessionRef.current?.self; return m ? { x: m.pos.x, y: m.pos.y } : null; }}
                       people={() => [...(sessionRef.current?.avatars.values() ?? []), ...flockGhosts.current].filter((a) => a.byeAt === undefined).map((a) => ({ id: a.info.id, name: a.info.name, x: a.pos.x, y: a.pos.y, pet: a.info.pet, seat: a.info.seat, seatAt: a.info.seatAt, sit: a.info.sit }))}
                       pet={s.self.info.pet ?? null} afoot={s.self.info.afoot ?? true} sitting={(s.self.info.sit ?? -1) !== -1} seat={s.self.info.seat ?? ""}
                       takeSeat={(seat) => sessionRef.current?.takeSeat(seat)} getDown={() => sessionRef.current?.getDown()}
                       walkTo={(tile) => { const ok = sessionRef.current?.walkTo(tile) ?? false; if (ok) cam.current.follow = true; return ok; }}
                       pairSend={(to, data) => sessionRef.current?.pair(to, data)}
                       pairHear={(fn) => { pairHears.current.ram = fn; if (sessionRef.current) pairWire(sessionRef.current); }}
                       tellRoom={(what) => sessionRef.current?.nudge(what)} onTalk={() => openTalk("popoto")} register={registerPasture} art={boardArt} />
        </Suspense>
      )}
      {/* A stag or a ram to ride: on and off its back, first among the powers (R) */}
      {s && game && !talk && !wardrobeOpen && (
        <TownRide pet={s.self.info.pet ?? null} afoot={s.self.info.afoot ?? true} sitting={(s.self.info.sit ?? -1) !== -1} seat={s.self.info.seat ?? ""}
                  th={w.th} phone={phone} onRide={(afoot) => sessionRef.current?.setAfoot(afoot)} />
      )}
      {/* ── the pasture ── the cloud ram's pack, beside the ride button while the ram follows (lib/town/ram-pack) */}
      {s && game && keeper && !talk && !wardrobeOpen && <TownRamPack keeper={keeper} th={w.th} />}
      {/* Thanks: for whoever helped the plant in the plot of mine I stand on; and being told when I am thanked */}
      {s && game && keeper && (
        <Suspense fallback={null}>
          <TownThanks keeper={keeper} th={w.th} tile={!talk && !trade && !boardOpen && !wardrobeOpen && !(phone && testOpen) ? plotHere : null} near={onFarm}
                      bottom={phone && tabbar ? "calc(12rem + env(safe-area-inset-bottom))" : "8rem"} sfx={sfxRef.current} />
        </Suspense>
      )}
      {/* The kitchen: cooking at the yard, and the pots that stand about */}
      {s && game && keeper && (
        <Suspense fallback={null}>
          <TownCook me={keeper.id} keeper={keeper} called={me.name} th={w.th} cooks={cooks} art={boardArt} here={!talk && !trade && !boardOpen && !wardrobeOpen && !(phone && testOpen) && !plotHere && !fishing ? standing : null} crew={crew} sfx={sfxRef.current}
                    bottom={phone && tabbar ? "calc(4.75rem + env(safe-area-inset-bottom))" : "0.75rem"} register={registerCook} reduced={!moving} onEatNow={eatNow} onFeastEat={eatNow} folk={yardFolk} feastAsk={feastAsk} phone={phone} tabbar={tabbar}
                    yard={!talk && !trade && !boardOpen && !wardrobeOpen && !(phone && testOpen) && !fishing ? yardTile : null} />
        </Suspense>
      )}
      {/* The hand's quick bar (a wide screen's: a row at the foot; a phone's is beside the chat's button) */}
      {s && game && keeper && !phone && (
        <Suspense fallback={null}>
          <TownHand keeper={keeper} th={w.th} hidden={!!talk || boardOpen || wardrobeOpen || !!linesOpen || !!scroll} />
        </Suspense>
      )}
      {/* A deal with somebody: what each lays out, and their word */}
      {s && game && keeper && (
        <Suspense fallback={null}>
          <TownAnnouncements keeper={keeper} session={session!} th={w.th} />
          <TownDeal me={keeper.id} keeper={keeper} name={me.name} th={w.th} sfx={sfxRef.current} register={registerDeal}
                    bottom={phone && tabbar ? "calc(4.75rem + env(safe-area-inset-bottom))" : "0.75rem"} />
        </Suspense>
      )}
      {/* The lines of work and their ladders: a board over the map */}
      {s && game && keeper && linesTold && linesOpen && (
        <Suspense fallback={null}>
          <TownLines keeper={keeper} told={linesTold} gifts={giftsTold.gifts} gifting={giftsTold.gifting} given={giftsTold.given} leaf={linesOpen} th={w.th} reduced={reducedRef.current} called={me.name}
                     bottom={phone && tabbar ? "calc(4.75rem + env(safe-area-inset-bottom))" : "0.75rem"} onClose={() => setLinesOpen(false)} />
        </Suspense>
      )}
      {/* ── forging ── The blacksmith's screen: only where whoever keeps the game has a smith */}
      {s && game && keeper && smith && keeper.smith() && (
        <Suspense fallback={null}>
          <TownSmith keeper={keeper} th={w.th} view={smith} onView={setSmith} onClose={() => setSmith(null)} phone={phone} tabbar={tabbar} reduced={!moving} sfx={sfxRef.current} name={me.name} near={smithNear} where={smithWhere} shown={(told) => session?.forgeShown(told)} />
        </Suspense>
      )}
      {/* A recipe unrolled to be read: over everything */}
      {s && game && keeper && scroll && (
        <Suspense fallback={null}>
          <TownScroll dish={scroll} keeper={keeper} th={w.th} reduced={reducedRef.current} onClose={() => setScroll(null)} />
        </Suspense>
      )}
      {/* The uncle's stall, the bank and my bag: where the wardrobe goes. It is always there while I am in town, so
          that my coins show on the map and the uncle knows when money is waiting; hidden until one is opened. On a
          phone the stall's and the bank's sheet is as tall as it can be under the top row (the owner, 2026-10-08, of
          the stall there: "มองไม่เห็นเมนูที่จะขายเลย"); the bag's own stays lower, the map being looked at with it. */}
      {s && game && keeper && (
        <div className={trade ? `pop-in absolute z-40 overflow-hidden border border-line-lit bg-surface/97 shadow-xl shadow-black/40 backdrop-blur-sm ${phone
               ? `inset-x-0 rounded-t-2xl ${trade === "bag" ? "h-[min(72%,40rem)]" : "h-[min(84%,42rem,calc(100%-8.5rem))]"}`
               : "right-3 top-16 w-[24rem] rounded-2xl"}` : "hidden"}
             style={phone ? { bottom: tabbar ? "calc(4.5rem + env(safe-area-inset-bottom))" : 0 } : { bottom: "0.75rem" }}
             data-state="open">
          <Suspense fallback={null}>
            <TownTrade keeper={keeper} view={trade} th={w.th} art={boardArt} seated={(s.self.info.sit ?? -1) !== -1} company={company} where={whereAmI}
                       casinoBench={casinoBench} atFarm={placeRef.current === "farm"} onView={setTrade} onSummary={setPurse} onScroll={setScroll} />
          </Suspense>
        </div>
      )}
     </TownFootContext.Provider>
     </TownElementProvider>
    </div>
  );
}

/** A line of notes, each with its icon: "🎤 in voice · 📄 on another page", drawn in the town's own icons. */
type Note = [IconName, string] | string | null;
function noted(notes: Note[]): React.ReactNode {
  const kept = notes.filter((n): n is Exclude<Note, null> => !!n);
  if (!kept.length) return null;
  return kept.map((n, i) => (
    <span key={i} className="inline-flex items-center gap-1 align-middle">
      {i > 0 && <span className="mx-0.5">·</span>}
      {typeof n === "string" ? n : <><TownIcon name={n[0]} size={13} />{n[1]}</>}
    </span>
  ));
}

function PersonRow({ name, voice, muted, away, note, onClick }: {
  name: string; voice: boolean; muted: boolean; away?: boolean; note?: React.ReactNode; onClick: () => void;
}) {
  return (
    <li>
      <button type="button" onClick={onClick}
              className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-card ${away ? "opacity-70" : ""}`}>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-ink">{name}</span>
          {note && <span className="block truncate text-label text-muted">{note}</span>}
        </span>
        {voice && <TownIcon name={muted ? "muted" : "mic"} size={16} />}
      </button>
    </li>
  );
}

/* ── small drawing helpers ──────────────────────────────────────────────── */

/**
 * A cloud's shadow as a picture (lib/town/clouds): soft round blobs of a cool dark, thickest where they overlap,
 * fading to nothing at the edge. Drawn once, small; the map stretches it over the ground, twice as wide as tall.
 */
function cloudPicture(shape: number): HTMLCanvasElement {
  const W = 256, H = 128, canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.scale(W, H);
  for (const [x, y, r] of cloudBlobs(shape)) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(78,92,132,0.55)");
    g.addColorStop(0.55, "rgba(78,92,132,0.34)");
    g.addColorStop(1, "rgba(78,92,132,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return canvas;
}

/**
 * A soft round light of a colour as a picture: all of it at the middle, fading evenly to nothing at the rim. Made
 * once for each colour (there are ten: the lamps, the cooking yard's fire and windows, the camp's fire) and laid at
 * whatever size and strength a light is.
 */
const GLOWS = new Map<string, HTMLCanvasElement>();
function glowPicture(rgb: string): HTMLCanvasElement {
  let canvas = GLOWS.get(rgb);
  if (canvas) return canvas;
  const R = 64;
  canvas = document.createElement("canvas");
  canvas.width = canvas.height = R * 2;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(R, R, 0, R, R, R);
    g.addColorStop(0, `rgba(${rgb},1)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, R * 2, R * 2);
  }
  GLOWS.set(rgb, canvas);
  return canvas;
}

function diamond(ctx: CanvasRenderingContext2D, a: Vec, b: Vec, c: Vec, d: Vec) {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  ctx.lineTo(d.x, d.y);
  ctx.closePath();
}

function poly(ctx: CanvasRenderingContext2D, pts: Vec[], fill: string) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = 1;
  ctx.stroke();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

const mid = (a: Vec, b: Vec): Vec => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

function shade(hex: string, amount: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + (amount < 0 ? c : 255 - c) * amount)));
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

const lighten = (hex: string) => shade(hex, 0.25);
