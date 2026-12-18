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
| 3 | Operator | respect >= 35, money (cash plus stakes) >= $40,000, one racket or stake, one score of tier >= 3 |
| 4 | Outlaw | respect >= 60, `tally.jobs >= 8`, money >= $250,000, the bank job or a tier-5 score done once |
| 5 | The Ghost | respect >= 80, money >= $1,000,000, `tally.jobs >= 14`, record score R <= 3 and heat < 25 (nobody can prove anything), two officials bought |
Losing a condition for **2 consecutive year ends** drops the rung (a one-year dip does not). The Ghost loses the title the moment R > 3 or heat >= 50 (a bad arrest).
Why solo is worth it: no cut (a family takes 20-30%), full control, the highest ceiling for money. Why it is hard: no protection (caught +0.10 vs a member), no lawyer perk, rivals and families see solo rackets as theirs to tax (10: `visit-from-protector`).

## 3. Own organization

### 3.1 Founding (Crime > Organisation, move `found`)
Unlock: age >= 20, not in a family (leave first), respect >= 20, money >= $10,000, two persons with op >= 25 and `met` (recruited at once). A name picker offers 3 generated names (`ORG_NAMES`: "The Narrows Boys", "Quay Street Syndicate", "The Saltmarsh Union") plus a text field. `P.org = { name, crew: [personIds], places: [], tier: 1, war: null, treasury: 0 }`, `P.dir = 'own'`. Existing families see a threat only from tier 3 up (10: `eye` and `anger` rise).

### 3.2 Crew (people)
- `recruit` (02): a person with op >= 25 and `met`; their stats and archetype matter. A crew member has a `loyalty` 0-100 (starts 50 + op/2). Yearly wage: $3,000 each, paid in step 5; unpaid wage: loyalty -15.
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
A failed task: a member hurt (HP), arrested or killed (a named story line), heat +6.
**Slots**: at standing 3+ the third Big slot is the player's own, the crew takes the rest of the work: the Big moves a Capo or Don player still plays are family jobs and wars, the rest is tasks.

## 4. Conflicts and wars (own organization or family)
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
| **Hit** | a `sneak` to the Don's house or a `brawl` in his club; success: the Don dies, you are Don; fail: caught by guards or killed | soul -20, heat +20, `kills +1`, the family may avenge (the Don's loyalists: `anger` of half the family, 2 years) |
| **Expose** | needs `da-deal` or evidence from a `skim` job: the Don is indicted (a law move: 03); the family votes you in | `flags.rat` possible if traced (10%: you become rat too), heat +10 |
| **Vote** | `check(0.5*smarts + 0.3*respect + 0.2*trust, 60 + 10 x family loyalty)` after the sitdowns | the cleanest, hardest |
Failed coup: the Don's mood angry, trust -60, a `hit` on you within a year (a fight and escape event; survive and you can leave the family, losing standing to 0 and living as a hunted solo), or killed. Success: `P.fam.rank = 4`, standing 5, `tally.top = {5,'inside'}`.

### 5.3 What the Don has
The family's cut: 15% of every member's income and 40% of all places' `placePay` (06: roughly $100k-$250k a year), a say over mood (a yearly `command` event: expand, squeeze, make peace), and a **council event** each year. Life at the top: heat is lower (cooling -3 more), but the falls (7) target you.

## 6. From the shadows (bought officials)
MVP version: up to 3 named officials (08 roles `captain`, `judge`, `da`; a councilman is added as role `clerk`: city hall) can be **bought**. A `shadows` offer (10) introduces them; afterwards `official:buy` (People, small, once a year per person, `bribe` rules from 02, price to start: captain $15,000, judge $25,000, DA $40,000; retainer yearly: 30% of that, paid at Age +1; unpaid = they flip).
| Official | Effect while bought |
|---|---|
| Captain | arrest roll `p x 0.5`; `knock` events removed; caught chance -0.15; heat cooling -2 |
| Judge | sentence step -1 (stacks, max -3 total) |
| DA | trial pass +15; the DA never offers a deal; strikes weight 1 entries at will (`record` -1 a year) |
| Clerk (councilman) | places pay +10%; `claim` on unprotected places cannot be contested; free `shop-for-sale` offers |
Risks: the official is a Person (08) and dies, retires or is replaced (10); a bought official with `rat`-like archetype flips with `rat` chance each year; a scandal (5% a year when 2+ are bought, cause: a rival's tip) turns them against you: heat +20, an entry weight 2, and the retainer is lost. It runs through all directions: a family member can buy officials too (then the family's lawyer perk stacks; trust -2: the family does not like private friends).
Title effect: respect rises slower (no fear: respect -25% on new gains when 2+ bought): "from the shadows" means a lower public name. The Ghost needs two officials (2).

## 7. The double game (informing from inside)
Offered by 10 (`da-deal`) when arrested with a grave entry or inside a family with a tie. Choice: **Testify** (a one-time rat: sentence step -3, the family's `anger` 100, `flags.rat`) or **Work quietly** (`flags.double = { handler: personId, since: age }`):
- Moves: `report` (small, once a year): choose a target (a Capo or rival): the DA moves on them (their op -30, `heat on them`, `places -1` for the family) and gives you `$5,000 x rank+1`, heat -10, an arrest step -2 for your own entries.
- `flip` (Big, once): deliver a Capo or the Don: the family loses 20% of power for 3 years; you get immunity (all entries struck), a new life line: you are free but `flags.rat` revealed in 3 years (10%/year) unless you leave.
- **Risk**: each year the family finds out at `0.06 x (1 + rank x 0.25) x family odds x (1 + count of reports/3)`: discovered = `hit` event (fight and escape) and trust -100.
- A real choice: climbing fast by feeding your rivals to the law, at a price in soul (-6 per report) and the title "the Rat" (00 8.3).

## 8. Falls: the top can be lost
At standing >= 4 the yearly **fall check** runs at Age +1 step 7: `p = 5% + 1% x (standing-4) x 2 + (heat >= 50: 4%) + (R >= 6: 3%) + (soul <= -40: 3%) - (a bought captain: 3%)`. If it hits, draw one of the falls whose conditions hold. Each fall has a **warning beat** (rumour in the log) one year before, an option to react (bribe, purge, run, parley), and a clear closing line.
| Fall | Condition | Warning | Reaction | Result if unprevented |
|---|---|---|---|---|
| **Betrayal** | a crew member or capo with loyalty or op < 20 and a high `rat` archetype | "Someone has been seen with a man in a raincoat." | `purge` (remove them: soul -10, a kill: war act) or `bribe` them | an informant event: indictment step (03 +2), prison risk |
| **Coup** | standing 4-5 inside, an Underboss with op < 10 or a Capo ally of theirs | "The Underboss stopped coming to Sunday dinner." | `sitdown`, a gift, or strike first (a hit: 5.2) | you are deposed: exile (standing 0, a hunted solo), or killed (a fight and escape event) |
| **Con** | a `fixer`/`schemer` in your orbit (op >= 20) and money >= $100,000 | "A man named Quill has a sure thing." | smarts check at the offer (`invest` or refuse; the check is invisible) | 30-60% of money lost, respect -5; a funny, cruel line |
| **Law** | heat >= 50 and R >= 6 at standing >= 4 | "The commissioner has your photograph on his wall." | lawyer, bribe captain, `lielow`, leave for a year | an indictment: a grave entry (weight 3), trial 03 with step +2 |
| **War lost** | at tier >= 3 or Don, war running, `power` < enemy | "Your places are burning." | parley, a strike, pay | lose `places`, lose a rung, maybe the chair |
Falls that end in HP 0 give the cause; a deposed Don lives on in the log ("Fallen Don": title prefix 00 8.3). A fall is a chapter, not the end, unless it kills: the comeback is a solo rung with `P.dir = 'solo'`, or prison and release (03).

## 9. Pacing
Standing 3 by 28-35, standing 4 by 35-45, standing 5 by 40-55 for a good life; most players stop at 2-3 and die in prison or in a fight, which is also a life with a title. The three directions: inside is steady and protected but obedient; solo is lonely and rich and exposed; own is the most active (orders and wars) with the highest chance of ruin.

## Depends on
- 00 (standing, `ex`), 02 (recruit, found move placement, claim), 03 (arrest and indictments, DA deal), 04 (ranks, vacancy, succession), 07 (place `prot: 'player'`, tier), 08 (crew persons, loyalty, `rat`), 10 (tension, power formula, war, offers `da-deal`, `shadows-friend`), 11 (texts for warnings and falls), 12 (rooms for strikes), 06 (numbers).

## Open questions
- Whether the Don of one's own family (own tier 4) can later merge into a recognised family seat: no in the MVP.
- Spreading `P.city[id].prot = 'player'` requires W-B's 07 and 10 to accept the value (see report).
