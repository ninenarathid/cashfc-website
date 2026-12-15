# Cash Town's pixel avatars (live art pipeline, 2026-10-02)

## Required workflow for new art (owner, 2026-10-15)

Read the entire [ART_WORKFLOW.md](ART_WORKFLOW.md), this README, and the repository's `AGENTS.md` "Game art quality" section before preparing prompts or generating Cash Town art. `ART_WORKFLOW.md` preserves the owner's exact prompt templates, required references, generator settings, review gate, builders, and gameplay checks. Follow it for all new or regenerated art; older entries below describe history, including past built-in `image_gen` assets, earlier budgets, and four-icon sheets, and do not authorize repeating those methods. Read current spending from the shared ledger and the current budget from `gen.mjs`.

**The official set** (the user, 2026-10-02: "เอาข้อมูล ทรงผม ชุด lalafell มา … ทรงผมแบบ starter และชุดเริ่มต้น lalafell เหมือนเดิม ffxiv official"):
- **Bodies wear the Lalafellin attire**, the race's starter outfit: `<g>-starter-*`, in-place edits of the bald sheets (`prompts/o-starter-*`), described in words from reference pictures that were never sent to the model.
  - Girls: a white kaftan dress, a brown embossed vest, a red cowl, a flowered pouch, bloomers and boots.
  - Boys: a white tunic, a studded brown vest, a navy cowl, a buckled belt, olive gaskins and top boots.
  - `f-starter-back` had to be made from `m-starter-back`: edits of the girl's back came out 6–8 px taller.
- **Hairstyles are the character creator's own:**
  - 13 per gender, plus the girls' curly bobble pigtails. The ids `f01`–`f14` and `m01`–`m13` follow the creator's order.
  - Found through XIVAPI (`CharaMakeType` 8/9, menu `Lobby` 234 → `CharaMakeCustomize` FeatureID 1–13, 51–53); their icons were looked at and described in words (`gen-official.sh`).
  - All are drawn on `f-bald`, so they share the skull.
- **Accessories** (white bands and ribbons, pink bobbles) come with the hair overlay: anything the hairstyle added outside the bald silhouette, or, over the skull above the chin, light or clearly different colours. Below the chin, only ties next to the hair and never the tunic's colours.
- **The chin cut** is found on the skull's raw colours, before any palette. Dark eye pixels once passed for tunic blue and cut every face at the eyes.
- **Two palettes:** bodies and heads. In one shared palette the girl's red cowl drowned among the hair sheets' greens.

Chibi pixel Lalafell made with the OpenAI image API (`gpt-image-2.5-sunburst`,
quality `low`, 1536x1024) and turned into true pixel art. Their output,
`public/town/pixel-<hash>.png` + `pixel.json`, is drawn by
`lib/town/pixeldoll.ts`.

Spike demo: [Pixel Lalafell Spike](https://claude.ai/artifact/Uetw3Y3U1iCnDn4Z9qdpdh).

## Files

| File | What it does |
|---|---|
| `gen.mjs` | One API call: `node gen.mjs <name> <model> <quality> <size> <prompt.txt> [ref.png ...]`. It draws only a call Codex has read (see "Codex reads a prompt before it is drawn") |
| `pl.mjs` | **Not used since 2026-11-06** (the owner dropped PixelLab; ART_WORKFLOW.md, "PixelLab: no longer used"). It refuses to run; kept as the record of how PixelLab's pictures were made (see "PixelLab") |
| `gen-hairs.sh` | Hairstyle sheets as in-place edits: `./gen-hairs.sh <g> <hair> [<g> <hair> ...]` |
| `build-scenery.mjs` | The town's scenery; `--set forest` the forest's own sheet; `--set kitchen` the cooking screen's (`public/town/kitchen.json`). In a worktree pass `--out <tree>/public/town` (the default writes into fcnext's), and link `work` to fcnext's so that the ledger is the one ledger (`mklink /J work …cnext…pixelwork`) |
| `build-pixel-atlas.mjs` | `work/out` → `public/town` (`--out <dir>` to try elsewhere; `--poses` adds sit, sleep and wave) |
| `gen-race.mjs`, `build-race-atlas.mjs`, `race-data.mjs` | The other seven races: sheets, picture, and what the wardrobe offers (see the last section) |
| `checks/` | Audits and close-ups of the built dolls, and the town's sky in a headless browser (see the last section, and SKILL.md) |
| `build-ui.mjs` | The HUD's skin: `work/out/ui-kit-*.png` → `lib/town/ui-kit.json`, each piece a nine-slice (its corners as drawn, its edges rebuilt from one row); `--look <out.png>` to see them. `components/town/TownSkin.ts` is the CSS of it (SKILL.md, "the HUD is the town's own") |
| `pxlib.mjs` | Grid, cells, palette, shapes |
| `build-boxes.mjs` | Four transparent pairs generated with built-in `image_gen` (`prompts/box-tiers.json`), kept in `work/boxes/box-{10,20,30,40}.png`, become eight sprites in `public/town/boxes.json` + `boxes-<hash>.png`. Run `node build-boxes.mjs work/boxes [<tree>/public/town]`; each capacity has closed and open states, selected from the viewer's own box by `lib/town/box-art.ts`. |
| `pixelize.mjs`, `anim.mjs` | The spike's one-sheet tools |
| `work/` | Sheets, ledger, debug pictures. Git-ignored by its own `.gitignore`; back it up, the sheets cost money. |
| `prompts/` | Every prompt used |

## Running it

- **The key** is `OPENAI_API_KEY` in fcnext/.env.local. It is never printed.
- **Every call** is logged in `work/ledger.jsonl` with its cost, worked out from the returned usage: $8 per 1M image-input tokens, $30 per 1M image-output tokens, $5 per 1M text tokens. About $0.018 a call.
- **Budget:** `gen.mjs` stops within $0.50 of `BUDGET` ($25 since the owner topped it up, 2026-10-02; `work/ledger.jsonl` has what is spent).
- **Rate limit:** a new account may send 5 reference pictures a minute. `gen.mjs` waits as the 429 says and tries again, and `gen-hairs.sh` runs one call at a time.

## Codex reads a prompt before it is drawn (2026-10-09)

The owner: "ช่วยทำให้ codex review prompt ก่อนนำไปสร้างเป็นภาพด้วย อยากได้งาน premium แต่คุ้มค่ากับ credit ที่เสียไปที่สุด". Until that day $6.01 of the $23.36 spent (320 of 1,252 calls) had gone on sheets that were then drawn again, and two thirds of what a call costs is the reference picture sent in with it.

- **The read:** from this folder, `node ~/.claude/skills/codex-pair/scripts/codex-ask.mjs art --for "<where the picture is shown, how large, beside what>" <name> <model> <quality> <size> <prompt.txt> [ref.png ...]`: the words `gen.mjs` takes (`--bg opaque` where `BG=opaque` will be set). Codex is shown the reference pictures, reads this file, the earlier prompts of the kind and the builder that will cut the sheet, and answers `send`, `fix` (with the whole prompt as it would send it) or `stop`. About a minute. The codex-pair skill has the rest.
- **The gate:** what Codex passed is written in `work/reviews.jsonl`, and `gen.mjs` refuses a call that is not there (its prompt, its settings and its references' names together; the name is not part of it). The ledger's line says which read let it through (`review`).
- **A batch:** `CALLS=<file> node gen-race.mjs <race> …` (or any script that calls `gen.mjs`) lists every call in the file and draws nothing; `codex-ask.mjs art --calls <file>` reads them in one run.
- **Unread on purpose:** `NO_REVIEW="<why>"` before the command, and the ledger keeps the reason (`noReview`): a trial of settings, a batch whose template was read as one of its calls.
- **What the read is told decides much of what it says.** Told that a scene had been drawn before and not kept, it found two faults in the prompt; told the same scene was in the game and nothing was wrong with it, it passed the same words unchanged. Say in `--for` only what is so.

**What a setting buys** (measured that day on the cooking game's scene, 1536×1024 with one reference; `work/ab/compare-draws.png`, `compare-kitchen.png`, `compare-pots.png`):

| Quality | Picture tokens out | A call | After the builder's cut |
|---|---|---|---|
| low | 158 | $0.0195 | five draws of the one call: 270 to 288 cells across, 57–63% of their edges on the grid; four with upright planks, one with lying ones. The draw of three days before, which is in the game: 218 across, 42% |
| medium | 343 | $0.0250 | one draw: 282 across, 51%; floor tiles and lying planks, which a low draw showed as well |
| high | 1,372 | $0.0559 | one draw: a coarser grid (205 across) and softer cells, 34% |

- **One draw differs from the next as much as low does from medium**, so nothing here says that medium buys what a member would see after the cut, and high bought nothing. The older figures for a picture at medium and high ($0.041, $0.165, from the price list) were not what the account paid.
- **A large scene is drawn three times at low, and one is chosen** (the owner, 2026-10-09, to that offer: "ฉากใหญ่ ได้ครับ"): three cost what one at high does. `N=3` before a `gen.mjs` command draws three in one call (`<name>-1.png` …); each is charged as a call of its own, the reference with it, so it saves time and no credit. Lay them side by side with `checks/cut-look.mjs`, copy the chosen one to `<name>.png` (the builders read that), keep the other two, and say in the report which was chosen and why, so that he can choose otherwise. What counts as a large scene is the author's to judge: a mini-game's backdrop and whatever else fills a board or the screen (`"scene"` in `build-scenery.mjs`). Icons and small sheets are drawn once.
- Six pots at medium came out more painted and less crisp than the low sheet that is in the game. A reference cut to hard pixels first (one colour a cell, nothing half see-through) made nothing crisper, on the scene or on the pots.
- **Codex's two sentences did not show.** Of that scene's prompt it said the light's direction and the pixel size were left to the model. The call with its words added and the call as written, drawn again, came out alike. What the read is for is a new prompt's faults that this file already names (a sheet of four icons, a front described on a back view), not a prompt that already works.

`node checks/cut-look.mjs <out.png> 4.5-7.5 "<label>=<sheet.png>" …` lays sheets side by side as the game will show them (each cut the builders' way), with each one's pixel size, how many cells it has and how clean it was before the cut: for choosing between two drawings of one thing.

## The sheets (`work/out/<g>-<hair>-<type>.png`)

Every sheet is an in-place edit of another, so the figures line up. Pass the
original full-size sheet as the only input, with "edit the attached sheet, keep
everything where it is, change only …". A small upscaled strip makes the model
relayout with bigger pixels.

- **`type`:**
  - `front`: walk, 4 frames, 3/4 to the viewer's right;
  - `back`: walk, 4 frames, 3/4 away to the right;
  - `poses`: sit front, sit back, sleep, wave.
- **Where each sheet comes from:**
  - `f-twin-*`: the user's own character (the originals: walk-sun-low, walk-back-low, poses-low);
  - `f-bald-*`: those, with all the hair removed (`prompts/base-bald-*`);
  - `m-bald-*`: the girl turned into a boy (`prompts/base-male-*`). This uses the boyish-face fix: a grin, thick brows, no lashes, a straight tunic;
  - `f-neutral-front`: the girl's calm face (a short flat mouth, no smile) on `f-bald-front` (`prompts/face-neutral-f.txt`);
  - `m-face-front`: the boy's face (short thick brows, no lashes, a flat mouth) on that **same skull** (`prompts/face-neutral-m.txt`);
  - `f-<hair>-*`: the hairstyle added to `f-bald-*` (`prompts/hair.txt`). This is the only hair walking uses;
  - `m-<hair>-*`: the same on the boy. Only the poses use these.
- **Key colours:** hair is one bright green shaded with greens, so it can be recoloured; eyes stay violet. Ribbons are brown and stay brown.

## What the builder does

- **Cells:**
  - Each type's grid comes from `f-bald-<type>`. Each sheet's phase is detected, and the cell takes its mode colour.
  - One 96-colour palette is shared by all sheets.
  - `m-bald` is aligned to `f-bald`, and each hairstyle to its own bald sheet, on the body band only.
- **Frames:** figure spans come from `f-bald` (4 per sheet). Whole shapes go to the span holding their centre.
- **Walking is layered:**
  - The body of every step comes from the bald sheet, below the chin cut. The cut is the narrowest row above the first tunic-blue row near the head.
  - **One skull for everybody** (the user, 2026-10-02: the boy's head was a different size from the girl's): `f-bald`'s standing step, above the cut.
  - A head is built per gender × hairstyle × way, from three parts:
    1. that skull with the gender's face (`f-neutral` / `m-face`; the back of the head is the same for both);
    2. the hairstyle's **hair overlay** from `f-<hair>`: green patches of 10+ cells, the dark cells touching them (never next to an eye), the ribbons (twin, pony) and cells the hair surrounds.
  - So every look has the same head size and the same face, and expressions later are just more face sheets.
  - Each step stores where the skull goes on that gender's body, found by matching the skull in that step. So the head moves with the body, and hair and face never shimmer.
  - Grids differ by a cell in width between sheets: copy between them through x and y, never by index.
- **Faces** (front heads with both eyes found):
  - eye cells for a blink: the violet box grown a cell to the sides and up, never hair or its outline;
  - the mouth: halfway from the eyes to the chin, under the middle between them. Most smiles are too faint to find at about 64 px;
  - the skin colour.
  - Every head finds both eyes now that the face is drawn once per gender.
- **Debug pictures:** `work/debug/walk.png` (every gender × hair, all steps) and `faces.png` (from `work/face-preview.mjs`: normal, blink, talk).

## Adding a hairstyle

1. Add a line to `desc()` in `gen-hairs.sh`, then run `./gen-hairs.sh f <id>`. That's 3 calls, about $0.05; both genders wear the girl's sheet. Add `m <id>` only when the boy's poses are needed.
2. Append `<id>` to the end of `HAIRS` in both `build-pixel-atlas.mjs` and `lib/town/look.ts`, after `bald`. Looks are written by index, so the ones people already chose must keep theirs.
3. Run `node build-pixel-atlas.mjs`, look at `work/debug/walk.png`, then run `node ../town-pixel.mjs http://localhost:3100 work/shots`.

## Skin, eye shapes, scenery (2026-10-02)

- **Eye shapes:** `<g>-eyes_<shape>-front` are in-place edits of each gender's face that change only the eyes (`gen-faces.sh`). There are 6 shapes, `round` being the face itself.
- **Skin:**
  - `<g>-skinkey-<view>` is each body with its bare skin painted cyan. A body cell is skin when it is warm and the key is cyan there, so the tan boots, belt and pouch stay put.
  - Faces' skin is their warm cells.
  - All skin is snapped to one 6-colour ramp (`meta.skin`), and nothing else may wear those exact colours. The browser moves the ramp to a picked swatch.
- **Hair alignment:** sheets are lined up by what the hair sits on: the eyes for fronts, the ear tips for backs, both measured on raw colours. Adding hair, the model had moved the head up 2–7 rows, so lining up by the body left hair floating too high ("ทรงผมบางทรง วางไว้สูงเกิน").
- **Three palettes** (bodies, faces, hair): with 54 hair sheets in one palette, the violet eyes were lost.
- **Scenery** (`build-scenery.mjs` → `public/town/scenery-<hash>.png` + `scenery.json`):
  - Props are `scene-props-a` (tree, pine, bush, rock), `scene-props-b` (lamp, bench, flowers, sign) and `scene-fountain`. They were drawn with a character sheet as the pixel-size reference, and their grid is searched only in 4.5–7.5 (a double period halved every prop).
  - The ground is the `tex-<kind>` top-down textures, laid onto the iso ground by `lib/town/scenery.ts` at 32 texture px per tile side.

## Benches, sitting, the shop (2026-10-02)

- **`scene-bench-back`** came back as a whole new sheet: lamp2, barrel, bench_back, planter, sign2. The bench and bench_back are drawn facing SE and NE; the browser mirrors them for SW and NW.
- **`scene-shop-1`** ("whole": every shape one piece) is the shop's first stage.
- **`scene-popoto-workers`** has 6 frames (hammering ×3, carrying a plank ×3), drawn with the site's popoto picture as the reference and standing under their hard hat's middle ("hat"), so they don't wobble.
- **Sitting** uses the starter poses' first two frames (sit front, sit back), resampled by head width (the pose sheets came out ~8% larger) and skinned by `<g>-skinkey-poses`. They are `meta.sit[g][view]`, and their bottom is the seat (`SEAT_LIFT` 12 above a bench's ground point).

## The fountain, animated (2026-10-02)

- `scene-fountain-anim` is four frames drawn in one 3840×1280 image (frames drawn together agree with each other; separate edits would not): the jet high, lower, lowest, rising.
- Their grid is 6.00, so each frame is about 152 px wide, a little larger than the old 132 px fountain.
- "anim" mode gives every later frame the first frame's stone wherever both have stone, so only the water moves.
- The browser plays them 1-2-3-4-3-2 at 150 ms (`FOUNTAIN_LOOP` in scenery.ts). The old single fountain with cycled blues is the fallback.

## Expressions (next)

- Each expression is an in-place edit of `f-neutral-front` (and `m-face-front`) that changes only the face.
- Build the extra heads from the same skull and hair overlays.
- Pick between them at draw time, like the blink and talk faces.

## Known gaps

- **Poses** (sit, sleep, wave) are built (`--poses`) but not in the town yet. Showing them needs a pose in `Doing`.
- **Outfits:** the body layer is the bald sheet, so a new outfit is an in-place edit of the three bald sheets per gender.
  - The chin cut is a single row. A pose with an arm above the head would need a mask.
  - The heads hold the collar row just under the chin, from the base outfit.
- **Skin colour** is not recoloured yet. Skin and cream classes overlap; separate them by key before offering it.

## Scenery, life and icons (2026-10-02)

- `build-scenery.mjs` packs every scenery sheet in `work/out` into `public/town/scenery-<hash>.png` + `scenery.json`: props, the shop, the board, the road works, popoto outings (`popoto-*`, anchored by "body": under the middle of the popoto's brown), critters (`critter-*`), the river's things (`river-things`), the falling leaves (`scene-leaves`), the vote's building pictures (`scene-icons`), and the ground textures. Prompts are in `prompts/scenery/`; the house popoto prompt starts "The first attached picture is the mascot…" with `work/ref-popoto.png` and the workers' sheet as references.
- `build-icons.mjs` cuts the UI icon sheets (`prompts/icons/`, each a row of icons on a 16-pixel grid) into `public/town/icons-<hash>.png` and `lib/town/icon-atlas.json` (imported by `components/town/TownIcon.tsx`). Pieces are assigned to evenly spaced columns, since some icons come in parts.
- A sheet whose transparent pixels carry colour looks like it has a glowing backdrop in a viewer; check its alpha before regenerating.

## The fishing deck, the cooking yard, the farm, and the two shopkeepers (2026-10-03)

- **`scene-pier-1`** ("whole") is the fishing deck's first stage. It took three: 212×121 (kept in `work/out/pier-small/`), 309×180 on a 2304×1536 canvas (`work/out/pier-mid/`), and, when the owner asked for twice that, **619×364 on a 3456×2304 canvas** (the API takes both sizes). Each was drawn with a character sheet for the scale and the one before for the look, and "about one and a half times as large in every direction … use the same pixel size as the second picture"; on the largest canvas the model drew finer pixels instead (5.33 to the pixel, against 7.14), which is what doubled it. `Town.tsx` stands it by its platform's left corner post, measured in the picture's own pixels; a later stage should be an in-place edit of it, stood where it stands (the way `scene-shop-2` is).
- **The picture is 1024 across now** (`W` in `build-scenery.mjs`): at 512 the deck was wider than the picture and was written over its neighbours. The build refuses a piece wider than the picture.
- **`scene-kitchen-1`** ("whole") is the cooking yard's building site. The first was an isometric plot (414×243, a 2304×1536 canvas, kept in `work/out/kitchen-iso/` with its prompt); the owner asked for twice the size, lying across the screen. The second was drawn on a **3840×2160 canvas** (the API takes it) with the first for its materials and `scene-npc-stands` for facing the viewer, and "not turned and not isometric … its front edge and its back edge two straight horizontal lines". The model drew it soft, with no pixel size of its own (4 scores best, 6 next), so the sheet's fifth entry fixes it at **5** (`[5, 5]`): that gives 752×265, its stoves the size they were in the first and the yard twice as long and as deep. It is a little narrower at the back (drawn in perspective); `KITCHEN` in world.ts measures its kerb's corners from the picture (`work/kitchen-scale.mjs` cuts a sheet at several sizes beside the old piece, to choose).
- **`scene-farm-a`** (a 3840×1280 canvas, six in a row): the gateway, a length of fence (it runs from the lower left up to the upper right, along a tile edge; mirror it for the other way), the well, the tool shed, a scarecrow, a bale of hay. They came out large beside a Lalafell and are drawn at 0.7–0.9 (`PROP_K` in Town.tsx), the gateway and the fence at 1. **`tex-field`** is the farm's plots' ground (`BG=opaque`, no reference, like the other textures).
- **`talk-uncle`, `talk-banker`** (mode "talk"): each shopkeeper's large portrait for the talk box, the mouth closed and open, side by side in one picture. The model draws them at about twice the scenery's pixel size, so the sheet's fifth entry gives the range to look for it in (`[7.5, 13]`). The open one is rebuilt as the closed one with only the cells about the mouth changed (laid on it at the move that agrees best), so nothing else moves when it speaks.
- **`popoto-rush`** ("hat") has six frames: three running with a plank, two hammering, one wiping its brow. They came out a little smaller than the shop's workers and are drawn at 1.2.
- **`popoto-uncle`, `popoto-banker`, `scene-npc-stands`** (the stall and the bank counter) stand in front of the shop (`KEEPERS` in world.ts). Both popoto came out about one and a half times the workers' size, and are drawn at 0.78 and 0.72. The stands are drawn flat on, facing the viewer, like the Popoto Board.
- `work/piece-view.mjs <dir> <scale> <out.png> <name …>` cuts pieces out of a built atlas, enlarged, with a ruler and the ground point marked; `work/pier-check.mjs` photographs the deck in the dev town.
- **`icons-items-a`, `icons-items-b`** (`build-icons.mjs`): what the uncle sells and a bag holds, six to a sheet, drawn in their own colours with `scene-icons` for the style: a rod, a hoe, a watering can, a clay pot, a worm, dough bait; four seed packets (morning glory, cabbage, chilli, pumpkin), the Popoto coin (gold, stamped with a potato) and a bag. An icon's name is its item's id in `lib/town/trade.ts`, so `TownIcon name={item}` draws it.
- **`icons-items-c` … `icons-items-n`** (2026-10-03, `work/make-item-prompts.mjs` writes their prompts): everything else in `lib/town/items.ts`, six to a sheet: cookware and staples, eight more seed packets, twelve vegetables, twelve fish, what else a line brings up, goods, sixteen dishes, and the signs for stamina, a float, a hook, a meal, the recipe book and five buffs. **The model drew some sheets with pixels half the size of the others'** (8 to the pixel on the canvas, against 12–13), and measured freely those come out at double (16): their entry gives the range to look in (`{ range: [7.5, 8.5] }`). Look at every new sheet's size in the build's lines: an icon of 14×15 beside ones of 30×30 is this.
- **`icons-items-o` … `icons-items-an`, `icons-farm-a` … `icons-farm-l`, `icons-pots-a` … `icons-pots-g`** (the night of 2026-10-03): the two later tiers' things; the plots (weeds, soil, a sprout, a seedling, each vegetable half grown and grown, a dead plant, a bug, a drop, a shine); **twelve more weeds** (`icons-farm-k`, `-l`: the owner, "วัชพืชตอนนี้มีแค่แบบเดียว … ช่วย gen มาหลายๆแบบ"); a bucket empty and full, a tub, a well, two hands shaking, a tin pail, a brush, soap, an apron, a note; and **the pot each dish comes as** (`work/make-pot-prompts.mjs`: "the same big clay pot … only the food differs", named `pot` and the dish's id, `potTomYum`; the last is `potEmpty`).
- **The night of 2026-10-03, later** (ten sheets and two, $0.25): `icons-farm-m` (what a plot shows when it has only just been sown: seeds, big seeds, a bulb, a root, a cutting, a nut); `icons-items-ao` (the odd dish in its bowl and in its pot, `mystery` for the thing a found recipe does not name, `rosette` for who made a dish first, `seek`, `sprout`); `icons-items-ap` … `-au` and `icons-pots-h` … `-k` (the dishes of five other countries, what they take and are cooked in, and their pots: `work/make-world-prompts.mjs` and `work/make-pot-prompts.mjs` write the prompts; new pots go after `empty` in the list, so the sheets drawn before stay as they are).
- **`icons-g`** (2026-10-04, one sheet, $0.02): the settings at the top right of the town: a cog (`settings`), a gauge for how often the map is drawn, and the two ends of that choice, a snowflake and a bolt. Its true pixels are about 20 of the sheet's (`range`): measured freely it comes out at half that, and the icons at twice their size.
- **`icons-game-a`** (2026-10-04, one sheet, $0.02): the stirring game's pot seen from directly above, four of it: simmering (`potTop`), boiling over (`potTopOver`), scorched (`potTopBurnt`), empty (`potTopEmpty`). Asked for on a 32-pixel grid, so finer than the icons (30 by 26 of its own pixels; `range` about 10). It is drawn six screen pixels to one in `TownStirring`.
  - **Two that were drawn touching** come out of the build as one wide piece and one scrap (`potSpaghetti 94x54`, `potRisotto 13x10`). `{ split: true }` on the sheet gives each cell to the column it stands in instead of each piece to the column its middle is in.
- **`scene-kitchen-house`** (`prompts/scenery/kitchen-house.txt`, an edit of `scene-kitchen-2`): the cooking yard as a house, for whoever is outside it. It shares only its kerb, its posts and its sign with the yard, so `build-scenery.mjs` stands it where the most of those agree (`{ least: 0.1 }`: 30% of the yard's lowest third did). `work/` has no tool for it; to see how the two lie on each other, cut both from the atlas and lay one over the other at their ground points (the house's walls are about ten pixels inside the yard's front corners, which is why the yard is not drawn under it).
- **`icons-items-av` … `-ba`, `icons-pots-l`, `-m`** (2026-10-05, nine sheets, $0.17; `work/make-fish-prompts.mjs` writes their prompts): the twenty fish the owner asked for ("ไม่จำเป้นต้องเป็นปลาไทย เป้นปลาประเทศอื่น หรือ แฟนตาซี หน่อยก็ได้"), a scale hook and a glowing float, the eight dishes eight of them are cooked into, and those dishes' pots. Four sheets of six, then four of four: **a sheet asked for as four icons came out with pixels more than twice the size** (`icons-items-ay`, 12.8 against 5.4), so it was drawn again as six (a full moon and a rainbow beside its four, `moonFull` and `rainbow`: in the atlas, not used yet). The dishes' and the pots' sheets of four came out at 8, like the first fish sheets.
- **`icons-well-a`, `icons-well-b`** (2026-10-05, two sheets, $0.04): the well's book (lib/town/well). The two yokes the well gives its carriers, each empty and full (`waterYoke`, `waterYokeFull`, `waterYokeGreat`, `waterYokeGreatFull`: a bucket's picture when it holds water is its name and `Full`), the book and a parcel for something waiting (`wellBook`, `wellGift`); a carrier's three ranks (`rankWaterA` to `C`: wood, silver, gold), and three for what comes after (`tipJar`, `thanksCard`, `waterCart`). **The first sheet came out with pixels half the size** (7.7 against 15 measured freely): its `range` says where to look.
- **`icons-well-c`** (2026-10-05, one sheet, $0.02): the carriers' later rounds. The cart with water in it (`waterCartFull`, beside `waterCart` of the sheet before), a drop for each water that has a nature (`waterDawn`, `waterRain`, `waterMoon`: the well's book, lib/town/waters), the cooking yard's jar full (`yardJar`: the book's line of the pots my water went into), and a bucket between two hands (`lineHands`: the chip that hands water on, `TownLine`).
  - **Every sheet's pixel size has to be found.** Left to itself the build takes two or three of the picture's own pixels for one (a fish of 13×9 beside ones of 40×30), so each sheet's entry gives the range to look in (`{ range: [5.25, 5.45] }`). `node work/icon-pitch2.mjs <sheet …>` prints the best grid between 6 and 17 and how well its half and its third fit beside it; `node work/icon-try.mjs <sheet> <out.png> <a-b> <a-b>` cuts the sheet at each range, one row under the other, to choose by eye. The finer one that still shows crisp squares is the picture's own. The pots' seven sheets came out at 3.7 to 5.5, so a pot's picture is 45 to 66 pixels wide: the map draws every pot at one width whatever its own (`TownCook`'s `blit`).
  - `work/kitchen-tiles.mjs <out.png>` marks the map's tile middles on the finished yard's picture (`scene-kitchen-2`, an edit of the first, stood where it stands), to see which are floor and which under a stove or a table.
- **`work/cdp.mjs`** (the check scripts' browser): `page.tab(label)` opens another tab of the same Chrome, with the same localStorage and its own sessionStorage: a second tester who shares what the trial keeps for the whole browser (`town-farm.mjs`, `town-cook.mjs`, `town-deal.mjs`).
- **`scene-pier-2`** ("whole", like `scene-pier-1`): the deck finished, an edit of the first sheet on the same canvas ("redraw the same deck finished, in exactly the same place … every floor board is laid … a railing only along the two far edges"); the build stands it where the first stands. **`scene-kitchen-1`** was edited the same way for its way in from the north (`prompts/scenery/kitchen-1-north.txt`; the model took a stove out to make room, so there are three); the wide one before it is kept in `work/out/kitchen-wide-1/`.
- **The hairline fix** (`build-pixel-atlas.mjs`, "fillCrown"): seen from the front, several styles part with bare skin almost to the crown, which under dark hair read as a wig set too far back. Skin above 68% of the way from the head's top to the eyes, with hair on both sides of it, is filled with the style's main tone, with an outline-coloured edge. `work/doll-look.mjs` previews styles in black hair, before and after (`DIR2=work/pub2` for a build made with `--out work/pub2`).

## The other races, and what keeps them clean (2026-10-02, 2026-10-03)

Hyur, Elezen, Miqo'te, Roegadyn, Au Ra, Hrothgar and Viera each have their own sheets (`work/out/<race>/`), their own list of hairstyles and skins (`races/<race>.json`) and their own picture.

1. `node gen-race.mjs <race> [f|m] [--only base,back,poses,starter,skinkey,eyes,hair] [--like <race>] [--dry]` makes the sheets.
2. `node build-race-atlas.mjs <race> [--out <dir>] [--allow-holes]` builds `public/town/pixel-<race>-<hash>.png` and `pixel-<race>.json`. Try a change with `--out work/race-test` first, and look at it with the checks below (`DIR=work/race-test`).
3. `node race-data.mjs [--open race,race]` writes `lib/town/races.json`, which is what the wardrobe offers.

**A race's file** (`races/<race>.json`) holds the research (heights, features, the attire in words, hairstyles, skins) and two fixes for what the model draws wrong:
- `attire.<g>.back`: the outfit as seen from behind, for the walking-away sheet. An outfit is described from the front, and where the front is its whole point the model drew it on figures walking away (the Viera woman: her bustier under the back of her head on three steps of four, her back on one). With it, the prompt says of all four figures that only the back shows. Her sitting-from-behind pose was then given the same keyhole by an in-place edit of the poses sheet (`prompts/race/viera-f-poses-back.txt`).
- `steps.<g>.<view>`: which step each of the four is, when one is drawn wrong. `[0, 1, 2, 1]` walks step 1 again in place of step 3. The Elezen woman's last front step came without her sleeve puff, so the puff blinked off once a stride; 1 and 3 are the two passing steps, as alike as two steps get.

Look at every step of a new sheet side by side before building on it (`checks/skin-audit.mjs <race>` with `G=f` or `G=m` shows all ten).

**What the builder refuses** (the owner: "ห้ามให้มีจุดผิดพลาดเด็ดขาด"). It stops and says where; `--allow-holes` builds anyway, to look:
- **A hole:** every step under every eye shape must cover its sheet's own figure from the neck down, with no see-through cell inside.
- **A speck:** a step's body and each head it may wear must be one figure. A few loose cells (12 at most, the end of a tassel hanging in the air) are taken off; anything bigger apart stops the build.
- **A sitting neck** outside 0.3–0.8 of the standing one.

**Skin on the bodies.** The skin-key sheet is a redrawing: a cell out along edges, and whole patches wrong. Read cell by cell it left skin in the art's own peach on a doll of any other colour (the owner, 2026-10-03, a grey Roegadyn: "มี pixel มีปัญหา"). So, in this order (`SKIN_TRACE=<job>` prints which rule took each cell):
1. Under the key's cyan: skin, unless the colour is plainly the outfit's. Each colour's share of cells under the key, over all of a gender's frames, says whose it is.
2. Where the key repeats the cell's own colour, the model left it as the outfit's (`kept`): a gold buckle is the colour of a lion's fur.
3. A thing the key painted by mistake is the outfit's whole: an Elezen woman's white sleeve puff was painted cyan, and took the skin's colour (dark, on a dark Elezen). The vote clears most of it; its beige shading is "always under the key" and stays. So, on walking steps, cell by cell: a pale cell that is like none of the skin's main colours, is not on the base sheet (what both sheets have is the body's own), and lies among plainly-outfit cells with little sure skin beside it, is the outfit's; then the next one in. Without the base sheet to ask, the rule went down an Au Ra's cream tail, cell after cell, so sitting poses are left alone. Tried and dropped: "an outlined shape that is nearly all outfit is outfit whole" (a neck and a mantle meet with no outline, and the neck went with the mantle), and "under the key and on the base sheet is skin" (a Roegadyn's scarf lies over the base tunic's cream collar).
4. Elsewhere the colour decides: patches of the skin's main colours; edge cells close to the skin beside them; a shadow on the skin (colours that are the skin's more often than not, with skin along most of their edge); small clumps that skin surrounds; a forgotten bit of bare skin beside skin. A colour seen often and almost never under the key is never taken by the patch rule or by the later, deeper edge rounds: a Hyur man's tan mantle is within a shade of the shadow on his arms.
5. Race rules: an Au Ra's horns are skin on the bodies too. A Hrothgar's tail tuft never is (the key painted it on some frames only).

**Sitting.** A pose sheet draws its own head, a little bigger or smaller than the standing one and turned its own way. It is cut out (`fitHead`, `ownHead`, `tidyHead`) and the shared head is laid in its place, so every look has the same head sitting as standing. Of the own head these stay in the body:
- the nooks between the shared head and the body (`neckFill`): where a 7-cell square cannot come from outside, and only clumps that reach the body. A clump touching the head alone is a step in the head's own outline, and showed as a line of skin outside it;
- cells that would otherwise be holes (`closeHoles`).
What stays is skin where the key says so, whatever the vote says of its colour.

**Heads.** A head piece keeps nothing that is apart from the head below the chin line (a strip of the base collar with the neck in it lay over a Roegadyn's scarf on every step).

**A face's skin** (`faceSkin`). Above the chin line every warm cell is skin. Below it the piece may carry a little of the base sheet's cream collar, so a warm cell needs a reason:
1. the standing body has skin there, at that cell or the next;
2. or it is one of the face's main colours (each a thirtieth or more of the skin above the line, within 30). Not "the commonest, to nine tenths": that took in the odd pale highlight, and with it a Roegadyn woman's cream collar on three of her six eye shapes. The face palette is shared, so cream and a pale highlight can be the very same colour;
3. or it lies beside skin that is sure by 1's position or 2's colour, and is all but its colour (two cells deep). Never from skin that is skin only by lying next to the body's: at a collar that is a cell of cream;
4. or it is at the eyes, warm, of a skin's depth of colour and lightness: an eyelid, the shade under a brow, the sliver of cheek past the far eye. A sleepy eye's lid stayed tan on a face of any other colour. Never the white of an eye (very light, or all but grey);
5. or it is a small patch that skin and outline close in on every side (the last of a Hrothgar man's cream muzzle, under his nose). A patch that reaches the piece's edge or lies against anything light is collar;
6. or, on another eye shape, the round face has sure skin there in that colour.

**Hair.** A hair piece may carry skin: an ear through a mane, a horn through the hair. `hairSkin` marks what is of the skin's colours and joined to the bald head's skin; ribbons and flowers stay as drawn.

**In the browser** (`lib/town/pixeldoll.ts`, `paintKeys`): each pixel is decided once. An exact ramp colour is skin; otherwise violet is an eye; otherwise green is hair (or fur, on Miqo'te and Viera). Painting the eyes first and the fur after turned green and olive eyes into the hair colour on those two races.

**The checks** (`checks/`; all read `public/town`, or `DIR=<folder>` for a trial build):

| Script | What it shows |
|---|---|
| `eye-audit.mjs [race …]` | every face's recolourable eye cells are at its two eyes, and nowhere else |
| `face-audit.mjs [race …]` | every eye shape's skin agrees with its round face (a collar taken for skin on some eye shapes only shows here) |
| `face-skins.mjs <race> [skinHex] [scale]` | every face piece alone in a far skin (black by default), with light warm cells that are not skin marked (`PLAIN=1` unmarked) |
| `speck-audit.mjs [race …]` | nothing floats beside any doll, under any head |
| `skin-audit.mjs <race> [scale]` | every step with the skin painted magenta, and a count of warm cells beside skin that are not skin (`MARK=1` marks them) |
| `sit-necks.mjs [skinHex] [scale] [race …]` | every race sitting, bald, in a far skin, so skin left in its own colour shows (`NECK=1` closer, `FULL=1` whole, `WALK=1` standing) |
| `piece-split.mjs <race> <g> <view> [sit\|0–3] [skinHex] [scale]` | one step's body and head apart, and together |
| `hair-skin-check.mjs <race> <hair:view,…> [scale]` | hairstyles in a far skin, with skin-like cells that are not skin marked |
| `look-check.mjs [base] [out] <look,…>` | looks in the dev town itself: standing, sitting on the ground and on a bench, photographed; green and olive eyes counted on the screen against the same look with other eyes |
| `sky-check.mjs`, `sky-film.mjs <weather>` | the town's weather in a headless browser (SKILL.md) |
| `cut-look.mjs <out.png> <lo-hi> <label=sheet.png> …` | sheets from `work/out` side by side, each cut the builders' way, with its pixel size, its cells and how clean it was drawn (this one reads sheets, not `public/town`) |

## The mountain, the cave, the bridge and the blacksmith (2026-10-08, a preview in `next dev`)

Twenty-four calls, $0.45 of the $5 the step was given (the budget is 35 since that day). Prompts in `prompts/scenery`; three sets: the town's own, `--set mountain`, `--set cave` (`public/town/mountain.json`, `cave.json`: fetched only by whoever goes there, components/town/mountain-art's `loadMore`).

- **`scene-bridge-2`** ("whole", a 3456×2304 canvas with the deck's sheet for its wood): the bridge whole, lying straight across the canvas ("not turned and not isometric … its far edge and its near edge two long straight horizontal lines"), built "in six equal spans" on "seven low piers of grey stone". **`scene-bridge-1`** is an edit of it, the bare frame on the same piers, stood where the first stands: the map draws so many spans of the whole one and the next of the frame, so one pair of pictures is every state. Where its floor and its ends are in the picture is in mountain-art.ts (`BRIDGE_ART`, measured with the scratch `measure.cjs` way: rows nearly full of pixels are the floor and the rails).
- **`popoto-smith`** ("body", with the uncle's sheet for the size), **`talk-smith`** ("talk"), **`scene-forge`** (the forge, the notice board, a sign post).
- **Something tall on the sheet keeps the rest at the dolls' scale.** The forge with its board alone, four rocks alone, and the mouth with the lookout alone each came out with pixels up to twice the size (grids of 11, 14 and 7), though told the scale. Drawn again with a tall thing beside them (a sign post three characters high, a standing stone, a flag pole) they came out at 5.2 to 6.6 and at the right sizes. The first of each is kept as `<sheet>.first.png`.
- **`scene-mountain-a`, `-b`, `-c`**: a pine, an ironwood and a moonwood, each "the same tree at four ages … so that they are plainly one kind of tree" (a stump, a sprout, a young tree, grown: `mt<kind>_<age>`). The ironwood's sheet came out at 7.4 and is drawn at 1.2.
- **`scene-mountain-d`** ("whole"): the ancient cedar; **`scene-mountain-d-stump`** is an edit of it, felled. The model drew the stump larger and lower than the tree's foot, so it is not laid on the tree (`moveOnto` put it 37 rows off): it stands on its own lowest row.
- **`scene-mountain-e`** (the mine's mouth, the lookout's deck, a signpost, a flag pole), **`scene-rocks`** (a standing stone, three rocks, one with crystals), **`scene-peaks`** (two far peaks, drawn at 2.4 to 3.2 times their size: they are a backdrop), **`scene-cave-a`** (the ladder with its lamp, the way down, a stalagmite, a mine cart), **`scene-cave-b`** (a lift, a torch, rubble).
- **Textures** (`BG=opaque`, no reference): `tex-rock`, `tex-snow`, `tex-cavefloor`, `tex-cavewall`, and **`tex-cliff`**, which is a rock face "seen from straight in front": lib/town/scenery lays it straight up the screen, not along the ground. The first cave floor came out coarse (a grid of 12.8) and was drawn once more (`tex-cavefloor.coarse.png` is the first).

**The builder's own switches:** `SKIN_TRACE=<job>` (and `SKIN_TRACE_ROWS`), `SKIN_WHY=<job>` (a map, and what is warm and not skin by colour; `SKIN_WHY_TEXT=1` adds letters), `SKIN_DEBUG=1` (the colour vote, and what each face rule took), `THING_DEBUG=1` (or a job: a map of what the mistaken-thing rule dropped), `FACE_DEBUG=1` (light cells left in a face, and why a patch stayed open), `OWN_DEBUG=1` (a face's main colours), `SHADE_MAP=1`, `SIT_MAP=1`, `FILL_DEBUG=<g>-<view>`, `FILL_SWEEP=1`, `SIT_DEBUG=1`, `EYE_DEBUG=1`, `CAP_DEBUG=1`. A job is `body-<g>-<view>-<step>` or `sit-<g>-<view>`.

## Mining: the line's gifts and the vein's board (2026-10-08)

Two calls, $0.038 (`gpt-image-2.5-sunburst`, low, 1536x1024). Prompts in `prompts/icons/icons-mining-a.txt` and `prompts/scenery/mining-game-vein.txt`.

- **`icons-mining-a`** (`build-icons.mjs`, with `scene-icons` for the style): a miner's lamp, a guiding bat, a miner's sack (the mining line's three gifts: `charmMinerLamp`, `famBat`, `thingSack`), and what a vein's face shows: ore that glints, a cluster of crystals, a hard knot (`veinOre`, `veinCrystal`, `veinKnot`).
- **`scene-mining-game-vein`** (`BG=opaque`, with `scene-cave-a` for the style): a plain face of rock between timber props, a lantern at its upper left, rubble along its foot. `node build-mine-scene.mjs [out folder]` shrinks it to its true pixels (199 x 132, 22 KB) as `public/town/mine-vein-<hash>.png`; the board (components/town/TownVein) names the file, lays it under its six-by-six face and asks for it only when a vein is opened.

## What is held in the hand: the long tools upright, and the gems' elements (2026-10-09)

Ten calls, $0.185 (`gpt-image-2.5-sunburst`, low, 1536x1024, each once), and three more for the finer tools below. Prompts in `prompts/held/`. `node build-held.mjs --out <tree>` cuts them into one sheet of their own, `public/town/held-<hash>.png` (256 wide, 19 KB) and `lib/town/held-art.json`, which `components/town/held.ts` reads: the icon atlas is not touched.

- **`held-tools-a`**: eight tools standing upright, their heads at the top turned to the right (a pick, an axe, a stone, an iron and a steel hoe, an insect net, a sickle, shears), drawn from a picture of their eight bag icons laid in a row (each blown up to the same size: the bag icons lie diagonally, and a tool in a fist stands). Asked for on a grid of 14 by 40, they came out 12 to 20 wide and 52 tall (28 for the two short ones), 8.5 of the canvas to a pixel. The builder finds where each handle stands (the middle of its lowest rows) and where its head is (the middle of its top part, by a share a tool: `TOOLS`), which is how the map sets the fist on the handle and the gems' light on the head.
- **`held-fx-<element>`** (fire, water, ice, earth, lightning, wind, light, dark), with `icons-fx-b` for the style: six pictures in a row, three tiny pieces and then the element's flourish twice and its grandest. **`held-fx-mix`**: a puff, a wisp of mist, a blue spark; steam, a bank of mist, a ring half gold and half violet. The sheets' true pixels differ (11 to 17 of the canvas), so a flourish is 13 to 34 pixels across by its sheet: the map lays every piece at a whole number of the screen's pixels to one of its own and does not even them out.
- **A row is cut at its widest empty gaps** (`row`: so many pictures, one gap fewer), not into even columns as `build-icons.mjs` cuts: the pictures of a row are not of one width, and many are in parts (a ring of crystals, sparks over a flame). A picture drawn touching its neighbour would be cut wrong: look at the built sheet blown up before using it.
- **`held-tools-b1`, `held-tools-b2`** (the same day, three calls, $0.072; each prompt read by Codex first, `codex-ask.mjs art`): the eight tools again, four a sheet, drawn finer for the tall races, whose own pictures have small pixels: the first sheet's tools in a Roegadyn's hand had pixels twice the doll's. With `held-tools-a` as the picture of the designs. They cut to 110 and 112 tall (55 for the two short ones). **`b1` was drawn twice**: the first came out hardly finer than sheet `a` (about 62 tall where 100 was asked: kept as `work/out/held-tools-b1-coarse.png`), the second was given `b2` as a second reference and "exactly the pixel size of the second picture", and matched it. What Codex changed: in `b1` the third and fourth tools' words were made to say what the reference shows (a warm brown handle and a broad head for the stone hoe, a compact pointed head for the iron one: the prompt had them the other way round); in `b2` the straight-bar rule was kept to the hoe and the net (the sickle's grip and the shears' two grips are their own), the sickle's blade was said to curve to the left as the reference has it, and the two short tools were given a height (about 45 pixels). The map takes the finer picture where a pixel of the first would cover more than a screen pixel and a half (`longCell` in components/town/held.ts).
- The level's light (a halo, rays, a ring, a mote, a tool's rim) is not on any sheet: it is made once for each colour by `components/town/held.ts` when first wanted.

## The farm's twenty helper plants (2026-10-15)

Fourteen calls, $0.284 (`gpt-image-2.5-sunburst`, low, 1536x1024, each drawn once; the ledger's `icons-helper-*`). Prompts in `prompts/icons/icons-helper-*.txt`, all on the owner's ICON SHEET template with its closing sentence. The helpers are `lib/town/helper-items.ts`; each icon's name is its item's id, or the `growIconOf` name.

- **`icons-helper-grow-a` … `-g`** (with `icons-farm-d` for the reference: the tomato, chilli and basil growing): each plant young (`grow<Id>A`) and grown with its crop showing (`grow<Id>B`), three plants a sheet, all twenty (mint, chamomile and lavender too: their crops are the forest's herbs, `icons-items-bd`, `-be`, and were not drawn again); `-g` also has the picked passionfruit.
- **`icons-helper-bag-a` … `-f`** (with `icons-items-d`, the seed packets): each crop beside its seed packet; `-f` the five packets left (fig, passionfruit, mint, chamomile, lavender) and a sixth, plain, drawn only so the sheet has six (`_seedHelper`, not packed). **A packet's band is its helper's role** (soil orange-brown, water sky blue, pollen yellow, guard coral red: the Quality bars' colours in `components/town/TownQuality.tsx`), so the four families read in the bag; the picture on the front is the crop.
- **Codex read all thirteen first** (one `--calls` run): twelve `send`, and for `bag-b` the sesame's seeds were kept inside the pods (loose specks are lost by the cut, `build-icons.mjs`'s two-cell floor). `bag-b` and `grow-a` were drawn first as the trial, then the rest.
- **The look in the game** (the dev town, a bed of the twenty at both stages beside tomato, basil and the rest, the fig on its 2x2, the bag with every new crop and packet, at 1280x860 and 384x730; `codex-ask.mjs find --see` on one contact sheet): the fig read as an aubergine on a little palm (low leaves, big purple fruit hanging on stalks), its picked fig and packet as an aubergine, and the ripe garlic chives' daisy flowers as chamomile. **`icons-helper-fix-a`** drew them again (with both references: the plants, the packet): a fig tree with a pale trunk, hand-shaped lobed leaves and two figs against its branches; chives topped by little white pompoms; a whole fig beside one cut open, pink inside, and that on the packet. Codex read it and asked for two figs where five were asked (taken) and for "all icons the same pixel scale" where the template says "the same size" (kept, the template's: the six plant sheets with those words drew their young plants smaller), so it was drawn with `NO_REVIEW` giving that reason. The first drawings' names begin `_` in `build-icons.mjs` and are not packed.
- **Which grid is cut.** Measured freely every plant sheet comes out on a grid of 8 to 11 with its half fitting too. The bag's sheets are cut on their finer grid (5.5 to 6.9: packets 32 to 38 wide, as `seedLongBean`), the way the later seeds were. The plant sheets `a` to `e` and the fix are cut on the coarser (7.9 to 9.5), as `icons-farm-d` was: on the finer they came out 75 to 97 tall, and the map draws a plant at no less than 0.62 of a screen pixel to one of its own (`PLANT_SCALES` in TownFarm.tsx), so they stood half again to twice a tomato's height. `f` and `g` were drawn coarser and their finer grid (5.3, 5.6) gives 45 to 63. `icons-helper-fix-a` is listed twice, the plants at one range and the fig and its packet at the other.
- **Into the atlas without a full build:** since the sets laid under the atlas by `build-garden-icons.mjs` and its kind, a whole `build-icons.mjs` would leave them out. `ICONS_ONLY=<sheets> ICONS_APPEND=1 node build-icons.mjs` cuts those sheets alone and lays them under the atlas there is (`ICONS_PUB`, `ICONS_JSON`: the worktree's), refusing a name already in it.
- **The fig on its 2x2** is drawn by TownFarm as one sprite on each of its four plots, as the garden's crossings are: four small fig trees stand in a square. One tree over the four would need the map to draw it once, larger, at its root (as `drawGiantPlant` does), which is code, not a picture.

## The trade board and the hour before dawn (2026-10-15)

Four calls, $0.101 (`gpt-image-2.5-sunburst`, low, 1536x1024, each read by Codex first; prompts in `prompts/scenery/trade-board*.txt` and `prompts/icons/icons-sky-b.txt`, `-c.txt`).

- **`scene-trade-board-2`** (`build-scenery.mjs`, `tradeBoard`): the members' trade board in the plaza (lib/town/world's `TRADE_BOARD`), on the PROPS ON THE MAP template with `f-starter-front` for the scale and `scene-board` for its size and style, and a tall post beside it (`_tradePost`, not packed: a name beginning `_` is skipped) to hold the sheet to the characters' pixel size. A market board: a striped green and cream awning, a coin sign, pinned notes, goods tags, coins and a sack on a shelf, a crate of goods. Measured freely it is cut on a grid of 5.4, a third larger than the Popoto Board; it is cut on the board's own grid (`[7.1, 7.4]`: 121x109 beside the board's 139x121). **The first drawing** (`scene-trade-board`, a shingled roof) read in the game as the same kind of board as the Popoto Board (Codex, on the contact sheet): drawn once more with the awning.
- **`icons-sky-c`** (`build-icons.mjs`, `beforeDawn`): the clock's 03:00–05:00 band (lib/town/bands), drawn among the sky set's neighbours (evening, night, dawn, morning, noon: `_` names, not packed) with `icons-sky` for the reference, so that it takes their order, size and palette: dawn's rounded shape in night blue, a low crescent, a mist band, a line of pink first light. 15x14 on a grid of 12.9. **The first** (`icons-sky-b`, a crescent sinking into mist) read as night at the clock's 16–20 px; Codex's word for it was that "a band of soft mist" could come out as a haze, and it was asked for as solid hard-edged clusters.
- In the game: `work/helper-plants/contact-trade-board-clock.png` (1280x860, 384x730, 360x640, noon and 04:00).

## The farm's insect house (2026-10-15)

Two calls, $0.063 (`gpt-image-2.5-sunburst`, low, 1536x1024, each read by Codex first; `prompts/icons/icons-insect-house-*.txt`).

- **`icons-insect-house-a`** (with `icons-farm-d` for the plants and `icons-wood` for the bag's wood tools): the house standing on its plot (`plotInsectHouse`, drawn by TownFarm's `blit` as the growth sprites are), drawn between a tomato vine and a basil so that it takes their scale, on a short post set in the same mound, a gabled shingle roof, two rooms (big hollow bamboo tube ends with pale rims; pale wood drilled with smaller holes), two pine cones under the peak and no insects (the code draws those while its rooms are lived in); and the same house for the bag beside two wood tools. Codex's word before the drawing: tell the two rooms apart in the words, or at 30 px both read as one field of dots. Cut on the finer grid (5.77): on the coarser (11.4) the rims and holes ran together. 38x65.
- **`icons-insect-house-b`** (`insectHouse`, the bag's): drawn again after the look in the game, where the first one's nine small rings and holes ran into speckles in the bag and the hotbar (Codex: "reads less clearly than an insect hotel"), with the first sheet as the house to draw and fewer, bigger tube ends and holes. 44x49 on 5.56. Codex also said the standing house looks a little front-on beside the plants' tops: not drawn again (the plants are drawn front-on too, and it stands on their mound).
- In the game: `work/helper-plants/contact-insect-house.png` (the first: `contact-insect-house-first.png`). The house on a plot was shown through a temporary draw in TownFarm that was not kept (the house's own drawing is on farm-bands).

## The time bands' newcomers (2026-10-15)

Ten calls, $0.192 (`gpt-image-2.5-sunburst`, low, 1536x1024, each sheet drawn once; the ledger's `icons-band-*`). Prompts in `prompts/icons/icons-band-*.txt`, on the owner's ICON SHEET template; the species are `lib/town/band-species.ts`, each icon's name its item's id.

- **`icons-band-insects-a` … `-c`, `-d2`** (with `icons-items-bm` for the reference, the insects' own sheet): the twenty-four insects, seen from above and facing up as the old ones are, the side views facing left. **`-d` came out coarse (true pixels of 13.5 where its sisters had 8) with both moths drawn as half a moth and the rove beetle lying diagonally**; `-d2` drew it again with `-a` for the reference and Codex's facing words ("the five seen from above have their heads at the top … only the firefly, seen from the side, faces left"). Codex had also asked for "a 32 by 32 grid … about 8 canvas pixels per art pixel": that is the asset's pixel size, which ART_WORKFLOW forbids in a prompt, so the template's 16 by 16 line was kept and the call drawn with `NO_REVIEW` saying so. `-d2` still came out at 13.5 and is cut on its half (6.6 to 6.85), which gives its insects the others' size (36 to 49 tall beside 30 to 37); its pixels are a little bolder at 2x, not out of place beside the rest (looked at blown up beside `icons-items-bm`, `-bn`). The first `-d` is kept in work/out and not listed.
- **`icons-band-fish-a` … `-d`** (with `icons-items-av`, the twenty fish of 2026-10-05): one whole fish each, facing left, cut at 5.3 to 5.5 (`-d` at 4.8 to 5.0), 37 to 50 wide as the old fish. Codex asked that the sole show its eyed side (taken).
- **`icons-band-finds-a`** (with `icons-items-bd`, the forest's finds): the mist mushroom with the rare star, the queen of the night's pollen in a petal, the dew in a vial with a blade of grass, bat guano in a sack, glow powder in a jar (its picture only: the item comes with its recipe in piece 3), and `timeMist`, the dawn mist's time icon on an insect's card beside `noon` and `night`. Codex's first read moved the mist to three thick bands alone (taken, but its words "recognizable at 14-16 pixels" name the asset's size and were reworded, then read again); the second read added a sentence on solid glass colours, which `--apply` put **after** the closing sentence: the call was drawn so, and the prompt file keeps it as drawn.
- **Codex read all nine first** (one `--calls` run): seven `send`, two `fix` (taken as above). The insects' first sheet was drawn alone as the trial, cut and looked at, then the rest.
- **Into the atlas:** `ICONS_ONLY=<the nine> ICONS_APPEND=1` with `ICONS_PUB`/`ICONS_JSON` the worktree's. **In the game** (the dev town, `scripts/town-outnow.mjs`, 1280x860, 384x730, 360x640): a mason bee at a town flower haunt beside the old butterflies, the out-now book's pictures and dark shapes, the village book's card.

## The farm's fertilisers of Quality (2026-10-15)

Four calls, $0.077 (`gpt-image-2.5-sunburst`, low, 1536x1024, each read by Codex first; `prompts/icons/icons-fert-*.txt`, with `icons-items-e`, the goods set's growFert and guardFert, for the reference). Seventeen bag icons for lib/town/fertilisers' `FERT_ITEMS`, in the goods set beside growFert, guardFert, mulch and compost.

- **`icons-fert-a`**: what comes in a bag or a sack (sawdustMulch in a burlap sack, sulphurPowder in a paper bag cuffed open; its first four drawn again in `-d`). **`icons-fert-b`**: heaps and handfuls (mineralClay, forestHumus with a leaf and a mushroom, lotusSilt in a lotus leaf, shreddedBark, shellMeal on a scoop with a scallop, chitinPowder in a corked jar), cut on its finer grid (4.9): on its coarser they came out 18 to 25, at pixels nearly twice the others' in a bag slot. **`icons-fert-c`**: the wet ones each in a vessel of its own shape (fishEmulsion in a jug painted with a fish skeleton, kitchenFerment in a green crock under a cloth) and herbPowder in a half-open pouch; its sixth is a growFert drawn only to hold the size.
- **`icons-fert-d`**: drawn again after the look in the game, where Codex found slatePowder, biochar and silkFrass "nearly identical cream sacks with dark heaps" at bag size, woodAsh's puff fallen into specks, and nectarLure's flower and resinWash's pine sprig lost. Each of the four bags now has its own cloth and shape with what it holds spilled in front (a slim blue-grey bag and slate chips; a squat burlap bag and black char; a white silk pouch, green pellets and a cocoon; a cream bag of ash with a charred twig), a big domed brass sprinkler on the nectar, a pine cone on the resin flask. The first drawings' names begin `_` in `build-icons.mjs`.
- What Codex changed before the drawings: the ash's puff and the pellets as solid shapes joined to the heap (the cutter drops what is under two cells), the paper bag's top cuffed open so the yellow shows, the herb pouch's mouth open with its powder spilling, a broad sprinkler cap, the cone hung over the flask's pale shoulder.
- In the game: `work/helper-plants/contact-fertilisers.png` (the first: `contact-fertilisers-first.png`).

## Plants of more than one plot, and the garden's hybrids in this pipeline (2026-10-15)

The owner: "พืชที่กินมากกว่า 1 ช่อง แบบผสม ช่วย gen ภาพใหม่ ให้ดูเชื่อมต่อกัน ไม่ใช่ ภาพ 1 ช่องแบบนี้ / แบบขนาดใหญ่ ไป Gen ภาพให้ออกมาดีๆ", and "ช่วย Gen ภาพพืช ที่ codex เคยทำไปใหม่ด้วย จะได้เป็น Template เดียวกัน". Fifteen calls, $0.325 (`gpt-image-2.5-sunburst`, low; each read by Codex first).

- **Whole over their plots** (3840x1280, PROPS ON THE MAP template, with `icons-farm-d` for the plants and `work/out/ref-farm-plots.png`, a cut of the farm in the game, for the plots' angle): `icons-wide-a` the 3-plot rows (`wideBlueCornA/B`, `wideLotusRootBedA/B`, `wideTrellisBerryA/B`), `-b` the 2-plot rows (rowBean, teaBush), `-c` and `-d2` the two L's (`wide<Crop>Front/Back/SideA/B`: the corner at the front, at the back, at the right; the left is the right mirrored), `-e` the okra row and the giant cabbage and taro, `icons-giantcrop-a`, `-b` the five 2x2 giants (`giant<Crop>A/B`). A row runs from the lower left up to the upper right (mirrored for the other way). Cut on their true grid, 4, where their plants are the size the farm's hybrids are drawn at; the giants on twice it, 8 (on 4 a ripe daikon stood 224 tall, six tomatoes high).
  - **The trial** (`wide-lines-3`, kept) came out right in size and angle but stood each row on a flat slab cut into square tiles, a tray on the plots' own soil: the sheets after it say that the plants grow out of "one long, low, rounded mound … with no tiles, squares or straight edges. That mound is part of the plant; nothing else is drawn under it." Codex's one finding on them was to change the template's closing "no ground under them" instead; kept the closing (ART_WORKFLOW), so they were drawn with `NO_REVIEW` saying so.
  - **Drawn again after the look in the game** (a temporary mock in TownFarm drawing each once over its plots; `work/helper-plants/contact-multi-plot.png`, the first `-first.png`): the sunflower patch's L read as several sunflowers along a bed, the okra row as separate bushes, the giant taro as a little palm on a pedestal (must fix), the giant cabbage as broccoli (worth fixing): `icons-wide-d2` and `-e`, a continuous mass of leaves for the L and the row, a clump of elephant-ear leaves with no trunk, a smooth wrapped head. The first drawings' names begin `_`. The bottle gourd's L (its gourds dominating its leaves) was left as it is.
  - **`icons-giant-a`, `-b` are the turnip's** (branch `turnip`, 2026-10-08): drawn over by these the same morning, they were made again from that branch's atlas pieces at 8 to the pixel (`work/out/icons-giant-a.png`, `-b.png`; cut back, the same sizes and colours within a few steps), and these sheets renamed `icons-giantcrop-*`.
- **The garden's eight hybrids in this pipeline**, replacing what `build-garden-icons.mjs` packed from `grow-garden.png` and `icons-garden.png` (drawn outside gen.mjs, each cell resized into a box): `icons-garden-grow-a` … `-c` (their 1-plot growth sprites, with `icons-farm-d`), `icons-garden-bag-a` … `-c` (crops and seed packets, with `icons-items-d`; the band the crop's colour: Codex had the sunflower packet's band brown and the lotus root's cream, to match the crops). Packed with `ICONS_REPLACE=1`: names already in the atlas point at the new pieces, the old pixels stay in the picture unused. Codex wanted "all plants drawn at the same scale" for the growth sheets; kept the template's words (`NO_REVIEW`).

## The time bands' fertilisers (2026-10-15)

Three calls, $0.058 (low, 1536x1024, `icons-items-e` for the reference, each read by Codex first): `icons-fert-e` (boneMeal in a tall bag painted with a bone, guanoMeal in a paper bag with a bat, scalePowder in a jar of pastel scale powder, dewPollen in a vial with a dew-drop stopper; Codex made the bone bag tall with the bone painted large, so it is not another ash sack), `icons-fert-f` (the two rare three-day packets with the sparkle star: packetMist wrapped in a banana leaf with a curl of mist), and `icons-fert-g`, drawn again after the look in the game (beetleFrass with one big glossy beetle on its bag, packetNight with patches of firefly light and two fireflies over it; its scale powder came out plain white, so e's is kept). In the game: `work/helper-plants/contact-fertilisers-2.png`.

## The garden hybrids stand on their plots (2026-10-15, later)

The owner, of the pictures above: "พืชลูกผสม รู้สึกว่ายังทำภาพมาไม่ตรงช่องเท่าไหร่ ช่วยแก้ไขใหม่". Ten calls, $0.259 (low, each read by Codex first; two drawn with `NO_REVIEW` where its words gave sizes in pixels, which ART_WORKFLOW forbids).

- **What did not work.** `plot-template.mjs` draws a plan of each sheet's plots (2:1 diamonds, as the map lays them). As the base of an in-place edit (`tpl-*`, 3840x2160) the model dropped the plots, moved the plants off them and drew soft; as a second reference (`plan-*`, `icons-wide-fit-*`) it drew soft at a grid of 8 with a dark haze. The model does not put things where a picture says.
- **What did.** The crisp sheets' own words and references (`icons-farm-d`, `ref-farm-plots`), with the plant growing out of one small soil mound on each plot's middle, low, its clumps grown together over the gaps (`icons-wide3-a`, `-b`, `-d`; `icons-wide2-c` for the bottle gourd, which read as connected the first time). Then **`measure-wide.mjs`** finds the mounds (k-means on the soil, or by eye on a 10-px grid where the soil runs together or more clumps than plots were drawn: the end mounds and the corner's) and fits each picture to its plots' middles by a scale and a move: `lib/town/wide-art.json`, `{ name: [k, x, y] }`, the screen px to one of the picture's at scale 1 and the picture's point that stands on the footprint's middle (the mean of its plot centres). Off by 0.2 to 3.9 screen px (rms) where the model drew a row flatter than the map's; the trellis berry's row 3.6 and 5.4. k is 0.42 to 0.77, inside the 1-plot plants' 0.62 to 1.04 or a little finer.
- In the game (a mock of TownFarm drawing by wide-art.json): `work/helper-plants/contact-hybrids-fit.png` (the first state `-first.png`). Codex: no must-fix; worth fixing, not done (the one fix was spent on connectedness): the bottle gourd's fruit soft, the lotus bed's pads soft and its ripe roots like a raised bed, the ripe blue corn tall and dense over the plots behind, the ripe trellis berry a dark mass at phone size.
- The giants are unchanged. The atlas was rebuilt from farm-bands' with only these sheets appended (`ICONS_REPLACE`), so the tries between leave no pixels in it.

## The insect house's insects in flight (2026-10-15)

The owner: "ช่วยทำ effect ที่แมลงบินไปบินมาในแปลงเมื่อใช้ บ้านแมลงด้วย โดยต้องเกี่ยวข้องกับแมลงที่แสดง effect อยู่ Gen ภาพได้เลย". Ten calls, $0.133 (low, 1536x1024; Codex read all ten as a batch, two passed as written and its shared words were applied at the source of the other eight, drawn with `NO_REVIEW` saying so).

- **`icons-fly-a` … `-j`**: the 29 flying insects of INSECT_GARDEN's pollinators and predators, each twice, seen from the side facing left, its wings up (`fly<Insect>A`) and down (`fly<Insect>B`), three a sheet. Each sheet's reference is a strip of its three insects' own bag icons from the atlas (`work/out/ref-icons-fly-*.png`, made by scratchpad code as held-tools-a's picture of its tools was), so each keeps its colours and markings. Codex added: ignore the strip's dark ground and stray specks, the body the same in both frames with only the wings moving, the wings solid (not see-through), and for the beetles the coloured wing cases still with only the pale wings beating. Not drawn: the golden ant (a wingless worker), the antlion (a larva) and the rove beetle (it walks): the farm keeps their bag picture for them.
- **`pairs`** (build-icons.mjs): the two frames of each insect are laid one on the other where most of their pixels agree (the body) and cut to one box, so the body stays still as the wings beat (they came 1 to 9 px apart as drawn).
- In the game (three houses, six insects, frames 250 ms apart): `work/helper-plants/contact-fly.png`. Codex: no must-fix; the mantis's green body is lost against green leaves and the robber fly crowds a ladybird when they cross (where they fly, not the drawing).

## The mist children (2026-10-15)

The eight helper crossings' fifth child (lib/town/helper-items' `MIST_PLANTS`): a pre-dawn bee let go on a parent gives the sun child's rare form, the same plant touched by the mist before dawn, with a rare crop. Seven calls, $0.217 (`gpt-image-2.5-sunburst`, low, 1536x1024, each read by Codex first; prompts `prompts/icons/icons-mist-*.txt`). The ledger stood at 1,346 calls and $25.55 after them.

- **`icons-mist-grow-a` … `-c`** (with `icons-farm-d`, as the twenty helpers): each mist child young (`grow<Id>A`) and grown with its rare crop (`grow<Id>B`): the same outline, leaves and habit as its sun child in a silvery sage green with a few dew beads, pearl nuts at the peanut's foot, silver-grey grain sprays, ivory sesame, pale pink-white clover heads, dusty pink rhubarb stalks with a pearly bloom, watercress with a mint bloom, pearl-white chamomile round big golden hearts, the fig a whole tree (its 2x2, as `growFig`) with pale violet-grey figs. `-c`'s tomato pair is a filler. **`icons-mist-bag-a` … `-c`** (with `icons-items-d`): each rare crop with the sparkle star beside its packet of mist grey paper, the band its role's (soil orange-brown, water sky blue); `-c`'s two plain packets are fillers.
- **The second reference of each sheet is the sun children themselves**: `work/out/ref-mist-*.png`, their own drawings cut from their sheets (`icons-helper-grow-*`, `-bag-*`, `-fix-a`, `icons-farm-d`, `icons-items-bd`; whole pieces given to the column their middle is in, halos dropped) and laid at their native size in the new sheet's order, so the prompt can say "the rare form of the plant at the same place in the second picture". The plants came back the same shapes, position for position.
- **Codex's reads.** The first read asked for opaque plant material (bloom and dew rather than glass, crystal, opal or silver: "invites mineral plants"): taken, keeping a hint of each name. It also asked to drop the first reference as redundant: kept, the brief names it, and the second read passed all six with it. `grow-a` was drawn first as the trial, then the rest.
- **Which grid.** The plants on the grid where their sizes are the sun children's (`grow-a` 7.14, `-b` 8.0, `-c` 7.92: 23 to 35 wide, 27 to 53 tall); the bag on its finer (5.44 to 6.65: packets 28 to 39 wide, as the helpers' 34 to 36). **`colours: 96`** (a new option in `build-icons.mjs`, 48 otherwise) on `grow-c`: at 48 the fig's pale violet went into its sage leaves.
- **In the game** (the dev town, `town-tap-beds.mjs`'s way: each mist child beside its sun child, ripe and young, the two figs on their 2x2s, the bag with all sixteen crops and packets, 1280x860 and 384x730): `work/mist-children/contact-mist-children.png` (the first: `contact-mist-children-first.png`). Codex: must fix, the dew sesame's two split pods read as plain sesame in the bag. **`icons-mist-fix-a`** (with `icons-mist-bag-a` alone, on Codex's word: it holds the mist packet exactly) drew it as dew-bead seeds heaped on a silvery leaf, its packet the same, and the silver grain packet's grains outlined darker (worth fixing: grey on grey). Codex on the result: closed, nothing new, the packet better. The first drawings' names begin `_` in `build-icons.mjs`; the atlas was rebuilt from the branch's with only the seven sheets appended, so the first drawings leave no pixels in it.
- **Worth fixing, left:** the young mist buckwheat, sesame and watercress read a little frosted on a phone; the glass flower reads as white clover more than glass; the mist fig's sparse silver canopy is a little cactus-like.

## Leftover fixes (2026-10-16)

What Codex had left as worth fixing after the looks in the game above, drawn again before the push (the owner: finish everything first). Thirteen calls, $0.356 (`gpt-image-2.5-sunburst`, low, each sheet drawn once, every call read by Codex first: four batch reads and two single ones, all passed; its `fix` words taken for `fert-h`, `wide4-a` and `fly-k`). The ledger stood at 1,359 calls and $25.905 after them. Prompts `prompts/icons/icons-fert-h.txt`, `-mist-grow-d`, `-e`, `-mist-bag-d`, `-e`, `-fly-k`, `-wide4-a`, `-a2`, `-a3`, `-wide4-c`, `-c2`, `-c3`, `-c4`. The first drawings' names begin `_` in `build-icons.mjs`; the atlas was rebuilt from the branch's with only the kept sheets appended (`ICONS_REPLACE`), so the tries leave no pixels in it.

- **`icons-fert-h`** (`packetNight`): its second reference `work/out/ref-fert-h.png` is `icons-fert-f` with its night packet replaced by `icons-fert-g`'s (one firefly taken off to make room) and fert-f's star laid at its upper right, made by scratch code. Codex added that the cloth body be packetMist's size. Back with the gold star, four patches of firefly light and one firefly; 32x42 beside packetMist's 38x53.
- **`icons-mist-grow-d`** (young mist buckwheat and sesame, grown glass flower) and **`icons-mist-grow-e`** (young mist watercress, young and grown mist fig), each with a strip of the plants at their places (`ref-mist-grow-d`, `-e`: the sun children young, the figs grown): the young plants a mid sage green with darker shading and two or three dew beads, no pale rims; the glass flower's heads pale ice blue with a white shine square and the stalk's green under them; the figs a forked trunk under overlapping lobed leaves, 96 colours as grow-c. `grow-d`'s young watercress and figs were drawn again in `e` after the look below. **`icons-mist-bag-d`**, then **`-e`**: the glass flower and its packet the same way, with blue-green shading between the florets.
- **`icons-fly-k`** (`flyMantisA`, `B`): the mantises again with `icons-fly-i` as the only reference (Codex: the bag strip adds nothing to a recolour) and its sentence that keeps every insect where and as large as it is, after the template's opening (its first read had replaced the opening with an in-place edit; ART_WORKFLOW keeps the template). The green mantis has a deep leaf-green back, a cream underside and forelegs, a pale cream wing. Cut on fly-i's range.
- **The hybrids.** `icons-wide4-a` came back with its corn more open and its berries bright, but its ripe lotus roots laid along the mounds' fronts again (the kerb); **`icons-wide4-a2`**, its prompt with the ripe lotus's words alone changed (two segmented roots poking up out of the mounds' tops), is the one packed, all six: its corn is lower against its mounds as well. `icons-wide4-c` drew the bottle gourds as pears; `-c2` as figure eights as big as the leafy clumps, standing on the mounds; **`icons-wide4-c3`** is packed: small figure-eight gourds hanging from the rail among big round leaves, the leaves and vine the larger share (also the older note above, that its gourds dominated its leaves). After the look, `-a3` (veins on the lotus pads) and `-c4` (smaller gourds under a leaf) came out worse, the roots a kerb again and the gourds pears, and were not taken. **`measure-wide.mjs`** fitted all twelve again into `lib/town/wide-art.json`, off by 0.3 to 2.9 screen px (rms): by eye where the soil runs together or the mounds hide (`wideBlueCornB`, `wideTrellisBerryA`, `B`, `wideBottleGourdBackA`, `SideA`, `SideB`), found for the rest; the old marks for these names are gone. `town-tap-beds.mjs` passed at 1280x860 and 384x730.
- **In the game** (the dev town, `scripts/town-tap-beds.mjs`'s way: the hybrids ripe and young in both beds, the mist children beside their sun children with the figs on their 2x2s, a basil bed with a mantis in an insect house, zoomed in with the wheel, and the bag): `work/leftover-fixes/contact-leftover-fixes.png`, each frame before and after (shots in `v2-before`, `v3-after`).
- **Codex on the sheet**, first: the night packet, the corn, the berries and the mantis resolved; must fix, the young mist fig ("sparse, upright lobes retain the cactus silhouette"); worth fixing, the young watercress a little icy, the glass flower's crop and packet still white clover, the lotus pads soft discs, the gourds soft and dominant. After the one fix round: the watercress, the glass flower's crop and packet and the grown fig cleared.
- **Left:** the young mist fig, Codex's must-fix after the fix round: "the cactus arms are gone, but the replacement reads as a pointed silver succulent rosette, not a young fig" (its smallest fix: a short woody stem and two branches, broad lobed leaves in place of the radial spikes); worth fixing, the lotus pads still soft discs (a notch and an angular shaded rim) and the ripe gourds still pale and a little inflated over their vines (narrower, stepped shading). The ripe corn is more open but about as tall over its plots as before (Codex counted it resolved).
- **The owner passed them as they are** (2026-10-16, having seen the young mist fig, the lotus pads and the gourds beside every try that was thrown out: "ภาพที่รอตรวจผ่านหมดแล้ว ไม่ต้องสร้างรูปใหม่"): `growDewFigA` in `icons-mist-grow-e`, the lotus bed in `icons-wide4-a2` and the bottle gourd in `icons-wide4-c3` stay; nothing above is left open. A last round was stopped on his word after three calls, drawn and never used ($0.0824, read by Codex first): `icons-mist-grow-f` (the young mist fig as a woody stem with two branches), `icons-wide4-a4` (notched lotus pads) and `icons-wide4-c5` (narrower gourds); their prompts are kept in `prompts/icons/`. The ledger then stood at 1,362 calls and $25.987.

## The garden hybrids small, on one plot (2026-10-16)

The owner: "ช่วยลดขนาดผักที่มีขนาดใหญ่ และใช้หลายช่อง gen ภาพใหม่ ให้ต้นเล็ก ใช้แค่ช่องเดียวพอ เนื่องจาก พอมันใหญ่ มันทำให้ click พื้นที่ด้านหลังไม่ได้". Three calls, $0.0973 (`gpt-image-2.5-sunburst`, low, 1536x1024, each sheet drawn once). The ledger then stood at 1,365 calls and $26.085. Prompts `prompts/icons/icons-hybrid-small-a.txt`, `-b`, `-c`, on the owner's ICON SHEET template with its closing sentence.

- **`icons-hybrid-small-a` … `-c`** (with `icons-farm-d` and `icons-farm-c` for the reference: the tomato, chilli and basil, and the corn): each hybrid as a small plant on one plot, grown (`grow<Crop>A`) and ripe (`grow<Crop>B`), "about as wide as the tomato and the chilli in the first picture and no taller than the ripe corn in the second, with nothing reaching up high above it". `a` the bottle gourd (big round leaves on a short stake, two pale gourds), the bush bean (lilac flowers, broad flat pods) and the berry cane (pink flowers, red-purple berries); `b` a short blue corn with a purple stalk and two purple-blue ears, the tea bush with yellow-green tips, two short sunflowers; `c` the okra (cream flower, upright red pods), the lotus in a small pool (a pink lotus and a cream root when ripe), and the tomato and basil as fillers. They replace `icons-garden-grow-*`'s pictures (`ICONS_REPLACE`; those sheets' names now begin `_`), and stand 24 to 34 wide and 28 to 40 tall beside the ripe corn's 29x51.
- **Codex read all three first** (one `--calls` run): `fix` for the fillers in `c` (the pair sentence covered them; taken: "For icons 1 to 4 only … Icons 5 and 6 are not a pair"), and "all icons the same scale" for "the same size" in all three (not taken, the template's words, as for `icons-garden-grow` and `icons-helper-fix-a`), so the three were drawn with `NO_REVIEW` saying so. `c` was drawn first as the trial: cut on 8.52 its tomato and basil came out 21x35 and 25x35 beside the atlas's own 22x36 and 25x36.
- **Which grid.** `a` measured freely gives 13.8 with its half fitting (6.9): cut on 6.9 (31 to 34 by 37 to 40); on 8.4 the gourds' and the flowers' outlines went soft. `b` on 8.0, `c` on 8.5. The map draws every plant so its longer side is about 30 screen px (`PLANT_SCALES`), so the finer `a` has finer pixels (0.71 a screen px to one of its own) between the corn's 0.62 and the tomato's 0.83, not a larger plant.
- **On the map** (components/town/TownFarm, the same day): a hybrid sown over two or three plots before 2026-10-16 is drawn as its one-plot picture on its root, with a sprout on each of its other plots; only the giants keep their one picture over their plots. The `wide<Crop>…` pictures stay in the atlas, unused, and `lib/town/wide-art.json` with them.
- In the game (the dev town, a bed of the eight grown and ripe beside tomato, corn, chilli, basil and eggplant, an old blue corn over three plots and an old tea bush over two; 1280x860, 384x730, 360x640) with a contact sheet of the old and new pictures at 4x. Codex on them: all sixteen at the crops' scale, none pasted on, nothing tall over the plots behind; worth fixing (art, the owner's to decide): the tea bush's grown and ripe alike (a generic leafy herb, the ripe tips faint on a phone), the ripe blue corn's ears more purple than blue.

## Doll 2: one model for everybody, the base and the new starter (2026-10-17)

The owner, 2026-10-17: every player becomes one model with the Lalafell's proportions, never named a race (male and female only), rebuilt so that a new hat or outfit is cheap to add. **The contract is [DOLL2.md](DOLL2.md); read it before any doll work.** Six calls, $0.11 (`gpt-image-2.5-sunburst`, low, 1536x1024, each once, each read by Codex first; prompts in `prompts/doll2/`):

- **`d2-mannequin-front`, `-back`, `-poses`**: in-place edits of `f-bald-*` (the approved proportions), in a plain grey top and shorts with bare feet. Every outfit from now on is an in-place edit of these. Figures land where the reference has them, within 2–4 canvas px. On the poses sheet Codex's words replaced "keeps its exact outline", so the old tunic's outline would not survive.
- **`d2-starter-front`, `-back`, `-poses`**: the new starter outfit, unisex, not FFXIV's. It is a light-blue shirt with rolled sleeves, an open maroon vest, cream knee shorts, brown ankle boots with tan soles, and a strap to a satchel at the hip. The back sheet says what shows from behind (the strap across the back, no vest front), as this file's lesson on back views says. Codex added the tan soles on the back sheet and the open vest on the poses sheet.
- `checks/cut-look.mjs` measured pitches from 4.9 to 6.7 freely on these sheets. That is the free search's noise: the figures' boxes match the reference. The builder takes each type's grid from its mannequin sheet.

## Doll 2: the trial wearables, the eating pose, the faces redrawn (2026-10-17)

The owner asked for five outfits, five hats and five accessories, everyday things of the lines, "to see how well they work in the real game". He also asked that eating look held ("การกินอาหาร ช่วยทำให้ดูเหมือน ถือแล้วกินมากกว่านี้"), and that sad and pout be made plainer. That was 81 calls, $1.49; the day's total was $1.83 in 100 calls. Every prompt is written by **`make-items.mjs`** from **`prompts/doll2/items.json`** and read by Codex in three batches; the skin keys of stage 3 used stage 2's words.

- **Outfits** `do-<id>-front|back|poses|eat`, with skin keys `dk-<id>-*`: in-place edits of the mannequin sheets. The ids are farmer, fisher, cook, forest and mountain.
  - Codex caught that the drawn farmer's legs end above the knee and the fisher's sleeves at the elbow. `items.json` now says what was drawn, so the eating sheets match.
- **Eating**: `d2-mannequin-eat` is a new pose sheet drawn from the mannequin's poses. It has four seated figures: the hands at the chest, then at the mouth, then the same two from behind, with the hands empty.
  - The starter's and every outfit's eating sheets are in-place edits of it.
  - The game draws the dish's own icon at the hands, then the fingers over it (`<frame>-hands`), so it is held.
  - Where the hands are was measured once on the base (`EAT_HANDS`, from the head's point): 6 rows under the chin, then at the chin. Found from the skin that moves between the frames instead, the arms pulled it about.
- **Hats** `dh-<id>-front|back` (straw, bucket, chef, beanie, hardhat) and **accessories** `da-<id>-*` (glasses, sunglasses, flower, kerchief, shells) are edits of the bald head, the girl's face or the mannequin.
  - **Each has a magenta key copy** (`dhk-`, `dak-`), and the builder cuts the thing out by it. Cut by colour difference from the base instead, a golden straw hat and a mustard beanie passed for skin, and dark lenses passed for the eye's outline, so pieces of them were lost.
  - Codex had the hard hat's lamp, the sunglasses' lenses and the neck things named in their keys (`key` in `items.json`).
  - A hat stores its brim's lowest row per column (`clip`), and the browser takes the hair away above it, so no hair shows through. Seen on four hairstyles front and back.
- **Sad and pout** were redrawn as in-place edits of the first ones, which are kept in `work/out/expr-v1/`. Sad has half-shut drooping eyes, a larger tear and a wider down-turned mouth. Pout has a strong blush inside the head's outline and a puckered round mouth.
- **`checks/wear-look.mjs`** lays every hat and accessory over a few hairstyles, and every outfit walking, sitting and eating, without a browser (`DIR=` a trial build). Shots in the dev town: `work/debug/doll2-items-shots.mjs`.

## Doll 2: the round glasses in the bag (2026-10-17)

The owner: "แว่นกลม มีขายในร้านลุงขายของ" (v276: a thing of the bag, worn once into the wardrobe for good). One call, $0.0191 (`gpt-image-2.5-sunburst`, low, 1536x1024). The ledger then stood at 1,580 calls and $30.029. Prompt `prompts/icons/icons-wear-a.txt`, on the owner's ICON SHEET template with its closing sentence.

- **`icons-wear-a`** (with `icons-items-e`, the goods set, for the reference): the round glasses (`wearGlasses`: a dark brown wire frame, pale blue lenses, as the worn ones are brown wire), the round sunglasses (`wearSunglasses`: a gold frame and dark lenses, as worn; packed for the bat merchant, who is not built), and four of the reference's own goods drawn only to hold the size (`_` names). Cut on the finer grid (5.54): 42x28 and 43x28; on the coarser (10.9) the lenses came out square.
- **Drawn with `NO_REVIEW`:** Codex's weekly limit was used up, and the owner had said Claude does everything, the checks too. Read by Claude against ART_WORKFLOW's ICON SHEET template.
- In the game (the dev town, `work/debug/doll2-glasses-shots.mjs`: bought at the uncle's stall, worn from the bag, worn from the wardrobe; 1280x860 and 384x730): `work/debug/glasses/`. The bag's button was first "ใส่ (เข้าตู้แต่งตัว)", which squeezed the description to a word a line on the desktop; it is "ใส่" now, as the bag's other one-word actions are, and the glasses' own words say where they go.

## Doll 2: the well outfits sitting (2026-10-17)

The owner, of the dev town: "ชุดขนน้ำ ผู้หญิง ตอนนั่ง รองเท้าหายไปข้างนึง ชุดผู้ชายตอนนั่งก็แปลกๆเช่นกัน". The drawings were at fault, not the builder: the strap sandals, seen from the front sitting, came out as two empty sole rings on `do-well-poses` and as one bare foot on `do-well_f-poses` (every other outfit's sitting feet were looked at side by side: all whole). Four calls, $0.073: an in-place edit of each sheet that changes only the first figure's feet (`prompts/doll2/items/do-well-poses-feet.txt`, `do-well_f-poses-feet.txt`, on make-items.mjs's KEEP and CLOSE), then their skin keys with stage 2's words. Drawn with `NO_REVIEW` (Codex's limit used up). The first sheets are kept in `work/out/well-poses-v1/`. In the game: `work/debug/well-fix/worn-desk.png`.

## Doll 2: the 46 (2026-10-17)

The owner: "ทำ 46 ชิ้นก่อน", of the list both AIs made (the bat merchant's four left for when he is built). 277 calls, $5.066 (`gpt-image-2.5-sunburst`, low, 1536x1024, each drawn once but for the round below); the ledger then stood at 1,861 calls and $35.169, and `gen.mjs`'s budget was raised to 45 in a commit of its own. Codex's weekly limit was used up: every call was drawn with `NO_REVIEW` giving that, on make-items.mjs's templates with the new words read by Claude (`work/debug/draw-46.sh`).

- **What:** nine outfits, each with its women's version (`smith`, `sailor`, `lamplighter`, `builder`, `raincoat`, `tea`, `caver`, `waiter`, `weaver`), eight hats, eight glasses, ten things for the neck, eleven for the hair (`prompts/doll2/items.json`). The flower crown is a hair thing, not a hat: a hat takes away the hair above its brim. Closed shoes only, after the well's sandals.
- **The trial first** (ten calls: the sailor's three sheets, the witch's hat, the monocle, the scarf, the cat ears), cut and looked at, then the batch of 252.
- **One round of fixes** (ten calls), after the look on the dolls (`checks/wear-look.mjs`, `work/debug/wl46*.png`): the tortoiseshell glasses came out as thin as the round ones and the monocle a thin ring, the crystal pendant pale violet on a pale shirt, the bell choker a dot. Drawn again bolder (a frame twice as thick with honey blotches, a thick gold rim and chain, deep violet with an outline, a wide band and a bell as big as the eye); the first in `work/out/wear46-v1/`.
- **Bag icons** (`icons-wear-b` … `-f`, five calls, with `icons-wear-a` for the reference): the twenty-four made or bought things. `-f` drew again four that read as something else beside their neighbours: the apron as a bag, the pumpkin hat as the crop, the tortoiseshell glasses as the copper ones, the garland as the flower crown. The tortoiseshell's icon is still only a little apart from the copper's. Cut on the fine grid (5.3 to 5.8): 37 to 49 wide, as the round glasses.
- **The atlas** is now one picture of 168 KB for everything but the outfits and a picture of 15 to 20 KB for each outfit (34), fetched when somebody wears it (it was 421 KB for half as many things in one picture).
- **In the game:** `work/debug/new46/worn-desk.png` (18 looks walking, from behind, sitting and eating), `work/debug/wardrobe46/contact-{desk,phone,small}.png` (the wardrobe's tabs, a hat put on over cat ears, the locked cards). A thing on top of the head (ears, horns, tiara, crown, the big bow) and a hat take turns in the wardrobe (lib/town/wear's `together`).
## The moss stag's gallop (2026-10-31)

The owner: "ช่วยปรับ กวางที่ขี่ได้ Gen ภาพมาใหม่ให้ดูดีขึ้น ภาพตอนวิ่ง หลายเฟรม ตอนนี้มีแค่ เฟรมเดียว". It had been one icon of 29×47 blown up 2.1 times. Five calls, $0.119 (`gpt-image-2.5-sunburst`, low, 3840×1280, each read by Codex first; PixelLab had 1.3 generations left). Prompts in `prompts/scenery/stag-*.txt`.

- **`stag-run-SE`**: six frames of a gallop in one row, with `d2-starter-front` for the pixel size and `pasture-cow-a` for the animals' look. **`stag-walk-SE`**: four steps and two standing, an in-place edit of the run. **`stag-run-NE`**: the gallop from behind, an in-place edit; the first draw's head was a flat brown blob (kept as `stag-run-NE.first.png`), and it took a rounded skull, a lit cheek, a neck narrower than the head and a dark stripe of mane in words. **`stag-walk-NE`**: the walk from behind, with the front walk and the back run as references.
- **`node build-scenery.mjs --set stag --out <tree>/public/town`** cuts them at about 5 of the canvas to a pixel (`stag.json`, `stag-<hash>.png`, 131 KB, fetched the first time a stag is drawn: lib/town/stag-art.ts). Its how "moss" stands every frame on the middle of the moss bed, not its feet, so the body does not jump between frames and a rider laid on that point stays put. `closeSmallHoles` fills a see-through patch of up to 8 cells that the figure closes in on; what stays open is real gaps between legs.
- **Drawn at 0.56**, a little finer than the dolls' 0.67, as the other animals are; a frame is about 60 map pixels long and 75 tall, the gallop's stretch 75 long. The back view's first gallop frame came out with its legs in a tangle: the loop plays its last in its place (`BACK_RUN`).
- Not done: the rider's legs are the doll's sitting pose and do not straddle the flank. A riding pose would be a doll action family (PixelLab's job then; gen.mjs since the owner dropped PixelLab on 2026-11-06, ART_WORKFLOW.md).

## PixelLab (2026-10-18/19)

**No longer used** (the owner, 2026-11-06: "Pixellab จะไม่ใช้แล้ว ตัดออกจาก workflow ได้เลย"). This section and the PixelLab lines further down are the record of what it made and cost; ART_WORKFLOW.md says what takes its jobs.

Tried on the real Doll 2 mannequin and starter outfit with the free trial (40 generations), then bought by the owner as Tier 1 (2,000 generations a month, 2026-10-19). What it was used for was ART_WORKFLOW.md's "PixelLab"; `pl.mjs` made the calls. The trial's pictures were in a private page (https://claude.ai/artifact/CuXtn4dKKMLRLXz5VAHWjW); its scripts were throwaway.

What each tool cost and gave, measured on the trial (frames padded to 64×96, 96×112 or 128×128):

| Tool | Generations | What came out |
|---|---|---|
| `/estimate-skeleton` | 0.1 | 18 joints of a standing frame, close enough to start a pose set from |
| `/animate-with-skeleton-v3`, 7 frames | 3 | the pose asked for, the 3/4 view held, no tool added, the outline kept; the mannequin and the starter with the same keypoints overlap 94–96% front, 90–92% back. A crouch "to pick something up" drew a stone in both outfits alike: say only the motion |
| `/animate-with-text-v3`, 8 frames | 1 at 64×96, 2 at 96×112 | real motion, but the body turns towards the viewer or sideways, an axe or a stick appears, eyes close on some frames, the head shrinks; the same seed on another outfit gives another pose (77–89%) |
| `/generate-8-rotations-v3` | 1 | eight views of the starter, its face, colours and pixel size kept, the satchel strap right from behind |
| `/inpaint-image-pro-flash`, 64×64 head | 5 | a happy face (closed smiling eyes, blush, open mouth) in the doll's style; 0 pixels changed outside the mask |
| `/inpaint`, 64×64 head | 1 | 0 pixels changed outside the mask, but small realistic eyes: off-style |
| `/vfx` lite | 1 | 6–12 frames at 12 fps on the sprite's own pixel size, with a pivot; `game_pack` split a rank-up ring into behind and in front of the doll. Thin and plain for big moments |
| `/vfx` pro | quoted 8 for a fire burst on the axe | not tried |

- **The shared head fixes the head.** Laying the standing frame's own head on each generated frame, as Doll 2 lays its one head, (found by colour agreement within ±22 cells, the frame's own head cleared within 3 cells of the shared one) took away the closed eyes and the shrinking head of every route; it cannot undo a turned body.
- **Jobs take 2 to 12 minutes**, and the trial ran one at a time.

## The pasture: the animal line's pictures (2026-10-20)

The owner's go for the whole line ("เริ่มได้เลย เอาจนจบตาม requirment"); every name the page draws is in docs/plans/animals/ART-NEEDED.md and lib/town/pasture-art.ts. The pasture's own picture is `public/town/pasture.json` + `pasture-<hash>.png`, built by `node build-scenery.mjs --set pasture --out <tree>/public/town`, added to the town's scenery when somebody comes onto the farm (lib/town/pasture-art's `loadPastureArt`, as the lamps' and the works' are).

**The animals: a gen.mjs base, PixelLab's frames of it** (ART_WORKFLOW's PixelLab section; the owner agreed this as a fifth PixelLab job for this line's animals).
- **The base** is a sheet of five animals of one species and a tall post (`prompts/scenery/pasture-<species>-<a|b|c>.txt`, the PROPS ON THE MAP template, with `d2-starter-front` for the scale, `critter-cat` for the town's cute animals and, after the first, `pasture-chicken-a` for the pixel size). `node pasture-base.mjs <sheet> <lo-hi> <name,…>` cuts it as build-scenery cuts props (its grid, 64 colours) and writes each animal alone on a square canvas, its feet two rows above the bottom (`work/pasture/base/<name>.png` and `.json`).
- **The frames** (`prompts/pixellab/pasture/<name>-*.json`, sent by `pl.mjs`): the walk's step and the happy hop by `/animate-with-text-v3` (1 generation each; frame 1 of the walk, the clearest of the happy), the eating and the sleeping pose by `/edit-image-pro-flash` (5 each). `prompts/pixellab/pasture/picks.json` says which picture is which frame; `pasture-frames.mjs` (read by build-scenery's pasture set) snaps every frame to its base's palette, drops what is half see-through and loose specks, and stands every frame on the base's ground point, so nothing jumps between frames. The walk is the step and the base in turn.
- **What the trial showed** (the barn hen, `pasture-chicken-a`): animate-with-text keeps the hen's facing for one or two frames, then turns it to the viewer and stretches its neck (frames 2 to 4 of a walk); it never laid the hen down for sleep (it only shut the eyes). The pro-flash edit did both poses at once, in the base's own pixels: the head down at the ground, and sitting on its belly with closed eyes. Giving the base as `last_frame` too was tried for the walk and the pecking; those two jobs were lost (the session that sent them ended before they came back: 1 generation each, written in the ledger by hand).
- **The pixel size.** The hens' sheet cut on 7.33 (32x39 for the barn hen). The map draws an animal at `ANIMAL_K` (components/town/pasture-draw: 0.6 for the birds, 0.62 for sheep and cows) map pixels to one of its own, the dolls' own pixel (pixeldoll's 0.67): a grown hen stands at a little under half a member's height. SW is SE mirrored about the feet; a frame not drawn falls back to the animal standing; a duck with no swimming picture swims as itself sunk to its middle in a ring the page draws.
- Calls: `pasture-chicken-a` ($0.0317, read by Codex, its three words taken: the post twice a character, "round shiny dark eyes", "seen from the same three-quarter top-down angle"); PixelLab, the trial: 15 generations (walk, happy, sleep 1 each; the two edits 5 each; the two lost 1 each; the first pecking failed on PixelLab's side, "heavy load", 0).
- **The other animals' bases, drawn, then paused** (2026-10-20). Fourteen sheets: `pasture-chicken-b`, `-duck-a`, `-duck-b` (five a sheet with a post, as the hens: cut on 7.0 to 7.4), and for the four-legged ones three or two a sheet on 1536x1024 (`pasture-sheep-a1`, `-a2`, `-b`, `pasture-cow-a` … `-e`, `pasture-mounts`: the ox and the cloud ram). **Five sheep on 3840x1280 (`pasture-sheep-a`, kept, not used) came out soft and painted, with a thin brown outline, at 80x90 cells**; the same words with three sheep on 1536x1024 came out crisp with the hens' outline (grid 5.15). Codex read every sheet (three batch reads); its words were taken for the cute style moved onto the species' own sheet, a four-beat walk, the dandelion's spiky seed heads, the moon duck's big crescent, a plain calf and heifer and the ram's two seats; its one-reference saving for the cows was not taken (the PROPS template's opening keeps the characters' sheet), so those five were drawn with `NO_REVIEW` saying so. `pasture-picks.mjs` writes `picks.json` (the walk's frame 1, the first happy frame that stands on the ground, the edits; `k`, the sheet's grid over its kind's first sheet's, times a share where the model drew a young one as large as a grown one). **The owner then gave the animals a sex** (bought with a chosen one, bred at random), which may want male looks: every animal but the barn hen waits for that design (`NOW` in pasture-picks.mjs). The PixelLab batch was stopped: 63 jobs had come back (work/pl), six were lost mid-job (17 generations, written in the ledger by hand), the ox's walk was made after. Nothing of these is in the game yet.
- **The pasture's things** (`pasture-barn`, N=3, the first chosen: its walls' foot closest to the map's 2:1 and the fullest of its canvas; `pasture-coop`, `-nursery`, `-things-a` (troughs, nest), `-things-b` (Uncle Popoto's stall, the making table, the hay wagon, the wagon-stop sign), `-gate` (shut and open, eggs in the grass, a grazed tuft), `-bubbles` (cut on its 16-pixel grid, 13.4)). Codex's words taken: parallel 2:1 projection for the buildings, three wide canvases for the rows, the trough two tiles long, the gate three tiles, the wagon on the map's axis, the stall facing the viewer. **The barn's three fronts are the drawn barn repainted cell by cell** (`PASTURE_REPAINT` in build-scenery.mjs: the red paint's hues to blue, sage and violet, the planks' shading kept): Codex stopped the three in-place edits it read, because the builder lays an edit on its first by colour and a repainted wall defeats that. A building stands by its walls' front corner on its footprint's, at the scale that makes its walls' foot as wide as the footprint (`BUILDING_FIT` in lib/town/pasture-art: barn 1.05, coop 1.22, nursery 1.26 map px to one of its own); the things at `PROP_K` (0.45 to 1.1, each to ART-NEEDED's size). The troughs and the gate were drawn running up to the right and are mirrored on the map; the gate's two pictures stand by the middle between their posts' feet.
- **Uncle Popoto** (`popoto-rancher`, "body", with `popoto-uncle` alone for the size and style on Codex's word; `talk-rancher`, "talk", with the map sheet): a jolly old animal farmer, plainly another popoto than the uncle (a big white beard, a wide straw hat with a red band, a red checked neckerchief, blue denim dungarees, a coil of rope; standing, waving, holding up a chick, laughing), drawn at 0.8 as the uncle is at 0.78; his talk portrait 93x114, as the banker's 94x110. Town.tsx's talk takes his own portraits once the pasture's sheet has come.
- **The three games** (each its own place, never a reskin): `pasture-game-milk` (the barn's stall: plank wall, a lantern at the upper left, a hay rack, straw), `-eggs` (the hen house inside: a window, a long beam the nest boxes stand on, plank wall, straw, a feed bin), `-shear` (a grassy pen behind a rail fence, a stool, a basket of wool), each N=3 with an existing game scene for the style and BG=opaque; chosen with `checks/cut-look.mjs`: milk 2 (the crispest, 68% of its edges on the grid; its hay rack whole inside the board's 4:3, which 3 cut off), eggs 3 (the cleanest window and beam, 60% on the grid, its feed bin whole where 2's falls outside the 4:3), shear 2 (the fence high, leaving the most grass for the sheep; 1 and 3 coarser or plainer); the others kept as `-1`..`-3`. Their pieces on the ICON SHEET template with the goods sheet (`pasture-game-pieces-a`: the milking machine, its lever up and down, the gauge and its needle turning on a middle hub (Codex's word), a splash; `-b`: the pail empty, half, full behind one sight window (Codex's word), a nest box, the gingham basket, an egg; `-c`: a cracked egg, the shears, a shorn tuft, a nicked tuft, straw, a heart), cut by even columns (`"cols"`, new in build-scenery: the needle and the splash's drops were one piece by the emptiest-column split). TownAnimalGames lays the scene as tall as the board (its 3:2 sides fall outside the 4:3) and the pieces at 2.2 board units to one of their pixels; the animal on a board is its breed's own picture.
- **The icons** (119: 51 goods, 7 tools, 16 meadow forage, 17 dishes and their 17 pots, 10 gifts, the line's `cowBell`): twenty sheets `icons-pasture-*`, written by `pasture-icons.mjs` on the ICON SHEET template (the pots on the pot sheets' own), with the reference of their line (`icons-items-e` for goods, feed and tools, `icons-items-ap` for dishes, `icons-pots-p` for pots, `icons-items-bd` for forage, `icons-mining-a` for gifts). Codex read all twenty in one batch: 14 passed (five after its words were taken), and its shared words, one silhouette for each family (every egg, fleece and milk bottle the same shape: the runner's long egg, the Valais' long lock and the Highland's pail became markings on the one shape), the duckweed a floating mat with no puddle, the legend pots' star, were applied in pasture-icons.mjs, so the six it asked to read again were drawn with `NO_REVIEW` saying so. The eggs were drawn first as the trial. Each sheet cut on the grid that shows crisp squares at the town's icon sizes (`icon-pitch2`, `icon-try`, `work/pasture/icon-sizes.mjs`): 27 to 63 of their pixels; the feed and tool sheets on their finer grid (6.1: on 12 the hoses and the press's screw went jagged). Packed with `ICONS_ONLY` + `ICONS_APPEND` (the atlas 256x19678 to 256x20381). A meadow forage spot now draws its plant's own icon (20 map px), a grazed tuft once taken.
- **In the game** (the dev trial room, 1280x860, 384x730, 360x640: the pasture by day and night, the barn hens walking, pecking and asleep, the buildings and things, the wagon at its stop, Uncle Popoto and his talk, each game, the bag, the shop, the cards and the book, the meadow before dawn): `docs/plans/animals/shots-art/contact-pasture-art.png` (30 frames; not committed). Codex on it: the scenery fits (timber, perspective, proportions), the barn hens cute and readable on a phone; faults: the yards' sand is a hard-edged rectangle on the grass (the ground's layout, lib/town/pasture: left for the new layout the owner is drawing up), the sleeping hens and the forage hard to see at night (the forage now holds a faint pool of the dew's light while still to be picked; the hens left in the dark, as asleep), the code stand-ins of the paused animals clash with the drawn boards (they wait for the animals). No covered control.
- **Spent on the pasture** (the ledger, 2026-10-20): 49 OpenAI calls, 57 pictures, $1.38 (the ledger's total $36.62 of the $45 budget); PixelLab 90 calls, about 304 generations (1,632.7 of the month's 2,000 left).
- **Round 2** (the owner, 2026-10-20: "ช่วยใช้ pixellab ในการทำท่า idle ของทุกสัตว์ ทุกช่วงวัย และ ตอนหันหน้าหันหลัง animation ตอนเดิน ด้วย", and a male drawn as his own):
  - **Males** (`pasture-males.mjs`): each species sheet edited in place into its males, `pasture-<sheet>-m`, cut by pasture-base.mjs as `<breed>M`; the golden fleece's ewe made hornless (`pasture-sheep-b-ewe`). Bulls are drawn with no udder: three came right with Codex's words (`-fix`), the Highland's and the Brown Swiss's kept theirs twice and wait for a PixelLab masked inpaint (`prompts/pixellab/pasture2/bull-*.json`, Codex's words, not sent).
  - **Shorn sheep** (`pasture-shorn.mjs`): the six sheep sheets edited into the same sheep just sheared, cut as `<breed>Shorn` / `<breed>MShorn`. The first words (only "clipped short") kept the fleece and drew a fourth ram for the post; what worked names how a sheared sheep looks (smooth, about two thirds as wide, its outline close to the body) and names what stays.
  - **Every look a PixelLab character** (`pasture-looks.mjs`, ids in work/pasture/chars.json): create-character-v3 from its base (birds on the mannequin skeleton, sheep on dog, cows on horse), then walk and idle in two views. PixelLab's "south" is our SE; the back three quarters is its **"north"**, mirrored to NE (its "east" came out a profile for the hen, the lamb and the calf). Birds' walk and idle by **pixminimax** (it held identity where v3 turned the head to the viewer; the walk says "facing unchanged" or the hen turned to a straight back view); sheep `walk-4-frames` and `idle`; cows `walk-4-frames`, and for idle **not** the horse's `rest-idle` (it lay the bull down into a sheep and striped the cow's spots; the calf's and heifer's held and were kept): a pixminimax idle as the birds' (not yet drawn). At most 6 jobs at once (Tier 1 refuses past 8); a batch writes one ledger row of its whole cost. When the network drops while a job is polled, pl.mjs now asks again rather than failing, and a failed creation is first looked for among the account's characters (three were made twice before that).
  - **Built**: `pasture-frames.mjs` lookFrames + `build-scenery.mjs --set pasture-<species>` (a picture a species); `node pasture-frames.mjs --table` writes lib/town/pasture-art's ANIMAL_LOOPS; `checks/pasture-looks.mjs` is the contact sheet (work/pasture/contact-*.png).
  - **The barn's trough** (`pasture-trough.mjs`): one trough of three equal compartments (Codex: translated copies of one module), cut by seams that join where the boards look most alike into pa_troughLeft, pa_troughSlot and pa_troughRight, and eight in-place edits filling the middle compartment with each species' feed full and half, laid on the slot. An edit that came back redrawn larger is cut on its own grid and lined up by its box.
  - **The herder** (Doll 2, make-items.mjs, items.json `herder` and `herderhat`): 20 sheets, each read by Codex. Adding an outfit moves the atlas's shared palette, so every outfit's picture is written again (the dolls checked unchanged in checks/wear-look.mjs).
  - **Back views, redone** (the owner, 2026-10-20, of the cows: "รูปวัวหันหลังดูแปลกๆนะ"; Codex then found the birds' and sheep's the same): PixelLab's rotations of a three-quarter reference give a straight view from behind (its "north") or a profile (its "east"), never the map's 3/4 back. So `pasture-backs.mjs` edits each species sheet in place into the same animals turned around (Codex's words: standing still, facing the upper right along the 2:1 direction, the broad rump and near flank, the head held as low as in the front, bulls with no udder), cut as `<look>Back`; each is a PixelLab character of its own (its "south" is that view), walked by the custom engine; its idle is the base standing still (an animated idle from behind turned the head to the face). The first cow trial held its head high and stood a third taller than its front: "held level with its back, no taller and no larger" fixed it.
  - **Walks**: the horse skeleton's walk bent the cows' legs ("ตัวนี้ขาเบี้ยว"): cows walk by the custom engine (a slow four-beat walk, legs straight); its rest-idle laid the bull down into a sheep, so a cow's idle is custom too. The sheep keep the dog skeleton's walk (Codex found them natural).
  - **Two runs at once** each wrote work/pasture/chars.json over the other's: the frames builder now reads the characters from PixelLab's own answers (`charsFromPl`; `pasture-chars.mjs` writes the file again). When the network drops while a job is polled, pl.mjs asks again, and a failed creation is first looked for among the account's characters.
  - **The farm's buildings** (`pasture-barn8`, N=3 on a 2:1 footprint guide, `work/out/guide-barn8.png`: without it every barn, round 1's too, came out at a 0.38-0.43 slope; the first chosen at 0.47/0.45): `pa_barn` for the 8 x 4 footprint, `pa_barnDoorOpen` and `pa_barnInside` edits standing where it stands (the inside by build-scenery's `same` option: its walls are cut, nothing to match by colour; its sill lowered to a baseboard so the front row shows), the farm's gate side and a pen fence tile (`pasture-farm-things`, the gate drawn the way the model draws it and mirrored, each standing on its post's foot), BUILDING_FIT measured for each. Codex's shot review: ship.
  - **The rename tag's icon** (`icons-pasture-tag`, appended to the atlas).
  - **E-H and the cloud ram** (lanternHen ... goldenFleece and their males): their SE walk and idle in one run (`--se`), their 3/4 back from their back characters. The dog skeleton drew the rainbow ewe walking a fifth smaller and the rainbow ram with a long leg (Codex), and its idle drew both 15% smaller than the base: both redrawn by the custom engine (the cow walk and idle words), the dog runs kept as `-dog`. The cloud ram's SE idle dropped its saddle (kept as `-nosaddle`): it stands on its walk's first frame.
  - **Every pose of one animal the same size** (the owner, 2026-10-22: "ทุกท่าทางของสัตว์ตัวเดียวกัน จะมีขนาดเท่ากันเสมอ", the cow larger walking away than towards). Measured (scratch eh/area.mjs, sizes.mjs): the back views, drawn from their own characters, stood up to a quarter larger than the front (calf, lamb, heifer, the dandelion and star sheep, the dairy bull) and some idles a fifth off their walks. lookFrames now fits every loop of a look to its SE walk: a frame's size is sqrt(sqrt(drawn pixels) x its box's diagonal), a loop's the median, the fit goes into the piece's scale (no picture resized). After it every loop is within 4% of its SE walk. `KEEP` drops frames drawn unlike the rest of their loop: the heifer's SE idle 0-2 (smaller, a grey smudge), the shorn Jacob and golden rams' idles (two frames a fifth and a tenth off), the Shetland ram's SE idle (pale all through: it stands on its walk's start). The cloud ram's `pa_ram_idle` was never built after its idle was dropped, so the mount standing still was the code-drawn stand-in: now made. The shorn golden ram's SE walk (the dog skeleton's: a thin, long-legged body unlike its idle) was drawn again on the owner's word ("ก วาดใหม่เลย", 2026-10-22) by the custom engine with the rainbow ram's walk words and its own description (`anim-goldenFleeceMShorn-walk-SE-custom.json`, 1 generation, `NO_REVIEW`: Codex's weekly limit was used up until 2026-10-27, read by Claude): the same plump body as its idle, legs straight; the dog run kept as `-dog`. **build-scenery.mjs writes to E:/NinenineProject/fcnext/public/town unless `--out` is given: in a worktree always pass `--out <worktree>/public/town`.**
  - Spent (the ledger, PixelLab's own count): PixelLab 766 generations this round (1,632.7 to 866.7 left); OpenAI 97 calls, $2.15 (the ledger's $38.77 of $45).

## Granny Twilla's clothes shop: forty things, eight hairstyles, the auction's two sets (2026-10-25)

The owner, 2026-10-25: an indoor clothes shop with Granny Twilla, about forty new wearables over every slot and price, a
try-on, and a weekly auction of limited outfits, this round two Halloween sets for men and women. OpenAI credit was down
to $1.10, so: "ช่วยเอาไปทำที่ PixelLab แทน แต่พยายามทำให้ออกมา เป็นแบบเดียวกันให้ได้" (gen.mjs's budget not raised).
Every picture here is PixelLab editing the game's own native pixels, so the style is the mannequin's own:

- **Outfits** (`pl-items.mjs`, `pl-doll.mjs pack|unpack`): the mannequin's eight walking and six sitting frames laid on
  one canvas each at native size on the builder's own grid (the seated pitch too), edited by `/edit-image-pro-flash` with
  the Count's words as the template (STYLE, WALK, REST, SEAT), laid back cell for cell into `do-`/`dk-` sheets. Long capes
  and gowns are in the outfit itself (the Count's cape, the Countess's gown); seated, nothing may fall below the figure's
  own lowest pixels. Eleven shop outfits x2 (men's, women's) and the two auction sets x2.
- **Head things** (`pl-doll.mjs head <slot>`, `unhead`): the bald head front and back on one canvas, masked by slot
  (`hat`, `hatwide` for a wide brim, `full` for the pumpkin head, `hair`, `face`, `neck`, `hairdo`), by
  `/inpaint-image-pro-flash`. The changed cells are the thing; the head redrawn a few shades off is the head, and skin
  grown past the head's old edge is the head only within two cells of it (a bear ear's tan inside, further off, is the
  ear: fixed 2026-10-25 after the ears came out as hollow rings). `--prune` takes a one-cell thread off (a brim's ring);
  `--one` keeps only what lies by the largest piece (the pocket watch's strays by the boots).
- **Hairstyles** (`prompts/pixellab/hair/`): f15–f18, m14–m17 painted on the bald head (`hairdo` mask), green to be
  recoloured as every hair is. The hime cut (f18) came out short in front; its long sides were painted on its own picture
  with a mask beside the body only (`f18-sides`, read by Codex: send).
- **Granny** (`popoto-granny`, `talk-granny`, `pl-sheet.mjs`) and **the limited one-shots** (`/vfx`, `count-bats`,
  `pumpkin-wisps`: public/town/vfx, lib/town/limited-fx.json).
- **Reviews**: each batch's template and its pictures read by Codex before it ran (`REVIEW=`); 7 calls made unread with
  the reason in the ledger: cowboy/sunhat (Codex stopped only for a canvas in git-ignored work/, the words it had passed
  in the batch read, only the brim's thickness added), the sun hat on a wider mask, the bear ears and the first hime
  redraw (in the words of Codex's own art review).
- **Codex's art review** of the whole set (`checks/wear-look.mjs` contact sheets): three faults, all fixed: the pocket
  watch's strays, the bear ears' thin ring, the hime cut's short front.
- **Spent** (the ledger, PixelLab's own count): 110 calls (56 edit, 50 inpaint, 4 vfx), about 714 generations (866.7 to
  151.3 left this month); OpenAI none.
- **The fringes** (the owner, the same evening, of the hairstyle sheet: "ทรงผมบางทรงดู ตลก ดูหัวล้าน"): beside the old
  hairstyles (`checks/shop-gallery.mjs`, its sheet 6) seven new ones stopped at a straight hairline over a band of bare
  forehead, where the old ones' bangs come down to just above the eyes. Each was given a fringe in its own style on its
  own picture, the front view's forehead masked (`head-hairdo/fringe-mask.png`, x 11–49, y 26–37), read by Codex (fix:
  gaps between locks allowed rather than a solid curtain; bolder shapes for f15, f17, m16, its words taken). 7 calls,
  42 generations (109.3 left). The wardrobe now shows every hairstyle as a card on one's own head, the shop's not
  bought as its shadow with the shop and the price.
- **The hanging lengths** (the owner, of the hime cut and the half-up bun: "ทรงผมเหมือนโดนตัดแปลกๆ"): both hung as flat
  blocks cut level (not a crop: the built hair is as tall as drawn). Their hanging lengths, front and back, were painted
  again in locks with tapered ends of uneven length (`f18-ends`, `m17-ends`, masks clear of the ears, bangs and bun; read
  by Codex: send). 2 calls, 12 generations (103.3 left). Specks of skin left at the crown's rim from behind (the model's
  hair outline a cell inside the skull's light edge) are covered by the builder for the shop's hairstyles only
  (`coverRim`, `SHOP_HAIRS`); `checks/hair-crown.mjs` counts bare crown cells (none on the eight; the old ones untouched).
  Codex's look after: the undercut's blonde back (its shaved part near skin) and the mullet's back (a flat slab) still
  weaker, shown to the owner before any redraw.
- **The fourth women's style, new** (the owner, of the hime cut: "ทรงนี้แปลก ไปออกแบบมาใหม่เลย"): three designs drawn on the
  bald head and built each into an atlas of its own to show as the game draws them (`f18-a` long high twin tails, `f18-b`
  high ponytail, `f18-c` crown braid; Codex: a send, b and c its words). He took the twin tails but not their bangs: "อย่า
  ทำให้หน้าม้า ตัดตรงแบบนี้ ทำให้มันเหมือนทรงผมปกติหน่อย อันนี้มันเหมือนภาพเกินไป". The bangs painted again as a few swept
  locks of uneven length with pointed tips (`f18a-bangs`, the forehead between the tails masked; drawn twice, the second
  kept: the first left a bare patch over one eye). f18 is now "ทวินเทลยาว" (`hairtwintails`, 2,200). 6 calls, 36
  generations (67.3 left). **Bangs are never one straight edge** (his rule).
- **The twin tails' way for all** (the owner: "ทวินเทลยาว ดีแล้ว ช่วยใช้ solution ทวินเทลยาว กับทุกทรงผมใหม่ด้วย", and of the half
  bun again "ตัดแปลกๆ"): the seven others drawn again from the bald head on the twin tails' words (`<id>-v2`, Codex: the
  women's send, the men's its words: the undercut's buzzed band "clearly visible dark green", the mullet's back "three
  broad overlapping locks", the curls "rounded and scalloped", the bun "projects above the crown"). As with the twin
  tails the fresh draws gave straight bangs again (f16, f17, m14, m15, m16, m17); the space buns' first draw came back
  without its back view (drawn again). With 19 generations left: the undercut, mullet and half bun kept and given the
  bangs-only pass (`<id>-bangs`, the twin tails' words, `bangs-mask.png` x 14–47 y 24–37); the long waves, pixie and
  curls back on their fringe versions (natural bangs already, Codex fine). 11 calls, about 66 generations: **PixelLab
  at 1.3 for the month.** Weak still, for next month: the mullet's bangs read nearly level in dark brown; the
  undercut's buzzed band goes tan in blonde.
- The owner then of the space buns ("แก้ทรงนี้ด้วย"): its redraw's bangs were cut level too, and no generations were left
  for a bangs pass: it is back on its fringe version (parted tapered locks), at no cost.
- **Trying them on locally** (the owner, 2026-10-25 night): "ชุดนี้ลองแล้ว เหมือน detail แปลกๆ", "หมวกมีหลายใบที่เก็บรายละเอียด
  ไม่ดี", "แว่น รายละเอียดไม่ดีเลย". Drawn against built: the outfits and the glasses are in the game pixel for pixel as
  PixelLab drew them (plain: the outfit template's "Simple bold shapes, no fine pattern" was taken to the letter; the
  glasses are a few pixels across an eye of seven); the hats were not: `--prune` had eaten the cowboy's and the sun hat's
  brims, the bear hat's ears were hollow, and where the model kept the head's outline under a hat in much the hat's
  colour the lay-back left a hole the outline showed through, a ring over the hat. `pl-doll.mjs unhead` now fills, for a
  hat (`dh`, or `--fill`), a cell the hat has on both sides and any gap it closes all round, in the picture's own
  colour; ten hats laid again without `--prune`. **Owed next month (his choice: open now, redraw then):** the ten shop
  outfits ×2 and the eight glasses redrawn with words for shading, folds and highlights (not "simple bold shapes"),
  about 290 PixelLab generations (or about $4–5 by gen.mjs, which needs credit and BUDGET raised).
- **The necessary first, by gen.mjs** (the owner, 2026-10-26: "ตอนนี้มี credit openai อยู่ 1.12 usd ช่วยแก้ไข เรื่องที่จำเป็นก่อน"):
  the eight glasses (the two auction sets' among them), the skeleton outfit both genders (a Halloween thing on sale
  now) and the long waves (f16) drawn again the Doll 2 way, on make-items.mjs's templates (`ONLY=` the ids) and
  prompts/hair.txt, the PixelLab sheets kept in `work/out/pl-v1/`. New words in items.json: opaque shades whose
  lenses hide the whole eye, outline and lashes included (the star shades had shown the eyes' outline under them), a
  skeleton with a rib cage, spine and pelvis ("three bars" before), the tutu's sitting words after the farmer's skirt;
  the long waves on both sides and down the back, its bangs in uneven pointed locks. **Codex read every call** (four
  batch reads, 2026-10-25-16-56-18 … 17-05-59): its words taken for the masquerade (the feather on one side), the
  eye patch (one eye), the pumpkin glasses, the heart shades, the women's skeleton from behind and the waves' back
  view; the star shades corrected at the source and read again; four keys given `key` words (the whole opaque lens,
  the whole patch, the mask's every part). **Watch out:** `make-items.mjs` writes every item's prompt file whatever
  `ONLY` says, so Codex's words copied over a prompt are lost if it runs again: copy them after. 34 calls, $0.618
  (the ledger $39.388 of $45; about $0.50 of the account's credit left). In the game: the skeleton reads as a
  skeleton standing, sitting and eating; the lenses hide the eyes; the waves are full front and back.
- **Pixel bugs under the hats and at the neck** (the owner, 2026-10-26, trying them on: "หมวกใหม่หลายใบยังมีบั๊คล่างหมวก",
  then "นอกลายตัดเส้น ลบออกให้หมดเลย ส่วนข้างในถมสีให้เต็ม" with the bad spots circled). Several causes, found with
  `UNHEAD_DEBUG` and `checks/piece-look.mjs`: (1) PixelLab paints the forehead under a brim a few shades off our skin, so
  it passed every skin test and came in as hat: the lay-back now learns the model's own skin tones from the cells that
  touch the face left as it was (front only: the back has no face, and a hat's colour touches the bare nape there),
  takes off what it reaches of them, then a few cells further into darker shades (never lighter: straw is as light as
  skin); (2) the older "skin grown past the head's edge" rule took a straw brim's cells beside the head (the sun hat's
  slits): not used for hats now; (3) **the atlas builder aligned a key to its sheet by the first of several equal shifts,
  two cells up and left**, which cut the aviator cap two rows low, onto the forehead: a tie now goes to no shift, for
  laid things only (the old hats' keys are drawn apart and keep the old rule: checked, all unchanged); (4) small
  skin-hued bits outside the dark outline (ear tips) go, a slit two cells wide with hat on both sides fills, an enclosed
  gap fills; (5) neck things kept the mannequin's grey top drawn again (the camera laid a grey shirt over the doll's
  own): a grey over the grey top at nearly its lightness, and reddish skin over its skin, are left out.
  `checks/hat-bald.mjs` 0, `hair-crown` clean, every hat and neck thing looked at alone and on dolls with short and long
  hair, front and back. Left, unseen in the game: a few cells under the chin in some neck pieces, which the face always
  covers.
- **The ears and the ring drawn again, and no bands** (the owner, 2026-10-26: "ช่วยแก้ไข หูหมี หูจิ้งจอก ที่คาดผมหนวดผึ้ง วงแหวนเทวดา
  แนะนำให้ gen รูป ออกแบบใหม่ดีกว่านี้", then "ไอเทมที่เป็น band ที่คาดหัว ตอนใส่ไม่ต้องขึ้นมาเป็น band เลย ขึ้นมาแค่หูสัตว์ ก็พอ"):
  bear ears, fox ears, bee antennae and the angel's ring by gen.mjs on the cat and bunny ears' words, each read by Codex
  (its words: a broad solid band, opaque to the outline; the ring a broad open oval with a gap above the head; never the
  word "halo"), 16 calls, $0.29 (about $0.07 of the account's credit left). Then **items marked `ears` in items.json
  (bear, fox, cat, bunny ears, the antennae, the horns) lose their band in the builder**: what stands farther from the
  drawing's own head than the band's thickness at the crown's middle is an ear, each kept down to the head's top in its
  own columns, its foot and cut sides closed with the piece's outline. Hair things also lost, in the builder: specks a
  quarter of the largest piece or less (eye spill, which showed on a blink), one-cell dark lines (a head outline drawn a
  cell larger: the fan pin's arc), reddish skin peeled in from the outside (never a hole inside a fox ear or a hibiscus);
  and in the lay-back, skin painted over the head's own outline. Left: the tiara's band shows a strip of skin inside it
  (an older item; closed inside the band, so peeling from outside does not reach it).
- **Ears set onto the head** (the owner, 2026-10-26: "หูมันดู ลอยๆ ไม่ติดกับหัวตัวละคร ช่วยแก้ไขหน่อย ยกเว้น วงแหวนนางฟ้า"):
  with the band cut away, each ear of an `ears: true` thing kept only what stood off the head, cut at the crown's
  height, so the ears floated over a head that curves down at the sides. The builder's ears step now keeps each ear's
  own shape (what stands off the head, the rows below it only where they are as wide as an ear and no lower than an ear
  that round would reach: its top plus its width) and sets the whole ear down onto the head by the least gap between
  its foot and the head's surface. Two tails this exposed went with it: the bear ears' band side under the left ear
  (eight cells wide, it passed the wide-row test) and the bunny ears' band side right under the foot; and a lone cell
  like none of its neighbours inside an ear takes their colour. The angel's ring is not an `ears` thing and floats as
  drawn. Looked at on dolls with short, long and spiky hair, front, back and sitting (`work/shop-mock/ears-zoom9.png`),
  alone at 6x, and in the dev game at desktop and phone size; hole check whole, `checks/hat-bald.mjs` 0 of 56.
- **Ears from the back, into the hair** (the owner, 2026-10-26, a shot of the fox ears from the back: "ด้านหน้าผ่าน แต่
  ด้านหลังลอย แบบนี้ไม่ได้"): from the back the ears are drawn with a flat foot on the crown, and the head curves away
  under each ear's outer half (nine cells under the fox's): the band filled that gap. Filling it over the hair failed
  twice (a base cut off at the scalp hung as drips; one stopped where a hair usually ends came to a point like a speech
  bubble's tail), so an ear that floats from the back now goes **before the hair**, whole, with its base carried on down
  into the head in its own colour column by column: a piece of its own, `under` in the atlas, drawn by
  `lib/town/pixeldoll` after the face and before the hair. Each hairstyle's own outline then crosses the ear where it
  comes out. A hairstyle that rises far over the head from the back (the pineapple, the big spikes) hid the ears, so the
  atlas records each hairstyle's `lift` (its middle height over the skull under the ears, less four, at most eight) and
  the game raises the back ears by it. Only floating ears do this: an antenna's stalk already reaches the head and stays
  over the hair (behind a big hairstyle its ball looked stuck on). The front is untouched: every front piece, hat and
  hairstyle compares pixel for pixel with the build he passed; the five back views changed (fox, bear, cat, bunny,
  horns). Looked at on all 35 hairstyles from the back (`work/shop-mock/sweep-*-z.png`) and in the dev game at desktop
  and phone size; the black cat ears behind the big spikes stay hard to see.

## The next limited sets, five colours, an aura and a title (2026-10-31)

The owner asked for the next auction's sets to be plainly more special than shop clothes, then for five colours chosen apart on every limited piece, an aura at rest and walking, and a title with its own motion for each set, the first round's winners to get them as a surprise, none of it seen trying on in the shop. 77 calls, $1.50 (`gpt-image-2.5-sunburst`, low, 1536x1024); the ledger then stood at $44.71 of $55 (`BUDGET` raised in a commit of its own). PixelLab had 1.3 generations left, so all of it is the Doll 2 way, `make-items.mjs`.

- **`moonkeeper`, `mapleregent`** and their head things (`moonlanternhat`, `maplehat`, `moonmask`, `maplemask`, `lanternpin`, `maplecomb`). The first drawings stayed inside the body's outline and read as formal wear with gold trim (Codex's word and the owner's): kept in `work/out/next-sets-plain/`. Drawn again so that each breaks the outline, a crescent collar, a flaring mantle and a belt lantern, a mantle and a cape of broad maple leaves.
- **`shapes`, `more`, `moreFront`, `seat`** (new in items.json and make-items.mjs): an item's own sentence in place of the template's "Simple bold shapes", which came out plain on the shop's outfits: four hard-edged tones, metal catching one bright pixel. Size words go only in the walking sheets' `more`: in `back` they reached the eating sheet after "no front details" (Codex).
- **Back sheets came out larger than the mannequin** (7 to 27 percent on the canvas; measure them against `d2-mannequin-back` by each figure's box). Drawn again with the front sheet as a second reference for the design alone (`-2.txt` prompts): 312 to 333 wide where the mantle reaches past the arms, and about the mannequin's height. The first tries are in `work/out/next-sets-v1/` and `next-sets-v2-1/`.
- **`holes`** (new in items.json, `build-pixel-atlas.mjs`): a mask with open eye holes drops what lies within a cell of the base's violet eyes. A key cannot tell the drawn eyes from the mask's rim, and they would have shown violet over any other eye colour. The maple mask's two halves come apart at the bridge in the cut; looked at alone at 6x, not yet on a doll at close range.
  - **Cut again, 2026-11-04** (the owner: "ช่วยแก้แว่นของ costume ใหม่ทั้งสองชุดหน่อย มันดูบั๊คแปลกๆ"). Dropping all within a cell of the eyes ate both rims, and the gold and bronze read as skin to the other rules, so live the moon mask came apart below the eye with gold specks on the cheek and the maple leaves floated among specks. No picture drawn again: a `holes` mask is now what its drawing changed on the face near the key, closed in; the holes grown from the base's eyes through what is eye or face; below the brow the face left unchanged on the edge and little patches in the face's skin peeled off (above it only specks, as the leaves' highlights are close to skin); lone cells, one-cell tails and pieces under a fifth of the largest (joined side by side, not by a corner) dropped, in turn, twice; each hole's edge in the deepest shade of the mask's own hue, and shading a little redder than that hue brought into it, so every colour of the five moves it (live, the silver moon kept 29 brown cells). The maple's glasses rims are a broken cell-thin line at this size in the drawing, so they went with the specks: the maple is its two leaves. Checked: every other piece of the atlas pixel for pixel the same as before; the two alone at 14x, on dolls in raw keys and with a dark skin and green eyes (no peach or violet left), no lone cell, the moon one piece and the maple two; in the game on desktop and phone with three colours each (`scripts/town-masks.mjs`); Codex's look twice (the first found the moon's loose lower-right rim, a stray pixel and the maple's bridge specks; the second none).
- **`icons-limited-aura-a`** (with `icons-fx-b`, `{ range: [7.6, 8.2] }`, built alone into `public/town/limited/` and `lib/town/limited-aura-art.json`): a pumpkin spirit twice, a bat twice, a maple leaf twice. On the coarser grid (15.36) they were 13 cells against a doll of about 85, and pixels twice the doll's.
- **Colours are not pictures:** lib/town/limited holds each design's hue bands, lib/town/pixeldoll moves a piece when it readies it, skin never moves. A limited thing's colours are appended entries of its list (`dyeOf`, `dye`, `dyeSet`), so a look carries them as any other index; only ever append. **A band must take what the thing is really made of:** the Pumpkin Wisp Monarch as drawn is an orange body, not the "violet coat" its words ask for.
- **The aura and the title are code** (components/town/limited-aura, limited-title): they go with the outfit alone, on a copy really won (the owners the auction answers), never `a.info.trying`. Light is over the night's dark through the map's own `toolLights`, and the burning part is drawn again over the dark, clipped at the ground so that it never covers the name under the feet.
- `scripts/town-limited.mjs` shoots all of it (each set standing and walking, day and night, the colour rows at 1280x860, 384x730, 360x640). Codex read every batch (runs 2026-10-31-10-07-29, 10-13-52, 10-21-58, 10-24-51, 10-30-24), its code check and its look at the screen found what the commits say.

## The casino's reels: the evercold (2026-10-27)

Aqua's big prize, the evercold (the FC's name for the coming expansion: its poster's ice crystal), a fifth symbol on
the casino's reels (v299). One call, $0.0191 (`gpt-image-2.5-sunburst`, low, 1536x1024, drawn once; the ledger then
stood at 2,881 calls and $39.842 of $45). Prompt `prompts/icons/icons-casino-a.txt`, on the owner's ICON SHEET template
with its closing sentence, `work/out/scene-icons.png` for the reference.

- **`icons-casino-a`**: one tall ice crystal with the gold star of a rare thing (`reelEvercold`), a stack of coins with
  one on its edge (`reelCoins`, the pair's coins back), cherries, a gold bar and a potato with a face (`reelCherry`,
  `reelGold`, `reelPopoto`: the code-drawn reel symbols of lib/town/casino-symbol-art drawn the town's way, for the owner
  to choose whether to take them), and a cluster of three ice crystals with the star (`reelEvercoldB`). The reels use the
  single crystal: the cluster was tried first and Codex's look in the game (2026-10-27) found its tips running together
  at a marquee's and a cabinet window's 12 to 16 screen pixels, where the single crystal keeps its shape. Codex also
  advised drawing the cherries, gold bar and potato from this sheet for one look (the seven stays code-drawn: the
  template forbids numbers): the owner's to choose. Cut on its finer grid (8.0): on the coarser (16.6, which
  `icon-pitch2` gives first) the crystals and the coins broke into pieces.
- **Its own small picture**: `ICONS_ONLY=icons-casino-a ICONS_PUB=<tree>/public/town/casino ICONS_JSON=<tree>/lib/town/casino-reels.json
  node build-icons.mjs` (256x41, 2.7 KB): the town's atlas is not touched, and only the casino's pages ask for it.
- **Drawn with `NO_REVIEW`**: Codex's weekly limit was thought used up until 2026-10-27 13:32 (the reason is in the
  ledger); Codex looked at the sheet in the game afterwards (above).
- In the game: the reels of the sheet, the cabinet windows and the marquee over a machine, 1280x860, 384x730, 360x640
  (`scripts/town-casino-db.mjs`).

## The casino's lever (2026-10-27)

The owner: "เปลี่ยนการกดปั่นเป็นการ ดึงคันโยกโดยเปลี่ยน UI ให้เหมือนเครื่อง slot machine จริงๆ", a mock passed ("ภาพโอเคแล้ว"). One call,
$0.0194 (`gpt-image-2.5-sunburst`, low, 1536x1024, drawn once; the ledger then stood at 2,884 calls and $39.937 of $45). Prompt
`prompts/icons/icons-casino-lever.txt`, on the owner's ICON SHEET template with its closing sentence, `icons-casino-a` for the
reference (the casino's own line).

- **`icons-casino-lever`**: the lever's brass mount with its socket (`leverMount`), and its arm in five poses, upright,
  tilted towards the viewer, the ball face-on, tilted down, hanging down (`leverUp`, `leverTiltUp`, `leverFront`,
  `leverTiltDown`, `leverDown`), each with its brass cap at the pivot. The tilted two lean left, so the ball swings in over
  the cabinet: not mirrored, so that its shine stays at its upper left as in the other poses. Cut on 8.42 (the reels' 8.0
  beside it; on 16.8 blocky): the upright arm 14x41, the mount 17x26. Built with `icons-casino-a` into the casino's own
  picture (`ICONS_ONLY=icons-casino-a,icons-casino-lever`, 256x64, 4.6 KB). Each pose's pivot (its cap's middle) is read off
  the cut piece and kept in components/casino/CasinoLever (`ARM`, `MOUNT`), which lays each arm by it on the mount's
  socket at 2 screen px to one of its own.
- **Codex's read** (fix): an arm on a 16 by 16 grid would be too small for a lever as tall as the cabinet, and the
  poses might be drawn at different sizes. Its words for one pixel scale, the same ball and cap, the tilted ones
  shorter not larger, were taken into the list; its 22 by 72 pixel frames in place of the template's grid were not
  (ART_WORKFLOW forbids sizes in pixels), so the call was drawn with `NO_REVIEW` saying so. It came out at 41 tall,
  82 screen px: enough beside a cabinet of about 140.
- The cabinet round the reels, its lights and the strips the reels turn on are the code's (casino.css, CasinoReel,
  lib/casino's `reelView`): lights are always code, and the faces on the strips are the reels' own pictures.
- In the game: `scripts/town-casino-lever.mjs` (1280x860, 384x730, 360x640: dim with no Casino Coins, at rest, half
  way, all the way down, the reels turning, after).

## The casino's lucky seven and the Casino Coin (2026-10-27)

The owner: "วาดไอคอน Casino Coin และวาดรูปบนวงล้อ 4 รูป (7, เชอร์รี่, ทองแท่ง, popoto) ใหม่ให้เป็น pixel art แบบเดียวกับเกม ทำเลย". One
call, $0.0193 (`gpt-image-2.5-sunburst`, low, 1536x1024, drawn once; the ledger then stood at $39.956 of $45). Prompt
`prompts/icons/icons-casino-b.txt`, on the owner's ICON SHEET template with its closing sentence, `icons-casino-a` for the
reference.

- **`icons-casino-b`**: the slot's lucky seven (`reelSeven`: red, a gold rim inside the outline), the Casino Coin's chip
  (`casinoChip`: deep red, cream rim stripes, a gold ring, a potato face), a stack of three (`casinoChips`, not used yet),
  and the cherries, the gold bar and the potato drawn again (`reelCherryB`, `reelGoldB`, `reelPopotoB`). Cut on 8.0, as
  icons-casino-a (on 16.7 blocky): the seven 25x30, the chip 30x30. The reels now draw all five faces from these drawings
  (lib/town/casino-symbol-art's `DRAWN`), the four from this sheet (drawn with the seven, at one size), the evercold from
  icons-casino-a; below 16 px (the room's cabinet windows) the code's own 8x8 minis, which keep their shape there.
  icons-casino-a's cherries, gold bar and potato stay in the picture as a second choice.
- **Codex's read** (fix, "first try as written: likely"): the template's closing "no numbers" against the seven; its one
  change rewrote that closing sentence, which ART_WORKFLOW keeps, so the call was drawn as written with `NO_REVIEW`
  saying so. The seven came out whole.
- Built with icons-casino-a and icons-casino-lever into the casino's own picture (`ICONS_ONLY=icons-casino-a,
  icons-casino-lever,icons-casino-b`, 256x74, 7.9 KB). The picture before it is kept in public/town/casino for pages
  opened before the push.

## The giants over their whole 2x2 on the map (2026-10-27)

The owner: "ผักยักษ์ จะกินที่เท่าไหร่ ช่วยขยาย ภาพให้เต็มพื่นที่นั้นจริงๆ". The farm drew a giant at a plant's scale (0.62), 45 to 58
map px across, where its 2x2 is 128. No call: the same drawings (`icons-giantcrop-a`, `-b`, `icons-wide-e`) are cut again on
their own grid, 4, from copies named `icons-giantmap-a`, `-b`, `-c` in `work/out` (the bag's and the book's stay on 8), and
built alone into a picture of the farm's own, `public/town/giants/icons-<hash>.png` + `lib/town/giant-map.json` (256x1707,
89 KB, ten pictures 134 to 188 wide): `ICONS_ONLY=icons-giantmap-a,icons-giantmap-b,icons-giantmap-c
ICONS_PUB=<tree>/public/town/giants ICONS_JSON=<tree>/lib/town/giant-map.json node build-icons.mjs`. TownFarm fetches it
when a giant is first drawn (the bag's picture, at the same size, until then) and draws each crop at the scale that spreads
its ripe picture across two tiles, no taller than 150 map px (`GIANT_WIDE`, `GIANT_TALL`, `GIANT_FOOT`): 0.65 to 0.85 map
px to one of its own, the farm's own pixel size. In the game: the five ripe and three young, apart and side by side,
1280x860 and 384x730, before and after.

## A giant pulled out together (2026-10-27)

The owner: "ทำให้มีมินิเกมเล่นหลายคน ช่วยกันดึงผัก ... ทำ UI gameplay ออกมาดีๆได้เลย" (he had topped up the OpenAI credit for it).
Four pictures in two calls, $0.0749 (`gpt-image-2.5-sunburst`, low, 1536x1024, each prompt read by Codex first); the
ledger then stood at 2,883 calls and $39.899 of $45. Prompts `prompts/scenery/giant-pull-game.txt` (the MINI-GAME SCENE
template) and `prompts/icons/icons-giant-pull-a.txt` (the ICON SHEET template, with Codex's words for the pit: "seen from
the front and a little above, its round opening appearing as a low horizontal oval").

- **`scene-giant-pull-game`** (N=3, `BG=opaque`, with `pasture-game-shear` for the style): a vegetable garden seen from
  the side and cut away, its lower third the bed's earth in layers with roots only at the edges, a low mound of loosened
  soil in the middle of the ground line, a fence, crop rows and two bean poles behind, sky above, the middle above the
  mound kept open for the giant. **The second is chosen** (`-1`..`-3` kept): its earth the plainest in the middle and
  its mound the clearest, the space over the mound open; the third was the crispest (50% of its edges on the grid) but
  speckled its earth with blue-grey dots, the first coarser (240x159) with stones under the middle. Cut to its true
  pixels by `build-mine-scene.mjs` with `SCENE=scene-giant-pull-game NAME=giant-pull` (266x177, 30 KB):
  `public/town/giant-pull-<hash>.png`, components/town/TownGiantPull's `SCENE`. The board draws the giant's own atlas
  picture (`giant<Crop>B`, 73 to 94 wide) at one of its pixels to one of the scene's (both about 6 canvas px to a pixel
  as drawn), its foot on the mound (y 112), and rocks it by shifting each row a whole pixel.
- **`icons-giant-pull-a`** (with `icons-farm-d`): a loop knot of hemp rope (`pullKnot`, the board's and the buttons'
  sign), four soil clods flying apart (`pullClods`: the board cuts the four lumps apart and throws each its own way), a
  snapped pale root (`pullRoot`: its two halves fly apart), a dust puff (`pullDust`, a slip), a pair of work gloves on a
  rope (`pullGloves`, on the pull buttons and the helper's offer), a pit in the earth (`pullPit`, where the giant stood
  once out). Measured freely 12, cut on its half (6.0, the scene's own 5.8): 27 to 43 px. Built alone into a small
  picture of the board's own (`ICONS_ONLY=icons-giant-pull-a ICONS_PUB=<tree>/public/town/giant-pull
  ICONS_JSON=<tree>/lib/town/giant-pull-art.json`, 256x40, 4.4 KB): the town's atlas is not touched.
- In the game (the dev test room against the stand-in with v307, two windows: the grower at 1280x860, a helper on a
  phone at 384x730 and 360x640): the call, the join, the go, the pull and the giant out.

## A giant fish landed together, the leaf roll and the shaken branch (2026-10-27)

The owner's OK of 2026-10-27 to the boards' mocks and the species lists (members said fishing and insect catching were
"not fun, not rich"). 28 calls, 42 pictures, $0.788 (`gpt-image-2.5-sunburst`, low; the ledger then stood at 2,913
rows and $40.744 of $45). Every call read by Codex first (four batch reads, 2026-10-27-17-01-16, -17-12-02, -17-25-22),
or drawn with `NO_REVIEW` giving the reason. Prompts in `prompts/icons/icons-giant-fish-*`, `icons-leafroll-*`,
`icons-bark-bugs-*`, `icons-catch-falling-a`, `giant-fish-pieces-e`, `-f`, and `prompts/scenery/giant-fish-*`,
`unroll-game*`, `shake-*` (the scratch writers were make-prompts*.mjs in the session's scratchpad: the owner's
templates with their closing sentences).

- **`icons-giant-fish-a` … `-d`** (with `icons-band-fish-a`): the twenty giants, five a water, each the sixth a thing of
  the board (`giantSteak`, `fishBook`, `giantPost`, `giantBoil`). Codex's words taken: each giant keeps its own long,
  slender or deep silhouette with a big head and old features. Not taken: a 48 by 32 grid in place of the template's
  16 by 16 (ART_WORKFLOW forbids an asset's size in pixels; drawn with `NO_REVIEW` saying so). **`-a` was drawn three
  times**: the sailback carp came with no sail and read as the bronze buffalo beside it, twice; the third (one
  enormous triangular fin, "as tall as the fish's body is deep") is kept, the first in `work/out/giant-fish-a-v1/`.
  Cut on 5.3 to 6.1: 31 to 54 wide, as the band fish.
- **`icons-leafroll-a`, `-b`, `icons-bark-bugs-a`, `-b`** (with `icons-band-insects-a`): the boards' twenty-one insects,
  the leaf roll and the twig with two beetles (the map's markers), the folded sheet. Codex's words taken for the
  lacewing's and the dew moth's wings (solid pale cells: the cutter drops what is half see-through). Cut on their true
  grids: the weevils 5.79 (35x46; the giraffe-neck and the hazel weevil 68 and 72 tall, neck and snout), the moths
  4.78 (48x46), the bark insects 8.0 (21 to 32 wide).
- **`icons-catch-falling-a`** (with `icons-items-bd`): a twig, a leaf, cherry petals, a dry leaf, cedar needles, a tuft
  of silk, for what falls from a shaken branch.
- **The fight's water, `scene-giant-fish-town`, `-creek`, `-headwater`, `-pool`** (N=3 each, `BG=opaque`, with
  `scene-forest-game-mound` for a top-down board with a plain middle): Codex's words taken, ripples and edge things
  kept to the outer tenth, no stones on the headwater's bed. Chosen with `checks/cut-look.mjs`: town 2 (its planks
  across, the crispest, 81% of a cell one colour), creek 1 (the plainest middle; 2 had pebbles showing through),
  headwater 3 (the crispest, 1 had foam specks), pool 2 (the cleanest foam band; 3 softer). 273x182 by
  `build-mine-scene.mjs` (`SCENE=scene-giant-fish-<water> NAME=giant-fish-<water>`).
- **`scene-unroll-game`** (N=3, with `scene-forest-game-floor`; 2 chosen, the finest grid, 5.0, near the water's 5.6)
  and **`scene-unroll-game-open`**, an in-place edit of it (N=3; Codex: the full-size scene as the edit's base): 3
  chosen, its background moved least (3.0 of 255 against 3.1 and 3.5). Its own grid gave 314x209 where the closed roll
  is 306x204, so it is cut on the closed one's (`SIZE=306x204`, new in build-mine-scene) and nothing jumps when they swap.
- **`scene-shake-game`** (N=3, with `scene-giant-pull-game`; 3 chosen: the narrowest trunk, the most open sky, 79%).
  **`scene-shake-branch-cherry`, `-cedar`, `-oak`** and **`scene-shake-sheet`**: each one wide piece on nothing at the
  scene's own grid (6.1), the branch growing out of the trunk at the left edge (the board bends it by whole-pixel
  columns).
- **The fight's pieces.** Drawn first three a sheet at the scene's pixel size (`prompts/scenery/giant-fish-pieces-a` …
  `-d`): they came out twice the size the board needs (a carp 123 of the scene's 181 rows). **`giant-fish-pieces-e`,
  `-f`** draw them again on the ICON SHEET template, six a sheet: the fish seen from above as swim pairs (tail one
  way, the other; Codex's registration words and "fully opaque sprites"), the net, a boulder, two flat stones, the
  rod's tip. Cut on 5.65 to 6.08 against the water's 5.63: carp and catfish 31x50, sturgeon 44x94, eel 31x86, hoop
  40x43. `pairs: 2` (new in build-icons: only the first two pairs are frames).
- **Built:** the icons onto the town's atlas (`ICONS_ONLY=… ICONS_APPEND=1`); the pieces, branches, sheet and falling
  things into the boards' own picture, `public/town/catch/icons-<hash>.png` + `lib/town/catch-art.json`
  (`ICONS_ONLY=giant-fish-pieces-e,giant-fish-pieces-f,icons-catch-falling-a,scene-shake-branch-cherry,…
  ICONS_PUB=<tree>/public/town/catch ICONS_JSON=<tree>/lib/town/catch-art.json`).
- In the game: the giant fish board in two tabs of the dev town (scratch `giant-run.mjs`), 1280x860, 384x730, 360x640.

## Plants that fill their ground, and the gold mutation (2026-10-31)

The owner, a mock for the plan: Quality makes a crop fill its square of plots at checkpoints (2x2, 3x3, 5x5, 7x7), one single plant, "ขนาดเท่าแปลงปลูกผักเลย ไม่เอาดีไซน์ที่ มีพืชเขียวๆออกมาคลุมให้ครบ แต่เป็นต้นเดียว ทั้งแปลง ของจริง", the small differences by code. 16 ledger rows, $2.185 (`gpt-image-2.5-sunburst`, low, N=3 for each large sheet). Prompts `prompts/scenery/giant-*`.

- **Kept:** `giant-pumpkin-7d` (the first of three: the squattest, its belly lowest, so that it covers the bed's corners; 90% of a cell one colour), `giant-carrot-7d` (first: 84% of its edges on the grid, the second try of the carrot's words after 7, 7b and 7c read as a pumpkin or lay flat), `giant-daikon-7d` (first: 82%), `giant-cabbage-7d` (third: 94%), `giant-taro-7d` (first: 92%). All on 3456x2304, true grid 8, 396 to 420 wide. `node build-scenery.mjs --set giants --out <tree>/public/town`: `giants.json`, 199 KB, fetched when such a plant is first drawn.
- **Not kept:** `giant-pumpkin-7`, `-5`, `-3`, `-7b`, `-5b`, `-3b`, `giant-carrot-7`, `-7b`, `-7c` (a pumpkin among spreading leaves and vines: the owner turned the leaves down) and `giant-pumpkin-5d`, `-3d` (own drawings of the smaller squares: one drawing a crop scaled by the code looked as good).
- **Read by Codex:** the first prompt (run 2026-10-31-07-13-00-art-9964). Its look words taken; an asset size in true pixels and a rewrite of the closing sentence not taken (ART_WORKFLOW). The rest drawn with `NO_REVIEW` giving that the template was read and only the plant differs.
- **On the map:** a picture is drawn as vertical strips, each at the depth of the square's near edge in its column, so that a member beyond an edge stands in front of it. A member behind its body is seen through a round window. Taps fall on the ground: 9 of 9 plots hidden behind a whole-bed plant reached at 1280x860, all those on the screen on the phones.
- **Gold** (components/town/gold-plant.ts): a metal ramp over each pixel's lightness, soil kept by a flood from the picture's foot; shine, stars, a flash, motes and a warm ground light are code. CPU not measured yet.
- **Steps** (his word, the same day): 1×1 to 7×7 one side at a time, one drawing a crop scaled by the code, a little larger inside a step by Quality and never as large as the next (lib/town/giant-sizes.test.ts). Outlines passed by him as they are.
- **In the game:** `scripts/town-size-mock.mjs` (`PANELS=1`, `MAP=1`, `FILM=<dir>`). Codex on the sheets: the vegetables' thick outlines and larger pixels than the grass read as enlarged illustrations, the taro most; shown to the owner, not redrawn (he asked for it exaggerated).
- **Young, while it swells** (the real build, the same day): `giant-pumpkin-7a`, `giant-carrot-7a`, `giant-daikon-7a`, `giant-cabbage-7a`, `giant-taro-7a`: in-place edits of each `-7d` (its own full-size sheet the only reference), only the skin's colours changed, one draw each, $0.027 a call, $0.133 in all (and $0.027 for a first pumpkin with yellow flecks that read as stuck-on squares: `work/out/young-first/`). Read by Codex (run 2026-10-31-10-31-20-art-48596): its "exactly the same framing" and "no additional ground" rewrites of the closing sentence not taken, ART_WORKFLOW keeps the owner's; the five then drawn with `NO_REVIEW` saying so. Cut at 396 to 420 wide, within 11 pixels of the ripe piece on every side (grid 8, the daikon 7.97), so the swap on ripening does not jump. `bigPumpkin7A` etc. in `--set giants`: `giants.json`, 390 KB, still fetched only when such a plant is first drawn.
- **BUDGET:** main's 55, raised by another session the same day, was enough (ledger $44.67 after these).
- **In the game:** `scripts/town-grow.mjs` plays the whole of it at the three sizes in the trial: the inspector's button, the panel, the press, the young plant, the pull's board short of hands, with a crew of eight and under way, the sale, the dig alone, the gold told, an animal's card.

## A plant grown over its ground stands on its square (2026-11-01)

The owner: "ตรงตามพื้นที่ของตัวเองแบบเป๊ะๆ", and "Gen รูปใหม่ก็ได้ถ้าจำเป็น". No new picture was drawn: the same `big<Crop>7*` are lifted off the square's front corner by `GROWN_LIFT` (lib/town/giant-sizes), measured on their own pixels, and drawn as wide as the square at most. `node checks/grown-fit.mjs <tree>` reads every drawing and says whether it stands inside; run it after any new drawing of these. They cover 78 to 83 in 100 of the square: a round thing leaves a wedge at the front corner. Only a drawing whose underside follows the two front edges would fill that.

## The lotus-leaf boat, the familiars that move, the cloud ram's saddlebag (2026-11-04)

The owner: "ช่วยแก้บั๊คของสิ่งนี้ ให้ใช้งานได้จริง Gen ภาพใหม่ ให้ UI ดีขึ้นด้วย" (the fishing line's lotus-leaf boat, and with it
the familiars that hopped as one still icon), "นางฟ้าของสายช่วยเหลือ Gen ภาพให้มันดีๆ ใช้หลายเฟรมได้", and a pack on the
cloud ram (his reference: a pack sheep loaded with bags). Nine calls, $0.173 (`gpt-image-2.5-sunburst`, low, each drawn
once); the ledger then stood at $44.881 of $55. Codex read all eight of the first batch in one run
(2026-11-03-18-01-29-art-38268): three `send`, five `fix` (its words copied over three prompts; for `icons-fam-pairs-b`
and `-e` its batch words were applied at the source and the two drawn with `NO_REVIEW` saying so), and the ram's edit
alone (2026-11-03-18-34-48-art-44188, `send`). No PixelLab (1.3 generations left).

- **`lotus-boat`** (PROPS ON THE MAP, 3840x2160 on Codex's word: a sign three characters tall does not fit 1280; with
  `d2-starter-front` for the scale and `scene-pier-2` for the wood): the dock's signpost, the boat at rest (a round lotus
  leaf, its rim curled, a petal sail furled on a bamboo mast, a lotus bud lantern), the same boat with the sail open,
  the jetty, three lotus pads, a lotus. `node build-scenery.mjs --set boat --out <tree>/public/town` (`boat.json`,
  24 KB, grid 5.25; lib/town/boat-art.ts fetches it). **The sail's leaf came out a few pixels narrower** than at rest:
  `BOAT_SAIL` in build-scenery makes `boatLeafSail` the resting hull with only its top 89 rows (sail and mast, the
  masts in the same columns) from its own drawing, so nothing jumps as it sets off. Codex's look in the game: fits the
  map's scale and palette, riders inside the leaf; worth fixing, the leaf's broad smooth shading against the map's
  textured pixels (shown to the owner, not drawn again).
- **`icons-lotus-boat`** (`scene-icons` for the reference; 8.0): the boat's bag icon in place of the code-drawn one
  (`ICONS_REPLACE`), the ram's pack (`ramPack`), and the boat panel's step icons (`boatDock`, `boatOar`, `boatAnchor`,
  `lotusBloom`).
- **`icons-fairy-a`** (`icons-familiars-a`): the helpers' garden fairy (famGardenMender) in six frames, four wing beats
  and two of her mending, cut on the finer grid (6.58: on 12.5 her eyes ran together) and laid on each other by her body
  (`frames: 6`, new in build-icons: `pairs` for longer loops); `also` makes `famGardenMender` itself her first frame, so
  the bag and the book show her in place of the code-drawn one.
- **`icons-fam-pairs-a` … `-e`**: two frames for fifteen familiars (`<id>A`, `<id>B`, `pairs`), `a` to `c` with a strip
  of their own atlas icons for the reference (`work/out/ref-fam-pairs-*.png`), `d` and `e` drawing the five reward
  familiars anew (dwarf, beaver, forest guardian, water spirit, river dragon; `also` replaces their code-drawn icons).
  Codex: keep the head and torso the same in both, only limbs and appendages move. Cut on 9.48 (a), 5.44 (b: on 11 the
  mandrake's and frog's eyes went), 4.61 (c: on 9.5 the bat's), 8.0 (d, e). The map plays them (Town.tsx `petLoop`).
- **`ram-pack-edit`**: an in-place edit of the ram's two base frames at 6x (`work/out/ref-ram-pack.png`) with a leather
  saddlebag on the near flank and the far one's edge from behind, nothing on or behind the saddle (it seats two).
  **`node pasture-ram-pack.mjs <tree>/public/town --look <png>`** finds where the edit lies, keeps the cells that
  turned into leather, brass and their outline (pieces of eight or more) and lays them on each of the eight walking
  frames where that frame's saddle is, then writes the sheep's picture again (the frames themselves are PixelLab's and
  are not drawn again). A first cut skipped every cell that had been saddle leather and lost the bag's top: it does not.
- In the game: `scripts/town-boat.mjs` (1280x860, 384x730, 360x640), `scripts/town-ram-pack.mjs` (the pack, the ram
  beside and ridden, the fairy and three others following).

## The cloud ram's flock in the game (2026-11-09)

The owner: more than two on a cloud ram is a bug the members like, keep it, "แกะของเจ้าของตัวใหญ่ขึ้น คนที่มาขี่ ได้นั่งแกะตัวเล็กๆ
พอมีคนนั่งเยอะๆ มันจะเป็นฝูงแกะ น่ารักๆ", "บางคน สุ่ม จะได้นั่งบนก้อนเมฆแกะ เหมือนเป็นเวทมนของแกะวิเศษ", then of the mock pictures
"อยากให้คนชิดกันกว่านี้ คนที่เป็นคนนั่งตัวใหญ่ นั่งไม่ตรงอาน", and "ทำทั้งหมดได้เลย". No picture drawn for it here (0 calls): every
frame is the specials previews' kit (branch `specials-art`, b1fed6c6 and the places re-solved in ffb4fd00; their prompts and
costs are in that branch's entries for rounds 2 and 3).

- **`node build-scenery.mjs --set flock --out <tree>/public/town [--flock <kit dir>] [--seats <flock-seats.json>]`**
  (flock-frames.mjs; by default `docs/plans/specials/kit` and `docs/plans/specials/previews/flock-seats.json`): `flock.json`,
  `flock-<hash>.png` (1024x1340, 443 KB, fetched the first time a ram is ridden: lib/town/flock-art.ts). The big ram
  (`fl_big_<SE|NE>_stand`, `_walk_<0-5>`), the lambs in white, cream and pink (`fl_lamb_<w|c|p>_<SE|NE>_stand`, `_walk_<0-5>`,
  `_graze`), the cloud sheep (`fl_cloud_<SE|NE>_<0-5>`), the pops (`fl_pop_<SE|NE>_<out|in>_<0-5>`), each front view's head
  again (`<frame>_head`, laid over its rider so the legs go behind it) and the full flock's icon (`fl_full`, the kit's
  `icons/flockFull.png`, for the control that cannot be pressed). Every piece stands on the kit's anchor (its feet), and the
  json's `seat` is where its rider's hips go against that, frame by frame; the game lays a sitting doll by its hips (front
  (-6, -7), back (3, -5) of its own pixels). The cloud is stood at the seats' `lift` (12 and a quarter of its drawn bob),
  not the 35 to 65 it was drawn floating.
- The places (eight walking, eight at rest, each facing) are written into lib/town/flock.ts from flock-seats.json.
- In the game: `scripts/town-flock.mjs` (1280x860, 384x730, 360x640; a real friend asked on, passengers who are not there for
  3, 6 and 8, the full flock both ways, the ninth let down); `town-animals.mjs ram` and `town-ram-pack.mjs` count 1, 3, 6
  and 8 riders.

## The farming line's gift icons drawn (2026-11-07)

The owner: "พู่กันช่วยทำ icon ใหม่ ให้ดูดีขึ้น" (the rank-8 cross-pairing brush, one of add-reward-icons.mjs's code-drawn icons: a flat stick with three green squares, no outline). One call, $0.0198 (`gpt-image-2.5-sunburst`, low, 1536x1024, drawn once); the ledger then stood at 3,027 rows and $44.901 of $55. Prompt `prompts/icons/icons-farm-gifts-a.txt`, on the owner's ICON SHEET template with its closing sentence, `work/out/icons-mining-a.png` for the reference (the drawn gifts: the miner's lamp, the bat, the sack).

- **`icons-farm-gifts-a`**: three designs of the brush, the giant seeds (rank 7) and the pollen seal (rank 9) drawn again, and the reference's sack to hold the size. **The third brush is packed as `thingCrossBrush`** (`ICONS_ONLY=icons-farm-gifts-a ICONS_APPEND=1 ICONS_REPLACE=1`, the worktree's `ICONS_PUB`/`ICONS_JSON`): a slim brush with a golden pollen tip standing between a pink and a sky-blue flower whose stems cross behind it, what the gift does and still a brush at 22 px. The first (a diagonal brush, its tip golden with pink and blue) is the other choice; the second (a round brush half pink, half blue) read as an ice cream at 22 px. The seeds and the seal were `_` names at first, offered; **packed on his word the same day** ("เอา", 2026-11-07) as `thingGiantSeeds` and `thingPollenSeal` in place of add-reward-icons.mjs's code-drawn two (43x50, 39x46; a plump pale seed with a sprout beside a small pouch; a jar of golden pollen under a red wax seal). Cut on its finer grid (5.65; the brush 39x52): on 11.6 the pixels were blocky and the seal's flower a blob.
- **Codex read the prompt first** (run 2026-11-07-07-28-42-art-23204, `fix`): its words taken, the first brush's flowers as pink and blue patches on its bristles (two flower heads would widen the tip into a bouquet at 22 px), the third's bow removed and its brush in front of the flowers.

## The specials in the town's atlas (2026-11-10, branch `specials`)

The 28 special products and the six habit kinds, drawn as previews on branch `specials-art` (2026-11-09, its README entries
above this one there) and accepted by the owner ("นอกนั้นเห็นด้วยกับ claude"; the round-2 dandelion and whole fleece "ผ่าน"),
built under the atlas with no new picture: `ICONS_ONLY=icons-special-a,icons-special-b,icons-special-c,icons-special-d,icons-special-e,icons-special-fix-a,icons-special-habit-a ICONS_APPEND=1`,
with the worktree's `ICONS_PUB`/`ICONS_JSON` and the shared `work/out` as `ICONS_SHEETS`. Sizes as the previews': eggs 28x35,
duck eggs 22x27, locks 28-30x31, the cows' 23-31 x 31-44, the legends 25-27 x 37-39, the round-2 dandelion 34x42 and fleece
33x39, the habit signs 25-33 x 24-29. **`-c` is cut by a new `spans` option of build-icons.mjs** (each cell given to the span
of its own column, pxlib's `spansOf`: its dandelion touches the rainbow lock by a corner); its dandelion and `-e`'s fleece are
`_` there, `-fix-a`'s round 2 taking their names. No call, no cost. The round strip borrows the atlas's own for what is not
a habit sign: the sky's band icons, `plotSprout` (the garden), `sweetTimothy` (the meadow), `lotusBloom` (the pond),
`sheepFeed` (in the barn all round), `waterRain` (rain) and `fxLeaves` (strong wind).
## Previews: special produce, its dishes, new buffs, the pounding and rolling boards, the stretchy cloud ram (2026-11-09)

The owner, of a design idea patch: "ช่วยลองทำรูปของแต่ละอย่างขึ้นมาก่อน ผมจะยืนยันให้ทำอีกที แต่ขอดูรูปก่อน". **Previews only:** nothing is in
the town's atlas, `public/` or the game; the icons were cut into a scratch atlas (`ICONS_ONLY=… ICONS_PUB=work/specials/pub
ICONS_JSON=work/specials/pub/atlas.json`), the scenes by `build-mine-scene.mjs work/specials/scenes`. 23 calls, 29 pictures,
$0.557 (`gpt-image-2.5-sunburst`, low; each read by Codex first); the ledger then stood at 3,050 rows and $45.458 of $55. The
sheets for the owner are `docs/plans/specials/previews/` (branch `specials-art`, not committed: contact sheets and mocks).
The scratch scripts that cut, checked and laid them out are in `work/specials/js/` (`make-specials-prompts.mjs` wrote the
prompts on the owner's templates with their closing sentences).

- **`icons-special-a` … `-e`** (ICON SHEET, each with the pasture sheet of its family for the reference: eggs-a, eggs-c,
  wool-a, milk-a, eggs-b): the 28 special products, hens', ducks' (with the blank recipe paper), sheep's, cows', and `-e` the
  four legends with the star beside the live ember egg and golden wool as `_` fillers. Every egg keeps the family's one
  silhouette (Codex's rule of 2026-10-20), so the brief's long wind-runner egg and drop-shaped first-rain egg are markings on
  it. Cut at 7.64, 9.90, 8.17, 8.00, 8.29: eggs 28x35 (b's 22x27, beside rainEgg's 21x27). **`-c` cannot be cut by even
  columns**: the dandelion's drifting seed touches the rainbow lock by one corner, and its head's middle falls in the lock's
  column (`split` sliced the cloud tuft onto the horn; `near` left the dandelion empty): for the preview it was cut by the
  scenery builder's spans, each cell to the span of its own column (`work/specials/js/cutc.mjs`). A real build needs that
  sheet's two drawn apart, or the builder taught spans.
- **`icons-special-dish-a`, `-b`** (eggs' dishes, `icons-pasture-dish-a` and `-c` for the reference): ten dishes, the three
  legend feast dishes with the star; `-b` was the trial. Cut at 8.0.
- **`icons-special-buff-a`, `icons-special-habit-a`** (`icons-items-m`, buffCalm and buffKeen, for the reference): five buffs
  and the cooking-together seal; six habit kinds. Cut at 7.73 and 8.01.
- **`scene-pound-game`, `scene-roll-game`** (MINI-GAME SCENE, N=3, `BG=opaque`, `scene-town-game-worktable` for the
  kitchen's palette, the words top-down): **pound 2 chosen** (the crispest, 68% of its edges on the grid; the whole rim and
  the widest plain bowl inside the board's 4:3; 245x163 at 6.24), **roll 3** (the whole board inside the 4:3, the dough the
  plainest; its 6.45 matches the mortar's; 2 was crisper, 5.27, but its board runs off the 4:3 sides). The others kept.
- **The boards' pieces**: `icons-pound-a2` (chillies and garlic at three stages; **`icons-pound-a` drew each in its own
  little stone bowl**, which cannot lie in the drawn mortar: drawn again saying the ingredient alone), `-b` (lemongrass,
  shallots), `-c` (the hard lump, a splash, the pestle, the finished blend), all cut at 8.0; `icons-roll-a` (two tears drawn
  as the opening only, flour puffs, a sprinkle) at 7.10, with the chosen roll scene for the reference; **`scene-roll-pin`**
  and **`scene-roll-mat`** (one wide piece each, the scene for the reference; the mat N=3 on Codex's word, 1 chosen: the
  crispest, an even rice face and a clear nori border, 202x129 at 5.56). The pin came out twice the dough's width (255 at its
  own grid 5.89): **cut on twice its grid** (11.97) it is 125x20, the dough's width at the board's pixel size, still crisp.
- **The stretchy cloud ram** (`ramkit-*`, 3840x1280, each an in-place edit of a canvas that keeps the live ram's own base
  frame at 6x on the left, from `ref-ram-pack.png`, as the scale's check): the kept ram cut back to 131x108 against its
  native 130x104 at 6.00. A front piece (head, shoulders, a seat), three middle lengths each on its own legs with a seat,
  a rear piece (tail), each whole with its outline closed, laid back to front with a sixth overlapping (SE: tail to head,
  NE: head to tail), so any length is the same pieces. **`ramkit-se-a` drew the middles from behind** (a row of sheep rumps
  behind a side-on head, the front without a seat, the tail on the wrong end): kept, drawn again as **`-se-a2`** with every
  piece's side view in words. `-se-b` the other step of the walk (edit of `-a2`), `-se-face` the front piece alone (cropped
  at its drawn size) with surprised-proud and determined (tongue out, ears flopped) beside it: drawn at 8 to the pixel, cut
  there its kept piece is 108x115 against 105x107; `-ne-a` the kit from behind (the live NE frame kept, `-a2` the second
  reference). The mocks seat the real Doll 2 sitting frames as Town.tsx seats a ram's riders (RAM_LIFT, the doll at 0.67, the
  ram at 1.05 x 0.5 x 0.959 map px to its pixel), one rider a seat, the face by the load (1-2 content, 3-5 surprised, 6+
  determined), at game zoom 2 and 4.
- **Codex's reads**: run 2026-11-09-12-06-01-art-49048 (the first fourteen: nine `send`; `fix` taken for `-special-c`, the
  dish sheet's legends simplified, the seal's emblem; `-e` fixed at the source and read again, -12-08-18-art-38340, `send`);
  the first ram kit -12-09-54-art-41596 (`fix`: its sizes in the asset's pixels said relatively instead, ART_WORKFLOW, read
  again -12-11-11-art-15520, `send`); -12-15-55-art-41292 (the bowl-less sheet, pin, roll pieces `send`; the mat and the ram's
  second try `fix`, taken); -12-21-40-art-12448 (the walk step `fix` taken, the faces and the back view `send`).
- **Checks**: every cut piece over magenta at 8x with enclosed clear cells marked (`work/specials/js/bugcheck.mjs`,
  `holelook.mjs`): no half-clear cell; what is apart is the legends' stars, the moon over the lucky hearts, flour dots and the
  dandelion's seed; enclosed clear cells are drawn gaps (handle loops, between blades, raindrops, two chillies, the splash's
  drops, a ram's legs).
- **Codex's look at the sheets** (find runs -12-36-09-find-24400 for A, -12-36-47-find-28228 for B to E): must-fix, by its
  word, the paper (a boat, as asked), the dandelion (a sunflower), the whole fleece (bread rolls), the sesame pudding (a
  rock), the cake's height, the aroma sign (a flame), the food habit (crops), the smooth pastes (sweets), the mortar mock's
  pieces as icons, and the long ram's repeated saddles and legs (joined sheep rather than one fleece); left for the owner to
  judge before any redraw (his rule).

### Round 2: the flock, and the redraws he accepted (2026-11-09, the same day)

The owner, of round 1: the stretchy ram is dropped ("เอางี้ดีกว่า แกะของเจ้าของตัวใหญ่ขึ้น คนที่มาขี่ ได้นั่งแกะตัวเล็กๆ พอมีคนนั่งเยอะๆ มัน
จะเป็นฝูงแกะ น่ารักๆ", with a walk of several frames), then "และบางคน สุ่ม จะได้นั่งบนก้อนเมฆแกะ เหมือนเป็นเวทมนของแกะวิเศษ"; and four of
Codex's must-fixes redrawn, with the mortar's stage pieces. 20 calls, $0.412 (each read by Codex first); the ledger then
stood at 3,070 rows and $45.869 of $55. Previews only, as round 1 (`-r2` files beside round 1's).

- **The live ram kept on the canvas as the ruler.** `bigram-se-a` (the live SE base frame at 4x as the reference, "one and
  a third times as large") came out right in design but 216x177 at its grid (4.00), 1.66x: kept as the other choice.
  **`bigram-se-a2`** is an in-place edit of a 3840x1280 canvas with that frame kept on the left: the ruler cut back to
  127x101, the big ram 161-168 x 126-136, 1.3x at the live ram's own pixel size. Every sheet after it keeps a ruler: the big
  ram from behind (`bigram-ne-a`, the live NE frame kept, 150-165 x 160-165), the lamb (`lamb-se`, `lamb-ne`, the live ram
  kept, "two thirds as long": 79-86 x 65-79), the cloud sheep (`cloudsheep-se`, `-ne`), and the pops' second tries
  (`lamb-pop-out-2`, `-in-2`, the walking lamb kept: the first tries drew the lamb 120x98, 1.47x, and are kept).
- **Six-step walks**: the big ram's stand and steps 1-3 on one sheet, steps 4-6 an in-place edit of it with the legs swapped
  (`bigram-se-b`, `bigram-ne-b`), as stag-walk was made; a lamb's stand and six steps on one sheet. **The lamb's cream and
  pink** are in-place edits of the white sheets (`lamb-se-cream`, `-pink`, `lamb-ne-cream`, `-pink`), the tufts and tails
  in the new colour on Codex's word; on the back view Codex asked to turn the heads away (it read muzzles), not taken: cut and
  enlarged no eye shows, and turned heads on two colours only would not match the white; read again with that reason, `send`.
- **`cloudsheep-se`, `-ne`**: the magic ram's spell, a sheep-shaped cloud a rider sits on, a six-frame bob loop of smooth
  lavender-shaded lobes, a closed happy eye, puffy ears, wisps for legs and two sparkles (its shadow is code).
- **`icons-special-fix-a`** (with `icons-special-c`): the dandelion as a seed ball, the whole fleece as a pelt with the star,
  the sesame pudding glossy on a plate, the aroma as steam from a cup; cut at 7.15. **`icons-pound-d`, `-e`** (with the chosen
  mortar board for the reference): the twelve stages flatter, a one-pixel outline, lit from the upper left like the bowl, the
  pastes wet smears with grit; Codex's 32 by 32 grid and containment sentence taken, its "about six canvas pixels per art
  pixel" not (ART_WORKFLOW), read again, `send`. Cut at 5.33 (the third of 16 fits at 0.78): 34-40 x 45-54, the board's own
  pixel size, four clusters to the bowl.
- **Checks**: two walk frames had enclosed see-through cells (1 under the big ram's belly, NE step 5; a 4-cell slit by the
  pink lamb's far ear, SE step 4) and six mortar pieces 1 to 9 cells where two bulbs or chunks meet: closed by
  build-scenery's own rule (`closeSmallHoles`, patches of up to 8 cells take the commonest colour round them;
  `work/specials/js/fillholes.mjs`, `fillatlas.mjs`); what stands apart is the cloud sheep's sparkles and the pops' cloud bits.
- **The flock stills** (`work/specials/js/flock-mock.mjs`): the owner on the big ram, the passengers two by two behind it
  with a seeded jitter, each lamb on its own walk frame, one cloud seat at 3 passengers and two at 6 and 8; a seat placed so
  that anything nearer covers a farther rider's head is pushed back until a gap of 3 map px clears it.
- **Codex's look at the sheets** (find run -13-26-48-find-40844): resolved, the fleece and the aroma; partly, the pudding (a
  dark hat on a saucer still); not, the dandelion (a golden flower still); must fix, the lemongrass and shallot pastes (soft
  patties) and the paste's perimeter in the mock (a sticker); the ram, lambs, cloud sheep and flock no must-fix (worth fixing:
  the cloud sheep without its float reads as a smooth sheep, mid-pop silhouettes, the owner's seat near the neck). Shown to
  the owner before any redraw.

### Round 3, part A: the flock made ready for the build (2026-11-09, the same day)

The owner, of round 2's flock: "อยากให้คนชิดกันกว่านี้ คนที่เป็นคนนั่งตัวใหญ่ นั่งไม่ตรงอาน" (the riders closer together; the owner
sat on the big ram's neck, not its saddle), and a fluffier, higher cloud sheep; the flock builder asked for a grazing frame
and a flock icon. 8 calls, $0.168 (each read by Codex first); the ledger then stood at 3,078 rows and $46.037 of $55.

- **The kit** (`docs/plans/specials/kit/`, committed: `kit.json` and every frame at its native pixels;
  `work/specials/js/kit-r3.mjs` writes it): the big ram SE/NE (stand, w1-w6), the lambs SE/NE in white, cream and pink
  (stand, w1-w6, graze), the cloud sheep SE/NE (f1-f6), the pops out and in SE/NE (f1-f6). Cut the scenery builder's way
  (the sheet's grid, 64 colours, figures by spans, `closeSmallHoles`). Each frame has its **anchor** (the pixel on the ground
  point: across, laid on the stand by the body so it does not jump sideways; up and down, its own hooves on the ground, so
  the body and saddle bob), its **seat** (the big ram: the dip of the saddle's top between cantle and pommel, on the seat's
  own columns, a strap down the flank being no part of it; a lamb: the top of its cloth; the cloud: its top's middle), and in
  front views a **head** picture to draw over the rider. Every frame checked: no hole, no half-clear cell; what stands apart
  is the cloud's sparkles and puffs and the pops' cloud bits.
- **`docs/plans/specials/previews/flock-seats.json`** (committed): every mount frame's anchor, seat, lift and draw order
  (mount, rider, head), the seated doll's hip point (front (-6, -7), back (3, -5) of its own pixels from its anchor, measured
  on its shorts), and the eight walking and eight resting places per facing in town px from the big ram's feet. Each place
  was solved (`work/specials/js/flock-r3.mjs`): from a two-by-two pattern right behind the ram (at rest round it), a seat
  steps back, outward or both, whichever covers fewest faces, until nothing nearer covers more than 4 town px of a farther
  rider's face (the head's eye and mouth rows, not the hair), the seat tried as a lamb and as the cloud's every frame at once
  (an envelope). The cloud as drawn floats 35 to 65 of its pixels over its ground line, a bob of 30: the data gives a gap of
  12 and a quarter of the drawn bob ("a gap of a few pixels plus a gentle bob"), the drawn lift beside it.
- **`cloudsheep-se-2`, `-ne-2`**: in-place edits of the cloud sheep's sheets, fluffier (a scalloped edge of small billows,
  loose puffs) and lifted. Codex's words taken, its lift in sprite-grid pixels said relatively (ART_WORKFLOW).
- **`lamb-pop-out-ne`, `lamb-pop-in-ne`**: the pops from behind, the back-view lamb kept as the ruler. The pop-out showed
  the lamb's face from frame 3; **`lamb-pop-out-ne2`** corrects it in place (Codex stopped a full redraw and gave that way).
- **`lamb-graze-se`, `-ne`**: the three stands on one canvas, each lowered to graze in place. **The model drew the lambs at a
  coarser pitch than the ruler beside them**: cut at 4 they were a fifth larger than their stands; cut on their own grid
  (5.4) they match, and that is what the kit holds.
- **`icons-flock-a`** (with `icons-pasture-gift-a`, the live ram's icon): the whole flock, the ram with three lambs, a
  lamb's head, the cloud sheep, a lamb popping out; cut at 6.32 (on 12.5 the faces went), `docs/plans/specials/kit/icons/`.
- Previews: `E-flock-r3-1x.png`, `-2x.png`, `E-owner-saddle-r3.png`, `E-parts-r3.png`. One face edge is still touched in the
  front-view rest (a passing cloud frame).

### Round 3, part B: the sixteen new mini-games, backdrops, pieces and mocks (2026-11-09/10)

The owner wanted to see the new game scenes before they are built (brief `brief-art-r3.md`, part B): for each game a
backdrop (N=3, one chosen), a sheet of its moving pieces (once), and a desktop 1280x860 and phone 384x730 mock at a moment
mid-play, the one input shown by a drawn hint and a miss as the game would draw it. **46 calls, $1.499** (every prompt read
by Codex first): 18 backdrop calls of three draws, $0.983 (16 games, and two redrawn below), and 28 piece sheets,
$0.516. The ledger then stood at 3,124 rows and **$47.536 of $55**.

- **Backdrops** (`prompts/scenery/g01-cut` … `g16-knit`, on the owner's MINI-GAME SCENE template, an existing board of the
  line as the reference; batch 1 (g01-g08) adds the 4:3 crop sentence to the opening paragraph, batch 2 (g09-g16) its own
  crop paragraph; g01, g07, g09, g10, g14 are Codex's texts). Chosen with `compare3` (cut-look's numbers: grid, cells, one
  colour a cell, edges on the grid): g01 draw 2 (crispest, 74% on the grid, the block whole in the window), g02 draw 2
  (later replaced), g03 2 (dome and mouth framed, the counter clear), g04 3 (crispest, 56%, the biggest firebox), g05 2
  (crispest, 73%, the largest pan, its handle in the window), g06 2 (centred; draw 1 too fine, draw 3 coarse), g07 3
  (crispest, 60%, the grill whole, open sky), g08 2 (**the call returned two images, not three**, charged $0.037; draw 1
  crisper but off-centre), g09 2 (the jar centred), g10 3 (crispest, 64%, the burner centred, a plain wall), g11 2 (the gate
  inside the window), g12 2 (the barn gate centred, the fences framing), g13 1 (crispest, 59%, the widest plain middle),
  g14 1 (later replaced), g15 3 (crispest, 60%), g16 3 (crispest, 57%, armchair and fireplace framing). The other draws are
  kept as `-1/-2/-3` in work/out.
- **Pieces** (`prompts/scenery/g01-pieces`, `g02-tiers`, `g03-tray`, `g04-logs`, `g05-cakes`, `g05-brass`, `g08-bowls`,
  `g09-crock`, `g10-wok`, `g11-animals`, `g13-churns`, `g14-pressparts`, `g15-strands`, `g16-needles` on a 3840x1280 row
  with the chosen backdrop as the reference; `prompts/icons/g02-buns`, `g03-pastries-a/-b`, `g04-flames`, `g06-pot-a/-b`,
  `g07-grill`, `g09-veg`, `g10-food`, `g11-hand`, `g12-herd`, `g16-loops` on the ICON SHEET template). Cut by
  `work/specials/js/cut-pieces.mjs`: the sheet's grid (icon-pitch2's rule; a grid over 9 is taken at its half when that fits
  at all, the boards' scenes being 5 to 6.5), 64 colours, figures by spans, `closeSmallHoles`. Codex's fixes that gave
  sizes in the asset's pixels were said relatively and read again (ART_WORKFLOW).
- **A slip of mine, caught by the gate**: the pieces writer first wrote `g13-churn`, `g14-press`, `g15-spin`, `g16-knit`
  over the scene prompts of the same names. The pieces were renamed (`g13-churns`, `g14-pressparts`, `g15-strands`,
  `g16-needles`), the scene prompts restored (their stamps matched the passed reads) and g14-g16's scenes drawn then.
- **Two redraws, found by laying the pieces on their boards**: the steamer's tiers came out 80x46 board pixels, and the pot
  sat 88 pixels from the top, so three tiers and a lid could not stack: **`g02-tiers2`** (flat, Codex's own fix: a fifth as
  tall as wide, the lid's knob counted) came out 80x37, still too tall, so **`scene-g02-steam2`** puts a narrower pot low
  (draw 1 chosen: crispest, 63%, the pot nearest the tiers' width; the stack's lid now touches the board's top). The cheese
  press drew a screw press whose crossbeam left 33 pixels over a 50-wide mould: **`scene-g14-press2`** is a wide mould on a
  bench with plain wall above (draw 3: crispest, 52%, a grid like the other boards'; draws 1-2 cut at 7.3) and
  **`g14-pressparts2`** fits it (weights a quarter, a third and a half of the mould).
- **Checks**: every piece used, `bugcheck`: no stray cell, no hole that is a bug; what is flagged is drawn (a weight's ring,
  a loop's eye, the shrimp's curl, the brass pan's hanging hole) or loose by design (crumbs, smoke wisps, bubbles, the
  splash's drops, the broken strand's two ends, the pet's dotted ring).
- **Cut-ready art**: `docs/plans/specials/games/<gNN-name>/` (committed): `scene.png` at its true pixels and every piece at
  its native pixels; `games.json` gives each sheet's source, grid and piece sizes. Not in it: `g02-tiers` and
  `g14-pressparts` (replaced). `g09-crock` (the fermentCrock) is drawn larger than the board's jar (135x203 on a 192-high
  board); `g05-brass` matches the board's iron pan and can lie over it.
- **Mocks** (`work/specials/js/mock-games.mjs`, not committed, `docs/plans/specials/previews/G-<n>-<name>-desktop.png`,
  `-phone.png`, `G-all-phone.png`, `G-all-desktop.png` by `contact-g.mjs`): the round-2 frame (title chip with the tool's
  atlas icon, close, the 4:3 board, a progress bar and result slots, one button for the oven's turn, a chip for the
  cleaver's portions); hints from the live icon atlas (hand1, hand2, hand3, grab, chevron turned), at the board's pixel.
  Codex read each contact sheet once (`find --see`, medium). The phone sheet: 5 games passed, 11 fixes about readability
  (a separated wedge, darker buns, the tray's hot ends and landing gap, chevrons beside the pancake, food kept off the
  scum, the hint on a plain wedge, chevrons at the chilli, a snort at the cow's wrong spot, the stray at the far fence,
  chevrons by the churn's handle, the curd low under the heavy weight with the whey from that edge), all made. The desktop
  sheet after them: 10 passed; of the 6 fixes, 8 (an unmixed rice lump), 9 (a dotted drop line under the chilli), 12 (the
  stray's dust) were made; 11 (the desktop sheep shows the found spot, the phone cow the miss), 15 (the twist direction)
  and 16 (the next loop, the dropped stitch) are left for the owner's eye.

### Round 4: the new dishes' pots (2026-11-10)

The owner passed round 3 whole ("ผ่านหมดครบ Push เลย"). The stage-3 build wants a pot for each of the ten new dishes,
the way the kitchen and the feast table show a dish. **`icons-special-pots-a`, `-b`** on the pasture pots' template
(`icons-pots-p` for the reference, the same clay pot, only the food differs), the food as the accepted dish icons have it
(the sesame pudding as its accepted redraw). The doc names three legend feast dishes, the 4-cook village dishes of the H
specials (phoenixBake, pearlBroth, milkyWayCake), so sheet b's pots 2-4 are those centrepieces: richer colours, more
highlight pixels and the rare pots' small golden sparkle star; its last two are `potCustard` and `potStarPudding` redrawn
only to hold the style, thrown away. 2 calls, $0.039, each read by Codex first (both sent as written). Cut on 5.84 like
the pasture pots (43 of their pixels wide, as the live ones); sheet b's pots were drawn handle to handle, so it is cut with
`split` (each cell to its own column). The three steam puffs and the sparkle star stand apart as on the live pots; no hole,
no half-clear cell. The firefly custard's fireflies came out as two faint yellow-green marks.
- **`g09-crock2`** (the jar-packing game's fermenting crock): the first came out 135x203 on a 192-high board, as "about
  as tall as the jar". Said now as the jar's share of the canvas (two thirds of its height, a third of its width), it
  cut to 96x137 on its grid (6.98), the scene's jar being about 95x132. The phone mock `G-09-jar-phone.png` lays it where
  the jar stands (one of the jar's ears still peeks out at its right: the crock board wants its own backdrop or the jar
  taken out of it).
- **`g16-stitches`** (the knitting game's live stitches, on the pieces template with the knitting scene for the reference;
  the round-3 `g16-loops` icons read as pink sausages): one strand of yarn over a needle stub, the needle through the
  loop, the legs crossed once; white, cream, pink, sky, gold, rainbow. Cut on 8.36 (its own pitch: only 18% of its 2x2
  blocks are one colour), 56-57x66, larger than the fifth of the scene asked for and than the old 37x40: on the board two
  stitches to a needle. The ply twist asked for did not come out; the eye of each loop is a drawn gap. In the kit in
  place of the loops; `G-16-knitting-*.png` re-made with them.
- 2 calls, $0.036, both read by Codex first and sent as written.
- **`icons-golden-dandelion-a`, `-a2`** (the coordinator: the builder sows `goldenDandelionSeed` as a rare flower): on
  the helper plants' grow template (`icons-farm-d`), the young plant with buds, the plant in bloom with seed clocks and
  the picked flower, the marigold's three redrawn beside them as anchors (cut, they come out the live marigold's size,
  so the scale is the crops'). The first drew the seed clocks cream; **-a2** is that sheet edited in place to golden
  clocks, as the seed is (Codex's fix to the edit: "no ground other than the existing soil mounds"). Cut on 5.26:
  `growGoldenDandelionA` 41x51, `growGoldenDandelionB` 49x67, `goldenDandelion` 32x51. **build-icons.mjs gains
  `fill`**: build-scenery's closeSmallHoles for an icon sheet (a see-through speck of 8 cells or fewer that the figure
  closes in on takes the commonest colour round it); three specks of 1-2 cells were filled here.
- **Feast-table overlays** (`docs/plans/specials/feast/`, committed, with `feast.json`): `feastGoldenCloth`
  (wholeGoldenFleece laid as the cloth for 24 h) and `feastCushions` (cloudFluffTuft, one cushion a seat, three a bench),
  each the size of the editor sprite it lies on, drawn with that sprite's transform. Made as in-place edits of the hall's
  `dining-table` and `kitchen-bench` art themselves (`prompts/scenery/feast-golden-cloth`, `feast-cloud-cushions`; the
  sprite laid x3 and x4 by nearest on the canvas, `work/out/ref-dining-table-x3.png`, `ref-kitchen-bench-x4.png`) and cut
  out by `work/specials/js/overlay-cut.mjs`: each k x k block read back to one of the sprite's pixels, laid where the
  unchanged legs agree most (shift -1,0 and 0,0), the overlay what changed in the new thing's colours with the outline
  touching it, specks under 12 gone, see-through patches it closes in on filled from the edit's own pixels. Codex fixed
  the cushions to a quarter of the seat with bare wood between. `feastlook.mjs` lays a table and its benches as the map
  does.
- **Codex's look at the round** (`docs/plans/specials/previews/F-round4.png`, not committed): the pots, the young and
  picked dandelion, the cushions and the crock's size pass. Fixes it asks, **for the owner to see first, not redrawn**:
  the stitches still read as thick tubes (narrower strand, fibre shading, over and under at the needle), the fleece reads
  as quilted padding (irregular curls, quieter areas, deeper shadow under the hanging edge), and the golden seed clocks
  read as solid yellow flowers (fine radial seeds round a darker centre).
- Round 4 in all: 8 calls, $0.150; the ledger then stood at 3,132 rows and $47.687 of $55.

### Stage 3 built into the atlas (2026-11-10, branch `specials-uses`)

No picture drawn: the round's sheets cut into the atlas with ICONS_ONLY and ICONS_APPEND (ICONS_SHEETS at the shared
work/out): `icons-special-dish-a`, `-dish-b` (the ten dishes; the sesame pudding is `-fix-a`'s round 2),
`icons-special-buff-a` (the five buffs and `sealTogether`; the aroma buff is `-fix-a`'s round 2), `icons-special-pots-a`,
`-pots-b` (`split`), and `icons-golden-dandelion-a2` (`fill`): 29 icons. The feast overlays are served as
`public/town/town2/feast-golden-cloth-bd41b020.png` and `feast-cushions-01f9578f.png` (the hashes their content's), drawn
by lib/town/town2-art with the hall's dining tables' and benches' own strips while laid.

## The animal book's cover (2026-11-10, branch `animal-book`)

The owner, of the village's animal book in the bag (its cover was the line's `cowBell`, out of place beside the drawn
books): "วาดปกใหม่". One call, $0.0194 (`gpt-image-2.5-sunburst`, low, 1536x1024, drawn once); the ledger then stood at
3,133 rows and $47.706 of $55. Prompt `prompts/icons/icons-animal-book-a.txt`, on the owner's ICON SHEET template with its
closing sentence.

- **The reference** is `work/out/ref-animal-book.png`: `fishBook` and `gardenNotebook` cut from the town's atlas and laid at
  6x on a 1536x1024 canvas (scratch code), the barbel's sparkle star that `fishBook`'s cut carries left out. The prompt asks
  every icon to be one thick closed book at those two books' three-quarter angle, spine at the left, page edges along the
  lower and right sides, lit from the upper left, as large as they are.
- **`icons-animal-book-a`**: four designs and the reference's two books drawn the same only to hold the size (`_` names):
  a barn red cloth book with gold corners, a gold cow's head stamped on it and a small brass cow bell on a strap below it
  (**packed as `animalBook`**); a cowhide book with a brown leather spine; a red book with a gold horseshoe and a feather
  in its pages; a red book with a hoof print (it read as a coffee bean). The first was taken because it is the fish book's
  own kind of cover (cloth, gold corners, a gold stamp of the line's animal) and keeps the line's cow bell; at the bag's
  38 px its head and horns read, at the open book's 24 px it is a red book with a gold mark beside the blue fish book. The
  cowhide is the plainest "animal" at the smallest sizes and the other choice (rename it in `build-icons.mjs`).
- **Codex read the prompt first** (run 2026-11-10-05-00-16-art-37420): `send`, first try as written likely; its word for
  after: compare the candidates at 22 and 38 px on the card's dark green, the book body as large as the fish and flower
  books despite the bell.
- **Which grid.** Measured freely 15.97 with its third fitting (5.32): cut on 5.33 (`range: [5.25, 5.4]`), crisp; on 8 the
  outline went jagged. `animalBook` is 41x49 (the bell adds the lower rows); the bag draws its longer side at 38, so the
  book body stands about 32 px, between the fish book's and the farm book's.
- **Into the atlas** with `ICONS_ONLY=icons-animal-book-a ICONS_APPEND=1` and the worktree's `ICONS_PUB`/`ICONS_JSON`;
  `components/town/TownAnimalBook` passes `icon="animalBook"`.
- **Checks**: `work/specials/js/bugcheck.mjs` on all four designs: one piece each, no hole, no half-clear cell. It also
  found two faults in the covers already live, not touched here: `fishBook` carries the mistveil barbel's sparkle star as a
  37-cell piece apart at its upper left (its sheet's fifth icon cut into its column), and `gardenNotebook` (from
  `icons-garden.png`, drawn outside gen.mjs) has 838 half-clear cells and a one-cell hole.
- **In the game**: `scripts/town-animal-book.mjs` (51 PASS) at 1280x860, 384x730 and 360x640, the bag's books and the open
  book's header, with the covers at 1x and 4x as the bag draws them.

## The second auction round's last fixes: the moon lantern hat from the front, the maple mask bolder (2026-11-14)

The owner, trying the round's two sets in the dev town the day before it closes (15 Nov 20:00): "ชุดนี้ ตอนหันหลังเป้นอีกหมวก
แก้ไขด้วย" (the moon lantern keeper had no hat from the front, the hat from behind) and "ปรับส่วนแว่นตาให้ดีขึ้น ตอนนี้เห้นไม่ชัด
เท่าไหร่" (the maple mask). Two calls, $0.037 (`gpt-image-2.5-sunburst`, low, 1536x1024); the ledger then stood at $59.487 of $65.

- **`wear-moonlanternhat-front` was never built** (live since 2026-10-31, the back only). Its sheet draws each figure's
  lantern touching the next figure's brim, so frames 1 and 2 were one shape, given to frame 2, and the walking frame a hat
  is cut from had nothing ("nothing found" in the build's log). No new picture: pxlib's `figures` now cuts a shape that
  crosses two frames' middles at its emptiest column between them. The atlas built again had every other piece pixel for
  pixel the live one; `checks/hat-bald.mjs` 0 of 60; on dolls front, back, sitting, eating.
- **`da-maplemask-front`, `dak-maplemask-front`** drawn again (the first kept in `work/out/maplemask-v1/`): a bronze mask of
  two leaves with thin copper rims, near the skin's peach, whose rims the holes cut dropped as specks, so only two small
  leaves showed. Now a solid burgundy domino mask with a thick gold rim and a solid band over the nose, an orange maple
  leaf at each outer corner (items.json's words; Codex read it, run 2026-11-14-08-05-26-art-37140, `send`; the key on the
  key template with `NO_REVIEW` giving that). **`holes: "bold"`** (new in items.json and build-pixel-atlas): for a mask in a
  deep strong colour, a cell of that colour is never the eye's outline nor the face left as it was, and its holes are only
  where the drawing shows the eye (where it drew the rim over the base's eye, the rim stays: it carries no eye colour). Cut
  with the old rules the far eye's lower rim went and its hole lay open. The moon mask keeps the old rules (308 cells, as
  live). The atlas against the live one: two pieces differ, the mask and the hat above.
- In the game: `scripts/town-auction2.mjs` (both sets, both genders, as winners by night, 1280x860 and 384x730; the men's
  maple and moon in all five colours at 1280x860).

## Previews: two Loy Krathong limited sets, three themes drawn (2026-11-14)

The owner: "ชุดทำชุดใหม่ theme ลอยกระทง 2 theme ทำรูปให้ผมดูก่อน ที่จะทำจริงด้วย". **Previews only**, nothing built. Six
calls, $0.119 (`gpt-image-2.5-sunburst`, low, 1536x1024, each drawn once); the ledger then stood at $59.606 of $65. Prompts
`prompts/doll2/preview/pv-<id>-front.txt`, written by a scratch script on make-items.mjs's outfit template (its opening,
the limited sets' `shapes` and `more`, its closing sentence), with the head thing on the head for the look only ("Nothing
on the head" becomes the hat for the men, a long hairstyle and the hair piece for the women): in production the outfit
and the head pieces are drawn apart, as for every set.

- **`pv-lotuskrathong-front`, `_f`** (a lotus raft keeper: a collar of layered rose-pink lotus petals flaring past the
  arms, a cape of banana leaves with folded points, a lotus crown with a candle; the women a lotus-petal skirt),
  **`pv-skylantern-front`, `_f`** (a sky lantern bearer: lantern-paper coat with bamboo bands, an elbow-length cape like a
  sky lantern's open lower half, red ribbons; the men a tall cylinder lantern hat; the women a puffed lantern skirt and a
  small lantern pin), **`pv-riverspirit-front`, `_f`** (a river spirit: pale aqua fins on the shoulders, a deep blue cape
  ending in rolling wave crests with foam, pearls; a crown of three waves).
- **Codex's reads**: run 2026-11-14-07-51-52-art-32188 (two `send`; its batch words taken at the source: the underlying
  skull, "only the named clothing and head additions may extend", the sky lantern cape behind the arms ending at the elbow
  in a half-hoop) and the second read (five passed; "folds down the bodice and the skirt" for the lotus and river women,
  applied at the source and those two drawn with `NO_REVIEW` saying so). Its choice of two: lotus and river spirit (the
  sky lantern repeats more of the live moon lantern keeper's identity). `pv-skylantern_f` was drawn first as the trial.
- Cut on the doll's own grid (`checks/cut-look.mjs`, 5.75 to 5.85) for the owner's sheet.

## The Loy Krathong three, built for the next auction round (2026-11-14)

The owner, of the previews above: "สวยทั้งสามชุด เอาทั้งสามชุดเลย สำหรับรอบต่อไป" (all three, for the next round), then
"อยากได้แนวคิดๆอื่นๆ นอกจากผ้าคลุม ตอนนี้ชุดใหม่ มีแต่ผ้าคลุม" (every new outfit is a cape: other ideas), and, shown six
ways without one, "บัว 1 / โคมลอย 2 / สายน้ำ 3". So: **lotus raft keeper** as previewed (lotus-petal collar, banana-leaf
cape); **sky lantern bearer** Codex's way (sleeves that are puffed paper lanterns, red waistcoat or bodice, the women a
cream and saffron bell skirt); **river spirit** Claude's way (the men a koi tail from the back of the waist to the
character's right, ending in a big pale aqua fin; the women a scaled mermaid skirt whose tail-fin hem spreads to twice
the hips, drawn wider than its preview as promised). Items `lotuskrathong`, `skylantern`, `riverspirit` (+ `_f`), hats
`lotuscrown`, `skylanternhat`, `wavecrown`, masks `lotusmask`, `lanternmask`, `finmask` (`holes: "bold"`), hair pieces
`lotusclip`, `skylanternpin`, `wavecomb`. All `gpt-image-2.5-sunburst`, low, 1536x1024.

- **First, the cape versions** (stage 1 of all three, the hats, masks and hair pieces): 23 sheets. The hats, masks, hair
  pieces and the lotus's fronts and poses are the ones built; the lantern's and river's cape sheets are kept in
  `work/out/lk-cape-v1/`, unbuilt.
- **Previews without a cape**, two ways a theme (`prompts/doll2/preview/pv-{lotuspetals,lotusraft,lanternsleeves,
  lanternpole,riverfins,koitail}[_f]-front.txt`: Codex's way first, unseen, then Claude's; read by Codex, 12 passed, the
  koi tail's "the only addition extending down from the back of the waist" its words). With the aura sheet below and the
  cape versions: 37 calls, $0.715.
- **The chosen preview as a second reference.** Each production front of a chosen design (`do-skylantern-front`, `_f`,
  `do-riverspirit-front`) takes its preview after the mannequin: "copy its clothes exactly… ignore everything on its heads
  and its hair". The lantern front was drawn first as the trial and came out the preview's design on the bald doll. The
  women's river front had no preview to copy (words only). Every back, pose and eating sheet takes the drawn front as its
  second reference ("use it only for the design and the colours").
- **Codex's reads** (runs 2026-11-14-11-31-40, -11-34-54, -11-38-46, -11-42-29, -11-45-03): fronts and the lotus's backs
  passed, the river front `fix` (clear of the canvas edge); the four pose sheets `fix` (a clear gap between figures, all
  clothing at or above each figure's lowest row, the lantern hands at their places), the words for `do-skylantern-poses`
  recorded and the other three drawn with `NO_REVIEW` naming that shared fix; the three eating fixes the same way
  (`do-skylantern_f-eat` with `NO_REVIEW`); the 15 magenta keys passed. The six eating skin keys are the skin-key template
  word for word, passed 18 times in the same read: drawn with `NO_REVIEW` saying so.
- **Redrawn**: the koi tail's fin reached the canvas edge (the preview it copies does): `do-riverspirit-front` and `-back`
  drawn again twice each with the outer figure's tail curled in; kept `-front-1` (column 0 empty, the fin's point
  outlined) and `-back-1` (the fin's point at the edge, complete; `-back-2` drew the chest's pearls on the back). The
  first draws are `lk-cape-v1/do-riverspirit-{front,back}-koi-first.png`. `do-skylantern-eat`: the two figures from behind
  had a bare foot for a boot; drawn twice, kept `-2` (the fuller sleeves), the first in `lk-cape-v1/`.
- **The aura's pieces** (`prompts/icons/icons-limited-aura-b.txt`, one call, `icons-limited-aura-a` as its only
  reference): a lotus petal flat and edge-on, a little lotus raft, a paper sky lantern, a fish. The two fish came out as
  one fish and its mirror, not two strokes of a tail: `limited-aura.ts` and `limited-title.ts` draw `auraFishB` (facing
  left) alone, turned by the way it swims, its swimming a sway of its width. Built with `-a` into one picture
  (`ICONS_ONLY=icons-limited-aura-a,icons-limited-aura-b ICONS_PUB=<tree>/public/town/limited
  ICONS_JSON=<tree>/lib/town/limited-aura-art.json`), 12 icons, 4.9 KB.
- **Production after his choice**: 64 calls, $1.584; the ledger then stood at $61.905 of $65.
- **Built** (`build-pixel-atlas.mjs --doll2 --out <tree>/public/town`): 70 outfits' pictures (each new one 19 to 27 KB),
  `checks/hat-bald.mjs` 0 of 66, the new sets on dolls walking, sitting and eating front and back
  (`checks/wear-look.mjs` with `LOOKS=`).

## The HD-2D trial: the water wheel's four frames, and rain (2026-11-17, branch `hd2d`)

For the HD-2D trial renderer only; nothing in `public/town/town2` is touched. Seven calls, $0.168 (`gpt-image-2.5-sunburst`, low; the wheel's six on 3840x1280, $0.149, the rain's one on 1536x1024, $0.019); the ledger then stood at 3,757 rows and $70.068, and `BUDGET` was raised to 75 in this worktree's `gen.mjs` (the ledger already stood at 69.9). Every call drawn with `NO_REVIEW` on the owner's word of that day ("ได้เลย ไม่ต้องรอ codex", Codex's weekly quota at 92%). Prompts `prompts/scenery/hd-water-wheel-anim.txt`, `-2` … `-6`, and `prompts/held/hd-rain.txt`.

- **`public/town/hd/water-wheel-1.png` … `-4.png`** (190x178, drawn at 1.205 game px to one of their own over the live picture's rectangle): the live `town2/water-wheel` read back to one colour a cell on its own grid (4.03 of its pixels; phase 0.2, 3.9), and inside the wheel's front rim, the hub left out, each frame's spokes from `hd-water-wheel-anim-6`, in the live picture's own wheel colours. Every cell outside that is the same in all four (the script counts 0 that differ). The paddle boards and the rim do not move.
- **The model does not turn a wheel in words.** `hd-water-wheel-anim` (the hut four times as the second reference after `d2-starter-front`, the PROPS ON THE MAP template, each frame's turn in words) and `-2` (one hut kept at the left as the ruler, the spokes by the clock) both came back with the same spokes in all four frames, the huts a twelfth larger and softer. `-3` took a strip in which the live wheel's inside had been turned by scratch code in the wheel's own plane (`ref-water-wheel-turn.png`): muddy wheels of twelve to sixteen spokes. A hut is a quarter of such a canvas and the wheel a small part of it.
- **A close view of the wheel side** (the live picture's x 20–450, y 237–717 at 2x, four in a row: `ref-water-wheel-close.png`, then `ref-water-wheel-spokes.png`, only the eight spokes turned 0, 11.25, 22.5 and 33.75 degrees on plain dark) as the only reference, the sheet redrawn in place with the template's closing sentences: the model's grid came out at 8.05 to 8.09, twice the live picture's. `-4` and `-5`, told that the four are frames of one wheel turning, drew the first frame's spokes four times (measured: the ring's brightness by angle matches best at a lag of 0 degrees between every pair). **`-6` says they are four different wheels**, each built with its spokes at its own angles, and asks only for ragged spokes to be drawn whole: its spokes stand where the strip has them (lags of +13, -1, +6 and +11 degrees from frame to frame, where 11.25 was asked; the second to the third is not told apart).
- **What is weak:** the spokes are softer and thinner than the live picture's and have no dark outline, the inside of the wheel is plain dark (the live picture's posts behind the wheel and its two see-through gaps are gone), frame 3 has a faint extra spoke at its upper left, and the paddles stand still. `work/hd-wheel/` keeps the scratch scripts (`guide3.py` the strip, `align.py` where each frame lies on the live picture, `build.py` the four frames, `turn.py` the lag measure) and, in `still-spokes/`, the crisper frames cut from `-5`, whose spokes do not turn.
- **`public/town/hd/rain-1.png` … `rain-6.png`** (`hd-rain`, the EFFECT SHEET template as `held-fx-water` has it, with `icons-fx-b` for the style): three streaks of one slant, their lower end to the left (5x10, 9x17, 12x24; 18 to 21 degrees from upright), a crown splash with three droplets (19x13), a flat ring (20x9), the ring broken into four arcs (21x10). Cut the held builder's way on its grid, 12.17, twelve colours (`work/hd-wheel/rain-cut.mjs`). Each has the template's dark blue outline, so a streak is three cells wide with one bright cell inside.

## Loy Krathong, the first festival: the krathong's parts, the stall and the hall of fame (2026-11-22, branch `festival`)

The owner asked for the town's first festival the same evening (the contest opens 23 Nov 18:00): members put a krathong together from parts, it floats on the town river and the winners stand on a hall of fame. Eleven calls, $0.215 (`gpt-image-2.5-sunburst`, low, each drawn once); the ledger then stood at 3,768 rows and $70.283 (this worktree's `BUDGET` 75, not raised). Prompts in `prompts/krathong/`; `icons-lotus-boat` the style reference of the parts and icons. **`node build-krathong.mjs [--out <tree>] [--look <dir>]`** cuts them into `public/town/krathong-<hash>.png` + `lib/town/krathong-art.json` (256x457, 41 KB); `--look` writes the contact sheets (`work/krathong/`: every base with every ring at 4x, the same at 1x on the river's water beside a character, every part alone at 6x over magenta, the props beside the Popoto Board with three winners on the hall).

- **The parts.** `krathong-bases` (3840x1280, a 48 by 48 grid asked): three platforms (wood, banana leaf, bread) and three open rings (folded leaves, lotus petals, marigolds), one oval for all six so any ring sits on any base. **`krathong-bases-2`** is an in-place edit of it (the full sheet its only reference) after Codex's look: the wood a log slice with growth rings and bark, the bread a loaf scored in a cross with flour, the marigolds ruffled (the first read as a dish, a dish and oranges); **`-bases-3`** edited only the marigolds again (their dark middles still read as orange slices: Codex's second look), and only that ring is taken from it. `krathong-lights`: one candle three times (the flame upright, leaning, short) and one firefly jar three times. `krathong-centre-a`, `-b`: the ten lines' centrepieces (-b with -a as its only reference, two fillers). `krathong-trims-c`, `-d`: the ten trims, five a sheet, each sheet's first a centrepiece drawn again only to hold the pixel size (`_`). **`krathong-trims-a`** (six trims on an 8 by 8 grid, no anchor) came out as large as the centrepieces, 11 to 17 px, and competed with them (Codex: must fix): not used, and `-trims-b` (its other half, read and passed) was never drawn.
- **The model does not keep a grid size asked for** (as for the 46 and the fish): asked for 48, 16 and 8 it drew every sheet with its own chunky pixel of 10 to 14 canvas px and finer detail at half that. Each sheet is cut on the chunky grid that gives every part one art pixel size: bases and rings at 11.5 (45 to 48 wide), centrepieces 10.8 (18 to 22 x 18 to 26), lights 13.9 (candle 10x19, jar 14x17), trims 13.8 and 13.0, a third coarser than their own grid (8 to 14 px; at their own they are 12 to 17; half again coarser broke them, the shell's spiral first; `work/icon-try.mjs` compares). Cut on the fine grid the centrepieces are 40 wide; cut at 13.5 the bouquet went to mush.
- **The canvas is 48 x 50, not the planned 48 x 40.** The model drew the platforms seen more from above than the plan's 44x16 (a top oval 18 to 20 rows deep, a side 11 to 13: 45x31), which lies better on the map's 2:1 water; the ring's far petals rise 16 rows above the base's far edge. The builder lays the parts on the base's last row and cuts the canvas to the tallest combination; the trims keep the plan's anchors against the base's last row (`trims`: [10,43], [24,47], [38,43]). A base stands with its middle at the canvas's; a ring's lowest row on the platforms' top-oval front edge (an oval's depth is the picture's height less its side band, the height of its outermost columns); each ring is split at its opening (in a column through it, what is below is the near half, above the far; beside it, below the oval's middle is near), so the centrepiece stands inside; a centrepiece's foot 3 rows behind the oval's middle and 2 left (the near petals hide only its foot), the light 6 behind and 8 right (beside the centrepiece, not hidden by it). Light frames: laid on the first by their body; the candle keeps the first frame's wax under every frame's own flame band (taking only flame colours left the first flame's outline in the leaning one), the jar the first jar with each frame's fireflies; a one-cell bump on the wax's outline is dropped.
- **On the map** (`mapScale`, each prop's `scale`): the parts at 0.67 map px to an art pixel, the avatars' own (pixeldoll's `DOLL_PX`): a krathong on the river is 32 x 34, half a tile wide (at 1 it would stand as tall as a character). The props at 0.8, between the avatars and town2's own things (the Popoto Board about 0.85, the trade board 1.08): the stall 134 x 138 map px, about the Popoto Board's width with its table at a character's shoulder, the hall 168 x 154.
- **`krathong-props`** (PROPS ON THE MAP, 3840x2160): a tall lantern post (`_`, the scale), the krathong-making stall (a striped awning on bamboo, three paper lanterns, a lotus and banana-leaf garland, two krathongs, a basket of flowers, banana leaves) and the hall of fame stand (a low stage, a dark carved back wall, a plain saffron and rose banner, three lanterns, three round pedestals with empty plates). Its reference is **`work/out/ref-krathong-props.png`**, made by scratch code: town2's Popoto Board and trade board beside two Doll 2 characters at their map proportions, 6x. Cut on 7.2 (64 colours, figures by spans): stall 167x172, hall 210x192, `foot` each picture's bottom middle. Both face down-left, the Popoto Board down-right: mirror them (town2's `flip`) where they stand on its side. The hall's **`slots`** (its art pixels, left to right): (52,128), (104,136), (155,145), a winner's bottom middle about 6 hall px in front of each plate's middle, (52,123), (104,130), (155,139); the plates are 38 to 40 wide, their tops 28: a krathong at 0.75 of the parts' map size is 24 x 25 map px, 30 hall px wide. The open space under the stall's awning is drawn, not a hole.
- **`icons-festival-a`** (ICON SHEET, `icons-lotus-boat` for the reference): `krathongKeepsake`, `festivalCalendar` (a calendar page with the moon, no numbers), `wishCapsule` (a scroll with a red bow and a wax seal), `krathongTrophy` (golden, with the rare star), `floatKrathong` (on a ripple), `festivalLantern`. Cut on 6.13 (`fill`: one see-through cell in the scroll): 29 to 44 x 38 to 52, the bag's own size; on 11.9 blocky, the star broken. Into the atlas with `ICONS_ONLY=icons-festival-a ICONS_APPEND=1` (the worktree's `ICONS_PUB`/`ICONS_JSON`).
- **Codex's reads:** run 2026-11-22-16-43-26-art-27136 (centre-a and the icons `send`; lights and props `fix`, its words taken: one place and fixed body for the frames, three fully visible plates with room above them; bases `fix` with sizes in art pixels, said relatively and read again, -16-46-13, `send`); -16-56-49 and -16-58-55 (centre-b and trims-a: one reference, `send` once its words were taken but its "approximately 20 wide by 26 high" for the template's grid); -17-04-21 (bases-2 `send`; trims-c `fix` replacing the template's grid sentence with sizes in art pixels, not taken: trims-c and -d drawn with `NO_REVIEW` saying so); -17-14-16 (bases-3 `fix`, its marigold words taken). **Its looks** (find -17-01-46, -17-13-13): must fix, the marigolds as oranges, the trims competing, the props' facing; worth fixing, the wood and bread bases as dishes, the hall's very dark back wall. After the fixes: the trims resolved, the marigolds partly (then bases-3), the facing left to placement.
- **Checks** (the builder's report, the owner's no-pixel-bug rule): every part one piece, no see-through cell inside but drawn gaps (a ring's opening, the bell's arch), no half-clear cell; closed by `closeSmallHoles`: 3 cells in the mushrooms, 2 in the lily, 1 in the trim butterfly. The trophy's star stands apart by design, as on the other rare icons.
- **Not done:** the hall's back wall is very dark (Codex, worth fixing); the krathongs and props are not yet seen in the game itself (the main session's code), nor the candle's flicker played.

### More krathong parts (2026-11-24)

The owner, the festival's second day: "อยากให้มีแบบกระทงมากกว่านี้ เน้นความหลากหลาย". Nineteen new parts: three bases, three rings, two lights, four centrepieces, four trims. Five calls, $0.0956 (`gpt-image-2.5-sunburst`, low, each drawn once, the rose ring drawn again once); the ledger then stood at 3,773 rows and $70.379 (`BUDGET` 75, not raised). Prompts in `prompts/krathong/` on the first round's prompts' shapes, each with the earlier sheet of its kind as its only reference, and fillers (`_`) drawn again only to hold the size. Every part is drawn so that the game's per-part colour swatches (a hue and saturation shift) have mid-tones to work on: no body only black or only white.

- **`krathong-bases-4`** (an in-place edit of `-bases-3`, all six changed, 3840x1280): `b_trunk` (a slice across a banana trunk, pale cream to pale green in tight layers, a smooth green skin), `b_coconut` (half a coconut, cut side up: cream flesh in a thin rim, a brown husk), `b_lilypad` (a lily pad on a second pad, veins from the middle, its notch cut to the right where the pad below shows, a plum underside), `r_pandan` (narrow pandan loops with a pale stripe, on a braided band), `r_shell` (scallop shells, cream with coral ribs, on a sand-coloured cord). **The model drew the sheet a sixteenth larger** than `-3` on the same pixel: on `-3`'s grid (11.5) the rings came out 49 to 51 wide and the lily pad 49, past the 48 canvas, and the bases 36 tall. Cut on **12.28** (`range` [12.1, 12.4]) the rings are `-3`'s size (46 to 48 x 27 to 28) and the bases 44 to 46 x 33 to 34, two or three rows deeper than the first three (their top ovals and sides are deeper); the cells are still one colour each and the outline one cell, looked at side by side at 6x. Rings stand on the first three bases' oval (`OVAL_BASES`), so the first round's places do not move as bases are added; on the new bases a ring stands two or three rows into their top, their rim showing in front of it.
- **`krathong-bases-5`** (an in-place edit of `-4` changing only the fourth): `-4`'s **rose ring read as a ring of apples** (smooth shiny round heads with a dimple). Redrawn as rose heads, each a spiral of petals curling into a crimson middle with a scalloped edge, no shiny face, no dimple; only `r_rose` is taken from it, on the same grid.
- **`krathong-lights-2`** (`krathong-lights` the reference, "the size and the pixel size"): `l_lantern` (a round red paper lantern hanging from a bent bamboo stick on a flat foot, a patch of yellow light inside: as drawn, smaller, larger; 16x21) and `l_incense` (a cream candle, its flame upright, leaning, short, beside a cup of dark red incense sticks with glowing tips; 13x19). Codex's read: the incense grouped behind the candle's right side in one cup, within the candle's footprint (its words taken). The model drew two tips, not three, the sticks as one bundle. **Steadying:** the lantern's frames are laid on the first and only the box round where they differ most (the light patch, a cell more for its rim) is each frame's own (`band: "box"`); the incense's third frame came with a shorter candle and its own cup and sticks, so the candle's band rule (above the wax's top row, the frame's own) is kept to the candle's columns (`band: "side"`), and the sticks never move. The lantern is not hole-filled: the one-cell slit between the stick and the lantern under the bent tip is a drawn gap outside both outlines (`DRAWN_GAPS`).
- **`krathong-centre-c`** (`krathong-centre-a` the reference, the bouquet and the mushrooms as fillers): `c_lotusbud` (a tall folded pink lotus bud; the two leaves came as two curled green fronds), `c_star` (a plump golden star on a stick and a round wooden foot), `c_koi` (an orange and white koi leaping out of a blue splash), `c_rabbit` (a cream moon rabbit with lilac shading holding a pale yellow rice cake). Cut on **10.96**, where the fillers come out at their first drawing's 21x26 and 20x26 (the first sheets' range found 10.65 and made everything a row taller). 17 to 18 x 24 to 27. **The rabbit's ears make it 27 rows, one more than any earlier centrepiece, so the canvas is now 48 x 51** and every place's row is one more than before; the first round's parts are pixel for pixel what they were.
- **`krathong-trims-e`** (`krathong-trims-c` the reference: its bouquet the anchor, its shell charm a filler): `t_star`, `t_bow` (red, two tails), `t_lantern` (red paper, a cap and a tassel), `t_moon` (pale yellow crescent). Cut on 13.77; the anchor comes out at `-trims-c`'s 20x24 and the charms 10 to 12 x 10 to 15, the first trims' size.
- **Codex's reads:** run 2026-11-24-03-58-33-art-23228 (bases-4, centre-c and trims-e `send`; lights-2 `fix`, taken as above) and -04-06-02-art-16432 (bases-5 `send`). Its "look first at" points were looked at on the cut: the roses' scalloped folds hold at 4x, the koi's curve and the rabbit's ears at 1x, the charms smaller than every centrepiece.
- **Checks** (the builder's report): every new part one piece, no half-clear cell, no hole but drawn gaps; filled by `closeSmallHoles`: 3 cells in the shell ring (pinholes between shells on its near arc), 1 in the koi (where the tail meets the splash). `--look` with **`KT_LOOK=all`** adds every base with every ring, the new lights, centrepieces and trims among them, and each new base and ring bare (`work/festival/new-parts/`: `krathong-4x.png` 46 krathongs, `krathong-1x-water.png` and `-3x` in rows of fourteen, `krathong-parts-6x.png`). The atlas: 256x521, 50.2 KB; `krathong-art.json`'s shape is unchanged (new ids only).
- **Weak points, not redrawn:** the banana trunk's layers are faint at 1x (it reads as a pale green slice); the incense is two tips on one dark bundle; the lotus bud's leaves are fronds.

## The raid guides' bosses (2026-12-14)

Not Cash Town: the website's raid guides (`components/guides`). The owner made an exception to the site's rule of the game's own icons only ("ยกเว้นกฏครับ ช่วยทำเป็น pixel art แบบยืนเฉยๆ ไม่กี่เฟรมให้ดูหน่อย เอามาใช้กับ timeline"), for these sprites alone: each phase's boss idles beside its heading and in the fight's timeline. Four calls, $0.0765 (`gpt-image-2.5-sunburst`, low, 1536x1024, each sheet drawn once); the ledger then stood at 3,783 calls and $70.58 of $75. Prompts `prompts/guides/guide-boss-*.txt`.

- **The looks came from the official renders** (the FFXIV wiki's pictures of Twintania, Nael deus Darnus and Bahamut Prime, looked at and described in words, never sent to the model): Nael is a winged woman in violet armour with a gold horned headpiece, white hair and a lance held out to the left, not a dragon, which a description from memory would have got wrong. Codex was shown the renders (`--see`) to hold each description against its boss.
- **`guide-boss-twintania`, `-nael`, `-bahamut`** (`icons-mining-a` the style reference: six icons in a row with a winged bat): six frames of one idle in a row, the torso, head and wing roots the same in every frame and only the wings beating. Codex's reads (2026-12-14-10-24-33-art-30316 and -10-26-40-art-30336) took out a one-pixel bob (the cut lays frames on the torso, so a bob would be undone and the head left wobbling), asked for one shared grid, the boss's colours from the words and not the reference's brass and brown, Twintania's restraints as angular bars, Nael's lance as drawn in the render (out to the left, joined to her hand so the figure is one span), and Bahamut's swept horns, hooked wing tips and a light from the upper left so a black dragon does not sink into the dark panel.
- **`guide-boss-golden`**: an in-place recolour of the Bahamut sheet (with it as the reference), so P3 and P5 are one creature; cut on its grid.
- **`node build-guide-bosses.mjs --out <tree> [--look <png>]`** cuts each sheet to its own grid (the finest that still shows crisp squares, `work/icon-try.mjs`: 4.34, 3.86, 3.99; at its double, 7.4, Nael's face was one white block), fills enclosed specks of up to 4 cells, lays every frame on the first where most cells agree, and writes one strip of six equal frames to `public/guides/bosses/<id>-<hash>.png` (13 to 16 KB) with `lib/guides/boss-art.json`. The look's last column lays the six frames on one another: a still torso reads crisp there. Frames: Twintania 64x103, Nael 74x64, Bahamut 69x84, Golden 68x84.
- **On the page** (`components/guides/BossSprite.tsx`): CSS plays the strip with `steps(6)` at 1.08 s; reduced motion keeps the first frame. Beside a phase's heading at its own size (`pixelated`), in the timeline's chips shrunk smoothly to 40 px (nearest-neighbour shrinking drops whole rows), over a soft warm light so the black dragons stay readable. P4 shows Twintania and Nael together.

### Every other guide's bosses (2026-12-14, the same day)

The owner: "Gen รูป ให้หมดทุกแผนที่เรามีในตอนนี้ … บอส ที่มีแค่ตัวเดียวก้ gen มาแค่ตัวเดียวพอ แต่ถ้าบอสมีหลายตัวเช่น M10S gen มาหลายรูปได้". 60 calls, $1.1674 (same settings, each sheet drawn once, about 15 s a call); the ledger then stood at 3,843 calls and $71.75 of $75. One boss per fight that has one, one per boss where a fight has several (M10S's Red Hot and Deep Blue, TOP's Omega-M and -F, DMU's Exdeath and Chaos, the criterion dungeons' three each, DSR's knights, eyes and two dragons). Which boss stands beside which phase is `lib/guides/bosses.ts`, by the phase's tag and English name.

- **Looks from the official renders** again (53 from the Console Games wiki, 7 from the Final Fantasy wiki, read and put into words; the pictures went to Codex only). Only the Eyes of Nidhogg are a guess in shape: no picture of them as fought in DSR P4 was found (the reference is a Heavensward cutscene, small glowing orbs); their colours and sides (blue west, red east) are from the Console Games wiki's DSR page, the two large floating orbs assumed. Prompts written from one template by a scratch script, `prompts/guides/guide-boss-<id>.txt`, the Twintania sheet's rules kept: six frames of one idle, torso and head still, only a named part moving.
- **Codex's reads:** the first pass sent 10 and fixed 50, with rules for the whole set: a boss stands idle with its body and chest shading the same in every frame; a machine pulses only a light it already has (no new glow added); dark bosses get a mid-tone and a luminous detail so they read on the dark panel; a held weapon is joined to the hand. The fixed words were read again and all passed (Dragon-king Thordan with one more fix, taken).
- **The cut** (`build-guide-bosses.mjs` takes every `work/out/guide-boss-*.png`): each on its own finest grid in 3.5–4.8 (`GRID=id:lo-hi` by hand, `--only id,…` to cut a few). Two rules added for the set: a frame whose figure lays on the first with under 35% of the best frame's agreeing cells is replaced by the frame before it (Kefka's and the Usurper's frame 4 had swung away), and any detached part under 60 cells is dropped (`dropSpecks`: Zelenia's loose rose petals two or three cells off her body, Living Liquid's droplets). Frames 48 to 74 wide and 34 to 132 high; all 64 strips are 1.1 MB.
- **Seen on the page** at 1280x860 and 384x730: the chips of all 24 guides (124 sprites) and ten phase headings with one boss or two. Wing-beaters (Valigarmanda, Ketuduke, Hraesvelgr, Garuda, Nidhogg) move their whole body a little, which reads as flight and was kept. The darkest at chip size: Zoraal Ja, Doomtrain, the Gladiator of Sil'dih.

### The Cloud of Darkness (Chaotic) (2026-12-15)

The first new guide after the 24 (the owner: "เพิ่ม Chaotic The Cloud of Darkness / Arcadion patch เก่าๆ ให้ด้วย ใช้มาตรฐานเดิมที่เรามีได้เลย"). Two calls, $0.0395, each sheet drawn once (same settings and template); the ledger then stood at $72.374 of $75.

- **`guide-boss-cloud-of-darkness-chaotic`**: the look is from the Console Games wiki's `COD_Chaotic_boss.jpg` (the intro card). She is a giant green woman with a mane of serpent-like tendrils, glowing pale-yellow eyes and a violet gem on her brow, wrapped in pale violet petals over a dark cloud.
- **`guide-boss-stygian-shadow`**: the two adds of the second half, which the outer parties fight. The wiki's Stygian Shadow page gives `Edens promise concept1.png` (model 480, the Eden Cloud of Darkness) as its picture, and the intro card shows two such figures beside the boss. She is a pale woman with white hair, a black and crimson bodice, red claws, and a black cape with a crimson lining like wings. Two gold tendrils end in serpent heads.
- **Codex's read** (2026-12-15-07-13-32-art-22936) fixed both prompts and was taken whole:
  - opaque scalloped cloud and petals, with flat pale cells for their light (otherwise mist and bloom cut badly);
  - light from the upper left, with charcoal mid-tones on the black cape, so it does not sink into the panel;
  - the serpent tendrils at least two cells thick, joined to the body and inside the cape's span, so `dropSpecks` keeps them.
- **The cut:** the Cloud of Darkness is 59x91, with a crisp overlay. The shadow is 53x67 (grid 4.67). Her six frames overlay softer, because her head and hair sway a little between frames; each frame on its own is clean.
- **On the maps:** the scenes name their points (`[x,y,"cloud-of-darkness-chaotic"]` at the centre, `[x,y,"stygian-shadow",{size}]` on the islands) in the builder's `scenes.py`. The first half's single point takes the boss from `boss-phases.json`.

### The older Arcadion floors (2026-12-15)

M1S’s Black Cat and M2S’s Honey B. Lovely: two calls, $0.0397, each sheet drawn once (same template). The looks are from the Console Games wiki’s infobox renders (`Black Cat render.png`, `Honey B. Lovely render.png`), and the ledger then stood at $72.453 of $75. Codex’s read (2026-12-15-08-39-21-art-29840) fixed both prompts and was taken whole:

- **Black Cat:**
  - only the tail tip moves; her chest stays still;
  - her asymmetric suit, bare raised thigh and arm bands are drawn as the render shows them;
  - grey mid-tones and light from the upper left keep dark grey fur readable on the panel.
- **Honey B. Lovely:**
  - four opaque amber wings, a long upper pair and a shorter lower pair;
  - the lance is joined to one hand and points out to the left;
  - her ribbons and bows stay connected;
  - only the wings move (the template’s tail line went, since she has none).

Cuts: Black Cat 64x109 (grid 3.76), Honey B. Lovely 52x67 (grid 4.63).

### The rest of the Arcadion floors, M3S to M8S (2026-12-15)

Six calls, $0.1177, each sheet drawn once: Brute Bomber, Wicked Thunder, Dancing Green, Sugar Riot, Brute Abombinator and Howling Blade. The ledger then stood at $72.600 of $75. The looks come from the Console Games Wiki’s six renders (`<Name> render.png`), laid side by side for Codex.

Codex’s first read (2026-12-15-08-52-20-art-31860) fixed all six:

- **A standing boss no longer breathes.** Its torso and chest shading stay still and only one named part sways, staying joined: Brute Bomber’s mane tips, Dancing Green’s scarf end, Sugar Riot’s ribbon tip, Abombinator’s tendril tips and Howling Blade’s tail tip. This is the Black Cat rule, now the rule for every standing boss.
- **The three dark bosses got the lighting sentence:** upper-left light, readable mid-tones and solid highlights on a charcoal panel. They are Bomber, Abombinator and Howling Blade.
- **Wicked Thunder’s wings** are fans of long gun barrels with silver tips and small pale-yellow lights, not blocks of buildings.
- **Howling Blade** holds his long sword (a solid cyan-white edge, no light trail). His four blade pods overlap his shoulders and cape so that the cutter does not drop them as specks. He was drawn and cut first, as Codex asked, before the other five were paid for.

The three prompts it had left empty (Dancing Green, Sugar Riot, Abombinator) were mended at their source and passed on a second read (2026-12-15-08-55-01-art-32180).

Cuts:

| Boss | Frame | Grid |
|---|---|---|
| Brute Bomber | 55x76 | 4.44 |
| Wicked Thunder | 48x95 | 4.80 |
| Dancing Green | 72x124 | 4.00 |
| Sugar Riot | 65x73 | 4.13 |
| Brute Abombinator | 53x77 | 4.26 |
| Howling Blade | 64x85 | 4.06 |

Each was looked at on charcoal at 30 and 60 px: one piece, no stray pixels, and still the boss at 60 px.

## The raid guides' field pictures (2026-12-15)

Not Cash Town: the things a player watches on the guides' strat maps besides the boss (the owner, 2026-12-15: "ของที่ต้องสังเกตุนอกจากบอส เช่นดวงตาภาพนี้ช่วย Gen ภาพออกมาให้ด้วย ขอให้ review ทุกไกท์ ... สามารถ gen ออกมาเหมือนต้นแบบ 100% ได้เลย"), drawn by `scripts/guides/render.mjs`'s `art` shape (or a boss point, for a knight). This round, the seven ultimates. Eight calls, $0.1746 (`gpt-image-2.5-sunburst`, low, 1536x1024, each sheet drawn once); the ledger then stood at 3,851 calls and $71.926 of $75. Prompts `prompts/guides/guide-field-<sheet>.txt`, the ids left to right in `.ids` beside each.

- **Looks from the game's own pictures where one was found**, attached as references and named item by item in the prompt (Codex's rule, read 2026-12-15-03-11-29-art-4540 and -03-27-10-art-14160: a reference is said to show which items only). From the Final Fantasy wiki: Ser Zephirin and Ser Guerrique (Heavensward renders), Vedrfolnir, the Statue of the Gods as it stands over Sigmascape V4.0 (the same statue as Dancing Mad's), the Infernal Nail; from the Console Games wiki: the Rocket Punch. Nidhogg's eyes take the boss sheet's sprite. No picture was found of TOP's eye (Omega's Optical Unit), its Arm Units, or Omega-M's shield and Omega-F's blade stances: Codex stopped those as invented (`guide-field-top-stances` was never sent) and they wait for the owner's screenshots. Without a reference, from the guides' words: the DSR Dragon's Eye and Flare orbs, DMU's crystals and black holes, Nael's dragons, the Satin and Spiny Plumes, the Bomb Boulder, the Granite Gaol, TEA's Jagd Doll, Embolus and True Heart, FRU's mirrors, crystals and hourglass.
- **Codex's words**: one pitch for the set, "approximately four canvas pixels per art pixel, so each grid is approximately 128 by 128 canvas pixels" (the cut looks for the grid in 3.5–4.8); the statue joined into one silhouette so its head and halo are not cut off as a loose piece; the Nail's hooked blades on its middle shaft as in the game; the Rocket Punch's barrels dark with blue or yellow end bands; the knights from the renders (dark chainmail skirt, navy cloak) with Ser Adelphel's sprite as the style reference instead of `icons-mining-a`. `guide-field-dsr-vedrfolnir` went with `NO_REVIEW`: Codex's batch read said it needed only the shared pitch sentence, applied word for word.
- **`node build-guide-field.mjs --out <tree> [--only id,…] [--look <png>]`** cuts every `work/out/guide-field-*.png` on its own grid (all came out 4.00–4.76), drops every piece apart from the body up to 150 cells (the Liquid Hand's droplets were 49 and 67, over the boss cut's 60), fills holes of up to 4 cells, and writes `scripts/guides/field/<id>-<hash>.png` with `scripts/guides/field-art.json` (the page never shows them, so they stay out of `public/`). The palette is 48 colours, 96 for `uwu-tea` (`PAL=<sheet>:<n>` by hand): at 48 the Jagd Doll's small red lens went brown. Every sheet drew on a dark glowing backdrop; the cut takes it away whole.
- **Sizes on the map** (in % of the map's width, the picture's longer side) were set by looking at each in the guide at 420 px: thin tall things need more than round ones (the Heavens' Ward lancer 9, the Infernal Nail 8, FRU's hourglass 7–7.5, its mirrors 11, Vedrfolnir 16, the Statue of the Gods 12).

### The other sixteen guides (2026-12-15)

The owner, the same day: "ทำ อีก 17 ไกด์ด้วย". The savage, extreme and criterion guides; M10S has nothing to draw (its Watery Grave is a footprint, an area). Twelve calls, $0.4077 (the same model and settings, each sheet once); the ledger then stood at 3,863 calls and $72.334 of $75. Eleven sheets of things and one redraw: `guide-field-{aloalo-things, aac-things, ex-orbs, doomtrain-things, m12s-things, crystal-puffs, beacons-brand, rokkon-things, void-flesh, orbs-hands, merchants-things, rokkon-hand}`. 56 new pictures; `field-art.json` holds 92.

- **References**: 35 frames from players' POV videos and the game's own pictures, in `work/ref-guides/game-<guide>-<thing>.png`, each named item by item in its prompt.
- **Codex's words** (art reads of the three batches): the bubble an opaque flat colour; Doomtrain's turret with its barrel, purple top rim and separate lights; the orbs' spots painted; the soldiers' horned helmets; the chocobo chick's crest; "no surrounding UI frames or boxes; retain the objects' own filigree and square metal frames". Two sentences went into the shared template: the pitch ("keep this pixel scale even when it leaves generous empty canvas around the row") and connection ("Each thing forms one connected pixel silhouette; join every identifying spark, sparkle, curl and surrounding ring to its main shape with touching pixels").
- **The redraw**: the first Oni's Claw (`rokkon-things`) ran off its grid with an open edge and no outline. It was drawn again alone (`rokkon-hand`) and cut with `GRID=rokkon-hand:7-9.5`. The first cut is kept under the id `rokkon-giant-hand-first-cut` and is not in `field-art.json`.
- **A turned picture**: `build-guide-field.mjs` has a `TURNED` map. `aloalo-spring-crystal` is `aloalo-spring-crystal-lying` turned a quarter, so the two always match.
- **Seen on the maps** at 340 px (a phone) and 640 px (a desktop) as contact sheets, read twice by Codex. The first read found 12 faults in 9 scenes, mostly sizes and covering. Pictures that would cover a waymark, a role badge, the boss, a facing arrow or the frame's edge now stand just beside it: M12S's Lindschrat, Rokkon's soldiers and Oni's Claws, M9S's bat and M11S's weapons. A Zeless Gah fireball sits on its brand's upper corner. Sizes: Aloalo's balloon 17.5, Zoraal Ja's swords 9/7.2 and orbs 7.2/6.6, M11S's weapons 15.5, the Lindschrat 9.5/9, M12S's rift 13, Zeless Gah's brand 6.5. On the second read the phone sheet passed whole; the desktop sheet's last fault, the M11S axe beside D4, was then moved.

### The Cloud of Darkness (Chaotic) (2026-12-15)

One call, $0.0400 (the same model and settings, drawn once); the ledger then stood at $72.414 of $75. `guide-field-cod-things`: `cod-cloudlet` (the cloudlets of darkness that fire Razing-volley Particle Beam, steps 8–12) and `cod-sinister-eye` (Break IV's gaze adds, step 17). The towers, the thorn patches, the Active-pivot band and the Feint trails stay as shapes, because they are areas.

- **References**: three crops from Nukemaru's 1080p video (t=241 and 661), in `work/ref-guides/game-cod-chaotic-{cloudlet,sinister-eye-front,sinister-eye-side}.png`. His own red circles on the eye frames are named in the prompt, to be ignored.
- **Codex's read** (2026-12-15-07-19-47-art-10200), taken: the eye is a grey-violet eyeball with a small red pupil, not a red eyeball.
- **The sheet came out softer than the template** (fuzzy cloud edges, no dark outline on the sheet). It was cut anyway on grid 4.00, and the cut has a clean dark outline with nothing outside it.
- **On the maps** (scratch spec `specs/cod-chaotic.mjs`, run after the builder's `gen.py`): a cloudlet is size 8 and keeps its number over it. A fired cloudlet keeps the shape's half opacity. An eye is size 7.5, moved clear by `clearOf`; the red gaze marks in front of the eyes stay.

### AAC Light-heavyweight M1 and M2 (Savage) (2026-12-15)

One call, $0.0291 (the same model and settings, drawn once); the ledger then stood at $72.482 of $75. `guide-field-aac-lh-things`: `m1s-soulshade` (Black Cat’s red copy, the soulshades and the Copy Cat), `m2s-sweetheart` (Loveseeker’s sweethearts) and `m2s-groupbee` (Alarm Pheromones’ bees at the edge). The hearts over heads, the towers, the poison markers and the debuff tags stay as shapes.

- **References**:
  - crops from Nukemaru’s 1080p videos: M1S at t=121, and M2S’s second video (`p9tE-x0XEC4`) at t=232 and t=486;
  - our own cut Black Cat sprite (the first frame, ×4 nearest), so that the copy keeps her shape.

  They are in `work/ref-guides/game-m1s-soulshade.png`, `ours-m1s-black-cat.png`, `game-m2s-sweetheart.png` and `game-m2s-groupbee.png`.
- **Codex’s read** (2026-12-15-08-47-04-art-30232), taken: the bee’s wings are “opaque pale amber”, because the cutter drops pixels under alpha 128.
- **Cut on grid 4.00**: each sprite is one piece with no half-transparent pixel. The bee’s antennae stay joined.
- **On the maps** (scratch specs `specs/m1s.mjs` and `specs/m2s.mjs`, run after each builder’s `gen.py`):
  - A soulshade takes the place of the clone’s gold body inside its red ring and under its facing wedge. It is size 8.5 in a ring of 7 or more, and 7 in a ring of 6.
  - A clone drawn on Black Cat’s own point (ring 3.4, Tempestuous Tear and Nailchipper) stays a dot, because the boss sprite is already there.
  - A sweetheart is size 5.5.
  - A groupbee is size 9 (its lance takes half the box), moved in by `clearOf` until it is whole in the frame.

### AAC Light-heavyweight M3 (Savage) (2026-12-15)

One call, $0.0291 (drawn once); the ledger then stood at $72.629 of $75. `guide-field-m3s-things` holds three sprites:

- `m3s-clone`: Brute Bomber’s pale copies in Tag Team.
- `m3s-bomb-long` and `m3s-bomb-short`: Final Fusedown’s lit fuses. Telling the long fuse (a tall hook) from the short one (a stub) is the mechanic.

The towers, chains, Fusefield’s lines and the knockback telegraphs stay as shapes.

- **References**:
  - Hamukatsu’s 1080p video at t=345 (the long-fuse bomb) and Nukemaru’s at t=418 (a clone);
  - our cut Brute Bomber sprite (×4 nearest).

  They are in `work/ref-guides/game-m3s-{bomb,clone}.png` and `ours-m3s-brute-bomber.png`.
- **Codex’s read** (2026-12-15-09-33-47-art-35044), taken:
  - the fuse is a two-pixel yellow core with a dark outline, and the hanging part has an open gap from the pot;
  - the clone is fully opaque, and only its pale palette makes it ghostly.
- **On the maps** the builder draws them itself (`builders/m3s/m3s/tools/scenes.py`, `bomb()` and `add()`), so a rerun of `gen.py` keeps them:
  - **Bombs**: the pot sits on the old dot. Each box is offset by where the pot is in the cut, at 0.1% of the width per art pixel. That makes the long bomb size 11.1 and the short one 7.8, so both pots come out the same size.
  - **Clones**: size 9, moved in from the edge until the whole figure is in the frame.

### AAC Light-heavyweight M4 (Savage) (2026-12-15)

Two calls, $0.0486 together (each drawn once); the ledger then stood at $72.678 of $75. Five sprites from two sheets:

- `guide-field-m4s-things`: `m4s-cubes` (game8 draws this violet clump for both the Gun Batteries at the edge and the Electromines in the corners), `m4s-replica` (a plain Wicked Replica, leaping) and `m4s-sword` (Chain Lightning's sword stuck in the floor). Its items 3 and 4 came out as the same figure: both copied the boss sprite's gold-tipped barrel wings, so the gun replica could not be told from the winged one. They are cut as `m4s-replica-gun-first` and `m4s-replica-wing-first`, which nothing uses.
- `guide-field-m4s-replicas`, the redraw of those two: `m4s-replica-gun` holds one huge cannon diagonally across her body, and `m4s-replica-wing` spreads ragged dark feathered wings. The boss sprite was left out of the references. The plain replica cut from the first sheet was the body and style reference, with game8's two icons for the gun and the wings.
- **References**:
  - game8's icon strip (`work/ref-guides/game8-m4s-icons.png`, and `game8-m4s-gunwing.png` for the redraw);
  - video crops of the mine and the sword (`game-m4s-mine-sword.png`);
  - our boss sprite (`ours-m4s-wicked-thunder.png`, first sheet only);
  - the plain replica (`ours-m4s-replica.png`, redraw only).
- **Codex's reads**, taken:
  - first sheet (2026-12-15-10-44-23-art-33548): the replicas are fully opaque, there is one cannon bundle a side, the plain replica has neither cannons nor wings, the gun replica has no wings and the winged replica has no cannons;
  - redraw (2026-12-15-10-48-57-art-35520): the mining style reference was dropped, and the cannon's diagonal is described in the viewer's terms.
- **Cutting**: the redraw came out on an 8-pixel grid, which the default range (3.5–4.8) reads as 4. It is cut with `GRID=m4s-replicas:7-9`, so it matches the rest of the set's pixel size.
- **On the maps** the builder draws them itself (`builders/m4s/m4s/tools/scenes.py`: `art()`, `gun()`, `mine()`, `replica()`, `sword()`). The sizes are:

  | Thing | Size |
  |---|---|
  | Cubes, Gun Battery | 5.4, no shadow (they float) |
  | Cubes, Electromine | 7.5, no shadow |
  | Plain replica | 9 |
  | Gun replica | 9.5 |
  | Winged replica | 10.5 |
  | Sword | 8.5, raised 1.5 so its point is on the tower's spot |

  The tells, debuffs, exaflares and towers stay as shapes.

### AAC Cruiserweight M1 (Savage) (2026-12-15)

One call, $0.0223 (drawn once); the ledger then stood at $72.700 of $75. `guide-field-m5s-things` holds one sprite, `m5s-frog`: the Frogtourage, Dancing Green's afro'd frog dancers in white disco shirts and green bell-bottoms, one arm up in the disco pose.

- **References**: two of Nukemaru's frames of a frog (`work/ref-guides/game-m5s-frog.png`, from `scripts/guides/.work/m5s/watch/`).
- **Codex's read** (2026-12-15-11-38-10-art-33628): send as written.
- **Cutting**: the sheet came out on an 8-pixel grid, so it is cut with `GRID=m5s-things:7-11` (57x100 cells).
- **On the maps** the builder draws it itself (`builders/m5s/m5s/tools/scenes.py`, `art()` and `frog()`, size 7.5), in steps 28–29 and 32–37. The spotlights, the Wavelength tags, the hand and half-room arcs and the red disco tiles stay as shapes.

### AAC Cruiserweight M2 (Savage) (2026-12-15)

Two calls, $0.0536 together (each drawn once); the ledger then stood at $73.242 of $75. They hold the ten things the M6S (Sugar Riot) guide watches:

| Sheet | Sprites |
|---|---|
| `guide-field-m6s-paint` | Her paintings: `m6s-succubus`, `m6s-morbol`, `m6s-bomb`, `m6s-hbomb` (the winged heaven bomb), and `m6s-cloud` (the tempest piece's thundercloud, seen from above). |
| `guide-field-m6s-adds` | The adds: `m6s-yan`, `m6s-mu`, `m6s-cat` (Gimme Cat), `m6s-ray` (Feather Ray) and `m6s-jabber` (Jabberwock). |

- **References**:
  - The paint sheet uses game8's five icons, cut from its diagrams (`work/ref-guides/game8-m6s-paint.png`).
  - The adds sheet uses Lucrezia's video frames of the five adds, with game8's small icons of them underneath (`work/ref-guides/game-m6s-adds.png`). game8's add icons alone were too small and blurred to draw from.
- **Codex's reads** returned FIX on both sheets, and its words were taken:
  - Paint (2026-12-15-12-53-08-art-31356): each thing is drawn in its icon's view, so the morbol faces the viewer and the cloud is seen from above.
  - Adds (2026-12-15-12-53-13-art-37684):
    - the raid is named M6S (Sugar Riot);
    - the Yan is a dark woolly body with yellow tufts, not a shell;
    - the sheet is asked at eight canvas pixels per art pixel.
- **Cutting**:
  - The paint sheet came out on an 8-pixel grid: `GRID=m6s-paint:7-11` gives 34-40 cells.
  - The adds sheet cut at 10.66 with 7-11, which is twice its real pitch and lost the Yan's drill and the cat's wings. It is cut with `GRID=m6s-adds:5-6` (grid 5.33, 38-63 cells).
- **On the maps** the builder draws them itself (`builders/m6s/m6s/tools/scenes.py`, `art()`; the cheatsheet panels take them too). Sizes in % of the width:

  | Thing | Size |
  |---|---|
  | Succubus, morbol | 8.5, no shadow (paintings in the air) |
  | Bomb | 7, no shadow |
  | Heaven bomb | 8, no shadow |
  | Yan | 8 |
  | Mu | 5.6 |
  | Gimme Cat | 7.5, no shadow (it flies) |
  | Feather Ray | 8.5, no shadow |
  | Jabberwock | 9.5 |
  | Thundercloud | twice the old circle's radius (28), no shadow |

  The cacti, quicksand, towers, puddles, wings and markers stay as shapes.

### AAC Cruiserweight M3 (Savage) (2026-12-15)

One call, $0.0236 (drawn once); the ledger then stood at $73.291 of $75. `guide-field-m7s-things` holds the M7S (Brute Abombinator) guide's add, the Blooming Abomination, in two states:
- `m7s-abom`: alive, a violet flower spotted crimson, ringed by black thorns;
- `m7s-abom-dead`: wilted grey, for the steps where the dead adds are cover against Quarry Swamp.

- **References**: two of Nukemaru's frames of the adds (`work/ref-guides/game-m7s-abomination.png`). game8 draws the adds as a generic cream icon with pink cones, so its icon was not used; the game's look was drawn instead.
- **Codex's read** (2026-12-15-14-04-05-art-30844) returned FIX, and its words were taken: the dead flower's upper petals are medium-light grey, so it stays readable on the dark floor.
- **Cutting**: the sheet came out on an 8-pixel grid: `GRID=m7s-things:7-11` (87x73 and 82x60 cells).
- **On the maps** the builder draws them itself (`builders/m7s/m7s/tools/scenes.py`, `art()` and `add()`, size 5.5), in steps 13-15 and 58-60. The seeds, tethers, towers and markers stay as shapes.

### AAC Cruiserweight M4 (Savage) (2026-12-15)

One call, $0.0273 (drawn once); the ledger then stood at $73.318 of $75. `guide-field-m8s-things` holds three things of the M8S (Howling Blade) guide:
- `m8s-head-wind`: the green wind wolf head (Millennial Decay, Terrestrial Rage's first lines, Tactical Pack's wind wolf);
- `m8s-head-stone`: the gold stone wolf head with rock chunks (Terrestrial Rage's lines after the Reign, Beckon Moonlight's X, Tactical Pack's stone wolf);
- `m8s-shadow`: the boss's clone, the Howling Blade sprite redrawn in indigo and violet.

- **References**: four of Nukemaru's frames of the heads and the boss's own sprite sheet, in one numbered picture (`work/ref-guides/game-m8s-things.png`). The clones are too busy to read in the footage, so the shadow was drawn from the sprite.
- **Codex's read** (2026-12-15-15-17-52-art-29552) returned FIX, and its words were taken: the heads face the viewer with both eyes and a centred muzzle (which way a head fires is a separate chevron; a picture can be flipped but never turned), and every sprite is opaque inside, its spectral look made with solid colours.
- **Cutting**: the sheet came out on an 8-pixel grid, larger than the 32-pixel cells asked for: `GRID=m8s-things:5-11` (56x66, 55x66 and 60x72 cells).
- **On the maps** the builder draws them itself (`builders/m8s/m8s/tools/scenes.py`, `art()`, `head()` at size 6.5 with no shadow, `clone()` at 7 beside the boss's 7.5). The Titans' stone pillars stay discs: they reach to within 2% of the boss sprite on either side, and a picture touching the sprite would be drawn over it. Fangs stay shapes too, because which way a fang points is the mechanic.
