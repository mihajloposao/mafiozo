# 03 - The law: heat, arrest, record, trial, prison

Summary:
- Heat (0-100) runs the law in four steps: Quiet, Watched, Hunted, Wanted. Low does nothing; high brings arrest, then a fine or years depending on what you did and who stands with you.
- A criminal dossier lists entries (what, year, weight 1-3). Every new entry is judged against the file: warning, fine, or a sentence from a ladder of 7 steps, softened by a lawyer, a bribe, a family or a soft soul.
- Prison is years that pass with a small menu of its own; it is a chapter with a way back (parole, appeal, escape), never a dead end.

## 1. Heat

### 1.1 Steps
| Step | Heat | Label (header) | What the law does |
|---|---|---|---|
| Quiet | 0-24 | "Quiet" | nothing |
| Watched | 25-49 | "Watched" | Pressure: honest people stop offering things (no `straight`/`saint` offers); one police event per 3 years (`knock`: a detective introduces himself, an `op` shift); jobs at places with a protector get riskier (caught chance +0.05) |
| Hunted | 50-74 | "Hunted" | Each Age +1 an **arrest** (event `raid`) happens with `p = (heat - 40)/100 x (1 + R/20)`; example: heat 60 and R = 6: `0.2 x 1.3 = 26%`. A `stopped` event can cost 20% of `P.dirty` |
| Wanted | 75-100 | "Wanted" | A manhunt: at the next Age +1 event `manhunt` (choose: surrender, run, hide). Any caught outcome is automatically an arrest. |

**Climate** (10): `watchful` lowers every step edge by 5, `crackdown` by 10 (so Watched starts at 20 or 15). The header shows the label and the number (owner: exact numbers). Stage text for the player's own use: "Quiet / Watched / Hunted / Wanted".

### 1.2 Sources and sinks (per year; the moves in 02 own their per-move numbers)
| Source | Heat |
|---|---|
| Each crime attempt | the move's heat (02: holdup `5+tier`, breakin `3+tier`, mug 3, bank 25...), halved on a clean failure |
| Witness informant (`rat` chance of a known person with op < 0, 08) | +15 once, a dossier entry |
| Wealth: `P.dirty > 25,000 x (1 + stakes)` at year end | audit event, +10 |
| Having rackets | +1 per racket per year |
| Violence (kills) | +20 each at the moment (event) |

| Sink | Heat |
|---|---|
| Natural cooling each Age +1 | -3 (cannot go below 0) |
| `lielow` | -10 (-14 with a flat) |
| `bribe` a cop | -10 |
| Inside a family, rank Capo+ | cooling -2 more (the family's protection) |
| Prison year | cooling -5 |
| Run from a manhunt | -30 once (with losses, 4.4) |
| A rival blamed (an event option) | -10 to -20 |
Waiting alone: heat 40 takes 14 years at -3: slow, as the owner said. Lying low every year plus -3 gives -13 per year.
Ages 5-12: never.

### 1.3 Caught chance on a failed crime
`caught = clamp(0.25 + heat/250 + mods, 0.2, 0.8)` where mods are summed: +0.05 at a protected place (Watched or higher), -0.10 to -0.15 family protection (04), -0.10 for a Soldier+ on family jobs, -0.15 a bought captain (05). Stacking is a plain sum, then the clamp. (02 section 2.)

## 2. The criminal dossier
`P.dossiers.criminal`: entries `{year, age, what, weight, place?}` (00 9.6). Weights: 1 light (pickpocket, shoplift, bribery attempt, public brawl), 2 heavy (mug, holdup, break-in, smuggling, extortion, bribery of a judge, assault), 3 grave (bank, killing, treason).
- **Record score R** counts entries by age: fresh (under 5 years) x1, 5-9 years x0.5, older x0. Juvenile entries (age under 18 when made) count x0.5 once the player is 18, then follow the same ageing. `R = sum(weight x factor)`.
- An entry is made when the player is caught (a failed crime, a raid). A trial can strike it (dismissed).
- Effects of R beyond punishment: R >= 6 makes "straight" people avoid you (op -5 at meetings); R >= 10: high school closed (09) and `bribe` clerk costs double.

## 3. Arrest: from entry to sentence

### 3.1 Severity
When an entry of weight `w` is made: `S = 2*w + R`, with R computed from the earlier entries only. Example: a first holdup (w 2), R 0: S 4. A third holdup with R 5: S 9.
**Ladder (`SENTENCE`, 5 steps):**

| Step | Result | Years |
|---|---|---|
| 0 | Charges dropped (entry struck) | 0 |
| 1 | Caution or fine (`fine = 300 x S`, 20% of `P.dirty` seized) | 0 |
| 2 | Short sentence | 1 |
| 3 | Long sentence | 4 |
| 4 | Heavy sentence (parole review at 60%) | 8 |

`S -> step`: 0-3: 1; 4-6: 2; 7-10: 3; 11+: 4. A fine you cannot pay becomes step 2.
Modifiers (each once; floor 0, cap 4): hired lawyer -1 ($5,000 or the retainer); family lawyer -1 (Capo+: -2); a bribed judge -1 (P1); `plea` -1 and respect -2; soul >= +40 -1; soul <= -40 +1; armed or hurt someone in the move's outcome +1; bank job +1; already in prison +1. Under 18: max step 2 and it is "juvenile hall" (1 year at most, same prison state). A grave entry (weight 3) cannot go below step 3.

### 3.2 The arrest event (`arrest`)
Sheet: "Hands against the wall" with 3 starting choices (the first reachable by anyone):
| Choice | Effect |
|---|---|
| Go quietly | Continue to 3.3 |
| Resist | A `brawl` against the cop (`FOES.cop`, 12): win = you break free: flee outcome, heat +20, weight 2 entry for assault, no arrest now (you are "Wanted" next year if heat >= 75); lose = step +1 and HP lost |
| Run | `check((str + smarts)/2, 60)`: success = escaped (heat +15, entry stays, fugitive flag until it cools below 50), failure = brawl-lite: step +1 |
Afterwards (3.3), the player's resources show: Hire a lawyer ($5,000), Use the family lawyer (if), Call in a favour (a judge, `favor`), or none.

### 3.3 Trial (`trial`) when step >= 2 (P1; P0 resolves with the plea modifier only: the sentence applies directly)
One sheet with three choices:
- **Plea**: step -1, respect -2, flag `plea`.
- **Trial**: `check(0.7*smarts + lawyerBonus(+15 if a lawyer), 55)`: pass: step -2 (dismissed at 0 if step 1-2), fail: step +1.
- **Stand silent** (smarts < 40 or soul <= -40): step 0 change, op of the DA -10.
Result: the outcome line names the sentence ("Two years at Saltmarsh. The judge wishes you a productive stay.").
If a `rat` informant exists for the case (flag), step +1 more.
If a DA deal appears (05: testify against a boss): flag `rat`, step -3, but the family's `hit` risk (05).

## 4. Heat events (ids 11 will write texts)
| id | When | Effect |
|---|---|---|
| `knock` | Watched, once per 3 years | a detective visits; choices: charm (people check), shut the door, bribe |
| `stopped` | Hunted | cops search; lose 20% of `P.dirty` and heat +3, or a bribe ($400) |
| `raid` | Hunted, arrest roll | starts `arrest` |
| `manhunt` | Wanted | choices below |
| `informant` | a known person with op < 0 and `rat` chance hits | heat +15, an entry (weight by what they know) |
| `audit` | wealth check | heat +10; pay tax $15,000 or `launder` pressure |

### 4.4 Manhunt choices
- Surrender: `plea` applies (step -1), arrest at once.
- Run: leave the city for a year: heat -30, lose 50% of rackets and stakes (they go to others: the world, 10), `respect -5`, family trust -20 (04); the next year you come back as "Hunted".
- Hide: pay $3,000 and a favour; heat -15; or if in a family at Capo+: the family hides you for free (trust -5).

## 5. Prison
Place: Saltmarsh Penitentiary (07). `P.state = 'prison'`, `P.prison = { left, term, clean, parole }` (years left, term, good-behaviour streak).

### 5.1 Each prison year (Age +1 steps change)
- Income: none (stakes and rackets run at 50%; the family wage 50% for members). Living cost suspended. Heat cooling -5. Natural fate -0.5 (00 7). HP regen as usual.
- The year starts with a prison event drawn from 11 (a new cellmate, a yard fight, a guard's offer, a visitor, a family message). A **yard threat** event can cost HP and, on a Capo-enemy or Hunted rival, a `kill` chance 4% a year (cause: "Killed in a Saltmarsh yard fight") for players with enemies (op <= -60 persons in the prison; 10).
- Slots: 1 Big.

### 5.2 Prison moves (menu replaces Activities and Crime)
| id | Label | Slot / count | Price | Effect |
|---|---|---|---|---|
| `p:lift` | Work out | small / 1 | free | `str +gain(2)` |
| `p:read` | Library | small / 1 | free | `smarts +gain(2)` |
| `p:meet` | Make friends | small / 1 | free | `meet` with a prisoner (08), may be a family man |
| `p:headdown` | Keep your head down | small / 1 | free | `clean +1`; no events of violence this year; `respect 0` |
| `p:yard` | Win the yard | **Big** / 1 | free | `brawl` vs an inmate (`FOES`): win `respect +4`, loss `health -` the fight's and `respect -2`; `clean = 0` |
| `p:guard` | Pay a guard | small / 1 | $1,000 | the year's events never hurt you; `clean +1` |
| `p:appeal` | Appeal (P1) | small / once per sentence | lawyer needed ($4,000) | `check(0.5*smarts + 20, 60)`: pass: `left -1` year, else op of the court -5 |
| `p:break` | Break out | **Big** / once | free | `sneak` in a prison room (12); win: free, **Wanted** (heat 90, state 'free', `flags.escaped`), `respect +6`; lost: +2 years, `health -rnd(5,15)` |
| `serve` | Serve the rest | one tap | free | runs the year hooks in a loop (income off, cooling, events drawn) and stops at the first event that needs a choice, at an escape chance, or at release. It never skips a minigame: those only arrive as events |

### 5.3 Parole and release
- Every year with `clean >= 1` adds to the streak. At 60% of the term, if `clean >= 60% of the years served`, the **parole board** event fires each year: `check(smarts + respect/2, 55)` (bribed judge +20): pass: released early with a probation flag for 2 years (a new arrest on probation: step +1).
- On release: `P.state = 'free'`, `age` counts, `P.prison = null`, `respect + min(8, years)`, soul -1 per 2 years served, `tally.prison += years`, heat set to `min(heat, 30)`, a log paragraph "Out", the world has moved on (10: 1 event: who died, what changed), a family you belonged to either welcomes you (trust +5, a "welcome-home" job) or has dropped you (trust < 20 at entering: dropped, 04).
- Teens in juvenile hall: 1 year; on exit the juvenile entries stay but count x0.5 from 18.

### 5.4 Death and loss in prison
The cause lines are explicit ("Died in Saltmarsh infirmary", "Stabbed in the yard over a card game"). An 8-year term for the old (60+) is functionally life; `fate` accumulates (00 7).

## 6. Where the law touches other systems
- 02: per-move heat, weight, `caught` roll. 04: family lawyer, protection (cooling, caught chance), dropping a member. 05: rat, informant, DA deal, `coup` and the law. 09: school dossier is separate. 10: police captain and detective are named Persons; their `op` shifts the knock. 11: all texts.

## 7. Priorities
P0: heat steps, cooling, caught roll, dossier with R, arrest event, the 5-step ladder with lawyer/plea/soul modifiers, prison year loop with `p:lift`, `p:read`, `p:headdown`, `p:yard`, `serve`, parole, release. P1: trial choices, appeal, guard payment, `p:break`, climate, audit, informant, judge bribes. P2: bail.
10 owns a single `hitCheck(fam, reason)`; 04/05 call it for hits.

## Depends on
- 00 (stats, state, dossier shape, fate), 02 (per-move heat/weights), 04 (lawyer perk, protection), 07 (lawyer, precinct, prison places), 08 (people for cops, DA, judge, informants), 12 (a prison room for the break-out).

## Open questions
- Whether bail exists (not in the MVP).
