# 02 - Moves: the Activities and Crime menus

Summary:
- Every year the player picks from a short, ranked list of moves, each with a price, an unseen risk, a yearly count and a small or Big slot (00 3.3). Small moves resolve at once; Big moves are minigames or fights.
- This file is the single table of move ids and their menu/tab (builders generate menus from `MOVES.menu` and `MOVES.tab`). Priorities: **P0** must ship, **P1** if time, **P2** later.
- Each move owns its heat, dossier weight and `ex.deed`; 03 owns heat steps and the law's reaction; 08 section 9 owns every people check.

## 1. Menu rules
- **Activities** tabs: School (09, while enrolled, ages 5-18), Self, People, Money. **Crime** tabs: Solo, Organisation (family and own moves). In prison the menus are replaced by 03's prison list (`p:*`). Tabs with nothing unlocked are hidden.
- **Relevance order, short lists**: a tab shows at most 6 moves; the first 3 are ranked by relevance (a family job waiting, a place the player knows, a move not yet used this year), the rest behind "More". Through age 24 at most 8 moves in total are unlocked: the rest open with a rumour, `seek`, `found` or standing, so an 18-year-old never faces 40 buttons.
- Teens see Activities plus the crimes marked 14+ (the Crime button stays disabled under 14; `seek` from 16 as today).
- Place moves (`where`): tapping lists up to 6 places the player knows (`P.known.places`, 07), owner name shown; person moves list `P.known.people` plus "Someone new" for `meet`.
- Before the tap: label, price, a Big pip if it costs a slot, a count mark when used, and only **known** side effects ("Heat +", "Hurts"). Never a chance (owner).
- After the move the outcome sheet always says in **one line why** it went that way ("Bigger than you. A lot bigger.", "The keeper had a bat and a bad mood") then the chips. Wrong choices of strong stat gates are hinted by people and rumours before, never by numbers.
- `lielow` locks only the Solo crime tab for the rest of the year (family jobs, tribute and crew tasks remain).
- No menu is ever empty from 14 (`streets`, `meet`, `lielow`, `candle` always exist), and the year beat (00 3.6) fills the rest.

## 2. Shared rules
- **Move data** (builders: one generic `crime(move)` runs these):
```js
CRIME = { score: 'smarts'|'str'|'mixed', d: 35, tierD: true, loot: 1500, heat: '5+tier', weight: 1, soul: 0,
          deed: 'robbed', game: null|'sneak'|'safe'|'brawl' }
```
 `tierD` means difficulty `d = 25 + 10*tier`. Score and `check` are 00 4.1. People checks are 08 section 9 `persuade` (difficulties there), never re-defined here.
- **Loot** = `unit * tier * rnd(60,140)/100`, x1.25 when not in a family (the solo upside: no cut, no protection), added to `P.dirty`.
- **Caught**: a failed crime check is bad; then `caught = chance(0.25 + heat/250)` (03 1.3 stacks modifiers). Caught: dossier entry and `arrest(weight)` (03); otherwise "you got away with nothing", heat still +half.
- **Heat** is the move's, full on success, half on a clean failure, full if caught. Never for ages 5-12.
- **Deeds**: each row's `deed` is emitted as `ex.deed {kind, place?, size}` (10). Size 1 petty, 2 serious, 3 big.
- Teens under 18 caught: a juvenile entry, no arrest (03).
- Numbers: 06. Gating by stats is soft: a gate that would shut out a typical life is lowered or has a money route (a fixer).

## 3. The move table
`Sl` = small or Big slot. Count = uses a year. P = priority.

### Activities > School (09 owns the content): `school:study`, `school:pe`, `school:skip`, `school:locker`, plus pupil actions. P0. Small, count 1 each; at most 3 moves under age 10.

### Activities > Self
| id | Label | Unlock | Sl / count | Price | Outcome | P |
|---|---|---|---|---|---|---|
| `gym` | Hit the Iron Bear | age 14+ | small / 1 | $40 ($15 Volkov; $0 under 18) | `str +gain(3)`; counts as training for fate | P0 |
| `streets` | Learn the streets | age 13+ | small / 1 | free | `smarts +gain(2)`; a rumour line | P0 |
| `punchbag` | Spar | age 14+, str >= 10 | small / 1 | free | `brawl` vs a sparring partner, no heat: win `str +gain(2)`, `respect +1`; loss `health -rnd(1,5)` | P1 |
| `treat` | Patch up | `clinic` open | small / 1 | $15 per missing HP, max 25 (min $150) | `health +`. The honest clinic reports crime wounds: heat +4, entry weight 1 | P0 |
| `checkup` | Full checkup | `clinic` | small / 1 | $300 (`TUNE.price.checkup`; the scare event uses the same) | HP +5, `fate +0.3` | P1 |
| `lielow` | Lie low | age 14+, heat >= 5 | small / 1 | free | `heat -10`; locks the Solo tab this year | P0 |
| `candle` | Light a candle | age 10+, `church` | small / 1 | $20 | `soul +2` (0 if soul >= 60) | P1 |
| `confess` | Confession | `church`, soul <= -20 | small / 1 | free | `soul +5`; a priest story chance | P1 |

### Activities > People (08 section 9 gives difficulties and success/failure)
| id | Label | Unlock | Sl / count | Price | Result | P |
|---|---|---|---|---|---|---|
| `meet` | Meet someone | age 14+, a place with people | small / 2 | $0-15 | a person `met`, op +5..+10, one rumour (08: Meet) | P0 |
| `favor` | Ask a favour | person met, op >= 15 | small / 1 | free | a loan, a tip, a door (08: Ask a favor) | P0 |
| `bribe` | Bribe | cop, clerk, judge, doctor, guard; age 18+ | small / 1 | tier x $400 | cop `heat -10`; clerk strikes one weight-1 entry; judge `judged` flag (P1) | P0 (cop, clerk) |
| `threaten` | Lean on someone | person met, age 16+ | small / 1 | heat +3, soul -5 | compliance (a shopkeeper pays $tier x 120 once; a witness stays silent 2 years); failure a `brawl` | P0 |
| `recruit` | Recruit | op >= 25, age 18+ | small / 1 | wage a year (05) | joins `P.org.crew` | P0 |

### Activities > Money
| id | Label | Unlock | Sl / count | Price | Outcome | P |
|---|---|---|---|---|---|---|
| `stake` | Buy a stake | age 18+, place tier 1-3 | small / 1 | `tier x $2,500` | a legit stake (max 4): yearly `tier x $350`; raises `launder` cap | P1 |
| `launder` | Launder money | smarts >= 45, `P.dirty` > 0, a stake | small / 1 | 15% (10% via family) | `dirty -> clean` up to `6,000 x sum(tier)`; fail: heat +6, weight 2 | P1 |
| `gamble` | Play the tables | age 18+, casino or betting shop | small / 1 | stake $100/$1k/$10k | 5% house edge, 2% jackpot x10; 6+ outcome lines; a story machine | P1 |
| `suit` | A good suit | age 18+ | small / once per 5 years | $500 | `suitUntil`: +3 to the respect term of people checks | P2 |
| `flat` | Buy a flat | age 18+, $40,000 | small / once | $40,000 | living cost lower, `lielow` -4 more heat | P2 |
`dirty` is added by loot, removed by `launder`, cuts and arrests. Year-end wealth check (03).

### Crime > Solo
| id | Label | Unlock | Sl / count | Price | Check | Success | Failure | Deed | P |
|---|---|---|---|---|---|---|---|---|---|
| `pickpocket` | Pick a pocket | age 14+ | small / 2 | free | smarts vs 35 (rich district 55) | $60 (first success $150), respect +1, heat 2 | nothing, heat 1; caught: weight 1, heat +4, respect -2 | - | P0 |
| `shoplift` | Shoplift | age 14+, a shop | small / 1 | free | smarts vs `d` | $50 x tier, heat 2 | keeper beats you (`health -rnd(2,6)`), weight 1, heat +4 | - | P0 |
| `mug` | Mug someone | age 16+ | small / 1 | soul -4, heat 3 | str vs 35 | $150-450, respect +2 | a `brawl`, weight 2, heat +5 | `robbed` 1 | P0 |
| `extort` | Squeeze a shop | age 16+, shop/bar | small / 1 | free | `persuade` threaten | a racket (`P.assets.rackets`, max 3; `racket(tier)` yearly), respect +2, heat 3, soul -3 | owner calls the protector or cops: heat +5 | `extorted` 1-2 | P0 |
| `fightnight` | Back-room fight | age 16+, `bar_quay`, `iron_bear` or `coldstore` | **Big** / 1 | stake $0-500 | `brawl` vs a night fighter (12) | stake x2 + $200 x tier, respect +3..+8 | stake lost, HP lost; fled respect -4; heat 3 | `fightwon` 1 | P0 |
| `holdup` | Hold up a place | age 17+, shop/betting/club/jeweler | **Big** / 1 | free | planning: **Loud** (str vs `d`, fail = a `brawl`) or **Quiet** (a `sneak`) | $1,500 x tier, respect +3, heat `5 + tier` | caught: weight 2, heat +10, respect -4 | `robbed` 2 | P0 |
| `breakin` | Break in | age 17+, jeweler, gallery, hotel, marina | **Big** / 1 | tools $100-300 | `sneak` then `safe` (the safe at tier 0 variants, 60-90 s total) | $3,000 x tier, respect +4, smarts +1, heat `3 + tier` | caught: weight 2 (3 if hurt), heat +12 | `robbed` 2 | P0 |
| `smuggle` | Run a shipment | age 18+, dock place | **Big** / 1 | $2,000 x tier | `sneak` (yard room) | 2.2 x buy-in, heat 5 | seized: weight 2 | `bigscore` 2 | P1 |
| `bank` | The Harbor job | standing >= 2, age 20+, smarts >= 45, a crew of 3 or a backer | **Big** / once per 6 years | $8,000 | plan (a `check` with a text beat), `sneak`, `safe`, getaway (a `check` with a text beat): two minigames only | $60k-$120k, respect +12, heat +25 | caught: weight 3, +1 step (03); fled: loot split | `bigscore` 3 | P0 (the solo Outlaw rung needs it) |

### Crime > Organisation (index; defined where noted)
| id | What | Defined in | P |
|---|---|---|---|
| `seek:any`, `seek:<family>` | family approach (once a year) | 04 | P0 |
| `job:ask`, `sitdown`, `tribute`, `leave`, `defect`, `skim` | inside moves | 04 | P0 (`job:ask`, `sitdown`, `leave`), P1 rest |
| `found`, `claim`, `task:collect`, `task:muscle`, `task:steal`, `task:guard` | own crew and territory | 05 | P0 (`found`, `claim`, `task:collect`, `task:muscle`) |
| `war:declare` (fronts via `warfront`) | war | 05 | P1 |
| `coup`, `succeed` | the chair | 05 | P0 (Hit and succession by death), Vote P1 |
| `official:buy` | one captain | 05 | P1 |
| `report` | double game | 05 | P1 |

## 4. Teens, kids and the first year of crime
Ages 5-12 use School and the challenge only. 13: `streets`, `meet`. 14: `gym`, `pickpocket`, `shoplift`, `lielow`. 16: `mug`, `extort`, `fightnight`, `threaten`, `seek`. 17: `holdup`, `breakin`. Typical teen year: 2-3 small moves. Typical 18-24 year: 1-2 Big, 2-3 small. Training is two or three moves a year (gym, streets, spar), each once.

## Depends on
- 00 (slots, check, ex, assets), 03 (arrest, heat, prison list), 04, 05 (organisation ids), 07 (places, `P.known`), 08 (people checks), 09 (school moves), 12 (rooms, night fighters), 06 (numbers).

## Open questions
- None blocking; `bank` stage rooms come from 12 (`vault_corridor`, `bank_lobby`).
