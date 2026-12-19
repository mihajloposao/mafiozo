# 05 - Power: the solo top, your own organization, wars, the chair, and the falls

Summary:
- Three roads to standing 5: inside a family (04, then succession or coup here), solo (a Ghost with a clean file), or own organization (crew, gang, family, Don of Velmora). Standing for solo and own is **derived** from the state each year, so it can fall without a special rule.
- Territory = places that pay you (`P.city[id].prot = 'player'`); people = your crew. Wars are yearly choices with real losses.
- The top is never safe: five kinds of fall, each with a warning at least a year ahead. "From the shadows" is bought officials; "the double game" is informing while inside a family.

## 1. Standing is computed
`computeStanding()` runs at Age +1 step 8 (before the opening) and after any promotion. Inside a family: `standing = fam.rank + 1` (04). Solo and own: from the tables below. `P.dir` follows what the player is. `tally.top` is updated, never lowered. A fall shows as a log line with the cause.

## 2. Solo (no family, no organization)
Alone: no cut, no protection, no lawyer perk. The player's tools are 02's moves, stakes and racketeering, bought officials (6) and a few hired hands (up to 2 non-crew `favor` helpers).

| n | Title | Needs (all, checked each year) |
|---|---|---|
| 1 | Small-timer | any crime done after age 14 (`tally.jobs >= 1` or an entry) |
| 2 | Hustler | respect >= 15, peak money >= $5,000, `tally.jobs >= 3` |
| 3 | Operator | respect >= 35, money (cash plus stakes) >= $30,000, one racket or stake, one score of tier >= 3 |
| 4 | Outlaw | respect >= 60, `tally.jobs >= 8`, money >= $150,000, the bank job or a tier-5 score done once |
| 5 | The Ghost | respect >= 80, money >= $500,000, `tally.jobs >= 14`, record score R <= 6 and heat < 25 (nothing sticks lately; old entries have halved), and no sentence in the last 5 years |
Losing a condition for **2 consecutive year ends** drops the rung (a one-year dip does not). The Ghost loses the title the moment R > 6 or heat >= 50 or a new sentence.
Why solo is worth it: no cut (a family takes 20-30%) and loot x1.25 (02), full control, the highest ceiling for money. Why it is hard: no protection (caught +0.10 vs a member), no lawyer perk, rivals and families see solo rackets as theirs to tax (10: `visit-from-protector`).

## 3. Own organization

### 3.1 Founding (Crime > Organisation, move `found`)
Unlock: age >= 20, not in a family (leave first), respect >= 20, money >= $10,000, two persons with op >= 25 and `met` (recruited at once). A name picker offers 3 generated names (`ORG_NAMES`: "The Narrows Boys", "Quay Street Syndicate", "The Saltmarsh Union") plus a text field. `P.org = { name, crew: [personIds], places: [], tier: 1, war: null, treasury: 0 }`, `P.dir = 'own'`. Existing families see a threat only from tier 3 up (10: `eye` and `anger` rise).

### 3.2 Crew (people)
- `recruit` (02): a person with op >= 25 and `met`; their stats and archetype matter. A crew member's Person gets `crew: { loyalty, wage, since }` (08): loyalty 0-100 starts at `50 + op/2`. Yearly wage: $3,000 each, paid in step 5; unpaid wage: loyalty -15.
- Crew has a count cap: `capCrew = 4 + 3 x tier`. A crew member can be killed, arrested, bought by a rival, or leave; loyalty < 20 makes them a `rat` risk (08 `rat` chance).
- A crew member's score for tasks = `(str + smarts)/2` of the person plus 5 if loyal archetype.

### 3.3 Territory (places)
A place pays you when `P.city[id].prot === 'player'` and `pays` is true. Ways: `claim` (Crime > Organisation, small, count = 1 per 2 crew): choose an unprotected place (an `extort` on it becomes a claim: 02), a people-threaten check vs `d`; or by force `task:muscle` (crew) on a place protected by someone weaker. A place protected by a family is a **war act** (10): do it only in war or as a declared aggression. Income: yearly `placePay(tier) x econ` per place (06), minus the crew's wage; a place under attack needs a defender (the yearly `defend` event: a `brawl` of the player, or the crew's check).
`tally.places` is updated at year end; also `P.org.places` is the set of ids; 10's `power` formula for the player: `power = clamp(round(1 + 0.5 x places + crew/8), 1, 10)`.

### 3.4 Tiers (standing 1-5, computed)
| n | Title | Needs |
|---|---|---|
| 1 | Crew founder | org exists, crew >= 2 |
| 2 | Crew boss | crew >= 4, places >= 2 |
| 3 | Gang boss | crew >= 8, places >= 5 across 2 districts |
| 4 | Head of a Family | crew >= 12, places >= 9 across 3 districts, and a truce with one family (flag `recognized`) |
| 5 | Don of Velmora | `power` >= the strongest family's power, places >= 12, crew >= 16 |
Tier loses after 2 consecutive years of failure, or at once if the top two conditions fail by losing a war.

### 3.5 Orders replace labour (crew tasks)
`task:*` (Crime > Organisation): count = `1 + floor(crew/4)` (max 4), small, no Big slot. Each picks the best-fit crew members (up to 3) and resolves by `check(avgScore, d)`:
| id | Effect |
|---|---|
| `task:collect` | tribute from your places now (a bonus 25%) |
| `task:steal` | loot unit $400 x tier of a place you choose (tier <= 3); heat +3 on a success |
| `task:guard` | heat -4 and +10 loyalty for the crew |
| `task:muscle` | take an unprotected place or break a rival: `places +1`, an enemy op -20 |
A failed task: a member hurt (HP), arrested or killed (a named story line), heat +6. Emits `ex.deed` `robbed` or `extorted` (size by tier).
At standing 3+ the player still has 2 Big slots (00 3.3); crew tasks are small, so a boss plays two minigames and orders the rest.

## 4. Conflicts and wars (own organization or family) - P1 (P0: the world's family wars from 10 happen to you; you can parley or ignore)
- **Declaring** (Crime > Organisation, `war:declare`, a Big move): target a family or a rival crew; effect: `P.org.war = { vs, left: rnd(2,4) }`, 10 updates tension; your places in contested districts are marked.
- **Each war year** (an opening event `warfront`, Big slot): choose 1 of 3 fronts:
  - **Strike**: `sneak` into a rival place (their safe house): success `places +1`, rival `power -`; fail: caught, wounds.
  - **Defend**: `brawl` with 2 rounds vs rival soldiers at one of your places: win holds it, lose loses it and HP.
  - **Parley**: people check vs the enemy Underboss: success ends the war with a truce (`recognized` if tier >= 3), failure: the war goes on and op -10.
  Unplayed fronts resolve by crew check: the world rolls `war = power vs power` (10).
- **Casualties**: each war year a crew member dies 20% (named in the log), and persons of the enemy as 10.
- **Ending**: `left` hits 0 or truce. The winner is who holds more places: you gain or lose `n` places (the war score). A lost war at tier >= 3 costs a rung.
- A player in a family fights inside the family's wars (04 3.5); this section applies once you are own or solo-and-targeted.

## 5. The road to Don (inside)
### 5.1 When the chair opens
The Don dies (natural, war, hit; 10): the family holds a **succession event**. A player who is Underboss is the main candidate; a Capo may stand with `respect >= 70`.
- **Vote**: electors = the family's living Capos and the Underboss (08). `support = electors with op >= 25 / electors` (the player's trust counts as +1 vote at trust >= 80). `support >= 0.5` and trust >= 80: you are Don at once ("The old men shake your hand. One of them does not look up").
- Otherwise the event offers: **Back the other** (trust +5, standing stays), **Contest** (a coup), or **Wait** (the other becomes Don; you keep your rank, mood hungry).

### 5.2 The coup (`coup`, Big, once per 3 years)
Unlock: Underboss (or Capo at trust >= 65 with a party: 2 Capos op >= 40). Preparation (sitdowns with allies, an official): each ally of op >= 40 adds +15 to the coup score. Methods (choose one):
| Method | How | Cost |
|---|---|---|
| **Hit** (P0) | a `sneak` to the Don's house or a `brawl` in his club; success: the Don dies, you are Don; fail: caught by guards or killed | soul -20, heat +20, `kills +1`, the Don's loyalists hold `anger` for 2 years (10); `ex.deed killed` size 3 |
| **Vote** (P1) | `check(0.5*smarts + 0.3*respect + 0.2*trust, 60 + 10 x family loyalty)` after the sitdowns | the cleanest, hardest |
(Expose is P2.)

Failed coup: the Don's mood angry, trust -60, a `hit` on you within a year (a fight and escape event; survive and you can leave the family, losing standing to 0 and living as a hunted solo), or killed. Success: `P.fam.rank = 4`, standing 5, `tally.top = {5,'inside'}`.

### 5.3 What the Don has
The family's cut: 15% of every member's income and 40% of all places' `placePay` (06: roughly $100k-$250k a year), a say over mood (a yearly `command` event: expand, squeeze, make peace), and a **council event** each year. Life at the top: heat is lower (cooling -3 more), but the falls (7) target you.

## 6. From the shadows (bought officials) - P1
MVP version: **one** bought official, the Southside police captain (08 role `captain`). A `shadows-friend` offer (10) introduces him; afterwards `official:buy` (People, small, once; $15,000 to start, retainer $4,500 a year, stored in `P.assets.officials.captain`). Effects while bought: arrest roll `p x 0.5`, `knock` events removed, caught chance -0.15, heat cooling -2. He is a Person (08): if he dies, retires or is replaced (10) the effect ends; each year a `rat`-style flip chance (his archetype) and a 5% scandal (heat +20, an entry weight 2, retainer lost). Respect gains are -25% while he is bought (a lower public name). It works for every direction. Judge, DA and clerk are P2.

## 7. The double game - P1
Offered by 10 (`da-deal`) when arrested with a grave entry or inside a family with a tie. Choice: **Testify** (a one-time rat: sentence step -2, the family's `anger` 100 (10), `flags.rat`, `hitCheck`) or **Work quietly** (`flags.double = { handler: personId, since: age }`).
- `report` (small, once a year): name a Capo or rival: the DA moves on them (their op -30, a place of theirs lost), the player gets `$3,000 x (rank+1)`, heat -10, soul -6, and **opens a vacancy** (04) if the target is a Capo. Emits `ex.deed ratted` size 1.
- **Risk**: each year the family finds out with `0.06 x (1 + rank x 0.25) x setupMul x (1 + reports/3)`: discovered = a `hit` event (fight and escape), trust 0, `flags.rat`.
- `flip` (deliver the Don) is P2.
A real choice: climbing by feeding your rivals to the law, at a price in soul and the title "the Rat" (00 8.3).

## 8. Falls: the top can be lost
At standing >= 4 the **fall check** runs at Age +1 (in `worldTick`): `p = 5% + 2% x (standing-4) + (heat >= 50: 4%) + (R >= 6: 3%) + (soul <= -40: 3%) - (bought captain: 3%)`. A hit does **not** resolve at once: it sets `P.fall = { kind, year: age + 1 }`, writes the **warning beat** now, and the fall resolves at the next Age +1 unless the player reacts in between. The reaction (a move or an event choice, one of the three named below) gives about 60% survival (`check` of the matching stat vs 50); without a reaction the fall happens. Every bad end states what went wrong in one line.
| Fall | Condition | Warning (in the log) | Reaction | Result if it lands | P |
|---|---|---|---|---|---|
| **Betrayal** | a crew member or capo with loyalty or op < 20 | "Someone has been seen with a man in a raincoat." | `purge` (soul -10) or `bribe` them | an informant event: indictment, +2 sentence steps on the next arrest | P0 |
| **Coup** | standing 4-5 inside; an Underboss with op < 10 | "The Underboss stopped coming to Sunday dinner." | `sitdown`, a gift, or strike first | deposed: exile (standing 0, a hunted solo) or a fight and escape event | P0 |
| **Law** | heat >= 50 and R >= 6 | "The commissioner has your photograph on his wall." | lawyer, bribe the captain, `lielow` | an indictment: a grave entry (weight 3) and a trial | P0 |
| **War lost** | own tier >= 3, a war running, power < enemy | "Your places are burning." | parley, strike, pay | places and a rung lost | P1 |
| **Con** | a `fixer`/`schemer` in orbit and money >= $100,000 | "A man named Quill has a sure thing." | an invisible smarts check at the offer | 30-60% of money lost, a cruel funny line | P2 |
A deposed Don lives on ("the Fallen"). A fall is a chapter, not the end, unless it kills: the comeback is a solo rung (`P.dir = 'solo'`), or prison and release (03). Falls emit `ex.deed` where they involve violence.

## 9. Pacing
Standing 3 by 28-35, standing 4 by 35-45, standing 5 by 40-55 for a good life; most players stop at 2-3 and die in prison or in a fight, which is also a life with a title. The three directions: inside is steady and protected but obedient; solo is lonely and rich and exposed; own is the most active (orders and wars) with the highest chance of ruin.

## 10. Priorities
P0: computed standing, solo rungs 1-5, `found`, crew and `recruit`, `claim`, `task:collect`/`task:muscle`, tiers 1-5 (Don of Velmora via territory), succession and the Hit coup, falls Betrayal, Coup and Law, deeds. P1: wars with fronts, captain, `report`, Vote, War lost. P2: flip, Con, Expose, other officials.

## Depends on
- 00 (standing, `ex`), 02 (recruit, found move placement, claim), 03 (arrest and indictments, DA deal), 04 (ranks, vacancy, succession), 07 (place `prot: 'player'`, tier), 08 (crew persons, loyalty, `rat`), 10 (tension, power formula, war, offers `da-deal`, `shadows-friend`), 11 (texts for warnings and falls), 12 (rooms for strikes), 06 (numbers).

## Open questions
- Whether the Don of one's own family (own tier 4) can later merge into a recognised family seat: no in the MVP.
- Spreading `P.city[id].prot = 'player'` requires W-B's 07 and 10 to accept the value (see report).
