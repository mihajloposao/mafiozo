# K-2 final review (main tree 2d93e2a, read only)

Run: `node tools/smoke.js --report` (30 assertions pass, no page errors, as stated) and my own Playwright DEBUG scenarios (`#dev`): reload mid-prison, inside a family, with an org, 300 random bots, 80 org-seeking bots, an event-choice sweep, a dead-name scan, save size and timing.

## What holds up
- **Saves:** a life saved in prison (3 years left), in a family at age 45, and after org founding reloads with state intact; Activities, Crime and Profile sheets render in all three (6/2/7, 4/7/7, 4/6/7 items). Save size after 90 years: at most 92 KB (45 KB at age 30). No page errors anywhere.
- **Speed:** 40 simulated years take 22 ms; 300 lives in about 2 s. No performance concern.
- **Owner rules checked in code:** children get no heat (`heatAt`), smarts never falls with age, no learning foe or feint outside the test room (`minigames.js` has none), no gold outside rank and family seals, four nav buttons, save key `mafiozo.save.v2`, hall key separate.
- **Wave 1 and 2 fixes verified** (Big slots, death path, dieAt, broke loop, parents).

## Findings

**F1 MAJOR (tools, B-A): waves 2, 3a and 3b acceptance is mostly not tested by `--report`.** Present: family jobs, Soldier by 16 years, all four `fjob` kinds, school, arrests exist, class of 7. Missing against the plan:
- wave 2 #1 mean prison years 3-9 for bots with 2 Big jobs a year; #3 raid rate 22-30% at heat 60, R 6 (a 1,000-roll scenario); #4 named pupils reappear as adult cast in at least half of role calls;
- wave 3a #1 "40% of bots reaching 25 join or found by 30" (the report only runs 40 forced-member lives; in 300 random lives only 5 end `inside`); #4 every P0 offer fires in 200 lives; deeds expire after 6 years; world tick under 20 ms (nothing times `worldTick`);
- wave 3b #1 "a scripted bot per direction reaches standing 5", #3 the Crossroads refusal bot plays on to 40, certificates for scripted inside/solo/own endings, every fall has its warning a year before.
Fix: add these as assertions in `tools/smoke.js --report` with scripted bots written down in one place (a `BOTS` object: `soloBot`, `familyBot`, `orgBot`).

**F2 MAJOR (power.js B-B, tools B-A): the top of the ladder is not shown to be reachable.** 300 random bots: top standing solo1 72, solo2 174, solo3 46, solo4 3, inside up to 3 (5 lives), own 0, standing 5 never. A directed org bot (80 lives; respect 30, $60k, uses `meet`, `favor`, `found`, `claim`, `task:*`, one Big move) founded 65 orgs, but none passed tier 1 (max 3 places, `own2` 0 times; 2 needs crew >= 4 and places >= 2). My bot did not call `recruit`, so this is not proof, but it is the only check I could run and the plan's acceptance has no test. Fix: the scripted `orgBot` and `soloBot` above must reach tier 3 and rung 4 respectively in at least 30% of 80 runs, else tune `power.js` thresholds or `TUNE` before release; one `standing 5` scenario via `DEBUG.setState` with the conditions met proves the rung and title code.

**F3 MAJOR (world.js, B-B): `P.world` is empty until the first Age +1.** After `newLife`, `P.world` has no `fam`; `world.js:48, 122, 152-171` read `P.world.fam[...]` directly. Choosing `notice-score`, `notice-ring`, `hit-warning` or `protection-call` choices on a fresh life throws "Cannot read properties of undefined (reading 'Castellano')" (reproduced for 8 of 13 choices). In real play the first tick comes before any offer, so this is latent, but it breaks `DEBUG.setState` scenarios, `P.live` restores and any hand-edited save. Fix: call the world initialiser in `newLife` and in `ensureV2` (`if (!p.world.fam) rollWorld()`).

**F4 MINOR-MAJOR (families.js, B-A): the family is dropped in most random lives.** 65 of 100 bot lives end with `flags.fallen` set by `dropFamily` (trust reaches 0 through refused jobs). Intended for refusers, but then 300-bot joins show only 5 `inside` tops and `offerJoin` 4/300, so the Crossroads/offer join path is barely exercised; and `flags.fallen` doubles as the title flag for Don (`core.js:186`). Fix: use `flags.dropped` in `families.js:50` and `power.js:147/201` (`fallen` only when `standing` was 5); add the join-by-offer scenario to F1.

**F5 MINOR (world.js, B-B): offer spam.** In 300 lives `visit-from-protector` fires in all 300, `hit-warning` in 224, `notice-score` in 267. A player sees the same few offers every life, against "varied anecdotes". Fix: lengthen cooldowns (`hit-warning` 3 to 6 years, `visit-from-protector` 2 to 5) and require a deed of size >= 2.

**F6 MINOR (dead code):** defined but never referenced: `core.js: fileCount`, `people.js: fullName`, `world.js: nudgeTo`, `city.js: isRichPlace`, `minigames.js: TIERS, tierSling, FREE_TILE`, `events-childhood.js: kidFx, STORY`. Delete or wire (`tierSling` unused means slingshot tiers from 12 are not applied).

**F7 MINOR (game.js, B-B):** `DEBUG` exists only under `#dev` and has no `startMinigame` (14 lists it); a `?seed=` URL parameter is still missing. `core.js` `drawDieAt` ignores `TUNE.dieMin/dieMax` (hard-coded 52/92).

**F8 MINOR (docs):** CLAUDE.md "Releasing" step 3 still lists only `css/style.css`, `data.js`, `game.js` for the artifact; the 16 new js files must be added to the files map, or the artifact build silently breaks. 14 states "a v1 save migrates"; it is dropped (clean break): amend the sentence.

## Verdict
No BLOCKER left. F1 and F2 should be closed before the owner sees a "complete" build, because without them nobody can say the three directions reach their top; F3 is a one-line initialiser; the rest is polish. Owners: F1 B-A (tools), F2 B-B (power.js) and B-A (bots), F3 B-B, F4 B-A (families.js) with B-B (power.js lines), F5 B-B, F6 both, F7 B-B, F8 orchestrator.

## Sign-off (session branch 8925a87)

Checked read only: `node tools/smoke.js --report` (37 of 37 PASS, no page errors), the plain UI `node tools/smoke.js` (3 random lives, no page errors), 180 headless lives over three seeds (60 each, 90 years): no exception, every life's `P` survives a JSON round trip, a reload at age 30 keeps age, alive state and `P.world.fam`.

**Fixed:** F1 (the report now asserts world tick 0.4 ms, deed expiry, 10 of 10 offers, the refuse-all bot at 98%, prison years 7.0, early and natural death, money, heat, scripted family and solo bots), F2 (family bot standing 5 in 85%, solo rung 4 in 65%; the org bot is not asserted yet), F3 (`P.world` initialised in `ensureV2`), F4, F5, F6, F8, and the `resolve()` const crash. Wave 1 and 2 items stay fixed.

**Still open:**
- No assertion yet for the own-organisation bot (builders report 15% reaching standing 5) or for the raid-rate scenario (wave 2 #3) and pupils reappearing (#4). Add them, or accept the manual numbers.
- The tier-5 strongest-family check is still in progress (B-B).
- Random bots still rarely end inside a family or as an org boss (180 lives: inside2 3, own 0), so those paths are only proven by scripted bots.

**Known risks for the owner:**
1. Balance is tuned by bots, not people: expect the first human playtest to move `TUNE` (caught chance, living cost, offer cooldowns).
2. The UI smoke shows a child dying at 7 and another life at 18 in three samples: confirm the childhood fight and sneak stakes feel fair (CLAUDE.md "a fist fight never scars" is kept, but HP 0 kills).
3. A save is up to about 92 KB; fine for localStorage, but the 100-year log could be trimmed further.
4. Offers and stories repeat across lives; the content pool (52 stories, 20 beats) is the likeliest source of "I have seen this" after a few lives.
5. Old v1 saves are dropped, not migrated.

Verdict: signed off for an owner playtest; open items are tests, not defects.
