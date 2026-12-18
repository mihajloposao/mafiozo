# 01 - Current state of the code (version 0.37, sw cache `mafiozo-v48`)

Summary: Mafiozo today is a ~2.6k-line plain JS game: a childhood loop (age 5-12 yearly minigame stories), a once-a-year "Seek Out a Family" with four tests, six stats and death at 0 HP.
Everything after joining a family is missing: no adult years, no moves, no law, no ranks, no ending beyond the death certificate. This file is a map of what exists, with a KEEP / CHANGE / REMOVE proposal per item (proposals only; 00-core.md decides the spine).
Names are the real identifiers in `js/game.js` (G), `js/data.js` (D), `css/style.css`, `sw.js`, `tools/`.

## 1. Files and loading
| File | Role | MVP proposal |
|---|---|---|
| `index.html` | PWA shell: loads fonts, `css/style.css`, `js/data.js`, then `js/game.js`; registers `sw.js` | KEEP. Add script tags for new data files (see 14-build-plan). |
| `js/data.js` (515 lines) | content: names, families, tests, foes, scenes, rooms, CHALLENGES, EVENTS | KEEP as the content home; split into several `data-*.js` files once it passes ~1000 lines (proposal) |
| `js/game.js` (1649) | engine + all five minigames + UI + boot | KEEP; the minigames stay in it until a split is needed. New systems go in new files loaded before `game.js` or after `data.js`. |
| `css/style.css` (455) | Noir Dossier theme, tokens on `:root` (`--carbon --folder --sheet --rule --cream --red --green --gold --paper --ink`, fonts `--f-type` Special Elite, `--f-body` Public Sans, `--f-num` IBM Plex Mono) | KEEP; extend |
| `sw.js` | network-first cache, `SHELL` list of files; bump `CACHE` each release | KEEP; add any new js file to `SHELL` |
| `tools/smoke.js` | playwright, 3 random lives, exits 1 on page error | KEEP; extend (section 11) |
| `tools/artifact.html` | shell for the claude.ai artifact (inlines css + the 2 js files) | CHANGE: its `files` mapping in CLAUDE.md must list every new js file |

No globals are namespaced: `data.js` and `game.js` share one global scope (function declarations and `const`). `data.js` uses helpers defined in `game.js` (`rnd chance pick cash ok bad meh brawl clan joinFamily P cap closetRisk childHp` ...), which works because they are only called at runtime. Proposal: keep that style (no modules, no build).

## 2. Screens and flow
All UI is built with HTML strings (`render()`, `eventSheet()`, minigame `render*()` functions) and event delegation in one `document` click handler (`data-sheet`, `data-do`, `data-choice`, `data-seek`, `data-move`, `data-tile`, `data-sn`, `data-key`, `data-sf`, `data-card`, `data-mm`, `data-sl`, `data-ft`, `data-close`).

1. **Start** (`renderStart`): "New file" cover, first name, last name, gender (M/F), `Randomize`, `Begin Life` (submit -> `newLife`). Shown when `P` is null. KEEP; CHANGE: add a tiny "Records" (past lives) entry and a Continue state (13-ui).
2. **Main "dossier"** (`render(opt)`): header (name tab, family badge + seal if member, folder: Age, Year, Cash), scrolling life log (`P.log`, one `section.yr` per year, older years fade to opacity .6), six-stat grid (`statGrid`, changes flash/pop), nav with four buttons: `Activities`, `Crime`, `Profile`, `Age +1`. KEEP the look; CHANGE: the nav (13-ui).
3. **Sheets** (`SHEETS`, `openSheet`, `.overlay.sheet`): `activities` (empty text "Nothing to do here yet."), `crime` (disabled for age < 16, "You answer to the ... now" when in a family, else one "Seek Out a Family" button), `families` (the four families with their rumor, `data-seek`), `life` (Profile: full-screen cover with facts, stat grid, a "Test rooms" list, version). KEEP the sheet mechanism; CHANGE content.
4. **Event sheet** (`showEvent` -> `eventSheet`, `.overlay.modal`): title, kicker `Age N · Event`, optional family seal, text, hint, choice buttons (`.opt` with a checkbox); after a choice the same sheet shows the chosen box, the outcome text, a stamp (Good/Bad/Noted) and dotted-leader fx lines, then `Continue`; the six stats flash at the bottom. KEEP; this is the main narrative surface.
5. **Minigame screens** (`showModal(html, 'mgo')`, `mgHead`, a status strip of `sv()` values): fight, sneak, safe, memory, slingshot. Full-screen. KEEP.
6. **Death** (`renderDeath`): "Certificate of Death" on manila paper, Form VC-9, case number, name, age, born, died, cause, family + rank, cash left, most cash ever (`P.tally.peak`), final stats, `DECEASED` stamp, `New Life`. KEEP the form; CHANGE: add verdict/title, records, "Remarks" line (13-ui, depends on 00-core scoring).

Year loop today: `Age +1` (`DO.age` -> `ageUp`) -> if events are pending, show the next one; else `P.age++`, `newYear()` (new log block, `P.done = {}`), HP `+rnd(0,5)` capped by `hpMax()`, `queueChallenge()`, save, render with a flip animation, and after 520 ms `nextEvent()` if no sheet is open. From age 13 on `queueChallenge` finds no fitting challenge and returns silently without queuing, so adult years are empty: the player can only press Age +1 or visit Crime. The MVP year-opening code REPLACES `queueChallenge` (it must always queue something, 00-core 3.2), it does not extend it.

## 3. The state `P` (saved as JSON under `mafiozo.save.v1`)
| Field | Meaning |
|---|---|
| `first last gender` | name; `gender` 'M'/'F' (only used in the birth line) |
| `age` | starts 0 for the birth log, set to 5 when play starts |
| `born` | `new Date().getFullYear() - 5` (year of birth; year shown = `born + age`) |
| `district` | one of `DISTRICTS` (flavor only today) |
| `money` | cash, never below 0 (`applyFx` clamps) |
| `health` | HP and fight points; start `childHp()` 1-35 bell around 26; cap `hpMax()` = 35 up to age 12, else 100 |
| `str` | `rnd(5,20)` at birth (child range 5-20; adult scale undecided) |
| `smarts` | `rnd(15,90)` at birth |
| `respect heat` | 0-100, start 0 |
| `soul` | -100..100, start 0 |
| `alive cause` | death flag and cause string |
| `done` | per-year flags, reset by `newYear()`; only `done.seek` exists |
| `pending` | event queue: array of `{ id, c }` (id of `EVENTS`, context `c`) |
| `tally` | `{ peak }` most cash ever |
| `log` | array of `{ age, items: [{ text, tone, fx }] }`, newest last, capped at 100 years |
| `lastGame` | the last yearly minigame kind (no repeat) |
| `fam` | `{ name, rank }` once joined (`rank` index into `FAM_RANKS`); absent otherwise |
| `collect` | the Castellano night: `{ list, i, owed, got, pocket, lied, fam }`; deleted by the verdict |

Not in `P` (runtime only, lost on reload): `EV` (event on screen), `F` fight, `S` sneak, `V` safe, `M` memory, `SL` sling, `slTest`.
Problem to note for builders: a reload during a minigame loses the minigame but `pending` was already shifted (the event is gone); a Castellano night interrupted this way leaves `P.collect` dangling. PROPOSAL: CHANGE, treat "reload mid-minigame" as a failed/abandoned outcome (re-queue the event or resolve it as `meh`); see 14-build-plan.

Boot (`start`): `P = load()`, patches old saves (`str`, `soul`), `render()`, then `nextEvent()` if alive. Also supports `window.claude.hot` snapshots for the artifact viewer. `DO.restart` wipes the save.

## 4. Engine functions and helpers
- Helpers: `rnd(a,b)` int inclusive, `chance(p)`, `pick(list)`, `clamp`, `cash(n)` "$1,200", `plural`, `esc`, `cap`, `num`/`signed` (real minus sign), `mmss`, `seal(fam, gold, size)`.
- Outcomes: `ok|bad|meh(text, fx, cause)` return `{ text, fx, cause, tone }`; `tone` is 'good' / 'bad' / '' (meh). `fx` keys: `money health str smarts respect heat soul`. `applyFx` clamps (money >= 0; stats 0-100; soul -100..100; health <= `hpMax()`) and returns the summary string "+$300 · Respect +4" stored on the log item. `resolve(r, title)` applies fx, writes the log line, kills at HP <= 0 (`die(cause)`), saves, re-renders, shows the outcome on the event sheet.
- `play(r, title)`: an outcome object may instead contain `fight` (via `brawl()`), `sneak`, `safe`, `memory` or `sling`, which start that minigame; its `end` callback returns the final outcome (or `null` plus pushing a follow-up event, as `morettiEnd` does for `nabbed`).
- Family: `joinFamily(name, text, fx)` sets `P.fam = { name, rank: 0 }`, grants respect +5 plus fx, text "You are now an Associate of the X family". `seekFamily(name)` unshifts a random test event (`FAMILY_TESTS`) with `c.fam`.
- Events: `makeCtx(e, extra)` builds `c = { first, last, full, fam (random), ...extra, ...e.ctx(P,c) }`; `nextEvent()` shows the head of `pending` (skips unknown ids, runs `auto`); `choose(i)` shifts it and runs the choice.
- The log: `note(text, tone, fx)` appends to the current year block.

## 5. Event shape and the catalog
`{ id, title (string or (p,c)=>string), scene: true, when(p), ctx?(p,c), text(p,c), hint?, choices: [{ label (string or fn(p,c)), run(p,c) }] }` or `auto(p,c)` instead of text and choices. `when` is declared but NOT evaluated anywhere (events run only when queued): PROPOSAL: CHANGE, the MVP event system uses `when` for eligibility (11-events). `scene` is also unused. NPC lines carry no pronouns (CLAUDE.md).

Existing events (EVENTS, 16 total):
| id | kind | What |
|---|---|---|
| `yard` | yearly challenge, game fight | schoolyard fight; choices Hit first / Back off / Tell the teacher / Make fun of them (smarts check `clamp((smarts-20)/60, .05, .95)`); fight via `yardFight` |
| `uncle` | challenge, sling 'cans' | Uncle {FIRST_M name}; `uncleEnd` great/ok/bad |
| `bet` | challenge, sling 'cans' | older kids bet; Take the bet / Walk away (smarts excuse) |
| `windows` | challenge, sling 'house' | break Mr. {LAST}'s windows; Do it (soul -5) / Refuse |
| `ring` | family test | Volkov fight; random venue (`VOLKOV_VENUES`) + foe (`VOLKOV_FIGHTERS`) or `VOLKOV_CHAMP` |
| `sneak` | family test | Moretti sneak; `MORETTI_JOBS` (4), entry mask/back/shift |
| `safe` | family test | Delacroix safe; `DELACROIX_JOBS` (4), method scope/closet/bribe ($1000) |
| `collect` -> `debtor` -> (`sweep`) -> `handover` | family test chain | Castellano; 3 of 6 `DEBTORS`; hand over 100/90/70% |
| `nabbed` | follow-up | caught by cops or a mob: Break free / Fight / Give up |

Any family gives any test at random (`FAMILY_TESTS = ['ring','sneak','safe','collect']`), though the data names (VOLKOV_*, MORETTI_*, DELACROIX_*, castellano*) still reflect the original one-test-per-family design. Proposal: KEEP behavior; CHANGE naming to neutral `RING_*`, `SNEAK_JOBS`, `SAFE_JOBS`, `COLLECT_*` when touched.

## 6. Minigames: entry points
| Minigame | Entry (`play` key) | Parameters | Result to `end` | Notes |
|---|---|---|---|---|
| Fight | `brawl(foe, name, win, lose, flee?)` (`fight`) | `foe` = key of `FOES` (`kid`, `thug`) or object `{hp,pow,spd,mix,stam?,cross?}`; callbacks get the fight state `F` (`F.taken`, `F.you`, `F.youMax`, `F.them`, `F.round`) | win/lose/flee callbacks return outcomes; health lost x0.35 is added unless the outcome has `exact: true` | needle crosses once; grades Perfect/Solid/Sloppy; moves punch/block/grapple; stamina; reveal screen per round. `FOES.kid` built from str 5-20 and `childHp()` (`fighter()`). v2 (feints, learning, `SPARRING`) exists only in the test room. |
| Sneak | `{ sneak: { room, entry, label, end(how, bonus) } }` (`startSneak`) | `room` = `{ map[], guards[], target, bonus, shiftOff, shiftMoves }`; `entry` front/mask/back/shift; map glyphs `# B . S R * $` | `how` = win / loud / fled / caught / quit; `bonus` bool | grid 7x10, guards cop/cam/dog, coins to distract, knock-out from behind; arrows always, route dots at smarts 65+ |
| Safe | `{ safe: { ...job, method, end(how, tries) } }` (`startSafe`) | job = `{ place, digits, time, insider, caughtBy, brief, win }`; `method` scope/closet/bribe (pre-chosen) | `how` = open / locked / late / quit / found | watch the code light up (hold `(250+smarts*4)` ms, x1.6 closet), then enter within `time` s, 3 tries |
| Memory | `{ memory: { ...debtor, end(how, taken) } }` (`startMemory`) | job = `{ who, place, owes, time, items[6]{icon,name,value}, ... }` | `how` = all / late / quit; `taken` $ | pairs; time `job.time + smarts/20` |
| Slingshot | `{ sling: { scene, str?, smarts?, end(grade, hits) } }` (`startSling`) | `scene` key of `SLING_SCENES` (`cans`, `house`); defaults `slStr(P)`, `P.smarts` | `grade` great (4-5 hits) / ok (2-3) / bad (0-1) | 5 stones; `SLING` tunables; strength measured on child scale (5-20) under age 13 |

Shared: `mgHead`, `sv`, `tickClock`, `showModal(html,'mgo')`, `jobFam(job)` (family seal in the head during a test). Test rooms start the same functions without `end` (`test: true`). PROPOSAL: KEEP all five, reuse them in the adult game (12-minigames); no new engine is needed for the first reuse, only new job data.

## 7. Families and tests
`FAMILIES = ['Moretti','Volkov','Delacroix','Castellano']`; `FAMILY_INFO[f] = { rumor, meet }`; `clan(f)` plural; `FAM_RANKS = ['Associate','Soldier','Capo','Underboss','Don']`. Only rank 0 is ever set (`joinFamily`); there are no ranks above Associate in play, no trust, no yearly jobs. A family member cannot do anything in the game after joining. Crime sheet then shows only a sentence. PROPOSAL: CHANGE completely (04-families): keep the four tests as the entry doors (they are good), add life inside.

Test details worth preserving: joining grants respect (+5 base plus test-specific 6-15); `nabbed` shows the failure path; Volkov loss with the foe under half HP still joins; Castellano skim risk `share*1.5+0.2 + (lied?0.3) - smarts/300` (min .05) with death "Beaten to death for skimming".

## 8. Yearly challenge (childhood)
`CHALLENGES = [{ id, game, min:5, max:12 }]` for `yard (fight)`, `uncle`, `bet`, `windows` (sling). `queueChallenge()` picks a game among those fitting the age (never the same as `P.lastGame` when a choice exists), then a random story of that game; mandatory, no skip. The stat effects are fixed in each story (see CLAUDE.md for numbers). Children get no heat. Only one story per year; today none from 13 (00-core runs challenges through 17). PROPOSAL: KEEP the mechanism (game first, then story), CHANGE: extend `min/max` bands and fill ages 5-17 with 3-4 minigame kinds and 3+ stories each (11-events); from adulthood the yearly slot becomes a life-stage offer pool (00-core).

## 9. Data lists (D)
`CITY`, `DISTRICTS` (6: the Narrows, Old Quay, Southside, Harbor Heights, Crown Hill, Saltmarsh; used for birth only, but also named inside job texts), `FIRST_M`, `FIRST_F` (16 each), `LAST` (16), `FAMILIES`, `FAMILY_INFO`, `FAMILY_TESTS`, `PARENTS` (4), `KID_MEMORIES` (4), `FOES` (kid, thug), `SPARRING` (3, test room), `SLING_SCENES` (cans, house), `CHALLENGES`, `YARD_WHYS`, `UNCLE_WHYS`, `BET_WHYS`, `WINDOW_WHYS`, `VOLKOV_VENUES/FIGHTERS/CHAMP`, `MORETTI_JOBS`, `DELACROIX_JOBS`, `BRIBE` ($1000), `DEBTORS` (6), `SNEAK_TEST` (test room map), `EVENTS`. Uses `{n}`/`{u}`/`{o}`/`{clan}`/`{rival}` placeholders replaced by hand in `text()`.
Problem: `LAST` mixes real-sounding names; fine. Money in tests is small (cash $500-$8000 values) and nothing spends money (no shop, price, or income) except the $1000 bribe. 06-balance defines the scale.

## 10. Save
Key `mafiozo.save.v1`, whole `P` JSON on every `save()` (after each outcome, ageUp, newLife). Schema is not versioned beyond the key. PROPOSAL: CHANGE: the MVP adds many fields (people, places, dossiers, world, records), so bump to `mafiozo.save.v2`, add `P.v` (schema number) and a `migrate()` hook, and store the cross-life "records" under a separate key `mafiozo.hall.v1` (00-core 8.2) so a new life never deletes them (13-ui). `DO.restart` removes only the life key.

## 11. Test rooms, tools
- Profile -> "Test rooms": Slingshot, Fight (SPARRING, v2 rules), Sneak (`SNEAK_TEST`), Safe (`startSafeTest`), Memory (`startMemoryTest`). The Slingshot room has a Settings panel (scene, strength, smarts). PROPOSAL: REMOVE from the shipped UI (CLAUDE.md says to remove once the owner no longer needs them). Keep `startXTest` functions callable from the console and from the smoke test; hide the buttons behind a build flag `const DEV = location.hash === '#dev'`. The fight "v2" (feints, learning foes) stays test-room only unless the owner approves (binding).
- `tools/smoke.js`: clicks random buttons in overlays; handles the slingshot by drag; Age +1; checks `.dead`. PROPOSAL: KEEP, add (a) a deterministic seed hook (`Math.random` override via `?seed=`) so failures reproduce, (b) a long-life mode that runs until death with all moves enabled, (c) a JSON dump of `P` at the end for balance (06-balance sample lives).
- Artifact build: `tools/artifact.html` + CLAUDE.md release steps. KEEP.

## 12. CSS inventory (for 13-ui)
Reusable pieces: `.tab/.tabrow` (file tab), `.folder .fld` header, `.yr` log sections with `.clip`, `.sgrid6 .stat` (six stat fields with bars), `.nav` bottom buttons, `.overlay.sheet .nsheet` (menu sheet with `.list .item .nm .ds`), `.evs` event sheet (`.opt`, `.box`, `.outc`, `.out`, `.stamp good|bad`, `.leads .lead`), `.mg` minigame frame (`.mg-head`, `.status strip`, `.tip`, `.mg-rules`), `.cover` (folder cover), `.cert` (death certificate on manila, `.cf`, `.cstamp .deceased`), `.facts` dotted-leader rows, `.rule-h`, `.seal` (dashed/gold), `.danger`, `.ghost`, `.stamp-btn`. Single dark theme by design.

## 13. Summary of proposals
| Item | Proposal |
|---|---|
| Event queue, `ok/bad/meh`, fx keys, `brawl`, minigame APIs | KEEP |
| `when(p)` on events | CHANGE: make it real eligibility |
| Activities and Crime sheets | CHANGE: become move menus (02-moves) |
| Yearly challenge | KEEP mechanism, extend ages and stories |
| Adult years (13+) | ADD: yearly offers, moves, world (00-core, 10-world) |
| Family membership | CHANGE: life inside (04-families) |
| Test rooms | REMOVE from UI (dev flag) |
| Save | CHANGE to v2 + migrate + records key |
| District as flavor | CHANGE: becomes real (07-city) |
| Death certificate | KEEP, add verdict and title |
| Smoke test | KEEP, extend |
| Data file names `VOLKOV_*` etc. | CHANGE to neutral names when touched |

Depends on: 00-core.md (spine, stats, stages), 14-build-plan.md (file split, save key).
Open questions: none (this file only describes and proposes).

## 14. Builder warnings (from K-2 review) and P-tags
- **Crash to avoid**: `renderSneak` builds its glyph map eagerly with `S.room.bonus.icon` (game.js ~695). A room without `bonus` throws a TypeError. Every new room MUST carry a `bonus`, or the line must become `S.room.bonus?.icon` (two characters; P0 for 12's rooms).
- **Seeded random**: `rnd/chance/pick` can be seeded, but minigame internals use `Math.random` directly (needle delay, sling noise, shuffles, `slLand`). A `?seed=` hook reproduces events and outcomes, not minigame animation. State this in tools/sim.js; sim forces minigame grades instead of playing them.
- **Globals**: outcomes in `data.js` close over the global `P` and call game.js helpers at runtime. New files must only register data (`EVENTS.push`, `MOVES.x = ...`) and never read later files at load time.
- `data.js` `LAST` contains `Moretti` and `Volkov`; 08 reserves those for family blood relatives: remove them from `LAST` (P0, one line).
- A reload during a minigame: handled by 12 section 10 (`P.mg`).

## 15. P-tags (what the MVP must do about each item here)
| Item | Tag |
|---|---|
| Save v2, `P.v`, `migrate()`, hall key | P0 |
| `when()` real, `queueChallenge` replaced by year opening | P0 |
| Test rooms behind `#dev` | P0 |
| Neutral data names (`RING_*` etc.) | P2 |
| Smoke seed hook, sim.js, scenarios | P0 (seed + sim), P1 (scenarios) |
| Split data.js into data-*.js | P0 (new content only; old file stays) |
