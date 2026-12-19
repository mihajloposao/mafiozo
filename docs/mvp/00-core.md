# 00 - Core: the spine of the MVP

Summary:
- Mafiozo is a phone life sim: one life, 5 to death, one year per "Age +1", each year a few priced choices, always one eye on heat.
- Six stats, one money number, one ladder (standing 0-5) shared by the three directions, a hidden natural death year, a ledger of records and a final title.
- This file fixes the numbers and data shapes every other file uses. If another file disagrees, 00 wins until the orchestrator rules.

Everything respects CLAUDE.md. Where this file chooses on something CLAUDE.md leaves open, it says so.

---

## 1. Pillars

1. **Climb, then keep it.** The fun is rising (Nobody to Associate to Capo to Don, or to a name nobody can touch) and the fear is the fall. No winning screen. The top is a place you can lose.
2. **Every year says something.** No dead years: each year has a priced choice, an unseen risk, or a beat the world made because of what you did (rule 3.6).
3. **Heat is the clock.** Everything profitable makes heat; heat brings the law; the law takes years.
4. **Anecdote over optimisation.** Outcomes are specific, funny or grim lines with names in them. Two lives must not read alike. Randomness gives texture, the player gives direction.
5. **Short and finished.** A life is 25-45 minutes. Death is a result (records, title, verdict), not a punishment. "One more life" is the retention loop.

## 2. Target players and pacing

| Persona | Who | Wants | Design consequence |
|---|---|---|---|
| **Nina, commuter** (26, phone, 5-12 min sessions) | Bus, queues | A satisfying chunk in minutes, safe to quit anywhere | Autosave on every tap. A quiet year takes 5-20 s. No minigame over 2 min. |
| **Dario, story collector** (31, shares screenshots) | Evening player, loves BitLife and gangster films | Absurd, quotable lines; reversals; a certificate to screenshot | Named NPCs in outcomes, dark jokes, written falls, certificate with title and verdict. |
| **Kai, climber** (22, replays for records) | Optimiser, tries every direction | Clear ladders, uncertain risk he can learn, records worth beating | Hall of records, three different directions, risk hidden but learnable from patterns and after-the-fact explanations. |

Pacing targets (06-balance checks them; K-1's numbers adopted):

| Measure | Target |
|---|---|
| Session | 8-15 min, ends at any tap; save is automatic |
| Full life | 25-45 min, about 3 sessions. Played years about 35-55. Never above 60 min |
| Time per year | Quiet year 5-20 s. Year with a minigame 1-2 min. Prison year 10-20 s |
| Taps per year | Child 6-10. Teen 8-14. Adult quiet 4-8. Adult busy 20-35. Elder 4-6 |
| Compression | ages 5-14 about 5 min; 15-30 the densest; 60+ fast and heavy |
| First minute | Name, then the first minigame at age 5. No tutorial (owner). First decision in under 30 s |
| First crime | Reachable in the first session (age 14-16 inside 8-10 min) |
| First family rumor | By age 12 (a street rumor in a log line, 04); first test around minute 12-18 (age 16-19) |
| Anecdote cadence | A named, unplanned story beat in every year (3.6); a big beat (arrest, offer, betrayal, promotion, health scare) every 4-5 years |
| Minigames | Never skippable (the yearly challenge is "mandatory, no skip", big jobs resolve through minigames). Leaving a running minigame counts as the failure or flee ending already defined for it. Repeats are kept fresh by variants and kept short (under 45 s for mandatory ones; 12 has the numbers) |

## 3. Core loop and year rhythm

### 3.1 The screen loop
Header (stats) / the year's log / four nav buttons **Activities**, **Crime**, **Profile**, **Age +1** (owner). Activities holds self, people and money moves; Crime holds solo, organisation and family moves. The map overview (07, 13) is a Profile page. Prison is an overlay state (3.5), not a fifth button.

### 3.2 What a year contains
1. **Year opening** (automatic, at most one): a challenge minigame (ages 5-17) or, from 18, an opening event from the world (10, 11): a consequence, an offer, a story.
2. **Moves**: the player spends slots and counts (3.3).
3. **Mid-year consequence** (at most one extra): triggered by a move or a heat step, resolved on the same sheet.
4. **Age +1** closes the year (3.4).

### 3.3 Yearly counts and slots
Every move has a `count` (uses a year, almost always 1) and a `slot`:
- `small`: no minigame, resolves instantly from stats and luck. Needs no slot, once a year (a few twice).
- `big`: a minigame, fight, family job, heist stage, or anything that can change the life. Costs one **Big slot**.
- A year has **2 Big slots** (shown as pips). From age 60 one slot is lost unless standing >= 4. No move gives more. At standing 3+ orders replace labour: crew tasks (05) are small moves, so a boss plays at most two minigames a year and the crew does the rest (K-1: fewer, heavier years). This makes "which two jobs" the yearly decision.
- Counts are per move id: `P.done[id]`. The same family cannot be sought twice in a year (owner): `seek:<family>` count 1, and all tests share `seek:any` count 1, so one test per year total (also stops grinding).
- Longer cooldowns: `P.cool[id] = age when available`.
- **Visibility**: a move is shown only when its hard unlock holds (age, standing, place state open, a person met). At most 6 moves are shown per menu page: the rest of the unlocked ones sit behind "More"; locked ones appear only as street rumours (a log line), never as a locked list (K-1). Shown but unaffordable: greyed with the price.
- Each move shows its price (money, a known side effect such as "Heat +") before the tap. The success chance is never shown (owner). Big jobs may have a planning sheet of their own (02).

### 3.4 What Age +1 does, in this order
1. If `P.pending` has an unresolved event, show it instead (as today).
2. `P.age++`, `newYear()` (reset `P.done`, `P.big = 0`, new log block).
3. **Natural death check** (7). If it fires: `die(cause)`, stop.
4. **Body**: age arc and HP cap (5.4), HP regen, temporary wounds heal.
5. **Money** (`moneyTick`, uses the standing held at the start of the year): income and upkeep (family wage, crew wages, place takings, stakes, living cost, lawyer and official retainers) per 06. **Living cost is 0 until age 22** (family covers it), then `500 + 700 x standing` ($300 + $400 x standing with a flat). **Shortfall** (money would go below 0): money becomes 0 and the event `broke` fires with three choices: *Borrow from a shark* ($ amount of the gap; `P.debt` with 25% yearly interest, 3 years to repay or a beating event), *Sell something* (a stake or the flat, if any), or *Do a small job* (a forced `pickpocket`/`shoplift` outcome now, no Big slot). Never a game over.
6. **Law tick** (03): heat cooling, dossier ageing, pressure step may enqueue a police event; in prison the year is served.
7. **World tick** (10): people age, die, change; families shift; places change.
8. **Year opening** (3.2) and the **year beat** (3.6).
9. `save()`, render, then (after 520 ms, as today) start the first pending event.
Violent death is not a step: it comes from outcomes (`cause`, HP 0) at any time.

### 3.5 Overlay state
`P.state` is `'free'` or `'prison'` (03). In prison the menus show prison moves (03) and the year has 1 Big slot.

### 3.6 No dead years
Every year the log gets at least one **year beat** (a line with a name, 11 owns the pool): a rumour about a family, news of a classmate, a memory, a change in a place. Rule: two years in a row never have an empty opening AND an empty log. The beat is free and never a decision.

## 4. The six stats

All integers, shown as exact numbers (owner). `P.health` is HP.

| Stat | Key | Range | Birth | What it is for |
|---|---|---|---|---|
| HP | `health` | 0..cap | `childHp()` bell 1-35, mean 26 (existing) | Fight points; 0 is death. Cap by age (5.4) and scars (5.6). |
| Strength | `str` | 0-100 | 5-20 flat (existing) | Fight zones, intimidation, muscle jobs, carrying, slingshot calm. Floor 5 once reached. |
| Smarts | `smarts` | 0-100 | average of two `rnd(15,90)` (triangular, fewer extremes) | Planning, lying, persuading, cons, money moves, sneak route dots (65+), slingshot circle. Street cleverness (owner). Name unchanged. |
| Respect | `respect` | 0-100 | 0 | The city's fame and fear. Unlocks offers by tier, makes threats and recruiting work, raises what is asked of you and how closely the law looks. |
| Heat | `heat` | 0-100 | 0 | The law's attention (03). Never grows at ages 5-12 (owner). |
| Soul | `soul` | -100..100 | 0 (owner) | Deeds. Never blocks a choice. Doors in 4.2. |

Money: integer dollars, floor 0, `tally.peak` tracks the best.

### 4.1 Skill checks (one shared formula)
`check(score, difficulty)` succeeds with chance `clamp(0.5 + (score - difficulty)/100, 0.05, 0.95)`. Difficulty: easy 30, normal 50, hard 70, brutal 90. The number is never shown; the outcome text and stamp say the result.
- **Skill score**: smarts (planning, lying, cons, money); strength (muscle jobs); `(smarts + str)/2` (mixed).
- **People score**: the one formula is in 08 section 9 (`persuade`: smarts, respect times the archetype's fear, soul fit against what the person likes, plus opinion/5). That is the owner's "smarts, respect and soul together". Threaten adds strength: `+0.2*str` to the score. 02 calls it for every people move.
- Moves may add `bonus` points (helpers, items) to the score.

### 4.2 What the stats open
| Stat | Effect | Doors |
|---|---|---|
| HP | Below 25% of cap the header warns; treatment becomes a real choice | - |
| Strength | Fight zones, muscle jobs | Volkov ring easier; "Muscle" job options; bouncer job needs 40+ (a logical lock) |
| Smarts | Checks, hints | 55+ laundering moves; 65+ route dots; 70+ "Fixer" offers |
| Respect | Tiers `RESPECT_TIERS`: Unknown 0-9, Local 10-24, Known 25-44, Respected 45-69, Feared 70-89, Legend 90-100 | Offers (11) key on tiers; the tier word is how the street names you |
| Soul | Table below | Offers of their own |

| Soul | >= +40 straight | <= -40 cruel |
|---|---|---|
| Gifts | Honest people trust and talk (fit up), crew loyalty higher, judges soften one sentence step, doctor and church give discounts and tips | Threats and extortion score +10, enforcer and hitman offers, rivals back down, respect from violent outcomes +25% |
| Prices | Crooked bosses read soft (trust grows 25% slower), easy mark for cons, cruel deeds leave guilt lines | Crew betrayal chance up (fear is not loyalty), juries harsher one step, honest contacts avoid you, informants talk faster |
| Middle | no bonus, no penalty, most offers appear | |

## 5. How stats change

### 5.1 Rules
1. All changes go through `fx` on outcomes. Losses from failure equal gains from success in size.
2. Nothing changes by itself except HP regen and the age arc (5.4). No "rust when unused" (owner).
3. **Training** (Activities, 02): `gain = floor(base * (1 - v/100) + Math.random())`, `v` the current stat, `base` usually 2-3. Training stops at `TRAIN_CAP = 70`; above it only deeds raise a stat (owner: the top is reached through deeds).
4. **Deeds** (minigames, jobs, fights) raise stats without a cap by the tables in 06.
5. `applyFx` clamps as today (money >= 0, soul -100..100, health 0..`hpMax()`).

### 5.2 Respect
Up: winning fights, big jobs, promotions, release from prison (by years served), recruiting, public deeds. Down: failing publicly, running, being exposed as a rat, losing a fight, a petty arrest, being robbed. One city-wide number; each person has their own opinion (08).

### 5.3 Heat
Rules in 03. Small moves add 1-4, big crimes 5-25; bribes and lying low remove it. Children never gain it.

### 5.4 Age arc (the body falls, the mind does not)
Applied at step 4 of Age +1, shown as one muted log line only when something changed ("Your knees have opinions. Strength -1.").

| Age | HP cap (before scars) | HP regen / year | Strength natural change | Smarts |
|---|---|---|---|---|
| 5-12 | 35 | +0-5 (agreed) | 0 | 0 |
| 13-17 | 100 | +0-5 | +1 if str < 60 | 0 |
| 18-24 | 100 | +0-5 | +1 if str < 55 | 0 |
| 25-44 | 100 | +0-5 | 0 | 0 |
| 45-54 | 100 | +0-3 | -1 with 50% chance | 0 |
| 55-64 | `100 - 2*(age-54)` (98 down to 80) | +0-2 | -1 | 0 |
| 65-74 | same line (78 down to 60) | +0-1 | -1 | 0 |
| 75+ | `max(40, 100 - 2*(age-54))` | 0-1 | -2 | 0 (the mind does not fall: owner) |

Strength floor 5. HP above a new cap is cut to the cap. This is the body arc the Vision asks for ("strength and HP rise in youth and fall in old age, the mind does not"), with free numbers; growth stops low (60/55) so deeds decide. Strength at 13 simply carries on from the child number (5-20 at 12), no conversion; 12 keeps the child scale for slingshot until 12 and the continuous adult formula from 13.

### 5.5 Birth and origin
`newLife` rolls `health = childHp()`, `str = rnd(5,20)`, `smarts` triangular, `respect = heat = soul = 0`, `dieAt` (7), `district`, and one **parents card** (existing `PARENTS`, each now with one small bonus; the start of the owner's "origin shaping the start", kept tiny). Applied once at age 5, written in the Born block:

| Parents | Bonus |
|---|---|
| Father fixes boats, mother nights at a diner | `str +3`; docks offers weigh more |
| Mother's cash laundromat | `money +$150` |
| Father drives a cab, "friends downtown" | `respect +2`; every family rumour is known from age 5 |
| Raised by grandmother above a bakery | `soul +5`; HP regen +1 a year until 18 |

W-B may add parents with exactly one small bonus each, never a penalty.

### 5.6 Serious wounds (owner)
Only an outcome with `ex.scar = n` (5, 10 or 15) lowers the cap for good: `hpMax() = max(20, ageCap(age) - P.scars)`. A fist fight never scars. Gunshots, stabbing, a bad prison beating and crashes may.

## 6. Life stages

| Stage | When | What the player does | Opens |
|---|---|---|---|
| **Kid** | 5-12 | Yearly challenge, school (09), no crime, no heat | First stats, first named people |
| **Teen** | 13-17 | Challenge each year (teen pool), school, gym, petty theft from 14 (heat 1-3, juvenile dossier entries), high school choice | Seek a family from 16, the test runs at once (04) |
| **Rookie** | 18+, standing 0-1 | Opening events replace challenges; all menus open | Solo crime, family approach, money moves |
| **Rising** | standing 2-3 | Jobs for a boss or a crew; from 3 crew tasks and orders; prison is a real risk | Recruiting, favours, bribes |
| **Power** | standing 4-5 | Orders replace labour; the fall is the story | Wars, succession or coup, shadows, double game (05) |
| **Old** | 60+ | Fewer slots, falling HP cap, health scares | Last jobs, deaths of old friends (10) |

The Profile shows the stage. It filters which opening events can draw. Prison overlays any stage.

### 6.1 Standing: one ladder, three directions
`P.standing` 0-5 and `P.dir` in `'none'|'inside'|'solo'|'own'`. `P.tally.top = {n, dir}` is the highest ever. Conditions: 04 (inside), 05 (solo, own). Standing can fall; `tally.top` cannot. Rung 5 is the top, not a win: nothing ends.

| n | Inside a family | Solo | Own organisation |
|---|---|---|---|
| 0 | - | Nobody | - |
| 1 | Associate | Small-timer | Crew founder (you and 1-3) |
| 2 | Soldier | Hustler | Crew boss (4-8 people, a street) |
| 3 | Capo | Operator | Gang boss (2 districts) |
| 4 | Underboss | Outlaw (a name) | Head of a Family (4+ places, others see a threat) |
| 5 | Don (succession or coup) | The Ghost | Don of Velmora |

## 7. Natural death

- At birth a hidden `P.dieAt` is drawn: normal(mean 74, sd 7), clamped 52-92. Never shown (risk not shown).
- It moves only through `ex.fate` (years added to `dieAt`) and these automatic sources:

| Source | Change to dieAt |
|---|---|
| Scar | -1 per 5 scar points |
| Year ending with heat >= 70 | -0.5 |
| Each prison year | -0.5 |
| Year ending with HP under 25% of cap | -0.3 |
| Doctor "Checkup" (02, once a year) | +0.3 each, total from checkups capped +4 |
| Two or more training moves in a year | +0.2, total capped +3 |
| Putting affairs in order after a health scare | +0.5 once |

- At step 3 of Age +1: if `P.age >= round(P.dieAt)`: `die(pick(NATURAL_CAUSES))` (8-10 lines in data.js, with a prison variant). Soul has no effect (owner keeps soul and fate apart).
- **Foreshadow**: at `round(dieAt) - 4`, `-2`, `-1` a health scare event (11): chest pain, a doctor's line. Choices: take a Checkup now, push on, or put affairs in order. Nothing says the number.
- Result: a careful life reaches 80+, a hunted scarred one dies in the 50s, most players die younger by violence or prison. A natural death under 52 is impossible; earlier deaths come from HP 0.

## 8. End of life

### 8.1 Records (`P.tally`)
| Record | Field | Meaning |
|---|---|---|
| Money | `peak` | highest cash held at once |
| Respect | `peakRespect` | highest respect |
| Position | `top = {n, dir}` | highest standing and direction |
| Territory | `places` | most places paying you at once (05) |
| People | `crew` | most people under you at once |
| Life | age at death; `prison` years; `jobs` big jobs done; `kills` deaths on your hands (never shown during play) |

(Territory and people were open in CLAUDE.md; they exist now.)

### 8.2 Hall
`mafiozo.hall.v1`: `{ best: {peak, peakRespect, topN, places, crew, years}, lives: [last 12 summaries {name, bornYear, age, title, cause, top, peak}] }`. The death screen tags a new best with manila ink (gold is reserved for family and rank).

### 8.3 Final title
Title = `[epithet] + base`, base from `(top.dir, top.n)`:

| n | none/solo | inside | own |
|---|---|---|---|
| 0 | the Nobody | the Nobody | - |
| 1 | the Small-timer | the Errand Boy | the Gang of Three |
| 2 | the Hustler | the Soldier | the Street Boss |
| 3 | the Operator | the Capo | the Gang Boss |
| 4 | the Outlaw | the Underboss | the Family Head |
| 5 | the Ghost of Velmora | the Don | the Don of Velmora |

Died holding n = 5: prefix "the Last" ("the Last Don"). Held it and lost it (`flags.fallen`): "the Fallen". Otherwise the first matching epithet (`FINAL_EPITHET`), in this order:
1 died under 21: "the Dead Young"; 2 soul <= -60 and top.n >= 3: "the Butcher"; 3 soul >= 60: "the Good"; 4 `flags.rat`: "the Rat"; 5 `tally.prison` >= 10: "the Jailbird"; 6 `peak` >= 1,000,000: "the Rich"; 7 killed (fight, hit, ambush) at top.n >= 3: "the Hunted"; 8 age >= 80: "the Survivor"; 9 top.n <= 1 and age < 40: "the Unlucky"; 10 `tally.places` >= 10: "the Landlord". None: no epithet. About 60 distinct titles.

The certificate also gets a one-line **verdict** (the open question in CLAUDE.md), from `VERDICTS` by cause class (natural, shot, fight, prison, betrayed, executed), 2-3 lines each, written in 13. No score number, no "game over" words (owner: no winning). Each bad end states what went wrong in one line (K-1: legible afterward).

## 9. Shared data conventions

### 9.1 Ids and style
Lowercase kebab-case ids; a colon namespaces variants: `seek:moretti`, `move:pickpocket`, `person:volkov-lt`. Existing ids stay (`ring`, `sneak`, `safe`, `collect`, `yard`, `uncle`, `bet`, `windows`). Place ids follow 07 (`clinic_back` style: they use underscores; keep theirs). Balance numbers live in one `TUNE` object at the top of data.js. English, no pronouns in NPC lines.

### 9.2 `fx` and `ex`
`fx` keys stay: `money, health, str, smarts, respect, heat, soul`. Extras go in a fourth argument:
```
ok|bad|meh(text, fx, cause, ex)
ex = { trust: n,              // boss trust in the current family (04)
       op: { personId: n },   // opinions (08)
       rec: [dossierEntry],   // new dossier entries (03, 09)
       scar: n,               // permanent HP cap loss (5.6)
       fate: n,               // years added to dieAt (7)
       standing: n, dir: s,   // raise/lower standing, set direction
       flag: { key: value },  // P.flags
       cool: { moveId: age }, // cooldown
       city: { placeId: patch }, // P.city patch (07): owner, prot, pays, state
       deed: { kind, fam?, place?, size }, // 10: a world counter, expires in 6 years, never stored on a person (owner: no memory of single deeds in persons)
       assets: { stakes:+id|-id, rackets:+id|-id, flat:true, suitUntil:n, officials:{role:personId} }, // 02, 05
       debt: n,               // P.debt change
       crew: { add: [ids], remove: [ids] }, // 05
       state: 'prison' }      // 03
```
One new function `applyEx(ex)` applies them; every place that applies `fx` also calls it. Outcomes with only `fx` still work.

### 9.3 State `P` (save key `mafiozo.save.v2`, field `P.v = 2`)
Existing fields stay (`first,last,gender,age,born,district,money,health,str,smarts,respect,heat,soul,alive,cause,done,pending,tally,log,lastGame,collect`). New:
```
P.v = 2                               // save version; later incompatible changes bump P.v and migrate, the key stays v2
P.dir = 'none'; P.standing = 0; P.big = 0; P.cool = {}; P.scars = 0
P.dieAt = 74.0; P.fate = 0            // hidden floats
P.state = 'free'                      // 'free' | 'prison'
P.prison = null                       // 03: { left, term, clean, parole }
P.debt = 0                            // 00 3.4 step 5
P.origin = { parents: index }
P.flags = {}                          // rat, fallen, double, escaped, judged, plea, skim ...
P.dossiers = { criminal: [], school: [] }
P.fam = { name, rank, trust, joined, jobs, rankJobs, refused, cut }   // the player's own standing with the boss; the family's anger is P.world.fam[f].anger (10)
P.org = null                          // 05: { name, crew: [personIds], places: [], tier, war, treasury }
P.assets = { stakes: [], rackets: [], flat: false, suitUntil: 0, officials: {} }
P.dirty = 0                           // loot not yet laundered
P.known = { places: [], people: [] }  // what the player has visited, heard of or met (07, 08)
P.city = {}                           // 07: placeId -> { owner, prot, pays, state }; prot may be 'player'
P.people = {}                         // 08
P.world = {}                          // 10
P.school = {}; P.edu = {}             // 09
P.unread = 0                          // 13 nav dots
P.fall = null                         // 05: { kind, year } a fall already warned
P.tally = { peak, peakRespect, top:{n,dir}, places, crew, prison, jobs, kills }
```
Migration in `start()`: a v1 save (no `P.v`) keeps name, age, stats, `fam` (gets `trust 30`), `tally`, `log`; every new field gets its default and `dieAt` is drawn. Floats in the save are expected. A reload during a minigame resolves as quit (engine, wave 0). Wages and prices use the standing held at the start of the year.

### 9.3b Engine seams (builders: write exactly these)
```js
const check = (score, d) => Math.random() < clamp(0.5 + (score - d) / 100, 0.05, 0.95);   // one seam for the seed
const gain = (stat, base) => Math.floor(base * (1 - P[stat] / 100) + Math.random());      // 0 above TRAIN_CAP is enforced by the move
// Age +1 is a list: YEAR_HOOKS = [ pendingGuard, ageStep, deathCheck, bodyTick, moneyTick, lawTick, worldTick, openYear, saveAndRender ]
// owners: bodyTick, moneyTick, deathCheck: 00/06 (core.js). lawTick: 03 (law.js). worldTick: 10 (world.js). openYear: 11 (events). Each hook may push to P.pending.
```

### 9.4 A move
```
MOVES.push({
  id: 'gym', group: 'self',            // self | solo | people | org | money
  menu: 'activities',                  // 'activities' | 'crime'
  label: 'Hit the gym', slot: 'small', count: 1,
  ages: [14, 99], req: p => true,      // shown only when true
  where: null,                         // place type or id if it belongs to a place
  price: { money: 40 }, note: '',      // shown before the tap (note: a known side effect)
  run: (p, c) => ok('...', { str: gain('str', 3) }),   // an outcome, brawl(...), { sling: ... } etc.
})
```
`gain(stat, base)` is 5.1 rule 3. `c` is `makeCtx` plus `c.place`, `c.person`.

### 9.5 Place and person
Place (static, 07): `{ id, type, name, district, tier 1-5, ownerRole, moves: [moveIds], tags }`; per-life state `P.city[id] = { owner, prot, pays, state }` (07's shape; "value" in this file means `tier`). Person (08 owns): `{ id, name, born, role, arch, op: -100..100, alive, place? }`. `op` changes only through `ex.op` and the world tick.

### 9.6 Dossier entry
`{ year, age, what, weight: 1|2|3, place?, inst?: 'criminal'|'school' }` (`inst` defaults to `criminal`; 09 writes `school`), weight light/heavy/grave. `P.dossiers.<institution>` is an array; the institution reads the list at each new entry to pick a punishment (owner). Count rule: full for 5 years, half for the next 5, then nothing (03).

### 9.7 Events
Shape unchanged (`{id,title,scene,when,ctx,text,choices|auto,hint}`) plus optional `weight` (1-10), `cooldown` (years), `stage` (list), `once`. Opening events are drawn by weight among those whose `when` holds; no story id repeats within 8 years (K-1).

## 10. Crossroads, the goal line and priorities

### 10.1 The Crossroads (ages 17-19) and the goal line
Direction is a scene, not a menu. Around 17-19 the world sends up to three **offers**, each caused by something the player did (never random; texts in 11, triggers in 10): a family's scout (after a public fight or a test seen), a solo score (after a theft or a tip that a place is open), a crew that wants a leader (after a classmate or neighbour reached op >= 25 and the player's respect >= 10). They arrive as ordinary opening events, may come in different years, and **refusing all of them is valid** (no forced choice, no imposed motive, owner). The three offers point at one concrete first move each: `seek:<family>` hint, a named place and `holdup`/`breakin`, `found`. Requirements are never shown; the doors are written as street talk.
**Goal line** (always shown under the log, one tap opens Profile): "What the street is saying", 1-3 live goals computed from state (next rung condition that is closest, the nearest rumour, a pending offer). **Recap** on resume: age, title, law label, last event. **Nudge**: the single most important pending thing (offer, family job, health scare), tappable. 13 builds them.

### 10.2 Priorities (P0 must ship; P1 if time; P2 later)
| P | What |
|---|---|
| P0 | year pipeline (3.4), six stats and arc, check/gain, 2 Big slots, moves marked P0 in 02, heat steps and arrest/sentence/prison-as-skip (03), solo ladder 1-4 and Ghost, own org tiers 1-4 and Don via territory, inside family ranks to Don (04, 05), natural death with scares, records, hall, titles and verdict, Crossroads offers, goal line, save v2 |
| P1 | trial choices, officials (one captain), `report`, wars with three fronts, `stake` and `launder`, `gamble`, flat, suit, checkup and back room, 60 titles (P0 ships 14 bases and 6 epithets), debt events |
| P2 | `flip`, the Con fall, Expose and Vote-by-check variants, high-school criminal extras, bail |

## Depends on
- 07: `P.city` shape and place tiers as above. 08: person shape and `ex.op`. 09: school dossier and punishments (9.6). 10: world tick at step 7. 11: opening events, year beats (3.6) and health scares (7). 12: minigame APIs unchanged. 13: header shows stage, standing title, Big slot pips, certificate with title and verdict.

## Open questions
- None blocking. Tune after playtest: 2 Big slots, `TRAIN_CAP` 70, mean death age 74.
