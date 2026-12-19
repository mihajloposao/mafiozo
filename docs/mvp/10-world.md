# 10 - The living world

Summary: once a year, after the player's own moves, the world takes its turn: people age and die, places change hands, the four families grow, quarrel and fight, the law's mood and the city's economy shift, and the log gets a year beat.
The player's deeds push on all of it (counters per family and per place), and the world answers with offers that are consequences of those deeds, never a blind roll. This file gives the mechanisms and trigger tables; 11-events holds the texts.
Built to stay cheap: about 100 named people and 31 places, one pass of under 20 ms.

## 1. State (`P.world`, save v2)
```js
P.world = {
  fam: { Moretti: { power, boss, mood, anger, eye, war }, Volkov: {...}, Delacroix: {...}, Castellano: {...} },
  tension: { 'Moretti-Volkov': 0, ... },       // 6 pairs, keys sorted alphabetically, 0-10
  econ: 'normal', econLeft: 4,                 // 'boom' | 'normal' | 'bust', years until it may change
  climate: 'calm', climateLeft: 3,             // 'calm' | 'watchful' | 'crackdown' (read by 03-law)
  deeds: [],                                    // world COUNTERS of the player's deeds, last 6 years; never stored on a person (see 3, 8)
  offers: { id: lastYear },                     // cooldowns
  news: [],                                     // last 12 headlines, for the log and rumors
}
```
`power` 1-10, `boss` = person id of the Don, `mood` 'calm'|'hungry'|'angry' (affects what the family does), `anger` = how much the family hates the player (0-100), `eye` = how interested it is in the player (0-100), `war` = null or `{ vs, left }`.

## 2. The yearly world tick (step 7 of Age +1, `worldTick()`)
In this order; each sub-step writes zero or more `news` items, and at most the 2 best become log lines (the rest feed rumors):
1. **People** (08 section 6): ageing, natural deaths, promotions, role fills, pupil role passes at 18/25.
2. **Places**: for each place with state `open`: 3% fire (only shops/bars/warehouses: becomes `burned`, reopens as `open` after 2 years with a new owner), 3% closing (`closed`, debts), 8% owner changes (death, sale, inheritance). A closed place may be re-opened by the world as a different shop kind (max 3 extra places in a life). Players who own or extort the place are told in the log.
3. **Families** (3 below).
4. **Climate**: `climateLeft--`; at 0 pick the next: calm 50%, watchful 35%, crackdown 15% (crackdown only if some deed of the player's in the last 3 years had `heat >= 15`, or two arrests in the city news); `climateLeft = rnd(2, 4)`. 03-law reads it: watchful lowers every heat threshold by 5, crackdown by 10.
5. **Economy**: `econLeft--`; at 0 pick boom 25 / normal 55 / bust 20; `econLeft = rnd(3, 6)`. Boom: every tier value in 07 x1.2, rackets x1.1; bust: x0.8, rackets x0.9, more shops close (step 2 odds double), lawyers cheaper. Shown as a one-line headline when it changes.
6. **Year beat** (00-core 3.6, mandatory): pick one from 11's beat pool, filled from this tick's news (a named death, promotion, fire, price of the city mood, a classmate's news). If the tick produced nothing, a childhood/teen memory or a rumor about a family is used.
7. **Offers**: see 4. At most ONE world offer opens the year (00-core 3.2).

## 3. Families
### 3.1 Power and territory
`power = clamp(round(1 + 0.5*paying + members/8), 1, 10)` with `paying` = number of places with `pays` and `prot` = this family, and `members` = living persons with `fam` set. Recomputed at the end of the tick. The seat place (bakery, Iron Bear, Maison, Casino) always counts. A family at `power <= 2` is "weak".

### 3.2 What a family does each year (`mood` decides)
Roll once per family, weighted by `mood`:
| Mood | Odds each year (expand / squeeze / quarrel / quiet) | Meaning |
|---|---|---|
| calm | 15 / 15 / 5 / 65 | collects, small moves |
| hungry | 40 / 25 / 25 / 10 | wants more |
| angry | 10 / 10 / 60 / 20 | something happened to it |
`mood` drifts: calm -> hungry when `power` fell or the Don is new; hungry -> calm after an expansion; angry when the player (or a rival) did a deed against it (anger >= 40), back to calm after 2 years.
- **Expand**: takes one place with `prot` null in a district where it already holds a place; if none, takes a rival's place in a district that the rival holds with fewer places (increases `tension` with that family by +2). The place's `prot` changes and `pays` becomes true.
- **Squeeze**: raises one of its paying places' pay (cosmetic) or "makes an example" of an unprotected owner: a log beat ("Marino's Corner Shop was visited. By the look of the window, politely.").
- **Quarrel**: `tension` +2 with its neighbour (shared district), a skirmish beat: a person from each side may be hurt or killed (a soldier dies 25%).
- **Quiet**: nothing.

### 3.3 Tension and war
`tension[pair]` decays by 1 each year, +1 if the families share a district, +2 on each expand/quarrel above, plus deeds (the player can stoke it: a place robbed "in the name of" the other: +2).
- `tension >= 6`: a **skirmish** headline and an offer to the player (in a family: a job, 04; solo: a chance to profit).
- `tension >= 9`: **war** starts: `war = { vs, left: rnd(2, 4) }` on both. Each year of war: each side loses 1 place to the other (the weaker `power`) and 1-3 persons die (soldiers and associates first, capos 15%, the Don 5%); both families' `power` is recalculated; the city climate goes to watchful; shops in contested districts close 2x as often. War ends when `left` hits 0 or a family reaches `power <= 2` (then it loses everything in that district). End: `tension` set to 3 and a truce headline.
- A player in a family is called up each war year (04's family-war job). A solo player may sell to a side, or hide.
- Anything the world does to a family also moves `eye`, `anger` toward the player only through deeds (3.4).

### 3.4 Deeds: how the player pushes the world
The engine records deeds from outcomes (`ex.deed = { kind, fam?, place?, person?, size }`, size 1-3 by consequence; already in 00-core 9.2). `P.world.deeds` keeps the last 6 years. Effects at the end of each deed (immediate, small) and in the tick:
| Deed kind | Immediate | In the tick |
|---|---|---|
| `robbed` (place) | place owner op -25; protector family `anger` +10*size | tension with the family that protects it: no change; with a "framed" rival if the player lied: +2 |
| `extorted` | owner op -15, family anger +6*size | if the place pays a family: that family `anger` +15 |
| `killed` (person) | person's relatives op -60; the family `anger` +25 | `kills` tally; heat and crackdown odds |
| `fightwon` (public) | `eye` of the nearest family +8*size | may trigger a notice offer (4) |
| `bigscore` (job >= tier 3) | `eye` of the family whose place it was +10 | the other families' `eye` +5 |
| `helped` (a person's favour, charity) | op +20 | priest, shopkeeper offers |
| `ratted` | cops +op, underworld op -10 each | `flags.rat` (title "the Rat"), eye of all families 0 and anger 40 |
| `joined`/`left`/`promoted`/`founded` | 04/05 | mood shifts, `eye` reset |
`anger` decays 5 a year; `eye` decays 3 a year. `anger >= 60` makes the family an enemy: the `hit-warning` offer, then attempts (violent death risk in 04/05; 10-world rolls it: each year `chance(anger/400)` of an attempt, an attempt is an event with a minigame fight or an escape).

### 3.5 Don succession
When a Don dies (natural, war, hit) and no player candidate exists, the underboss of highest `pow` takes over (`boss` changes), `mood = 'hungry'`, and the year beat is the funeral. A player who is underboss or capo with trust may contest (05 owns it).

## 4. World offers (the opening events from 18)
A world offer is an event queued as the year opening when its trigger holds. Each has a cooldown in years (`P.world.offers[id]`), a trigger tied to a deed or state, and fires at most once per year; if several hold, the one with the freshest deed wins (then highest weight). Texts are in 11. The "never a random roll" rule: every trigger below names the deed or state that causes it.

| Id | Trigger (cause) | What the world proposes | Cooldown |
|---|---|---|---|
| `notice-ring` | `fightwon` public, respect >= 10, `eye` of Volkov >= 8 | a Volkov lieutenant: step into the ring for Associate (shortcut into the usual test with a champion fight option) | 4 |
| `notice-score` | `bigscore` tier >= 2 by a player with no family | the family whose place or district it was invites the player to a conversation (join by chance: Associate with trust 20, no test; or a fee) | 3 |
| `protection-call` | player stands in a family or has respect >= 25 solo, and a shop owner in the player's district is unprotected | the shopkeeper asks for protection (start racket: 05; yearly income) | 3 |
| `visit-from-protector` | `robbed` a paying place | the protector's capo visits: pay $tier*X, return the take, or face them | 2 |
| `old-friend` | a friendly pupil (op >= 40) now holds a role | asks a favour, or offers a job lead, once per such person | 5 |
| `old-grudge` | a person with op <= -60 holds a role of power | returns for payback or to settle (fight, bribe, or hide) | 6 |
| `cop-whisper` | heat >= 50 | a crooked cop offers to lose a file for money (03) | 3 |
| `lawyer-card` | first arrest or heat >= 40 | a lawyer's card (03) | 5 |
| `da-deal` | arrested for a grave entry, or in prison with a family tie | the DA offers a deal: testify (double game, flag) | 4 |
| `shadows-friend` | respect >= 45 and money >= 5,000 | a councilman offers friendship (from the shadows: 05) | 6 |
| `hitman-contract` | soul <= -40, respect >= 45 | a contract: kill a named person (a moral weight) | 5 |
| `priest-ask` | soul >= 30, respect >= 20 | the priest asks for help for a widow (gives soul, costs money) | 4 |
| `tax-man` | money >= 15,000 and no front business | an inspector asks about the money (launder hook 05) | 4 |
| `shop-for-sale` | money >= 8,000 | a place is for sale (buy: 05) | 3 |
| `recruit-hopeful` | own organization standing >= 1 | a young hopeful asks to join (from the class or a new person) | 2 |
| `hit-warning` | a family's `anger >= 60` | a warning; pay, flee district, or prepare | 3 |
| `war-call` | war between families and the player in one of them | a family job (04) | war year |
| `funeral-invite` | a Don or an old capo dies and the player has `eye` >= 20 or a tie | funeral: conduct matters (respect/soul, informants) | - |
| `wake-up` | an enemy person killed by the player in the last 2 years and his relatives op <= -60 | a revenge visit (a fight event; 11) | 5 |
When no offer holds, the year opening is a **story** from 11 (pool by stage, weight, cooldown, `when`). K-1's "2-4 choices a year" is met by the offer or story plus the moves (02).

## 5. Rumors (how the player learns what the world did)
A rumor is a log line created from `news`. The player learns a family's strength through rumors and map colour (07 knowledge rule). Rumor kinds and sources:
`family-power` ("The Volkovs took the fish market. Nobody is saying it loud."), `weak-spot` ("The Morettis' bakery run is thin at night."), `wanted` ("A cop on Southside keeps a file with your first name."), `price` ("A jeweler in Crown Hill would like to be robbed, for the insurance."), `war` ("There will be a funeral this month, and two more next."), `kin` ("{pupil} was seen with Volkov men."). Rumors can seed a move or a person action (a "weak spot" rumor lowers a robbery difficulty by 10 for that place for one year: the player "knows").

## 6. Order and performance
- `worldTick()` must run in under 20 ms: only the families (4), places (31), pairs (6) and persons (<=120) are touched; no deep copies.
- It uses `rnd/chance/pick` only (seedable, K-2).
- The tick never kills the player directly; attacks on the player are events the player sees. It may kill, jail or demote persons that the player is attached to; each such person with `met` gets a log line and sets `anger` or opinion shifts for survivors.
- The living world is why "no rust": a stale shop robbed too often becomes `closed` (value 0 for a while), a family not squeezed grows hungrier, so standing still is not safe but not decayed.

## 7. Implementation
`js/world.js`: `worldTick()`, `famPower(f)`, `recordDeed(d)`, `pickOffer()`, `rumorFrom(news)`. State only in `P.world`, `P.city`, `P.people` (08). Offers are entries in `EVENTS` with `offer: true`, `when`, `cause: 'deed kind'`, `cooldown`. Tests: `tools/sim.js` must show every offer id firing at least once in 200 lives, and no war lasting past 4 years.

Depends on: 00-core (3.4 year order, 3.6 beat, 9.2 ex), 07-city (places, state), 08-people (tickPeople, deaths), 03-law (climate), 04-families (war jobs, mood), 05-power (hit, succession, shadows), 11-events (texts).
Open questions: none blocking.

## 8. Revision additions (K-1 and K-2 round 1)
1. **The log must carry the world.** From age 18 to 28 every year includes at least one named consequence of the player's own past deed, drawn from `P.world.deeds` and `P.people` ("Marino, whose shop you robbed at 16, opened a second one."). Order of the year beat: (1) a deed consequence if one is due (a deed is "due" 1-5 years after it, once), (2) a world-news beat from this tick, (3) a generic beat. When a family seat, a Don or the climate changes (about every 4-5 years) a short sheet "The city changed" opens (one paragraph, no choices; text from the news item).
2. **Deed driven sheets are capped at two a year**: if three offers (`wake-up`, `hit-warning`, `visit-from-protector`, `old-grudge`) are due, the freshest two open, the third waits a year.
3. **One hit check**: `hitCheck(fam, reason)` in 10 is the only function that rolls an attempt on the player (reasons: `anger`, `rat`, `drop`, `coup`, `defect`), called by 04 and 05. Base `chance(anger/400)` for `anger`; 04/05 pass their own base numbers.
4. **Notice-score trust**: a family joined by chance starts at trust 20 (matches 04).
5. **`notice-defect`**: when the player is in a family and a RIVAL family's `eye >= 30` after a deed (04 `defect`), the rival offers Associate with trust 15; same cooldown as `notice-score`.
6. **Player's organization in wars**: `P.org.war` (05) is the source of truth for the player's own war; 10's `tension` for the pair "org vs family" is mirrored from it each tick, and the family's `war` shows `vs: 'player'`. The family-vs-family war rules of section 3.3 are unchanged.
7. **Climate**: 03 applies `climate` as an offset on the heat step edges (watchful -5, crackdown -10). If 03 does not take it, climate is cut from 10.
8. Deeds are counters, not person memory: they expire after 6 years and only change `anger`, `eye`, `op` of members at the moment they happen.

## 9. P-tags
| Item | Tag |
|---|---|
| `P.world`, `worldTick()` with people and families (expand, quarrel, mood), `power`, `tension` | P0 |
| Deed counters and the two effects they have (`anger`, `eye`) | P0 |
| Deed consequence beat + year beat from news (1 above) | P0 |
| Offers P0: `notice-ring`, `notice-score`, `protection-call`, `visit-from-protector`, `old-friend`, `old-grudge`, `cop-whisper`, `lawyer-card`, `hit-warning` | P0 |
| Offers P1: `da-deal`, `shadows-friend`, `hitman-contract`, `priest-ask`, `tax-man`, `shop-for-sale`, `recruit-hopeful`, `war-call`, `funeral-invite`, `notice-defect` | P1; `wake-up` P2 |
| Wars between families (one type: 3.3, no casualty detail beyond a named death) | P1 |
| Place events: fire, closure, new shop; owner change only | P0 owner change; fire/closure P1 |
| Economy booms/busts | P1 (a single `econ` = 'normal' until then) |
| Climate | P1 (needs 03 line) |
| Rumors | P0 as year beats; weak-spot difficulty effect P2 |
