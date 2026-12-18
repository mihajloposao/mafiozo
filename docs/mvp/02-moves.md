# 02 - Moves: the Activities and Crime menus

Summary:
- Every adult year the player picks from a short list of moves: each with a price, an unseen risk, a yearly count and a Big or small slot (00 section 3.3).
- Small moves resolve at once from stats and luck; Big moves are minigames or fights. About 30 moves in the five groups; family and own-organisation moves are indexed here and defined in 04 and 05.
- Each move owns its heat and dossier weight (here); 03 owns heat steps, cooling and the law's reaction.

## 1. Menu rules (final)
- **Activities** tabs: Self, People, Money. **Crime** tabs: Solo, Organisation. Tabs with nothing unlocked are hidden. Max 6 moves per tab page, "More" for the rest (00 3.3). Locked moves show only as street rumours in the log, never as a locked list.
- Teens see Activities only plus the crimes marked 14+. Crime is disabled under 14 (the existing button rule of 16 for the family button stays for `seek`).
- Place moves (`where`): tapping the move lists up to 6 eligible places the player knows (07: visited, rumoured, or family territory), with owner name. One tap picks the place. Person moves list people met (08), plus "Someone new" for `meet`.
- Before the tap the player sees: label, price (money, "Big" pip if it costs a slot, a Count mark when used), and only **known** side effects ("Heat +", "Hurts"). Never a chance (owner).
- After the move the outcome sheet (ok/bad/meh with stamp) always says in one line what went wrong or right, then lists the chips.
- All moves are in `MOVES` (00 9.4). `P.done[id]` counts uses; `P.big` counts Big slots.

## 2. Shared rules
- **Check**: `check(score, difficulty)` and people score (00 4.1). Difficulty by place tier: `d = 25 + 10*tier` (tier 1 = 35, tier 5 = 75) unless the move says otherwise.
- **Loot**: `loot = unit * tier * rnd(60,140)/100`, `unit` per move. Money from crime also adds to `P.dirty`.
- **Caught on failure**: a failed crime check is a bad outcome. Then `caught = chance(0.35 + heat/200)`: if caught, the dossier gets the entry (00 9.6) and 03's `arrest(weight)` runs; if not, "you got away with nothing" (heat still rises by half). Children and teens under 18 get a juvenile entry and no arrest (03).
- **Heat** (`heat` on fx) is the move's, applied on every attempt (success full, failure half if not caught, full if caught). Heat ages 5-12 never applies.
- **Count of crimes in a year** also raises pressure through heat only; no extra rule.
- **Soul**: a move that hurts an innocent carries soul loss in its fx. Never a block.
- Prices are `$` and scale from 06 (`TUNE.price`); the numbers below are the design values.

## 3. Self (work on yourself)

| id | Label | Unlock | Slot / count | Price | Outcome |
|---|---|---|---|---|---|
| `gym` | Hit the Iron Bear | age 14+, `iron_bear` open | small / 1 | $40 ($15 for Volkov members; $0 if str < 15 and age < 18: the owner lets kids in) | `str +gain(3)`; heat 0. A Volkov member also +1 op with a Volkov soldier. Counts as a training move for fate (00 7) |
| `streets` | Learn the streets | age 13+ | small / 1 | free | `smarts +gain(2)`; one rumour line (04/11). If heat >= 50 the street talks to cops instead: heat +1 |
| `punchbag` | Spar | age 14+, str >= 10 | small / 1 | free | `brawl` against a sparring partner, no heat: win `str +gain(2)` `respect +1`, loss `health -rnd(1,5)`. A fight, not a Big job (hurts at most 5) |
| `treat` | Patch up | `clinic` open | small / 1 | $15 per missing HP, max 25 HP, min $150 (back room: $30 per HP, min $400) | `health +` the paid HP. The honest clinic reports gunshot, stab or prison-fight wounds: heat +4 and a dossier entry (weight 1) if the last 12 months had a crime wound. The back room never reports (age 18+, opens when the player knows Dr. Pell: `meet` once) |
| `checkup` | Full checkup | `clinic` or back room | small / 1 | $300 | HP +5, `fate +0.3` (00 7), tells one line about the body ("The doctor stops writing and starts frowning." only when `dieAt - age <= 6`) |
| `lielow` | Lie low | age 14+, heat >= 5 | small / 1 | free | `heat -10` (-14 if the player owns a flat). Locks the Crime menu for the rest of the year. No income from tribute that year |
| `candle` | Light a candle | age 10+, `church` open | small / 1 | $20 | `soul +2` (0 if soul already >= 60); priest op +1 |
| `confess` | Confession | `church` open, soul <= -20 | small / 1 | free | `soul +5`, `respect -1` if a cop is in the pews (10%). Real story chance: the priest hears something (11) |

## 4. People (Activities > People)

All use 08 section 9 (`persuade`). Tonight's person list = people met. Count is per person per year unless noted.

| id | Label | Unlock | Slot / count | Price | Success | Failure |
|---|---|---|---|---|---|---|
| `meet` | Meet someone | age 14+, a place with people (bar, diner, bakery, club, church...) | small / 2 (two different people) | $0 ($15 for a drink at a bar) | A person, `met`, op +5..+10, one rumour (a family's, a place's, a person's). Difficulty 20 | op -2, "A cold shoulder" |
| `favor` | Ask a favour | person met, op >= 15 | small / 1 | free | Chosen by the person's role: money loan (op to $x tier), a tip (heat -3 via a cop, a family rumour, a door: allows a place move there), a ride out of trouble (cancels one arrest once, flag) | op -8 |
| `bribe` | Bribe | person with a role cop, clerk, judge, doctor, guard, teacher (age 18+) | small / 1 | tier x $400 (cop $400, clerk $600, judge $4,000) | Cop: `heat -10`. Clerk: removes one weight 1 entry. Judge: next sentence lowered by one step (flag `judged`, expires in 3 years). Doctor: no report for 2 years. Guard (in prison): safe year | Heat +8, dossier entry weight 1 (bribery), op -15, the person's `rat` chance doubled |
| `threaten` | Lean on someone | person met, age 16+ | small / 1 | free; heat +3, soul -5 | Compliance: shopkeepers pay $tier x 120 once; a witness stays silent for 2 years; a rival backs off. Op -20 | A `brawl` against them (a foe from `FOES` shaped from their stats) or op -30 |
| `recruit` | Recruit | person op >= 25; standing >= 1 (own); age 18+ | small / 1 | wage per year (05) | They join `P.org.crew` (05) | op -5 |

## 5. Money (Activities > Money)

| id | Label | Unlock | Slot / count | Price | Outcome |
|---|---|---|---|---|---|
| `suit` | Buy a good suit | age 18+, money >= $500 | small / once per 5 years | $500 | `respect +1` for 5 years (a flag the people formula reads as `+3` to the respect term) and `heat -0` |
| `flat` | Buy a flat (home) | age 18+, money >= $40,000 | small / once | $40,000 | Your own door: yearly living cost down to $600, `lielow` -4 more heat, a raid event can no longer take the cash on hand, tally. Place of birth: the flat is in `P.district` (the long-promised link, one line of flavour only) |
| `stake` | Buy a stake | age 18+, place tier 1-3 open and unprotected or protector willing, money | small / 1 | tier x $2,500 | A legit stake in a place (up to 4). Yearly: +tier x $350 clean (06). It also raises the laundering cap (`launder`). A protector asks its cut if any (04 raises it as an offer) |
| `launder` | Launder money | age 18+, smarts >= 55, `P.dirty` > 0, at least one stake or an owned place | small / 1 | 15% of the amount (10% through a family you belong to) | Moves up to `cap` from `P.dirty` to clean: `cap = 6,000 x sum(tier of stakes)`. On a failed check (difficulty 55) the amount is flagged: heat +6 and a dossier entry (weight 2) |
| `gamble` | Play the tables | age 18+, at the casino or betting shop | small / 1 | stake of your choice ($100 / $1,000 / $10,000) | Odds fixed at a house edge of 5%: 45% double the stake, 55% lose it. Rare jackpots (2%): 10x. No skill. It is a story machine, not an income (soul 0, respect +1 on a jackpot, a "broke" line when you lose over $5,000) |

`dirty` is added by crime loot, removed by `launder`, family cuts and arrests. The year-end wealth check (03): if `P.dirty > 25,000 x (1 + stakes)` an audit event can fire (heat +10).

## 6. Solo crime (Crime > Solo)

Heat and dossier weight are the move's own. Dossier entry on caught: `{what, weight}`. All difficulties are for the 5-tier ladder.

| id | Label | Unlock | Slot / count | Price | Check | Success | Failure |
|---|---|---|---|---|---|---|---|
| `pickpocket` | Pick a pocket | age 14+ | small / 2 | free | smarts vs 35 (crowd tier of the district: Strip/Heights 55) | loot unit $60, `respect +1`, heat +2 | bad: nothing, heat +1; caught: weight 1, heat +4, `respect -2` |
| `shoplift` | Shoplift | age 14+, a shop place | small / 1 | free | smarts vs `d` | loot unit $50 | caught: beaten by the keeper (`health -rnd(2,6)`), weight 1, heat +4, keeper op -20 |
| `mug` | Mug someone | age 16+ | small / 1 | free; soul -4, heat +4 | str vs 50 | loot $150-450, `respect +2` | A `brawl` (the victim fights back) then weight 2, heat +6 |
| `extort` | Squeeze a shop | age 16+, shop/bar/betting place | small / 1 | free | people threaten vs `d` | The place becomes your **racket**: yearly `racket(tier)` = tier x $500 (06) until the place changes (10); `respect +2`, heat +3, soul -3, owner op -25. Max 3 rackets solo | the owner calls the protector if any (family trouble) or the cops: heat +5, weight 1 |
| `fightnight` | Back-room fight | age 16+, `bar_quay` or `iron_bear` | **Big** / 1 | stake $0-500 chosen | `brawl` vs a night fighter (`FOES`, tier of the venue) | win: purse stake x2 + $200 x tier, `respect +3 (up to +8 vs a champion)`, `str +1` | loss: stake gone, HP lost (the fight's own), `respect -2`; fled: `respect -4`. Illegal: heat +3, weight 1 only if cops raid (10%) |
| `holdup` | Hold up a place | age 17+, shop/betting/club/jeweler | **Big** / 1 | $0 | planning sheet: **Loud** (str vs `d`, fail = `brawl` against the keeper, 2 rounds) or **Quiet** (a `sneak` in the shop's room, minigame) | loot unit $900 (cash register and till), `respect +3`, heat 8 + 2 x tier | caught: weight 2, heat +12, `respect -4`. Quiet fail: the sneak endings (caught, loud, fled) apply |
| `breakin` | Break in | age 17+, jeweler, gallery, hotel, marina, a rich house | **Big** / 1 | tools $100-300 (choice: gloves, a crowbar, a stethoscope: each +5 on the later `safe` hints) | `sneak` to reach the safe, then `safe` (memory keypad): both minigames | loot unit $3,000 x tier; `respect +4`, `smarts +1`, heat 6 + 2 x tier | caught: weight 2 (heavier if hurt someone: 3), heat +14, prison risk 03 |
| `smuggle` | Run a shipment | age 18+, standing >= 1, `dockyard`, `marina` or `fishmarket` | **Big** / 1 | $2,000 buy-in x tier | `sneak` in a yard room (12) | payout 2.2 x buy-in (+/- 30%), heat +6, `respect +2` | seized: buy-in lost, weight 2, heat +10 |
| `bank` | The Harbor job | standing >= 2, age 20+, smarts >= 50, `bank` open, a crew (3 people) or a family backer | **Big** / once per 6 years (`cool`) | planning sheet: $8,000 for gear and a driver | 4 stages: plan (smarts check sets the guard rotation shown in the next stage), `sneak` (vault corridor), `safe` (keypad), getaway (a flee check using HP and heat) | $60,000-$120,000, `respect +12`, heat +30, soul -3 | any stage lost: caught: weight 3, heat 30 and prison (03); fled: loot split, heat +15 |

Notes on unit numbers: `breakin` tier 2 shop $6,000; tier 4 jeweler $12,000; hotel safe tier 5 $15,000. All tuned in 06.

## 7. Organisation (Crime > Organisation)

Defined in 04 and 05. Index (ids and where they live):

| id | Group | Defined in |
|---|---|---|
| `seek:<family>`, `seek:any` | family approach | 04 |
| `job:<testId>`, `job:<family>:*` yearly family jobs | family | 04 |
| `sitdown`, `tribute`, `lawyerup` | inside moves (trust, cut, family lawyer) | 04 |
| `crew:recruit` (the generic `recruit` above), `crew:task`, `crew:fire` | own crew | 05 |
| `claim`, `protect`, `collect` | territory (a place pays you) | 05 |
| `war:*`, `coup`, `succeed` | conflicts, road to Don | 05 |
| `shadows:*`, `double:*` | from the shadows and the double game | 05 |

## 8. Law moves
03 defines the law-driven moves (lawyer, trial choices, prison life). Prison menus replace Activities and Crime (00 3.5).

## 9. Year feel: what the player can usually do
| Age | Typical menu | Typical year |
|---|---|---|
| 14-17 | gym, streets, spar, meet, candle, pickpocket, shoplift | 2-3 small moves, one family rumour |
| 18-24 | + treat, bribe, launder prep, stake, fightnight, holdup, breakin, seek | 1-2 Big moves, 2-3 small |
| 25-44 | the whole table + 04 and 05 | the player chooses a direction |
| 45+ | training pays less, treat and checkup matter | fewer Big moves; the empire runs on 05 |
No age has an empty menu (`lielow`, `meet`, `streets`, `candle` are always available from 14), so no dead years.

## Depends on
- 00 (slots, check, fx and ex, MOVES shape). 03 (arrest, heat steps, audits, prison). 04, 05 (organisation ids). 07 (places and tiers). 08 (people, persuade, op). 09 (school moves for 5-17). 12 (rooms for the yard and bank stages, night fighters). 06 (every number).

## Open questions
- `bank` needs bank room data from 12 (W-B).
- `gamble` odds and `flat` price are tuning guesses for 06.
