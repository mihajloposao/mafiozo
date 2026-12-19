# 04 - The four families: joining, living inside, falling out

Summary:
- Four families with distinct feel (Volkov fists, Moretti honor, Delacroix money, Castellano price). Seek one out from 16 (once a year), pass a test (existing minigames), become an Associate.
- Inside, each year brings an assignment (a minigame job reusing the tests), trust with the boss (0-100) and promotions with a ceremony. The family protects you and takes a cut; you can leave, defect, skim or betray, and the boss can betray you.
- Ranks Associate, Soldier, Capo, Underboss map to standing 1-4; Don (standing 5) is the road in 05.

## 1. The families (feel and numbers)
Seats and rumours from 07 and `FAMILY_INFO`. Every family has a Don, an Underboss and two Capos at birth (08), and 4-8 soldiers.

| | Volkov | Moretti | Delacroix | Castellano |
|---|---|---|---|---|
| Feel | Fists talk, loud, honest brutes | Honor, silence, old men | Class, money, cold | Everything has a price |
| Seat | Iron Bear gym, Saltmarsh | Rosa's Bakery, Crown Hill | Maison Delacroix, Harbor Heights | The Gilded Ace, the Strip |
| Boss cut on your crime loot | 25% | 20% | 30% | 25% |
| Wage multiplier | x0.8 | x1.0 | x1.4 | x1.0 |
| Protection (caught chance on jobs not done for them) | -0.10 | -0.15 | -0.10 | -0.10 |
| Betrayal / setup odds | x0.7 | x0.5 | x1.0 | x1.5 |
| Rank path flavour | promoted by fighting (champion fight proves Soldier) | promoted by silence and age (needs age >= 30 for Capo) | promoted by cleverness (smarts >= 50 for Soldier, 65 for Capo) | promoted by money (tribute totals count) |
| Perk | free training at the gym (`gym` $0 and +1 extra) | the family hides you (lielow -14) and is the safest vs `rat` | `launder` fee 10%, cap +50% | `gamble` odds in your favour (+3%), `launder` fee 10% |
| Jobs (specialty) | ring, enforce, dock-run | sneak, pickup, quiet-word | safe, insurance, heist | collect, casino, book |
Cross-family: a member of one family robbing another's place is a war act (10).

## 2. Joining
1. **Rumour**: by age 12, every life hears one rumour per family in the log (the existing `rumor` texts, spread as year beats). No requirements are ever shown (owner).
2. **Seek** (Crime > Organisation, age 16+; the existing rule): `seek:any` count 1 a year. The player picks a family; the engine rolls a random test (`FAMILY_TESTS`) with a random variant (existing `seekFamily`) and it runs at once. Before the test: only the meeting place and the rumour (owner: no visible requirements). The other doors at 17-19 are world offers (00 10.1): a scout after a public fight, a test seen. Teen risk is carried by the juvenile-entry rule (03).
3. **Test and verdict** (existing code): win = Associate; lose after hurting them badly = Associate (ring); otherwise a bad outcome with its cost. Death in the test is real (existing causes). After a failed test, the same family refuses for 3 years (`cool['seek:'+fam] = age+3`).
4. **Joining by chance** (10 offers `notice-ring`, `notice-score`, `notice-defect`): an Associate start with no test: trust 20 (not 30) and one lighter first job.
5. `joinFamily(name, text, fx)` extends: `P.fam = { name, rank: 0, trust: 30, joined: age, cut, jobs: 0, rankJobs: 0, refused: 0 }` (the family's `anger` and `eye` live in `P.world.fam[name]`, 10), `P.dir = 'inside'`, `P.standing = 1`, respect +5 (existing).
6. Family member cannot seek another family (the button becomes "Your family" with a sitdown option).

## 3. Life inside: the year

### 3.1 The assignment (year opening from the first year after joining)
Each Age +1, if the family has work, the opening event `fjob` appears. It exists if `P.fam.trust >= 10` and the family's mood (10) needs work; it is not a random roll. **Not every job is a minigame** (K-1: no grind): each `fjob` is drawn from four kinds, never the same kind twice in a row, never the same minigame three years running:

| Kind | What | Cost | Example |
|---|---|---|---|
| **Game job** | one of the existing tests, a harder `tier` | one Big slot | ring fight, sneak, safe, collect night |
| **People job** | a choice event with a named person, ending in a `persuade` check or a moral choice | small (no slot) | the baker's son owes money; the Don's niece needs a ride; a witness must forget |
| **Errand** | an instant job: a delivery, a pickup, a message; a small `check` and one line | small | "Take this envelope to the Strip, do not open it" (open it and the contents cost trust, 11) |
| **Story job** | a 3-beat written story with 2 choices (a loyalty test, a funeral, a wedding) | small | `boss-birthday`, `funeral-detail` (11) |
Reward and trust come from the kind: game job `$1,200 x (rank+1)` and trust +8, people job `$600 x (rank+1)` and trust +4, errand `$300 x (rank+1)` and trust +2, story job trust +3 and a small respect. The family wage multiplier applies to money. 11 holds at least 3 story wrappers per test per family (a named person and a twist). The `tier` parameter of 12 is used: Associate tier 0, Soldier tier 1, Capo and war jobs tier 2; rooms may be mirrored (12).

Rank scope of jobs: Associate errands and tests; Soldier real jobs (an `enforce` brawl plus a talk, a `pickup`, an `insurance` safe, a `casino` memory table); Capo jobs with people (you give orders: crew tasks, a district round); Underboss decisions (a sit-down story with a choice that moves the family).
Choices on the sheet: **Do it** (a game job costs a Big slot), **Send someone** (from Soldier: a crew or soldier does it with their check, no bonus, trust +1; at most once every two years so it is not a skip), **Refuse** (trust -8; two refusals in a row: trust -15 and an anger beat; an Associate refusing twice in a year is dropped).
Outcomes: success pays and raises trust (above), `jobs += 1`, `rankJobs += 1`, respect +2..+5 (game jobs), `ex.deed` (`bigscore` or `helped`, size 1-2). Failure: trust -5, caught outcomes follow 03 with the family lawyer. A great minigame grade adds trust +3.
`job:ask` ("Ask for more work", Big slot, once a year, small payout, trust +2) exists so a member never has an empty year.

### 3.2 Wage and the cut
- **Wage** (Age +1 step 5): `W = base[rank] x family multiplier`: Associate $4,000, Soldier $9,000, Capo $24,000, Underboss $60,000 (06 tunes). Paid at Age +1 if trust >= 20.
- **Cut**: of any dirty loot from your own solo moves (02) the boss takes `cut` (table; reduced 5 points at Underboss). Family jobs have their own fixed pay (no cut). Hiding loot from the family is `skim` (below).
- At Capo+: territory income: the places you command (3 at Capo, 6 at Underboss: assigned from the family's paying places) pay you a quarter of `placePay(tier)` each a year (06).

### 3.3 Trust (0-100, starts 30 (20 if you joined by chance))
| Change | Trust |
|---|---|
| Job success / big success | +4 / +8 |
| Great minigame grade | +3 extra |
| `tribute` (gift of $2,000 x rank+1, once a year; Castellano x2) | +3 |
| `sitdown` (small, once a year: ask counsel) | +1 and a rumour or a favour |
| Refuse a job | -8 |
| A job fails | -5 |
| Heat >= 50 at year end (you are a liability) | -3 |
| Being arrested (not a rat) | 0, but the family lawyer shows up (trust +2 on release) |
| `skim` discovered | -40 and a beating event |
| Doing a solo crime on the family's place (per 10 war) | -25 |
| In prison, sentence served quietly | +5 on release |
| Rat flagged | trust set to 0, `hitCheck` (10) |
Trust never decays by itself (no generic decay for standing still, owner). At trust <= 15 the family starts "reading you": an event `cold` (a warning); at 0: dropped (4.3).

### 3.4 Ranks and promotions
`P.fam.rank` 0-4 (Associate, Soldier, Capo, Underboss, Don); standing = rank + 1. A promotion needs ALL of the conditions, then a **promotion event** with a final proving job:

| To | Needs | Proving job | Perk gained |
|---|---|---|---|
| Soldier | `rankJobs >= 3`, trust >= 50, respect >= 20, age >= 18; family-specific (Volkov: win a champion fight; Delacroix: smarts >= 50) | a Big job plus a "made" choice: **do the dark job** (a beating or worse: soul -8, `jobs` +, trust +10) or **prove it another way** (a harder second minigame, no soul loss) | Wage up, **family lawyer** (03: -1 step), caught chance -0.10 on all jobs |
| Capo | `rankJobs >= 6`, trust >= 65, respect >= 40, a vacancy (the family has 2 Capo seats) | a **district round**: collect tribute in a place with a rival (a sneak, a safe, or a threat), plus choosing whether to put a name forward | 3 places pay you, a crew of 3 under you, crew tasks (05), lawyer -2, heat cooling -2 |
| Underboss | `rankJobs >= 6` at Capo, trust >= 80, respect >= 60, a vacancy (the current Underboss dies, leaves or is taken out) | the **sit-down**: a story event with a hard choice (a rival's life or a family secret) | 6 places, a vote in the succession, income x2, a say over the family's mood |
No vacancy: the event `waiting` ("The old man is not dying fast enough"). **A seat opens at the latest after 6 years of waiting** (the family promotes the strongest candidate: 10 retires or buries the weakest Capo), and the player may open one sooner: exposing a rival Capo (`report`, 05) or winning a war front for the family. Waiting years still pay wage and jobs.
Promotion is announced with a ceremony on the Dossier sheet in gold (owner: gold for rank).
Don: 05 (succession or coup). Standing falls with rank if the player is demoted (trust <= 0 -> dropped, or a coup against the player).

### 3.5 Family war (10 `war`)
Each war year a member receives a **war job** (assignment replaced): a `sneak` to hit a rival safe house, a `brawl` against rival soldiers, defend a place (a fight with 2 rounds). Refusal costs trust -15; death risk is real (HP, fight outcomes with `cause`). Capos and Underbosses command: pick which of 3 targets; reward: places taken for the family (the player's territory grows).

## 4. Leaving, falling and betrayal

### 4.1 Player moves (Crime > Organisation, members)
| id | What | Cost / count | Effect |
|---|---|---|---|
| `sitdown` | Ask the boss for counsel | small / 1 | trust +1; one of: a rumour, a tip on a rival's place, heat -5 (the family fixes a cop), a loan up to $5,000 x rank (trust -2, repay in 3 years or trust -10) |
| `tribute` | Gift to the boss | small / 1, $2,000 x (rank+1) | trust +3 (x2 Castellano) |
| `skim` | Keep part of the take | small / 1, only after a collection job or a cut | Money +25% of the job's pay but an `ex.flag.skim`; discovery chance `0.25 x family odds x (1 + R/20)` each year until it ends |
| `leave` | Walk away | needs trust >= 60 and rank <= Soldier, pay $10,000 x (rank+1) | `P.fam = null`, `P.dir = 'solo'`, standing 0-1, respect -3, no hit; the family remembers (op -10 for its people, the family may take your places) |
| `defect` | Go over to a rival family | needs the rival's offer (10: a notice offer after a big score) | joins at Associate with trust 15 and the old family's `anger +40` (10): `hitCheck` follows |
| `rat` (P1) | Take the DA's deal (03) | an offer | flag `rat`, family `anger` 100, a hit attempt within 2 years (a fight or escape event) unless you take the manhunt option `run` (03) and live as a hunted solo |

### 4.2 Boss moves against the player (event ids for 11)
- `setup`: at Capo+ with `respect > boss.pow - 10` and a boss archetype in {climber, schemer, fixer, gambler} (08), yearly chance `4% x family odds x (1 + (respect - 50)/50)`: a job that is an ambush (a fight with an escape ending) with `cause: "Set up by the family"`. Survival is a minigame (fight or sneak).
- `trim`: a boss's mood angry and trust < 40: a demotion by one rank and a loss of one place.
- `drop`: trust <= 0: "dropped": `P.fam = null`, the dossier remains, standing 0, `hitCheck` (10) with a 15% chance in the next two years (the family decided you are not worth it).
- `coup against you` (05): at standing 4 only.

### 4.3 What a dropped or left member keeps
Money, stats, respect; loses family lawyer, protection and territory income; standing becomes solo's rung that fits the loot (05).

## 5. Time and pacing
A family year is 1 assignment (about 1-2 min), 1-2 small moves (`sitdown`, `tribute`, `gym`), and 0-1 own crime. Promotions come after about 4-6 years at each rank (about 15 years from Associate to Underboss for a good life, so the top is reachable between ages 38 and 50). Compare solo, which can reach standing 3 by age 35 but is alone (05).

## 6. Data
```js
FAMILIES_DATA = { Moretti: { cut: .20, wageMul: 1, trustMul: .8, setupMul: .5, protect: .15, jobs: ['sneak','pickup','quiet'], perk: 'hide' }, ... }
FJOBS = [{ id, fam, rank: [0,3], game: 'ring'|'sneak'|'safe'|'memory'|'brawl'|'sling', reward: $unit, text(p,c), ... }]  // reuse the test events; same text templates, variants from the existing arrays
```
The existing tests are the Associate-level jobs; Soldier+ versions reuse their variant arrays with `tier` 0-2 (12 owns the parameters).

## 7. Priorities
P0: join by test and by offer, `fjob` with game and errand kinds, trust, wage and cut, ranks Associate to Underboss with promotion events and the vacancy guarantee, family lawyer, `job:ask`, `sitdown`, `leave`, drop. The Don step is 05. P1: people and story jobs beyond 6 samples, `tribute`, `skim`, `defect`, `rat`, war jobs, `setup` and `trim`.
Deeds emitted (10): job success `helped`/`bigscore`, promotion `promoted`, `leave` `left`, join `joined`, `defect` `left` plus `joined`.

## Depends on
- 00 (stats, standing, ex), 02 (ids `job:ask`, `sitdown`, `tribute`), 03 (family lawyer, protection, prison), 05 (crew, coup, Don), 07 (seats and places), 08 (bosses, archetypes), 10 (mood, war, offers), 12 (variants), 06 (wage numbers).

## Open questions
- Whether a player who `leaves` can come back later: no in the MVP.
