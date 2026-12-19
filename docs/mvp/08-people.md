# 08 - Living people

Summary: every important person in Velmora is a `Person` record with a name, a role, an archetype, stats, ONE opinion number of the player, and an origin line. They age, rise, fall and die in the background; events reuse them instead of inventing throwaway names (so the bully of age 7 can turn up as a capo at 30).
The first version has no memory of single deeds (owner): the opinion number plus the origin (where you met) is enough to write "Stefan, who sat behind you at Narrows Elementary" with the right feeling.
Named people are capped at 120 alive; everyone else is nameless backdrop.

## 1. Data shape (`P.people[id]`, save v2)
```js
{ id: 'p17',            // 'p' + counter (P.pid)
  name,                 // display name, built once: 'Stefan Novak' (00-core 9.5 field)
  first, last, nick,    // nick optional: 'the Anvil'
  gender: 'M'|'F', born, // birth year; age = year - born  (year = P.born + P.age)
  role: 'pupil',        // see 2
  arch: 'bully',        // archetype id, see 3
  op: 0,                // opinion of the player, -100..100
  str, smarts, hp,      // 5-100 (adult scale); hp = fight points, same as the player's health
  pow: 0,               // standing in the criminal world 0-100 (their respect). 0 for civilians
  fam: null,            // 'Moretti'... if in a family
  rank: null,           // index into FAM_RANKS when fam is set (0-4)
  place: null,          // place id they OWN or WORK at (07-city; 00-core 9.5 `place?` means the same)
  crew: null,           // only role 'crew': { loyalty: 0-100 (50 + op/2 at recruiting), wage: 3000 }  (05)
  alive: true, died: null, // year, and how ('natural'|'killed'|'prison'|'vanished')
  origin: 'Narrows Elementary, 3rd grade', // text: where the player met them (set once)
  met: false,           // the player has actually dealt with them (shown by name in menus)
  seen: 0 }             // last year they appeared in an event, for rotation
```
Helpers (`js/people.js`): `makePerson(role, opts)`, `person(id)`, `ageOf(p)`, `people(filter)`, `recall(role, filter)` (an existing living person matching, preferring ones with op far from 0, then least `seen`), `npc(role, opts)` (recall or make), `fullName(p)` ("Stefan Novak, called the Fox"; plain `p.name` elsewhere), `feel(p)` (label from `op`), `shift(p, d)` (clamp op).

Opinion is about the PERSON only. Deeds (10) are world counters that expire after 6 years and are never stored on a person (owner: no memory of single deeds): a person's `op` is the only trace.

Opinion labels: `<= -60` enemy, `-59..-25` hostile, `-24..24` neutral, `25..59` friendly, `>= 60` devoted. The UI shows the label and the number in the person card (exact numbers for now, as the owner decided for stats).

## 2. Roles
Role is what the person is to the city right now; it can change (a pupil becomes a soldier). The MVP list, all that other files may use:

| Group | Roles |
|---|---|
| Home | `parent`, `relative` (uncles, cousins), `neighbor` |
| School | `pupil`, `teacher`, `principal` |
| Street | `shopkeeper`, `bartender`, `bookie`, `fence`, `foreman`, `stallholder`, `clubowner`, `jeweler`, `banker`, `hotelier` |
| Services | `doctor`, `lawyer`, `priest`, `judge`, `clerk` |
| Law | `cop`, `detective`, `captain`, `da` (district attorney), `warden`, `guard` |
| Families | `associate`, `soldier`, `capo`, `underboss`, `don` |
| Own crew | `crew` (a person you recruited; 05-power) |
| Other | `informant`, `rival` (a solo or rival-crew boss), `drifter` (a returning nobody) |

## 3. Archetypes
An archetype replaces a trait list: it sets starting opinion range, stat ranges, what they like in the player, how they drift each year, and some behaviour numbers other systems read. 18 archetypes:

| id | Name | Likes (soul) | Start op | Yearly drift | Behaviour numbers (`rat` = chance to inform/betray per year at op<0, `bribe` = susceptibility 0-1, `fear` = how much respect moves them) |
|---|---|---|---|---|---|
| bully | The Bully | evil | -10..10 | -1 | rat .05, bribe .4, fear 1.3 |
| pet | The Teacher's Pet | good | 0..15 | 0 | rat .30, bribe .2, fear .6 |
| clown | The Clown | any | 10..30 | +1 | rat .05, bribe .5, fear .7 |
| loner | The Loner | any | -15..5 | 0 | rat .10, bribe .3, fear 1 |
| schemer | The Schemer | evil | -5..15 | 0 | rat .25, bribe .8, fear .8 |
| hothead | The Hothead | any | -15..5 | -2 | rat .05, bribe .3, fear 1.5 |
| loyal | The Loyalist | good | 5..25 | +1 | rat .01, bribe .1, fear .8 |
| climber | The Climber | any | 0..20 | 0, +1 per 10 of your respect over 50 | rat .20, bribe .6, fear 1.1 |
| sleaze | The Sleaze | evil | -5..10 | 0 | rat .20, bribe .9, fear .7 |
| straight | The Straight Arrow | good | -10..10 | 0 | rat .30, bribe .05, fear .7 |
| lion | The Old Lion | any (honor) | -10..5 | 0 | rat .02, bribe .15, fear .5 |
| snitch | The Snitch | any | 0..20 | 0 | rat .45, bribe .6, fear 1 |
| dreamer | The Dreamer | good | 10..30 | +1 | rat .05, bribe .3, fear .5 |
| hen | The Mother Hen | good | 10..30 | 0 | rat .05, bribe .1, fear .6 |
| hardhead | The Hardhead | any | -10..10 | 0 | rat .03, bribe .1, fear 1.4 |
| gambler | The Gambler | evil | 0..15 | 0 | rat .20, bribe .8, fear .8 |
| saint | The Saint | good | 0..20 | 0 | rat .15, bribe 0, fear .4 |
| fixer | The Fixer | evil | 0..15 | 0 | rat .10, bribe .7, fear .8 |

Soul "likes": see 4. `Drift` is added to `op` each year only for people the player has met. Archetype roles that make sense: pupils draw from all except `lion`, `saint`, `fixer`; families draw from `hothead, loyal, climber, hardhead, lion, schemer, fixer, gambler, snitch`; cops from `straight, climber, sleaze, hardhead, snitch, saint`.

## 4. Stats of people
Same keys as the player's (`str`, `smarts`, `hp`) plus `pow` (their respect/standing; used for rank and for how much their opinion of you matters). Heat and soul do not exist for them. Not decided how deep the six apply, so the MVP keeps 3+1 numbers.
Initial ranges by role (uniform, then +/- archetype bias: hothead +10 str, schemer +10 smarts, hardhead +10 hp):

| Role | str | smarts | hp | pow |
|---|---|---|---|---|
| pupil (age 5-12) | 5-20 | 15-90 | `childHp()` | 0 |
| civilian adult | 20-60 | 20-80 | 40-80 | 0 |
| cop / guard | 40-75 | 30-70 | 60-95 | 10-30 |
| associate / soldier | 40-80 | 25-75 | 60-100 | 15-40 |
| capo | 45-80 | 40-80 | 60-100 | 40-60 |
| underboss | 40-75 | 50-90 | 55-95 | 60-75 |
| don | 30-70 | 60-95 | 45-90 | 80-95 |

Change: (a) age arc like the player's (str and hp rise to 30, flat to 50, then -1 a year with a floor of 20 str / 30 hp; smarts do not fall); (b) results of fights and jobs the player causes (a beaten rival loses 10-30 hp for a year via `hurt` and `-5 pow`); (c) `pow` rises with rank. A Person fights through `brawl(fighterFrom(person), ...)`: `fighterFrom` maps `hp`, `pow: round(12 + str/4)`, `spd: 0.9 + smarts/200`, mix by archetype (hothead punch-heavy, hardhead block-heavy, others even), stamina from the existing formulas in `fighter()`.

## 5. How opinion changes
`shift(person, d)`; d is the sum of:
- A person action (6), a deed that touches them (robbed their shop -25, saved them +30, put them in a fight loss -15, beat them -10), a deed about their group (rob a family's place: that family's members -8 each; being a snitch: cops +6, everyone in the underworld -10).
- Witness spread: when the player does something big (outcome with `respect >= 5` or `soul <= -10` or `heat >= 15`), 5 random people the player has met feel it with half strength (`d/2`) based on their `likes`.
- Drift (3) yearly.
Opinion also feeds results: a person's `op` adds `op/5` percentage points to any persuade roll toward them, and `op <= -60` makes them an active enemy (10-world: may act against the player).

Respect and opinion stay separate: respect is the city's general number; `op` is personal. People with high `pow` count more: when the player gets a favor or a brawl against a person with `pow >= 40`, the effect on public respect is x1.5.

## 6. Ageing, rising and death (yearly `tickPeople()`, in 10-world's yearly pass)
1. `age = year - born`. Natural death chance per year: age <40 0.1%, 40-59 0.5%, 60-69 2%, 70-79 5%, 80+ 12%, reduced by half for `doctor`, doubled for `don` after 65 (stress).
2. Violent death (families, crew, drifters): decided by 10-world (wars, hits). Persons killed by the player's act log the cause.
3. Rise: each year a `soldier` with `pow >= 45` and an open capo slot in the family has 20% to be promoted; likewise for capo to underboss (needs `pow >= 62`), underboss to don when the don dies (the strongest `pow` wins; if the PLAYER is underboss+ they are a candidate, see 04/05).
4. Role changes of pupils at 18 and again at 25: see 09-school section 6 (mapping from archetype and stats to roles).
5. Replacement: when a person who holds a place or office dies/leaves, `fillRole(place|office)` creates a new Person (a child or a successor, same surname 60%), and the log shows "Marino's Corner Shop passes to the son, Paolo" when the player knows the place.
6. Obituaries: only people with `met` or `pow >= 40` generate a log line when they die; text pool in 11-events (section 7).

## 7. Who exists at birth (`rollPeople()`; roughly 70 persons)
| Group | Count | Notes |
|---|---|---|
| Parents | 2 | from `PARENTS` (existing 4 backstories), roles `parent`; archetype hen / hardhead / gambler / straight |
| Relatives | 3 | one uncle (feeds the 'uncle' story, replaces `pick(FIRST_M)`), one cousin, one grandparent |
| Class | 7 | pupils, see 09 |
| Teachers/principal | 2 | |
| Place owners | 24 (the other 7 places are offices with fixed holders) | from 07-city (one per place with an owner role) |
| Family leadership | 16 | per family: don, underboss, 2 capos |
| Law | 4 | captain, a detective, a DA, a warden |
| Services | 4 | 2 doctors, lawyer, priest |
| Neighbor | 1 | `neighbor`, the old man whose windows the 'windows' story breaks (replaces `LAST` pick for Mr. {o}) |
| Total | ~63 | plus up to 50 added by events and world offers |

Events that need "a kid", "an older boy", "a cop" call `npc(role, ...)`: this reuses a living person of that role if one fits (preferring those the player has already met), so the same names come back. A newly created one is stored. Reuse rate target: 50% of named appearances in events are returning people.
People the player meets for the first time get `met: true` and `origin` set to the event place.

## 8. Names
Bigger lists to replace `FIRST_M`, `FIRST_F`, `LAST` (the originals stay inside):
- `FIRST_M` add: Aldo, Bruno, Carmine, Dario, Ettore, Fausto, Gino, Hugo, Ivan, Jakob, Kirill, Lazar, Marcel, Nikola, Otto, Pavel, Remy, Silvio, Tomas, Ugo, Vlad, Walt, Zane, Boris.
- `FIRST_F` add: Alba, Bianca, Cleo, Dora, Elise, Fiona, Greta, Hana, Irina, Jolene, Klara, Lola, Marta, Noor, Olga, Petra, Rita, Selma, Tamara, Una, Vesna, Wanda, Yara, Zora.
- `LAST` add: Bellini, Draganov, Fontaine, Garrity, Hollis, Ivanov, Kessler, Laurent, Mercer, Nolan, Orsini, Pryce, Quill, Rosso, Sorel, Thorne, Ulrich, Valentin, Whitlock, Zanetti.
- Surnames `Moretti`, `Volkov`, `Delacroix`, `Castellano` are reserved for family blood relatives only (a Volkov in the Volkov family); the generic `LAST` avoids them (the current list contains Moretti and Volkov and must lose them: CHANGE).
- Nicknames (`NICKS`, 40% of capos, soldiers, fighters): the Anvil, the Fox, the Bear, Two-Times, Lefty, the Undertaker, Sweet Tooth, the Accountant, Bones, the Priest, Cold Coffee, Half-Pint, the Hat, Nine Lives, Quiet Tony, Big Little, the Barber, Sunday, the Tailor, Rosary, Candles, the Nephew, Ice, Paperwork.
  Nick and a surname may collide ("Tony the Barber, Marino"): fine.

## 9. Person actions (generic, adult world)
School versions are in 09. All checks use 00-core 4.1: `check(score, difficulty)` with chance `clamp(0.5 + (score - difficulty)/100, 0.05, 0.95)`, difficulty easy 30 / normal 50 / hard 70 / brutal 90.
- **People score** (00): `0.5*smarts + 0.35*respect + 0.15*fit`, `fit = 50 + 0.5*soul*A`. `A` is read from the TARGET's archetype: `likes` good = +1, evil = -1, any/honor = 0 (and a person of role `cop`, `judge`, `priest` counts +1, a `fixer`/`sleaze` -1 whatever the archetype). Threaten: `0.35*smarts + 0.35*respect + 0.3*str`.
- 08 adds one bonus term to either score: `bonus = op/5` (the person's own opinion, -20..+20) and `+10` for a personal friend (`op >= 40`). The archetype `fear` number multiplies only the respect term (`0.35*respect*fear`, term capped at 40).
- `persuade(person, kind)` = `check(score, difficulty[kind] + person.pow/4)` and returns `{ ok, grade }` where grade is 'clean' (passed by 20+), 'ok', 'near' (failed by under 10) or 'bad'. The moves of 02 call it for the "people" group.

| Action | Difficulty | On success | On failure | Price |
|---|---|---|---|---|
| Meet (small talk) | easy 30 | `met`, op +5..+10; may reveal a rumor | op -2 | free, once a year per person |
| Ask a favor | normal 50 | favor granted (loan, tip, open door); op -3 (owed) | op -8 | person is "owed" for 2 years (cooldown) |
| Bribe | 30 + (1-bribe)*50 | the person acts for you; op +5 | `rat` chance doubled; heat +8 if law, else op -15 | money (tier x $) |
| Threaten | 40 + pow/2 (threaten score) | compliance; op -20 | a fight starts (`brawl`) or op -30 | none, but heat +3, soul -5 |
| Recruit | hard 70 - op/4, needs op >= 25 | joins crew (`role: 'crew'`) | op -5 | wage per year |

Numbers are starting values for 06-balance. The player never sees the chance (owner: risk not shown); they get a short read afterward, without pronouns: "A nod." "The door stays shut."

## 10. Person card (UI, in 13-ui)
Name (nick), role + place, age, family seal, opinion label with number, origin line, two stats the player may know (shown as "?" until `met`): str and smarts rounded to tens ("about 40"), actions available. Opened from the log (tap a name), the place card and the Contacts list in Profile (all `met` people sorted by `seen`). The card is a VIEW SWAP inside the current sheet (a Back button, stack kept in a plain array outside `P`), not a third layer (13).

## 11. Sample archetype lines (NPC lines carry no pronouns)
- bully: "Nice lunch. Mine now."  /  "Do not look at me like that. Look at the floor."
- pet: "Teacher said no running. Teacher also said who ran."  /  "I am only telling you for your own good."
- clown: "Stand still, I am doing a bit about you."
- schemer: "Everything has a price. Yours was lower than expected."
- hothead: "Say that again. Slower."
- loyal: "Whatever you need. Do not make it a speech."
- climber: "A good word from you would be remembered. By me."
- lion: "In my day nobody needed a phone to be afraid."
- snitch: "Strictly between us. And whoever asks."
- fixer: "The problem is already gone. The invoice is on its way."

Depends on: 07-city (owner roles, places), 09-school (class, role mapping), 10-world (tickPeople timing, deaths), 04/05 (ranks, crew), 02-moves (calls `persuade`), 00-core (check, fit, shapes).
Open questions: whether heat/soul ever apply to people (kept out).

## 12. P-tags, cuts and housekeeping
| Item | Tag |
|---|---|
| Person shape, `makePerson/npc/recall/shift`, ~63 people at birth, opinion + labels | P0 |
| Archetypes: all 18 as data, but only a short `ARCH` table (start op, drift, likes, rat, bribe, fear) | P0 |
| Yearly ageing, natural death, role fill for owners, rise of soldiers | P0 (simple: promotions for family leadership only) |
| `persuade()` using 00-core `check` (meet, favor, bribe, threaten, recruit) | P0; 02 must use these difficulty numbers |
| Witness spread of opinion, drift | P1 |
| Names: extended lists | P0 (data). Nicknames | P1 |
| Person card / Contacts list in Profile | P1 (P0 fallback: names in the log are plain text) |
| Pupil role passes at 18 and 25 | P0 |
| Fight from a person's stats `fighterFrom` | P0 |
Housekeeping: drop dead people the player never met from `P.people` after 5 years; cap the log at 40 years in the save (K-2).
