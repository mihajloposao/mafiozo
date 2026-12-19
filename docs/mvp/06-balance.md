# 06 - Balance: money, income, stat tables, heat, pacing, three sample lives

Summary:
- One money scale from $20 (a pocket) to $1,000,000 (the Rich); every price and payout in 02-05 comes from the tables here, kept in one `TUNE` object.
- Stats move by small, equal-sized gains and losses; training slows by the formula in 00; the top comes through deeds.
- Pacing is given per first 5, 30 and 60 minutes, then three full sample lives (inside, solo, own) with money, heat and standing year by year.

All numbers are design values to tune after the first playtest. Where 02-05 give a different number for the same thing, this file wins.

## 1. Money scale (dollars)
| Thing | Value |
|---|---|
| Pickpocket (success) | $60 x rnd(.6,1.4); Strip/Heights x2 |
| Mug | $150-450 |
| Holdup (tier 1-4) | $1,500 x tier x rnd(.6,1.4) |
| Break-in (tier 1-5) | $3,000 x tier x rnd(.6,1.4) |
| Smuggle run | buy-in $2,000 x tier, payout 2.2 x |
| Bank job | $60,000-$120,000 |
| Fight night | stake x2 + $200 x tier |
| Family job bonus | $1,200 x (rank+1) x family wage multiplier |
| Wage (yearly) | Associate $4,000, Soldier $9,000, Capo $24,000, Underboss $60,000 (x family multiplier) |
| `placePay(tier)` (what a place pays its protector a year) | `1,500 x tier^2`: 1.5k, 6k, 13.5k, 24k, 37.5k |
| Rackets (solo `extort`) | `racket(tier) = 500 x tier` a year |
| Stake return (`stake`) | `tier x $350` a year clean, cost `tier x $2,500` |
| Don's income | 40% of the family's `placePay` plus 15% of member incomes: about $100k-$250k |
| Own organization | each place pays `placePay(tier) x econ`; minus crew wage $3,000 each |
| Living cost (Age +1 step 5) | 0 until age 22, then `500 + 700 x standing` ($300 + $400 x standing with a flat). A shortfall fires `broke` (00 3.4): borrow, sell, or a small job |
| Solo loot bonus | x1.25 on all loot when not in a family (02) |
| Lawyer retainer | $3,000 a year (03) |
| Treatment | $15 per HP, min $150 (back room x2); checkup $300 |
| Gym | $40 |
| Bribes | cop $400, clerk $600, judge $4,000; officials (05) captain $15,000, judge $25,000, DA $40,000, retainer 30% |
| Suit $500; flat $40,000; fine `300 x S` |
Birth money $0 (+$150 laundromat). Teens earn about $300-900 a year. Targets from `sim.js` (solo, smarts 60, two Big jobs a year, no planning): median about $100k at 45 with 5 arrests and 7 prison years; smarts 80: median $210k and 21% above $250k; smarts 45: median $47k. A planned life (stakes, bank job, lawyer) does much better. `the Rich` at $1M needs the bank job or a family chair: about 1 in 8 good lives.
`TUNE.econ` multiplies tier values: boom x1.2, bust x0.8 (10).

## 2. Heat table (per attempt; failure halves unless caught)
| Move | Heat | Dossier weight |
|---|---|---|
| pickpocket 2, shoplift 2 | 2 | 1 |
| mug 3 | 3 | 2 |
| extort 3 | 3 | 1 |
| fightnight 3 | 3 (raid 10% -> weight 1) | 1 |
| holdup `5 + tier` | 6-9 | 2 |
| breakin `3 + tier` | 4-8 | 2 (3 if hurt) |
| smuggle 6 | 6 | 2 |
| bank 25 | 25 | 3 |
| kill (event) +20 | 20 | 3 |
| bribe fail +8 | 8 | 1 |
| Rackets and places | +1 per racket a year, +0.5 per own place above 3 |
Sinks (03): -3 natural, `lielow` -10, bribed cop -10, Capo+ -2 more, prison -5. Juvenile heat: allowed from 13; no heat at 5-12.

## 3. Stat change tables
Equal gain and loss for success and failure. `great` = best grade of a minigame, `ok` = pass, `bad` = fail.
| Source | great | ok | bad |
|---|---|---|---|
| Childhood challenge | per story (CLAUDE.md, existing) | | |
| Teen challenge (11 sets stories) | +3 | +2 | -2 (respect, smarts or str by story) |
| Fight (brawl) vs equal foe | respect +4, str +1 | respect +2 | respect -2, HP lost; fled respect -4 |
| Family job (Big) | respect +5, trust +11 | respect +3, trust +4 | respect -3, trust -5 |
| Sneak/safe/memory crime | smarts +2, respect +4 | smarts +1, respect +2 | smarts 0, respect -3 |
| Promotion | respect +8 | | |
| Prison release | respect + min(8, years) | | |
- **Training** (00 5.1): `gain(stat, base)`: gym base 3, spar 2, streets base 2; example: str 20 -> +2.4, str 50 -> +1.5, str 70 -> stops.
- **Deeds above 70**: each great Big job +1 to the relevant stat, max +3 a year.
- **Soul** per deed (existing and new): robbing a shop -2 (holdup), mugging -4, extorting -3, threatening -5, killing -20, a dark promotion job -8, rat report -6, candle +2, confession +5, helping a widow +8, refusing a bad job +3.
- **Respect gain** from violent deeds is x1.25 for soul <= -40. Respect cannot exceed 100; at 90+ a deed adds half.

## 4. Pacing by time
| Minutes | Ages | What happens | Taps |
|---|---|---|---|
| 0-5 | 5-14 | 9-10 challenge years (35 s), the first rumour at 11-12, the first family hint at 14 | about 80 |
| 5-12 | 14-20 | gym, pickpocket, meet, the first Big job, the first test (age 16-19), the first heat | about 100 |
| 12-30 | 20-40 | ranks or the solo ladder or the crew: the densest decisions, the first prison risk | about 220 |
| 30-60 | 40-70 | the top and the falls, fewer moves (slots shrink at 60), death scare | about 250 |
Hard checks: a first-time player with random choices should reach standing 1 by minute 15 in 70% of lives; reach standing 3 by minute 30 in 25%; die before 45 in 55% of lives (violence, prison fights); a natural death after 70 in 15%.

## 5. Sample life A: inside the Volkovs (illustrative)
Birth: HP 28, str 12, smarts 60 (average).
| Age | Year | Money | Heat | Standing | Notes |
|---|---|---|---|---|---|
| 5-12 | 8 challenges | $0 | 0 | 0 | str 14 (yard fight), respect 9; hears the Volkov rumour at 11 |
| 14 | gym at the Iron Bear (str +2), meet Bogdan | $100 | 0 | 0 | one shoplift: +$45, heat 2 |
| 16 | seeks the Volkovs: ring vs Yuri the Fox: win | $100 | 3 | 1 Associate | trust 30 |
| 17-19 | 3 assignments (ring, enforce), $4,000 wages, gym free | $11k | 6 | 1 | rankJobs 3, trust 54, respect 22 |
| 20 | promotion: champion fight, the dark job (soul -8) | $14k | 8 | 2 Soldier | wage $7.2k, family lawyer |
| 21-24 | jobs, solo `mug` x2 (cut 25%), arrested once: family lawyer, step 2 fine $900 | $30k | 5 | 2 | R 2 |
| 25-30 | wage $7.2k + jobs; a war year: a stabbing, scar 5 | $85k | 10 | 2 | trust 66, respect 45 |
| 31 | vacancy: a Capo killed in the Moretti war, promotion | $110k | 8 | 3 Capo | 3 places, crew of 3 |
| 32-40 | tribute rounds, wars, a setup attempt survived | $380k | 12 | 3 | respect 62; trust 82 |
| 41 | the Underboss dies: promotion event, sit-down choice | $430k | 10 | 4 Underboss | |
| 46 | the Don dies; vote 3 of 4: Don | $700k | 6 | 5 Don | 40% of place pay |
| 53 | the Underboss plans a coup (warning), the player sits down, fails; deposed, escapes | $500k | 25 | 0 -> solo | flags.fallen |
| 58 | arrested, 2 years, released; 60+: slots shrink | $230k | 15 | 1 | death at 66 in a fight |
Title: "the Fallen Don" (peak 5, lost). Time: about 38 minutes.

## 6. Sample life B: solo (a good life, top 15%; the median solo life ends at standing 2-3)
Birth: HP 22, str 8, smarts 78. Numbers follow `sim.js` rates: a Big job pays about $2.5k x tier x 1.25 at 70% success, heat per job 5-9, cooling -3, `lielow` -10.
| Age | Year | Money | Heat | Standing | Notes |
|---|---|---|---|---|---|
| 5-13 | challenges, 'bet' win | $0 | 0 | 0 | smarts 83, respect 10 |
| 14-17 | pickpockets x2 a year (first success $150), streets | $700 | 8 | 1 Small-timer | juvenile entry weight 1 at 16 |
| 18-21 | breakin tier 1-2 each year (sneak and safe), a holdup; living cost 0 | $14k | 14 | 1 | 1 arrest at 20: caution, fine $900 |
| 22 | extort a laundromat; living cost $1.9k | $19k | 17 | 2 Hustler (respect 17, jobs 3) | |
| 23-27 | 2 Big a year, a stake in a diner (P1), `lielow` twice | $62k | 22 | 3 Operator at 26 | one holdup caught: step 2, 1 year, R 4 |
| 28-31 | smuggle runs, tier 3 break-ins, respect 55 | $140k | 20 | 3 | |
| 32 | the bank job: crew of 3, plan + sneak + safe great: $90k | $230k | 55 Hunted | 4 Outlaw | raid next year |
| 33 | arrested: grave, S 6+R 4 = 10 -> step 3, lawyer -1, bank +1: 4 years, parole after 3 | $230k | 30 | 3 | |
| 37-45 | out; `lielow`; buys the captain (P1); quiet jobs | $620k | 12 | 4 | respect 70 |
| 47 | The Ghost: respect 82, $510k, jobs 14, R 3.5, heat 18, no sentence in 5 years | $780k | 18 | 5 Ghost | |
| 52 | the captain retires (10), a scandal: heat 40, an entry | $600k | 40 | 4 | the Law fall warned at 51: ignored |
| 57-71 | health scares at 67, 69; checkup; dies in sleep at 71 | $0.5M | 10 | 4 | |
Title: "the Ghost of Velmora" (peak 5; the Ghost rung was lost but `top` stays 5, and no fall prefix applies because only the Don chair is "Last/Fallen"). Time about 30 minutes.

## 7. Sample life C: own organization, death in a war
Birth: HP 33, str 19, smarts 40.
| Age | Year | Money | Heat | Standing | Notes |
|---|---|---|---|---|---|
| 5-13 | challenges, the 'windows' stories (soul -5) | $0 | 0 | 0 | str 22, soul -5 |
| 14-17 | gym, spar, pickpockets, a fight night at 16 (win) | $900 | 6 | 1 | respect 18 |
| 18-21 | holdups, muggings, fight nights, no family test (fails at 17: Moretti refused 3 yrs) | $14k | 20 | 2 Hustler | |
| 22 | `found`: "The Narrows Boys", 2 recruits | $4k | 15 | 1 (own) | tier 1 |
| 23-27 | claims 3 shops; tribute $9k/yr, wages $9k | $35k | 22 | 2 Crew boss | crew 5 |
| 28-31 | 5 places across 2 districts, a Volkov quarrel | $120k | 30 | 3 Gang boss | |
| 32 | war with the Volkovs: strike (sneak great), defend (HP 6 left), parley fails | $90k | 35 | 3 | crew 8 -> 6 |
| 33 | war lost: 2 places gone; the crew leaves | $60k | 40 | 2 | |
| 34-38 | rebuilds, truce with the Castellanos | $210k | 25 | 3 | recognized |
| 39 | tier 4 reached (9 places, 3 districts, recognition) | $420k | 28 | 4 Family Head | |
| 41 | the 'Con': a man named Quill: loses $250k | $170k | 28 | 4 | warning ignored |
| 44 | the Volkov war: a hit attempt in the yard (fight 2 rounds), HP 4: scar 10 | $200k | 40 | 3 | dies at 47: "Killed by a Volkov in a parking garage" |
Title: "the Hunted Family Head" or "the Butcher Gang Boss" (soul <= -60 and top.n >= 3: the Butcher). Time: about 35 minutes.

## 7b. Sample life D: a messy short life
Birth: HP 9, str 6, smarts 30. Respect 4 at 12 (lost two yard fights, fled). At 16 seeks the Volkovs: the ring vs Dmitri, loses and keeps getting up: `f.them <= hp/2` joins as Associate anyway (trust 30). 17: `refuse` an errand (trust 22). 18: a failed errand job, caught, family lawyer: caution. 19: a `skim` discovered: trust 0, dropped, a beating (HP -14, scar 5). 20: solo `mug` against a bigger man (str 6 vs 35): "Bigger than you. A lot bigger." The brawl is lost, HP 3; the same year a back-room fight for a $500 stake: HP 0, "Died in a back-room fight at Old Quay". Title "the Dead Young Errand Boy" (died under 21, top inside n=1). Time about 9 minutes: the kind of life that sends the player to a second one.

## 8. Tuning knobs (what to change first)
1. Big slots: 2. If lives feel slow, 3 from standing 2. 2. `placePay` and wages. 3. Caught chance `0.35 + heat/200`. 4. `dieAt` mean 74. 5. Trust gains. 6. The 5-year promotion pace (04).

## Depends on
- 00 (formulas), 02-05 (the moves use these numbers), 10 (econ, power), 12 (minigame durations).

## Open questions
- All numbers need the playtest. The sample lives are illustrative, not simulated.
