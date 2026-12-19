# 12 - Minigames: the five existing ones, their reuse, and one new one

Summary: the five minigames stay exactly as built (rules in CLAUDE.md are binding); the MVP gives them a difficulty ladder (tier 0-2), many more jobs and rooms as data, a mirror trick for cheap variety, and a rule for being interrupted. One new minigame, the Run (a chase and race), is added because three owner-chosen stories (cross-country) and the getaway of every job need it.
No minigame is skippable (owner). Mandatory ones stay under 45 seconds; big jobs may run 1-2 minutes. Repeats feel different through variants, not through shortcuts.

## 1. Shared contract
Every minigame is started by an outcome object (`play()` in game.js): `{ fight|sneak|safe|memory|sling|run: job }` where `job.end(result, extra)` returns an outcome or `null` after queuing a follow-up. Add two things for all of them:
- `job.tier` 0, 1 or 2 ("harder" in 04): the same game, tougher parameters (table in 2).
- `job.id` (a string: job registry key) so that an interrupted minigame can be rebuilt (section 8).
Results (the `how` / grade the `end` callback receives, unchanged for the old ones):
| Game | result | grade for stories (11) |
|---|---|---|
| fight | win / lose / flee callbacks | great = win with `taken < youMax/3`, ok = other win, bad = lose, flee = flee |
| sneak | win, loud, fled, caught, quit | great win, ok loud, bad fled/caught |
| safe | open (tries 3 = clean), locked, late, quit, found | great open first try, ok open later, bad rest |
| memory | all, late, quit + `taken` | great all, ok >= 60% of the debt/goal, bad otherwise |
| sling | great/ok/bad + hits | as built (4-5 / 2-3 / 0-1) |
| run | first, close, behind, caught + `gap` | great first, ok close (within 8% of the track), bad behind |
`grade(result, extra)` helpers (`gradeOf(game, result, extra)`) go in `minigames.js` so stories do not repeat the table.

## 2. Difficulty ladder (`tier`)
| Game | Tier 0 (Associate, kid, tests: as built) | Tier 1 (Soldier, teen jobs) | Tier 2 (Capo, big heists) |
|---|---|---|---|
| fight | foe from `FOES` as built | foe hp x1.25, pow x1.1, needle speed x1.1 | hp x1.5, pow x1.2, needle speed x1.2, your Solid/Perfect zones x0.9. NO learning foe and no feints: those stay in the test room until the owner approves (owner rule) |
| sneak | room as built | add one `cop`, shift moves -10 | add a `cam` and a second `dog`; mask entry unavailable |
| safe | 4-5 digits, 15-18 s (as built per job) | +1 digit, -2 s | +2 digits, -4 s, only 2 tries |
| memory | 6 pairs (`items[]` of the job), time as built | 8 pairs, time -3 s, junk 3 | 10 pairs, time -5 s, junk 4 |
| sling | targets x1 | targets x0.85 | targets x0.7 |
| run | track 100, rival 0.9 | track 120, rival 1.0, 4 hazards | track 140, rival 1.1, 6 hazards |
Smarts and strength keep their documented effects; tiers only change the job. The fight rules (needle crosses once, stamina, grades) are untouched.

## 3. Fight
Entry: `brawl(foe, name, win, lose, flee)`; `foe` may be a key of `FOES` or an object. Extend `FOES` (data only):
| key | hp | pow | spd | mix (punch/block/grapple) | used by |
|---|---|---|---|---|---|
| `kid` | as built | | | 2/1/1 | yard, lunch-tax, rope-swing (the pupil's own stats replace the roll: `fighterFrom(person)`) |
| `thug` | 50 | 14 | 1.1 | 1/1/1 | as built, rooftop-brawl x0.7 |
| `cop` | 70 | 16 | 1.0 | 2/2/1 | resisting arrest (03) |
| `inmate` | 65 | 15 | 1.1 | 2/1/2 | prison yard (03) |
| `bouncer` | 80 | 17 | 1.0 | 1/2/2 | club jobs, `back-of-the-club` adult |
| `nightfighter1..3` | 60/85/110 | 14/18/22 | 1.0/1.2/1.4 | 2/1/1 | `fightnight` (02) by venue tier |
| `defaulter` | 55 | 13 | 0.9 | 1/2/1 | `enforce` (04) |
| `hitman` | 75 | 19 | 1.3 | 2/1/2 | assassination attempts (10), `hitman-contract` |
Persons from 08 fight through `fighterFrom(person)`. The Fight Test Room's v2 rules (feints, learning) remain test-only until the owner approves. Fights in stories add only the existing `exact` injury switch.

## 4. Sneak
Entry: `{ sneak: { room, entry, label, end(how, bonus) } }`. Room format unchanged (`#` wall, `B` blocker, `.` floor, `S` front door, `R` back way, `*` target, `$` bonus; 7 wide, 6-10 tall; cop/cam/dog guards).
### 4.1 Variety tricks (no new engine code beyond one helper)
- `mirrorRoom(room)`: flips the map horizontally; swaps `left/right` in `face`, `points`, `turns` (and `up-left/up-right`, `down-left/down-right`), mirrors every `x`, the `zone` rectangle of dogs, and keeps `S`/`R` at their mirrored column; applied with 50% chance each time. A smoke assertion runs a BFS from the door to `*` on every room, mirrored or not, to prove it stays solvable.
- `entry` per job decides the door (existing mask/back/shift).
- Target and bonus are set by the job (`target` glyph icon, `bonus {icon, text, fx}`), so one room serves many briefs.
### 4.2 New rooms (`SNEAK_ROOMS`, data only; each kept 7 wide)
| id | Used by | Size | Guards | Target | Notes |
|---|---|---|---|---|---|
| `kid_yard` | `ball-fence` | 7x6 | 1 old man (cop, icon 👴, walks left-right), 1 dog | the ball | easy, bonus a pear |
| `kid_shop` | `candy-heist` | 7x6 | 1 shopkeeper (cop icon 🧓), 1 cam (a mirror) | sweets | |
| `school_roof` | `night-roof` | 7x7 | 1 caretaker, no dog | the roof door | |
| `club_back` | `back-of-the-club`, `pickup` | 7x8 | 2 bouncers (cop icon 🕴️), 1 cam | the stage door | |
| `container_yard` | `cargo-night`, `smuggle` (02) | 7x9 | 2 cops, 1 dog | crate | two rooms with the container row layout |
| `shop_quiet` | `holdup` quiet (02) | 7x7 | 1 keeper, 1 cam | till | shifts +1 for tier |
| `vault_corridor` | `bank` stage 2 (02) | 7x10 | 2 cams, 2 cops | the vault door (leads to safe) | no bonus; tier 2 only |
| `safehouse` | `war job` (04), assassinations | 7x9 | 3 cops (icon 💂) | the target man | tier 1-2 |
| `warehouse` | `pickup`, `insurance` (04) | 7x8 | 1 cop, 2 dogs | the case | |
Sample maps (verify cones in the dev test room; builders may shift one tile):
```
kid_yard:          shop_quiet:
'*..B...'          '###R###'
'.B...B.'          '.B..B..'
'...B...'          '...B...'
'.B...B.'          '.B...B.'
'.......'          '...B...'
'###S###'          '*B...B.'
                   '.......'   (a 7th row; S below: '###S###')
guards kid_yard: cop 👴 at (6,4) walking [[6,4],[0,4]] face left; dog zone [4,0,6,2]
guards shop_quiet: cop at (6,3) points [[6,3],[1,3],[1,5]]; cam at (0,0) turns ['down','down','down-right','down-right']
```
**Hard requirement (K-2)**: every room needs a `bonus {icon, text, fx}` OR the code must read `S.room.bonus?.icon` (renderSneak ~695 crashes otherwise). Rooms that have no real bonus carry a dummy `$` tile with a flavor item (a pear, a pen) and `fx: {}`.
Existing `MORETTI_JOBS` (4 rooms) and `SNEAK_TEST` are kept as the first four `SNEAK_ROOMS` entries (`moretti_*`).
Not a minigame change: sneak rules (cone depth 3, alarm chase 2 steps, knock-out from behind with `0.45 + str/150`) as built.

## 5. Safe
Entry: `{ safe: { ...job, method, end(how, tries) } }`; `job = { place, digits, time, insider, caughtBy, brief, win }`. Add `JOBS`:
| id | place | digits / time | notes |
|---|---|---|---|
| `grandma-tin` | grandma's flat | 4 / 25 | kid story; code is a date; `insider` the neighbor |
| `school-office` | the principal's office | 4 / 20 | teen; `caughtBy: 'school'` -> school entry, not police |
| `pawn-lockbox` | Gold Standard Pawn | 5 / 18 | |
| (the 4 `DELACROIX_JOBS`) | as built | 4-6 / 15-20 | tier 0 |
| `hotel-suite`, `yacht` | as built shape | 5 / 16 | family jobs tier 1 |
| `bank-vault` | Harbor Savings | 6 / 14 | tier 2, 2 tries; second stage of `bank` (02) |
| `lawyer-files` | Pryce & Dunn | 5 / 16 | solo `breakin` |
`method` still scope / closet / bribe; the bribe price scales `BRIBE x (tier+1)`. `caughtBy` may now be `school` (kids/teens): the `nabbed` follow-up is replaced by `ex.rec` for the school dossier.

## 6. Memory (pairs)
Entry: `{ memory: { ...debtor, end(how, taken) } }` where the job has `items[]` (6 kinds, pairs) and `owes`. The same engine is re-skinned by data: the items list carries icons and values, `owes` becomes the goal.
| Theme | Items | Goal | Used by |
|---|---|---|---|
| debtors (as built, 6) | valuables and junk | the debt | collect test |
| `chess` | pawn, knight, rook, bishop, queen, king (value = points 2,3,5,3,9,0) | 15 | `chess-grandpa` |
| `quiz` | 6 pairs of word and picture (value 1 each, 0 for trick items) | 5 | `quiz` |
| `cards` | rank pairs: A K Q J 10 9 (value = chips 20,15,10,10,5,5) | $60 | `card-night`, casino jobs (04) |
| `ledger` | 6 line items of a tab book (value $5) | $30 | `back-ledger` |
| `casino` | chips, dice, roulette ball, a marked card (value 0 but it ends the game: a "bust" item that costs half the haul) | tier 1 | Castellano `casino` job |
| `evidence` | files, tape, photos, a clean file | tier 1 | police-record jobs |
Memory tiers: more pairs, shorter time (2). Time bonus from smarts `+smarts/20` s stays.

## 7. Slingshot
Entry as built: `{ sling: { scene, str?, smarts?, end(grade, hits) } }`. Scenes (`SLING_SCENES`): `cans`, `house` plus two data-only additions using the same `kind` code (no new drawing code needed):
- `rooftop` (kind can): five bottles on a water tank, pigeons painted as the same can shape in a duller colour; sky dusk, targets on `post` and `wall` mounts.
- `fair` (kind can): a gallery counter with five tin ducks; neon palette (`sky ['#1b0f2a','#5c2a52']`), ground dark wood.
Tier shrinks targets by the factors in 2 (`SL.targetScale`). Strength is read with `slStr(p)` (children's 5-20 scale); for ages 13+ the scale is open: MVP proposal one continuous formula: up to age 12 `clamp((str - 5) / 15 * 100)` as built, from 13 `clamp((str - 5) * 100 / 70)` (a typical teen of str 20 gets about 21: a weak shot, right for 13). Team decision, listed in SAZETAK.

## 8. The Run (new minigame)
A short sprint where timing and breath decide a chase or a race. Built from DOM only (no canvas): a track bar with two markers, two big buttons.
**Entry**: `{ run: { track, rival, label, scene, end(result, gap) } }`.
- `track`: `{ len: 100, hazards: [{ at, kind: 'puddle'|'fence'|'dog'|'crowd' }], tier }`.
- `rival`: `{ name, speed }` (speed factor 0.8-1.1). In a getaway the rival is "the pursuer"; if it catches you the result is `caught`.
- `scene`: key of `RUN_SCENES` (colour set and one-line caption): `field` (cross-country), `alley` (tag-and-run, night), `market` (purse-snatcher), `docks` (cargo night).
**Controls**: two buttons L and R, tapped alternately like strides; each stride must land while a ring around the next button is inside its bright band (the same Perfect/Solid/Sloppy idea as the fight meter: a Perfect stride gives 1.3 speed, Solid 1.0, Sloppy 0.6, a repeated button or a missed one stumbles 0.3 for 0.5 s). A "Jump" button appears under the next hazard with a 0.7 s window: miss it and speed drops to 0.4 for 1 s.
**Stats**: strength widens the bright band (`+0.12*str` percent) and sets the breath bar (`60 + 0.6*str` stamina; every Perfect/Solid stride costs 1; at 0 the band shrinks to 60%, like the fight); smarts reveals hazards 1.5 s earlier (the Jump button shows a ghost marker); `tier` raises rival speed and hazards.
**Result**: on finishing `len` before the rival: `first`; within 8% behind: `close`; further: `behind`; in a chase where the rival closes to 0 gap: `caught`.
**Length**: 12 s (kid) to 25 s (adult). **Phone**: buttons 64 px, forgiving window (+30% at first use of a life: `P.mgSeen.run`, as for all minigames: first-time grace only widens windows, never skips).
**Code**: `startRun(job, title)`, `renderRun()`, `runCmd()`, global `R` (not saved); about 220 lines; entry key `run` in `play()`. Test room entry only under `#dev`. Uses `mgHead`, `sv`, `tickClock` exactly like the others.

## 9. Where each game is used (reuse map)
| Game | Childhood and teen (11) | Tests (04) | Solo / jobs (02, 03) | Family jobs (04) |
|---|---|---|---|---|
| fight | yard, lunch-tax, new-kid, rope-swing, first-gloves, corner-boys, hall-fight | ring | punchbag, mug, fightnight, holdup loud, prison yard, resisting arrest | enforce, war fights |
| sneak | ball-fence, candy-heist, night-roof, back-of-the-club, cargo-night | sneak | holdup quiet, breakin, smuggle, bank | pickup, safehouse, war raid |
| safe | grandma-tin, school-office, pawn-lockbox | safe | breakin, bank | insurance |
| memory | chess-grandpa, quiz, card-night, back-ledger | collect | con jobs (02 money), casino | casino, ledger |
| sling | uncle, bet, windows, pigeons, fair-stall, bottle-yard | - | (hit with a gun later is not added) | - |
| run | cross-country, tag-and-run, purse-snatcher, paper-round | - | getaway stage of every Big crime (optional 25%), escaping arrest (03 Run) | getaway |
The slingshot stays a kid and teen game by design (it is the player's childhood weapon; it appears once more as a rare adult echo, the `uncle-letter`).
Frequency guard: the same game never twice in a row among challenges (existing rule); an adult year with a Big job has one minigame, not two (stages of a heist are one sheet, not two years).

## 10. Interruptions (00-core 2)
- Closing the app or leaving a running minigame counts as its quit/flee ending: fight flee (callback `flee`), sneak `quit`, safe `quit`, memory `quit` (keeps what was taken), sling `bad` with the hits so far, run `behind`.
- To make this survive a reload: `play()` writes `P.mg = { game, ev, choice, c }` before opening a minigame and `resolve()` clears it. On boot, if `P.mg` exists: rebuild the job by `EVENTS.find(id).choices[choice].run(P, c)` and call its `end` with the quit result (fight: its `flee` callback, or `lose` if absent), then continue. Moves that are not events (02 moves) store `{ game, move, c }` and rebuild through `MOVES[id].run`.
- Pausing: a minigame with a clock (safe, memory, run) pauses on `visibilitychange` and resumes (the deadline is shifted by the hidden time). The fight and sneak have no clocks.

## 11. Sizes and test hooks
`js/minigames.js` (the new run, `mirrorRoom`, `gradeOf`, tier tables) loads after the existing code; the five existing ones stay in `game.js` unmoved (K-2: no value in moving 1000 lines). `?dev#` test rooms: one entry per game with tier and mirror toggles, run and (via `DEBUG.startMinigame(game, id, tier)`) usable by `tools/sim.js`, which treats every minigame as a job with a forced grade distribution so lives can be simulated headless.

Depends on: 00 (checks, gain), 02 (moves that start minigames), 03 (prison yard, arrest), 04 (FJOBS, tier), 09 (school caughtBy), 11 (stories).
Open questions: none; the Run, `slStr` for 13+, and the rest are team decisions listed in SAZETAK.

## 12. Additions in revision (rooms, fight options, P-tags)
- **New rooms** (data only, 7 wide): `prison_wall` (`p:break` of 03, 7x9: 2 cops 💂, 1 cam, the target is the gate `*` and the door `S` is the cell block; P1, until then `p:break` reuses `safehouse`), `bank_lobby` (05 bank getaway as a Run-or-check; not a sneak), `yard_dock` = `container_yard` (the `smuggle` room: use that id).
- **`brawl` options**: no new options are built. Stories that wanted 2-on-1 or damage multipliers use a stronger foe instead (hp x1.5); `rope-swing` is a plain fight. If a later wave needs `rounds`, add `brawl(..., { rounds })` then.
- **Bank job in two minigames** (K-1 M2): `bank` plays `sneak` (vault_corridor) and `safe` (bank-vault, 2 tries); plan and getaway are checks with a text beat (the Run getaway is P1).
- **Time budgets**: kid/teen challenge minigames 20-45 s; Big jobs 60-90 s total.
- **Phone fairness**: first time a player meets a minigame in a life, windows are +30% (`P.mgSeen[game]`), never a skip.

## 13. P-tags
| Item | Tag |
|---|---|
| Tier 0-2 parameters (hp/pow/speed/digits/time/pairs/target size) | P0 (simple multipliers in `job.tier`) |
| `FOES` additions (`cop`, `inmate`, `bouncer`, `nightfighter1..3`, `defaulter`, `hitman`) | P0 |
| `mirrorRoom` + `bonus` guard + BFS test | P0 |
| Rooms P0: `kid_yard`, `kid_shop`, `school_roof` (`night-roof` needs it), `club_back`, `container_yard`, `shop_quiet`, `vault_corridor`, `safehouse`; P1: `warehouse`, `prison_wall`, `bank_lobby` | |
| Safe jobs: `grandma-tin`, `school-office`, `bank-vault`, `lawyer-files` | P0; `pawn-lockbox`, `hotel-suite`, `yacht` P1 |
| Memory themes: `chess`, `quiz`, `cards`, `ledger` | P0 (data); `casino`, `evidence` P1 |
| Sling scenes `rooftop`, `fair` | P1 |
| The Run minigame (section 8) | P1 (a data-only fallback: the Run stories use a sneak or a fight; the getaway stage is a check) |
| Interruption handling `P.mg` (section 10) | P0 |
| Pause on `visibilitychange` | P1 |
| First-time grace windows | P1 |
Team decisions (for SAZETAK): the Run is a P1 sixth minigame; `slStr` continuous formula; no skip anywhere.
