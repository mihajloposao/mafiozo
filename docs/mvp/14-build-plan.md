# 14 - Build plan: waves for two builders

Summary:
- Wave 0 (running now): B-A makes `tools/smoke.js` fast and adds a balance `--report`; B-B fixes the engine (real `when()`, save `v2` with `P.v`, reload-in-minigame resolves as quit, the sneak `bonus` crash, Age +1 as a list of year hooks).
- Four P0 waves (1, 2, 3a, 3b), about an hour per builder each, each ending playable and smoke-green; then P1 only if time remains. P0 is ordered so that stopping after any wave leaves a coherent game.
- File ownership is strict: new systems live in new `js/*.js` files owned by one builder; `js/game.js` belongs to B-B in every wave; the orchestrator owns the shared manifest files.

## 1. Ground rules
1. **Worktrees**: each builder works in its own git worktree and commits in small steps; the orchestrator merges after each wave. Two builders never edit the same file in the same wave (section 2).
2. **Registry and stubs**: `js/registry.js` (B-B) loads right after `data.js` and defines `MOVES` (array), `YEAR_ORDER` (the nine names of 00 3.4), `YEAR_HOOKS` (name -> functions) and `registerHook(name, fn)`; `EVENTS` stays in `data.js`; the fight's old `MOVES` is `FIGHT_MOVES`. All 15 stubs exist and are registered (CACHE v49). Original note on manifest files: (`index.html` script tags, `sw.js` `SHELL`, `tools/artifact.html` file mapping, `CACHE` bump): the **orchestrator** creates empty stubs of every new file below and registers them once, after wave 0 and before wave 1. Builders never edit these four. Load order in `index.html`: `data.js`, `tune.js`, `city.js`, `people.js`, `minigames.js`, `school.js`, `moves.js`, `moves-people.js`, `law.js`, `core.js`, `families.js`, `world.js`, `power.js`, `events-childhood.js`, `events-adult.js`, `data-text.js`, then `game.js` last. Globals are shared as today; new files only define data and functions and register into `YEAR_HOOKS`, `MOVES`, `EVENTS` at load.
3. **`js/game.js`**, `registry.js` and **`css/style.css`** are B-B's. **B-A never edits game.js**; a game.js change a B-A feature needs is given to B-B in the same wave by a request in B-A's report to the orchestrator (no shared notes file: two worktrees would conflict). **No same-wave dependency** without a written interface below that both sides code against.
4. **`js/data.js`**: B-A only (task A1: `DISTRICTS` to 7, `LAST` loses Moretti and Volkov, `FAMILIES_DATA`). B-B never edits it. After wave 0, `tools/smoke.js`, the minigame auto-resolver, the `--report` mode and `tools/sim.js` are B-A's; the `DEBUG` hooks (`setState`, `runYears(n, bot)`, `setSeed`, `startMinigame`) are B-B's, delivered in wave 1.
5. **Smoke every wave**: `node tools/smoke.js` prints "no page errors"; `node tools/smoke.js --report` prints the wave-0 report table (lives, deaths by cause class, age at death, minigames resolved, moves used, heat peak, standing reached). **Every acceptance check below is an assertion** in `--report` (exit 1 on a miss) or a scripted `DEBUG` scenario run by smoke. Each wave smoke also prints two sample life logs, and K-1 runs a phone-size check (390x844, Playwright) after waves 1, 2 and 3b.
6. **Save**: key `mafiozo.save.v2`, `P.v = 2` (00 9.3); a v1 save migrates. Hall key `mafiozo.hall.v1`. Bump `P.v` only for incompatible changes.
7. Never break the five minigames' rules (CLAUDE.md); new parameters are additive (`job.tier`, `mirror`).
8. Numbers come from `TUNE` in `tune.js` (06). Each task names its doc and sections; builders also read 00 sections 3 and 9.

## 2. New files and owners
| File | Content (doc) | Owner |
|---|---|---|
| `js/tune.js` | `TUNE`, `RESPECT_TIERS`, `FINAL_BASE`, `FINAL_EPITHET`, `NATURAL_CAUSES`, `ORG_NAMES` (06, 00) | B-A |
| `js/city.js` | `DISTRICTS`, `PLACES`, `rollCity()`, `P.known` helpers (07) | B-A |
| `js/people.js` | person shape, `makePerson/npc/recall/shift`, archetypes, `persuade()`, ageing (08) | B-A |
| `js/minigames.js` | tier tables, `FOES`, rooms, safe jobs, memory themes, `mirrorRoom`, `bonus` guard, BFS test (12 P0) | B-A |
| `js/school.js` | class, school moves, school dossier, role pass (09) | B-A |
| `js/moves.js` | `MOVES`, generic `crime()`, self and solo moves (02) | B-A |
| `js/families.js` | joining, `fjob`, trust, ranks (04) | B-A |
| `js/world.js` | `worldTick`, deeds, `hitCheck`, offers incl. Crossroads (10) | B-A |
| `js/events-childhood.js`, `js/events-adult.js` | story data from 11 | B-A |
| `js/core.js` | `check`, `gain`, `bodyTick`, `moneyTick`, `deathCheck`, `applyEx`, records, titles, hall (00) | B-B |
| `js/law.js` | heat steps, caught, dossier R, arrest, sentence, prison (03) | B-B |
| `js/moves-people.js` | people moves (02, 08 section 9) | B-B |
| `js/power.js` | `computeStanding`, org, crew, territory, succession, coup, falls (05) | B-B |
| `js/data-text.js` | `VERDICTS`, health scares, year-beat pool (11, 13) | B-B |

### Interfaces both sides code against (P3)
- `MOVES.push({id, group, menu, tab, label, slot, count, ages, req(p), where, price, note, run(p,c)})` (00 9.4); `run` returns an outcome (`ok|bad|meh(text, fx, cause, ex)`), a `brawl(...)`, or `{ game, job, end }` for a minigame. B-B's menu code reads only these fields.
- `registerHook(name, fn)` with `name` in `YEAR_ORDER`; a hook takes no arguments, reads and writes `P`, may push `{id, c}` onto `P.pending`. B-B owns `deathCheck`, `bodyTick`, `moneyTick`, `lawTick`, `openYear`; B-A owns `worldTick`.
- `applyEx(ex)` (B-B): applies the keys of 00 9.2; B-A files only build `ex` objects.
- `persuade(kind, person)` and `npc(role, opts)`, `shift(person, d)` (B-A, wave 2): B-B's law and people moves call them; until wave 2 lands they exist as stubs returning a fixed person and a 50% check, so wave 1 compiles.
- `punish(inst, entry)` (B-B `law.js`): B-A's school code calls `punish('school', entry)` from wave 2; the school's own ladder lives in `school.js`, so no same-wave dependency.
- `hitCheck(fam, reason)` (B-A `world.js`, wave 3a): called by `families.js` and `power.js` (wave 3b), so it is one wave earlier than its users.

## 3. Waves (P0)

### Wave 1: a complete small life (spine and solo adult years)
Goal: 5 to death with a priced adult year, heat label, money, natural death and a certificate with a title. No people or families yet.
**B-A**
- A1 `data.js`, `tune.js`: districts, surnames, `TUNE` from 06, titles, causes (00 7, 8.3).
- A2 `city.js`: `PLACES` (31 rows), `rollCity()`, `P.known` (07).
- A3 `minigames.js`: tier tables, `FOES` additions, rooms `kid_yard`, `kid_shop`, `club_back`, `container_yard`, `shop_quiet`, `vault_corridor`, `safehouse`, `school_roof` (P0 per W-B), safe jobs `grandma-tin`, `school-office`, `bank-vault`, `lawyer-files`, memory themes, `mirrorRoom`, BFS test (12 P0 table); the `bonus` crash is already fixed in game.js (wave 0), but every room still carries a `bonus`.
- A4 `moves.js`: `MOVES` and `crime()` with `gym`, `streets`, `treat`, `lielow`, `pickpocket`, `shoplift`, `mug`, `fightnight`, `holdup`, `breakin` (02 sections 2-3).
**B-B**
- B1 `core.js` and Age +1 hooks: `bodyTick` (00 5.4), `moneyTick` (06, `broke` event), `deathCheck` with `dieAt` and three health scares (00 7), `applyEx`, records and `tally`, `P` v2 fields and migration (00 9).
- B2 `game.js` UI: Activities/Crime tabs from `MOVES` (max 6, relevance order, price, Big pip, count, known side effect), place pick sheet, outcome sheet with the "why" line, header strip (stage, law label, Big pips), Solo-tab lock (13 sections 3-4, 02 section 1).
- B0 first, then B1: registry wiring and the `DEBUG` hooks (`setState`, `runYears(n, bot)`, `setSeed`, `startMinigame`), the year-hook list from 00 3.4.
- B2b minimal law stubs in `law.js`: heat step label, the caught roll with an entry added to the dossier and a fine only (no prison yet), so `holdup`/`breakin` can fail for real.
- B3 year beats: the beat pool and the guaranteed beat at `openYear` (00 3.6) so no year is empty from wave 1.
- B3 certificate: title, `Remarks` verdict, records table, "Not yet tried" line, hall written at death (13 section 9, 00 8).
**Acceptance (`--report`, 300 lives, fixed seed)**
Wave-1 bot (used by `--report` and `DEBUG.runYears` until later waves extend it): each year one random affordable move, plus a Big move from age 17, and `lielow` whenever heat is 40 or more. A life still alive at age 110 counts as a `deathCheck` failure.
1. 0 page errors; all lives end in death.
2. 100% of natural deaths at age 52-92; at least 80% of lives reach 18.
3. Scenario (`DEBUG.runYears`): age 25, 40 years with a bot: money never negative, `broke` fires in some bots, a certificate with a title renders.
4. Every P0 room and its mirror passes BFS; each P0 minigame resolves under the auto-resolver.
5. No tab shows more than 6 items; at age 14 at least 4 moves are visible; no empty menu after 14; every year has an opening event or a beat.

### Wave 2: law, people, school, childhood content
Goal: the law bites, people and a class exist, childhood is varied.
**B-A**
- A5 `people.js` (08 P0): shape, `ARCH`, `makePerson/npc/recall/shift`, `persuade()`, `rollPeople()`, ageing, `fighterFrom`.
- A6 `school.js` (09 P0): class of 7, school moves, Befriend, Take a lunch, Challenge, school dossier and punishments, report card, pocket money, role pass at 18.
- A7 `events-childhood.js` (11 sections 2-3 P0): 17 challenges and 8 moral stories as events with `when`, `weight`, `cooldown`, `cast`; the data-driven draw replaces `queueChallenge` (no story twice in 8 years, same game not twice running).
**B-B**
- B4 `law.js` (03 P0): heat steps, caught stacking, dossier and R, the 5-step ladder, arrest, `raid`, `knock`, `stopped`, prison loop with `p:lift`, `p:read`, `p:headdown`, `p:yard`, `serve`, parole, release.
- B5 `moves-people.js`: `meet`, `favor`, `bribe` (cop, clerk), `threaten`, `recruit`, `extort` (02, 08 section 9).
- B4b offers that depend on law and bribes ship here, not in wave 3: `cop-whisper` (needs `bribe`, heat >= 50) and `lawyer-card` (needs the arrest event and the lawyer modifier), as `EVENTS` rows in `data-text.js` registered by B-B (texts from 11 section 10, triggers from 10 section 4).
- B6 UI: person pick sheet, goal line, recap, primary nudge, prison overlay, arrest and release stamps, School tab (13 sections 3, 5, 8, 9; 00 10.1).
**Acceptance**
1. 300 lives: arrests happen; for bots that reach 25 playing 2 Big jobs a year the mean prison years is 3-9; the law label shows in the header.
2. Every P0 event instantiates with a fake `c`, `text()` has no "undefined" or "{", every choice applies its `fx`.
3. Scenario: heat 60, R 6, 1,000 `runYears(1)`: raid rate 22-30%.
4. Named class pupils reappear as adult cast in at least half of role calls (08 section 7).
5. Ages 5-17: every year has a challenge or a beat; after 18 never two empty years in a row.

### Wave 3a: families, world, Crossroads, echoes
Goal: the inside road works, the world answers with offers and echoes.
**B-A**
- A8 `families.js` (04 P0): joining by test and offer, `P.fam`, `fjob` (game and errand kinds, two people/story samples per family), trust, wage and cut, ranks to Underboss, promotion events, the vacancy guarantee, family lawyer, `job:ask`, `sitdown`, `leave`, drop.
- A9 `world.js` (10 P0): `worldTick` (people, families, mood, power, tension), deeds with `anger` and `eye`, `hitCheck`, the remaining P0 offers incl. `hit-warning` (needs `hitCheck`) and the three refusable Crossroads offers at 17-19 (11 section 10), year beats from news, owner changes.
- A10 `events-adult.js` (11 sections 5-10 P0): the P0 adult stories (10 minus `crew-gossip` and `betrayal-hint`, which W-B moved to P1), 8 echoes, 20 beats, offer texts, fall warnings, family event ids.
**B-B**
- B7a family-side UI: promotion stamps (gold for rank), trust chip, `fjob` sheet, Profile File and Dossiers tabs, goal line wired to family and offer state.

**Acceptance 3a**
1. A bot joins a family by test or offer in 40% of lives that reach 25 and reaches Soldier by 30 in a third of those; the Crossroads scout offer follows a public fight at 17-19; a bot refusing all three offers survives to 40.
2. Every P0 offer fires in 200 lives; deeds expire after 6 years; the world tick stays under 20 ms (timed in the report); a family has the vacancy guarantee after 6 waiting years.
3. P0 echoes fire with a remembered name in 100 lives.

### Wave 3b: power and falls
Goal: solo and own reach their tops; the top can be lost.
**B-A**
- A11 wiring support: `ex.deed` consumers in `world.js`, `hitCheck` hooks, fall warning texts check; content fixes from the critics.
**B-B**
- B7 `power.js` (05 P0): `computeStanding`, solo rungs 1-5, `found`, crew, `claim`, `task:collect`, `task:muscle`, tiers 1-5, succession and the Hit coup, falls Betrayal, Coup, Law with the one-year warning and reaction, `ex.deed` emission.
- B8 UI: final titles, hall screen, Profile File and Dossiers, `found` name picker, gold only for family rank (13).
- B9 balance pass with `--report` against 06 section 4 by editing `tune.js` only.
**Acceptance 3b**
1. One scripted bot per direction reaches standing 5 within 80 simulated years; every fall has its warning line a year before and about 60% survival with the reaction.
2. 06 hard checks over 300 lives: standing 1 within the first 15 minute-equivalents in 70%, death before 45 in 45-65%, natural death after 70 in 10-20%.
3. Certificates for scripted inside, solo and own endings show records and a title.

## 4. After P0
**Wave 4 (P1)**: trial choices, `p:appeal`, `p:guard`, `p:break`, climate, audit, informant; `stake`, `launder`, `gamble`; the captain and `official:buy`; `tribute`, `skim`, `defect`, `rat`, `report`; wars with fronts; Vote coup; the rest of the family job kinds; P1 stories and offers; City Plan map and person card; hall polish; `punchbag`, `candle`, `confess`, `checkup`, back-room clinic; the Run minigame.
**Wave 5 (P2)**: `flip`, the Con fall, Expose, other officials, bail, `suit`, `flat`, more parents cards, high-school crime extras, 60 titles.
Ownership stays as in section 2.

## 5. Test plan
- `node tools/smoke.js` and `--report` each wave; thresholds from the acceptance lists are asserted in the report (exit 1 on a miss).
- `tools/sim.js` (K-2): 200 lives, every P0 event id fires, every `text()` is clean, every fx key valid, `P` round-trips through save and load.
- `#dev` hooks: `DEBUG.setState`, `DEBUG.runYears`, `DEBUG.startMinigame(game, id, tier)`, `DEBUG.setSeed(n)` (seeds `rnd/chance/pick` and `check/gain`; minigame internals use `Math.random`, so assert distributions).
- K-1 device check after waves 1, 2 and 3b: 390x844, 44 px targets, no horizontal scroll, a 10-minute session.
- Critics review each merged wave against these lists.

## 6. Risks and cut order
With about four hours in total, if a wave overruns cut last-first: echoes and beats beyond 10; pupil actions beyond Befriend and Take a lunch; people and story family jobs; the Law and Betrayal falls (keep Coup); offers beyond the Crossroads three and `notice-*`; the hall screen. Never cut: year hooks, heat and arrest, the certificate with a title, one path to each top.
Traps: rooms without `bonus` crash (guard first); a reload during a minigame (wave 0); `P.pending` shifted before a minigame ends; `LAST` has reserved surnames; the fight engine has no `rounds` or `dmgMul`, so any such option must be specified in 12 (default: cut 2-on-1 and multipliers).

## Depends on
- 00-13 (their P0 tags), reviews/k2-tech-audit.md for the hook and test seams.

## Open questions
- Assumes the orchestrator pre-creates stubs and manifest entries before wave 1.
