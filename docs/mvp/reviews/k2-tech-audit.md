# K-2 tech audit (for writers and builders)

Baseline: see the last section. Code read: js/game.js (1649 lines), js/data.js (515), index.html, sw.js, tools/smoke.js, tools/artifact.html.

## 1. How the code works today

- **Globals, no modules.** `data.js` then `game.js` are classic scripts sharing one global scope. `game.js` is one file holding the engine, five minigames (fight ~233-445, sneak ~446-722, safe ~729-860, memory ~861-970, sling ~972-1400) and the UI (~1404-end). Each minigame owns one global (`F`, `S`, `V`, `M`, `SL`, not saved) and one `start*`, `render*`, `*Cmd` trio.
- **State `P`** is one plain object, saved whole with `JSON.stringify(P)` to `mafiozo.save.v1` after nearly every change. Fields: identity, `age`, `born`, `district`, six stats, `alive`, `cause`, `done{}` (reset every year; the once-a-year flags, e.g. `done.seek`), `pending[]`, `tally{peak}`, `log[]` (capped at 100 years), plus ad-hoc keys added on the fly (`fam{name,rank}`, `lastGame`, `collect`). Old saves are patched in `start()` (`str`, `soul`); there is no version field or migration.
- **Aging** (`ageUp`): refuses while events are pending; age++, `newYear()`, HP +0-5, `queueChallenge()`, save, render, then after 520 ms opens the next event. Death only happens in `resolve()` when HP <= 0 (`die`). There is no natural death, no yearly tick hook, no world step.
- **Event queue**: `P.pending` holds `{id, c}` (c = JSON context from `makeCtx`: names, `fam`, plus the event's `ctx`). `nextEvent` looks the id up in `EVENTS` (unknown ids are dropped, so removing content is safe). `choose(i)` shifts the entry, runs `choice.run(P,c)` and hands the result to `play()`. The `when(p)` field exists on events but nothing reads it. Events are looked up with `EVENTS.find` (linear, fine at this size).
- **Outcome object**: `ok|bad|meh(text, fx, cause)` or one of `{fight|sneak|safe|memory|sling}`. `play()` dispatches on the key; every minigame ends by calling `resolve()`, which applies fx (`applyFx` clamps; money floors at 0; HP cap by age), writes the log, checks death, saves, renders and shows the result sheet (`EV`).
- **Rendering**: full `innerHTML` rebuild of `#app` on every `render()`; two overlay layers (`sheet`, `modal`) filled with HTML strings; one delegated click handler routing on `data-*` attributes; `DO{}` for named actions. Menus are `SHEETS{}` functions returning `[title, html]`. Canvas only for the slingshot.
- **Minigame entry points**: `startFight/brawl(foe,name,win,lose,flee)`, `startSneak({room,entry,label,end})`, `startSafe(job,title)`, `startMemory(job,title)`, `startSling({scene,str,smarts,end},title)`. `end` callbacks are closures, so a reload mid-minigame loses the choice (the pending entry was already shifted). Test rooms are reachable from Profile.
- **Hard-coded to one flow**: `P.fam` is a single `{name, rank}`; `seekFamily` and the Crime sheet assume "one family, then done"; the nav has four fixed buttons; the death certificate reads `P.fam`, `P.tally.peak`, six stats only. `SHEETS.activities` is a stub.

**Easy to extend:** new events and stories (data only), new fx keys in `applyFx`, new minigame scenes/rooms/jobs (data), new sheets in `SHEETS`, new `data-do` actions.
**Hard to extend:** anything needing a yearly world step (none exists), multiple simultaneous relationships (no people or places model), nested or stacked screens (one `modal`, one `sheet`), money as non-integer or large numbers (cash display only), tests (no module boundaries, everything global and DOM-bound), save growth (whole `P` re-serialised each change; the log is the largest part).

## 2. Technical rules for the MVP

**File split and script order.** Keep plain classic scripts, no build. New order, in `index.html`, `tools/artifact.html` AND the `SHELL` list in `sw.js` (three places, always together):
`data.js` (existing content) -> `data-*.js` (new content: `data-people.js`, `data-city.js`, `data-moves.js`, `data-events.js`) -> `core.js` (P, rnd/pick/clamp, applyFx, save/load/migrate, year tick, event queue) -> one file per system (`law.js`, `family.js`, `world.js`, `school.js`, `moves.js`, `people.js`, `city.js`) -> minigame files only if a builder moves existing ones (optional; moving 1000 lines is risk with no player value, so prefer to leave them) -> `ui.js` (SHEETS, render, DO, click router, boot) last. Rules:
1. A file defines only `const`/`function` globals and registers into shared tables (`EVENTS.push(...)`, `MOVES.x = ...`, `YEAR_HOOKS.push(fn)`, `DO.x = ...`, `SHEETS.x = ...`); it never reads another later file at load time. Load order = dependency order.
2. `artifact.html` must list the same files, and the Releasing step in CLAUDE.md (the `files` map) must be updated by whoever adds a file; otherwise the artifact build silently breaks. Bump `CACHE` in `sw.js` on every release.
3. Introduce one yearly pipeline in `ageUp`: `YEAR_HOOKS` run in a fixed order (body arc, world step, law step, income, people, then `queueChallenge`/year events). Writers should describe each system as "hooks into the year tick at step N".
4. Introduce a small `UI` registry so new sheets and nav buttons are data (`SHEETS`, `NAV`). Keep four nav buttons if the owner's rule is read strictly; the new places and map go behind Crime/Profile or an owner-approved extra button (flag as an owner question).

**Data-driven content.** Events, moves, jobs, places, archetypes, titles, texts: all in data files as objects with `id`. Logic functions stay in system files. Every move/event entry: `id`, `when(p)` (make the engine actually call it, now it is dead), `price`, `yearly` key into `P.done`, outcome function. Text variants as arrays picked by `pick`. No pronouns in NPC lines (owner).

**Save versioning.** Add `P.v` (integer) and `migrate(P)` run in `load()` stepwise (`if (P.v<2) ...`). Bump the key to `mafiozo.save.v2` only for an incompatible shape; write the v1->v2 path once (or drop the old save and say so; there is no player base yet, so a clean break is acceptable at the MVP start). Everything in `P` must be JSON-safe: no functions, Sets, Maps or class instances; people and places are plain objects referenced by id. Keep minigame state out of `P`. Add a save size guard: people list capped, log trimmed to ~40 years, old dossier entries compacted. Consider also saving after the death record so the "records" survive restart (a separate key `mafiozo.records.v1`, because `restart()` removes the life save).

**Performance on phones.** Full `innerHTML` render is fine up to roughly a few hundred DOM nodes; the log grows unbounded within 100 years: render only the last ~8 years in full and collapse older ones. Never put a list of hundreds of people into one render; show a page of 8-20. Do not run per-frame work outside minigames; the one canvas loop is the slingshot only. The year tick must stay under ~20 ms: no O(people x places) scans with deep clones; keep the world to roughly 100-200 named people and ~25 places. Google Fonts are loaded from the network: add a system-font fallback and keep the offline play working (it is in the shell cache only for local files). Tap targets >= 44 px, no hover-only UI, portrait first.

**Randomness and tests.** All randomness goes through `rnd/pick/chance`. Add a seedable replacement (`RNG(seed)`) behind those three helpers so smoke runs and balance simulations are reproducible, and a `?seed=` URL parameter.

**Keeping `tools/smoke.js` meaningful.** Today it clicks randomly through 3 lives and only fails on page errors; it never proves a feature ran. For the MVP:
- Expose a `window.DEBUG` (only when `?debug` or under test) with `state()`, `forceAge(n)`, `give(fx)`, `runMove(id)`, `startEvent(id)`.
- A second script `tools/sim.js` (node + the same page or a vm context) plays 200 lives headless with the seeded RNG, no UI delays, and prints: life length distribution, cause-of-death mix, money/respect/heat percentiles at ages 16/25/40, share of lives per direction (family, solo, own org), share reaching each top position, and counts of every event/move id seen. It fails when any id of EVENTS/MOVES/PLACES is never reached in N lives (dead content), when any stat leaves its range, when `NaN`/`undefined` appears in the log text, or when the save does not round-trip (`JSON.parse(JSON.stringify(P))` deep-equals after reload).
- A scripted `smoke --scenario <name>` per system (arrest and prison, own family founding, a coup, high school) forces the preconditions through `DEBUG` and asserts the expected state. Each wave of the build plan adds its scenario; a wave is not done without it.
- Keep the plain smoke as the "no page errors" gate, and add a runtime cap: 3 lives now take over 2 minutes, so make the step cap and life count flags and give CI a fast mode (1 life, forced old age).
- Also test: loading a save made by the previous version (keep a fixture in `tools/fixtures/`).

## 3. Owner rules the design must not break (one line each)

1. Plain HTML/CSS/JS, no build step, no backend, no new libraries; save in localStorage; phone portrait; English UI.
2. Velmora City, tone gritty and darkly funny; no real people or brands.
3. Six stats only (health/HP, str, smarts, respect, heat, soul); soul -100..100; every stat shown as an exact number; do not rename Smarts.
4. Four nav buttons by convention (Activities, Crime, Profile, Age +1): extra screens need an owner flag.
5. A life starts at age 5 (with the "Born" block); no tutorial.
6. HP: start 1-35 (bell around 26), cap 35 until 12 then 100, +0-5 a year by itself, slow healing, only flagged serious wounds lower the cap permanently by a fixed amount, a fist fight never does.
7. Children 5-12 get no heat in any story.
8. No winning; every direction has a top that can be lost; the life is scored at the end (money, reputation/fear, highest position, plus a final title).
9. Three directions (inside, solo, own org), plus "from the shadows" and the double game as concepts running through them; the law is a constant force, not a direction; no retire/exit storyline; legacy undecided (do not require it).
10. Risk is not shown before a move; simple moves show their price only; big jobs may get a planning stage.
11. Yearly count per move (most small moves once a year); the same family cannot be sought twice in a year; status unlocks moves.
12. Five move groups: work on yourself, solo crime, people, organization, money; small moves resolve from stats plus luck, big jobs are minigames.
13. The law works in heat steps: low nothing, medium pressure, high arrest then fine or prison; heat cools slowly alone, faster by moves; prison is an agreed concept.
14. Respect is one city-wide number; every living person also holds a personal opinion; no per-group reputations yet.
15. Soul never limits choices; both extremes carry pros and cons.
16. Training has diminishing returns; the top of a stat only through deeds; no "rust when unused" rule; no generic decay for standing still.
17. Families: no visible requirements, only street rumors; any family gives any test at random; use `clan(fam)` for plurals; minigames and fight rules as written in CLAUDE.md (do not change fight numbers, feints stay test-room only until approved).
18. People: every concept contains at least one living person; first-version person = name, role, one opinion number, archetype; no memory of single deeds; nameless backdrop for the rest.
19. Dossiers: institution file with entries (offence, year, weight); the institution picks the punishment on each new entry; school punishments warning/reprimand/expulsion as written.
20. City: places carry type, moves, owner, protector, value; same layout every life with different state; map is an overview only; character has no home at first; police station only proposed; gym maybe not in v1.
21. School: study, PE, skip, locker theft; no cheating for now; class of 6-8 pupils; elementary to 14-15; high school optional and hard to enter.
22. Doctor: one office, one action (treatment: pay, HP back), built so a second office can be added.
23. Harshness is realistic: the higher, the deeper the fall; one bad decision can kill.
24. Each yearly challenge: one minigame plus story, no repeat in a row, trained stat not shown beforehand, mandatory; no stat grows automatically except HP.
25. Look: Noir Dossier; gold only for family membership and rank; manila paper only for rare moments (a note, the death certificate).
26. Releasing: smoke must print "no page errors"; bump `CACHE`; update the artifact files map; save key changes only for incompatible shapes.
27. NPC lines are written without pronouns.

## 4. Smoke baseline

Run on the untouched branch (about 8 minutes, exit 0): "no page errors". All 3 lives ended "still alive": no random life reached death in 1200 steps, so the death screen and ageing past childhood are barely exercised. The run is slow (random clicking, 700 ms waits) and must get a fast mode.
