# WristPlan

A minimal dark-mode workout viewer for Apple Watch, plus a local admin portal on the laptop.
The owner uses it at the gym. The watch shows only the **exercise name and one still image** of the exercise. There is **no tracking**: no sets, reps, timers, HealthKit or logging. Keep it that way unless he asks.

## Why it's a web page (decided, don't revisit)
- A native watchOS app needs the paid Apple Developer Program ($99/yr) to stay installed. With a free Apple ID it expires every 7 days. The owner wants a free solution.
- Expo/React Native can't build watch UI, and EAS iOS device builds need a paid account.
- Chosen approach: a static page on Vercel, opened in a free third-party watch browser (Fern Browser / Searchino) and bookmarked there.

## Structure
```
admin/server.mjs   Node http server, zero deps, binds 127.0.0.1:4321 (PORT env)
admin/index.html   admin UI (vanilla JS, single file)
admin/motion-map.mjs  MOTIONS (key → label), RENDERED (keys with a 3D animation), name rules mapping dataset exercises to movements, dataset muscles → render muscles, equipment
tools/render3d/render.html  three.js scene (CDN three@0.160.0): CC0 character, IK rig, equipment, EX[key] movements, muscle shader; modes ?mode=strip&ex=<key> and ?mode=batch (one still per job)
tools/render3d/render.mjs   zero-dep driver: serves render.html + man.glb to headless Brave/Chrome (SwiftShader WebGL), feeds /jobs.json, writes POSTed frames; renderJobs(), RENDER_STYLE
tools/render3d/man.glb      CC0 "Man Base Mesh" (Grab3D), 11 MB, gitignored, downloaded by npm run setup
admin/gif.mjs      zero-dep GIF decoder + darkBackground() (white backdrop → #000) + frameImages() (one indexed PNG per frame); also a GIF encoder, currently unused
site/              deployed as-is (vercel.json → outputDirectory: "site", no build)
  index.html       watch UI (vanilla JS, single file, ES5-ish for old WebKit)
  mobile/index.html  phone page at /mobile (modern JS is fine here): week switch, Today card, day list with focus, exercise cards (image + sets chip + target + tip parsed from `note`), Rules; hash routes #/, #/day/<id>, #/rules; reads ../plan.json and ../anim/, caches the plan in localStorage (wp.mobile.plan)
  plan.json        source of truth, written only by admin Save
  anim/<id>.jpg    3D still (360×360, ~11 KB) at the peak of the movement, for plan exercises whose movement is in RENDERED
  anim/<id>.png    original illustration's first frame (180×180, backdrop darkened), for exercises with no 3D movement or overridden to 'gif'
  anim/meta.json   per-id cache {sig, file, v}; changed entries are regenerated on Save, everything else in anim/ is deleted
scripts/setup.mjs  shallow-clones the dataset into ./dataset (gitignored, ~300 MB)
dataset/           github.com/hasaneyldrm/exercises-dataset
```

Commands: `npm run setup` (one-time: dataset + 3D model), `npm run admin` → http://localhost:4321
Review a movement while tuning it: `npm run strip -- <key> [outDir]` → strip-<key>.png with 6 stills across the rep.

## Data
plan.json:
```json
{ "version": 2, "updatedAt": "ISO", "attribution": "© Gym visual — https://gymvisual.com/",
  "weekAnchor": "2026-11-23",
  "customs": [ { "id": "c_face_pull", "name": "Face Pull", "mo": "face-pull" } ],
  "weeks": [
    { "id": "A", "name": "Week A", "days": [ { "id": "push", "name": "Push", "exercises": [ { "id": "0025", "label": "Bench Press", "mo": "bench", "note": "Tip shown on the watch" } ] } ] },
    { "id": "B", "name": "Week B", "days": [ ... ] } ] }
```
- **Alternating weeks:** the weeks rotate A, B, A, B, … every Monday, continuously, not reset per month. `weekAnchor` is a Monday on which `weeks[0]` starts, and current week = `floor(daysSince(anchor) / 7) mod weeks.length` in local time. The admin's "Make this week" button rewrites the anchor. The server accepts 1–4 weeks; the admin UI assumes two.
- Day ids must be unique across all weeks, because `wp.lastDay` stores one. The server de-dupes them.
- **Weekdays:** a day may carry `dow` (0 Sun, 1 Mon … 6 Sat), set with the admin's weekday picker. When a week's days have `dow`, the watch highlights today's session as "Today" (or the next one as "Tomorrow"/its weekday), shows each day's weekday in its subtitle, and shows "Rest day" when nothing is scheduled today; without `dow` it falls back to "Up next" (the day after the last-opened one).
- v1 plans (a top-level `days` array) are still accepted everywhere. The admin migrates one on load into Week A plus a copy as Week B; the watch treats it as a single week.
- **Custom exercises** (not in the dataset): defined once in `customs` (`id` = `c_` + slug, `name`, `mo` = a RENDERED movement that draws its image) and used in days by that id. They always get a 3D image (rendered even when unused, so the admin library can show it) and have no "original illustration". The admin's library shows them under "My exercises" (＋ Custom to create, ✕ to delete everywhere).
- **Focus:** a day may carry `focus` (≤90 chars, e.g. "Upper chest · front delts"), set under the day name in the admin. The watch shows it in lime under each day card's subtitle (2 lines max).
- **Rules:** top-level `rules` (≤15 strings, ≤200 chars each), edited as one-per-line in the admin's Rules box. The watch adds a "Rules" card after the days that opens a numbered list (`#rules` screen); the text before a short leading "Label:" is highlighted. Exercises that differ between the weeks carry a "Wk A · " / "Wk B · " prefix in their note.
- **Notes:** any exercise entry may carry `note` (≤140 chars, whitespace collapsed by the server). The watch shows it in lime under the name, 3 lines max, and shrinks the image tile to 46vh to make room (`#ex.has-note`).
- `id` is the 4-digit dataset id. `label` is the display name shown on the watch. `mo` (optional) overrides the image: a 3D movement key, or `"gif"` for the original illustration.
- Written by Save: `img` (id → file under anim/, e.g. `0025.jpg`) and `imgVer` (id → cache tag; images are served with a 1-week max-age).
- Also written by Save: `src` on every exercise entry (`anim/<file>?v=<imgVer>`, the same path `imgSrc()` builds). It exists for WristBridge, whose `site/watch.json` templates can't look up `img[id]`. `validatePlan()` drops any incoming `src`, and `addImageSrc()` recomputes it.
- `site/watch.json`: WristBridge descriptor (native Apple Watch app via server-driven UI). Screens: weeks (each day row shows its `focus` as subtitle, plus a Rules row) → day (focus line, then exercises) → exercise (image, name, note); rules (one text item per `rules` entry).
- Dataset `data/exercises.json` is an array of objects with `id, name, target, body_part, equipment, image (180px jpg), gif_url (180px gif)`. Some names contain the mojibake `в°`, which `cleanName()` turns into `°`.

## Admin server API
- `GET /api/exercises`: slim library list, each with `motion` (auto-matched movement key or null)
- `GET /api/motions`: movement key → label, only movements in RENDERED (the admin's per-exercise "Animation" picker)
- `GET|PUT /api/plan`: the PUT validates ids against the dataset (this also guards against path traversal), runs `syncImages()` (3D stills for new/changed exercises in one headless-browser session, original first frames for the rest, deletes everything else in anim/), adds `img`/`imgVer`, and writes plan.json. A first Save of 30 exercises takes ~12 s; the server's request timeout is disabled anyway.
- `POST /api/publish`: `git add site && git commit && git push`. Vercel auto-deploys from GitHub.
- `/preview/*` serves site/. The admin embeds it in a 198×242 iframe as the "watch preview".
- `/dataset/*` serves dataset media. `serveFile` blocks paths that escape the base folder.

## Watch UI behaviour
- Home: Week A / Week B tabs (a lime dot marks the calendar's current week; tapping the other only changes the view and resets when the page returns to the foreground), then that week's days. In the current week, the day after the last-opened day gets an accent outline and "Up next". The last-opened day is stored in localStorage (`wp.lastDay`); every storage call is wrapped in try/catch.
- Exercise screen:
  - **One still image per exercise, no animation (owner's decision, 2026-11-25: "nothing's working… let's just keep image").** Every animated approach was tried on the real watch and failed: GIFs (static in Ant Browser), a sprite sheet (blurry), per-frame PNGs (blurry), SVG figures (too crude), 3D frame sequences and MP4 (far too slow). Don't reintroduce animation unless he asks.
  - The image is a 3D render at the peak of the movement (target muscles glowing), or the original illustration's first frame. `showImage(id)` puts one `<img>` in the square `.tile`; `preloadNext()` warms the next exercise's image.
  - The name sits below the image, with "Day · n of N" underneath.
  - Segmented progress bar at the top.
  - Invisible tap zones: the left 34% goes to the previous exercise, the right 66% to the next. Swipe also works. On the first exercise, "previous" only nudges; the ‹ button leaves.
  - The tile is square, sized `60vh` and capped at 180px CSS (3D stills are 360px, so they're downscaled, never upscaled). `.name` is wrapped in a plain div because line-clamp breaks on flex items.
- After the last exercise, a "<Day> done" screen appears, showing the next day (or the next week's first day after a week's last day). Taps within 600ms are ignored, and a tap after that returns home.
- Old-WebKit safety: no flex `gap`, no `aspect-ratio`, no `fetch` (XHR), no arrow functions or `const`.
- plan.json is fetched with a cache-busting query. The last good copy is cached in localStorage (`wp.plan`) as an offline fallback; home shows "Offline · saved plan" when that copy is in use. It refetches on `visibilitychange` while on the home screen.
- Sizing uses vw units throughout for small watch viewports. The design target is roughly 184–205px wide.

## 3D renderer (tools/render3d)
- Character: CC0 "Man Base Mesh" (T-shirt + shorts, 24 bones: Hips → Spine02 → Spine01 → Spine → neck → Head; Left/Right Shoulder, Arm, ForeArm, Hand; UpLeg, Leg, Foot, ToeBase). Metres, faces +Z, character's left = +X. No finger bones.
- `curlFingers()` bends the hand mesh into a grip (three joints per finger, thumb outside the finger span curls less) using each vertex's real skinning matrix. Never read `.array` of skin attributes directly: they're interleaved, use getX/getY/getZ/getW.
- Posing: `setHips(pos, bodyQ)`, `rotLocal(bone, x, y, z)`, `rotWorld(bone, axis, angle)`, `shrugUp(angle)` (raises both collarbones; ~0.5 rad for a full shrug), `solveLimb()` analytic 2-bone IK with a pole (direction the elbow/knee points), `grip(side, point, palmNormal, pole)` (iterates so the palm lands on the point, wrist follows the forearm), `leg(side, ankle, pole, toeDir, up)`, `setHand`, `setFoot`. `palm(side)` = grip centre, where held equipment is placed.
- Each EX[key]: `muscles` default, `cam: { dir, fov }` (auto-fit over the whole rep by `fitCamera`), `tl` timeline of [duration, from, to] segments with minimum-jerk easing (realistic tempo: slower lowering, pauses), `setup()` adds equipment to the scene, `fit()` returns objects the camera must include, `pose(p, t, dt)` with p = 0…1 through the rep, `setMuscle()` sets contraction for the glow.
- Muscles are painted per vertex from the bind pose (bone segments + surface normal) and tinted in the material shader; intensity follows contraction. Names: chest abs lats traps lowerback delts biceps triceps forearms glutes quads hamstrings calves.
- Output: batch mode renders ONE still per exercise, 360 px JPEG (quality 0.88, rendered at 2× and downsampled), at the middle of the stretch where contraction (`setMuscle`) is highest, with a 10% black edge fade so the tile blends into the black page. The rep timelines still exist because they define the pose and the peak.
- **Adding a movement:** add EX[key] in render.html, review it with the strip command, add the key to MOTIONS + RENDERED (+ a name rule) in motion-map.mjs. Bump RENDER_STYLE in render.mjs when changing anything that should re-render existing exercises.

## Original-illustration fallback (admin Save)
- `darkBackground()` flood-fills pure-white (≥254) pixels from the frame edges to black, then fades the light anti-aliased rim pixels toward black.
  - It works edge-only on purpose: enclosed white areas are the machines' white panels and frames, which must stay white.
  - The threshold is 254 because the figure has many 230–253 highlights.
- `frameImages()` writes frames as 8-bit indexed PNGs; Save keeps only the first frame as `anim/<id>.png`.
  - The palette is the 256 most frequent colours; rare faded-rim shades snap to the nearest one.
  - Delays of 0–1 cs become 100 ms, matching what browsers do with GIFs.
  - About 7 KB per frame, roughly 90 KB per exercise.
- Known trade-off: very dark equipment (black benches, dumbbells) has less contrast against the black page.
- If you change the processing, bump `IMG_STYLE` in server.mjs.

## Design
- Minimal, dark, OLED black (`#000`).
- Text `#f5f5f7`, dim `#8e8e93`, cards `#141416`, single accent `#c7f464` (lime).
- System font (SF). No frameworks, no build step. Keep both pages single-file.

## Constraints
- The 3D character is CC0; the 3D movements, equipment and renders are original to this project. Media © Gym visual (raster fallback, admin library) is redistributed with permission. Rules:
  - Keep the attribution visible.
  - Keep the original 180×180 size (no upscaling) for the raster fallback.
  - Only the white backdrop is recoloured (for the dark UI); the figure and the animation are untouched.
  - The Vercel site is for personal use only.
- Watch browsers have limited WebKit: avoid modern-only APIs on `site/index.html`, don't rely on service workers, and keep the page light.
- Owner's stack familiarity: Next.js, React, Tailwind, Vercel. Don't migrate this project to them unless asked; zero-dep is intentional.

## Status
- Done:
  - Admin portal: search, filters, add/rename/reorder/delete, live preview, Save and Publish
  - Watch page
  - 3D shrug (dumbbell / barbell / Smith machine, viewed from behind so the traps show) and upright row (2026-11-25); every plan exercise now has a 3D image.
  - Custom exercises + per-exercise notes (2026-11-25), with a new 3D Face Pull movement (`face-pull`; the dataset has no face pull).
  - Plan (2026-12-11, final structure: trainer's frame + the owner's A/B focus): Mon Push A (upper chest · front delts · triceps long head) / Tue Pull A (lats · rear delts · biceps · forearms) / Wed Legs A (quads · inner/outer thigh · calves) / Thu Push B (lower/mid chest · side delts · triceps lateral head) / Fri Pull B (thickness · traps · rear delts · brachialis · forearms) / Sat Legs B + Core (hamstrings, glutes, then a 4-exercise core block) / Sun rest ("Rest day · Recovery"). These focus lines are each day's `focus`, and the trainer's 9 rules (warm-up, rest, progression, legs, core, cardio, recovery, deadlift) are in `rules`. All lists are the trainer's, with "sets × reps · note" tips. Week A/B differences: Push A 6th exercise (overhead cable extension / DB behind-head extension); Push B flat press (barbell / dumbbell) and 3rd exercise (cable chest press / dumbbell fly); Pull B first exercise (barbell row / deadlift); Legs A adductor / abductor; the core block (A: plank, hanging knee raise, Pallof press, side plank · B: dead bug, reverse crunch, cable crunch, cable woodchop [custom]). Triceps and biceps picks are still provisional.
  - 3D push movements (2026-12-11): pecdeck (forward pec deck), crossover (high to low), dip (assisted, kneeling pad), kickback (bent-over dumbbell; kickbacks previously mapped to ohext), smith-incline / smith-decline (`smithBench(ang)`, barbell on rails), ohext-db (seated, one dumbbell behind the head; dumbbell triceps extensions previously drew the cable ohext), curl-cable / curl-reverse (`barCurl(cable)`: low-pulley straight bar, palms up / barbell, palms down), wristcurl (seated cable wrist curl over the knees), row-kneel (half-kneeling single-arm cable row).
  - 3D core movements (2026-12-11): plank, side-plank (both use `holdLine()` to tilt the body until the supporting shoulder sits at forearm height), pallof, reverse-crunch, cable-crunch, woodchop.
  - 3D leg movements (2026-12-11): squat-smith, legcurl-seated, adduction, abduction (`hipMachine()`; abduction/adduction were previously excluded as non-renderable), calfstand (machine, side-on), rdl-bb.
  - 3D pull movements (2026-12-11): pullup (assisted, kneeling on the pad), row-1arm, straight-arm-pulldown, reverse-fly (pec deck, seen from behind), curl-incline, row-bb, row-chest, deadlift (still taken mid-pull via setMuscle peaking at p≈0.45). `inclineBench(ang, hip)` builds an incline bench.
  - Git repo (github.com/isayushsingh/wrist-plan) and Vercel deploy
  - Two alternating weeks (2026-11-24)
  - Black-backdrop animations as JS-stepped per-frame PNGs (2026-11-24)
    - Ant Browser on the watch showed GIFs as static images.
    - A single tall sprite sheet animated but came out blurry, because watchOS downsampled it.
    - Per-frame images were still blurry on the device: the 180px source is simply too small for the watch.
  - Vector SVG animations (2026-11-24), replaced the same day: the owner found them too crude.
  - Realistic 3D rendered animations (2026-11-24): 31 movements, covering all 30 plan exercises; other library exercises fall back to raster.
    - Device test: far too slow, almost not playing, even after a video-first / priority-loading rework.
  - Switched to one still image per exercise (2026-11-25), at the owner's request. Not yet tested on the device.
  - UI polish pass (2026-11-24): admin has SVG icons, a watch-size switcher (41/45/49mm), `/` to focus search, a responsive layout, and keeps working when the dataset is missing
- Not yet done:
  - Real-device test on an Apple Watch browser
- Possible next steps, only if asked:
  - Import the trainer's list from pasted text (fuzzy-match to dataset ids)
  - A watch-side "today" override