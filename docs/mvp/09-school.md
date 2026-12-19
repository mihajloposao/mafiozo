# 09 - School: elementary, the class, high school

Summary: school is the first place the player lives in. Elementary runs from age 5 to 14 with a class of 7 living pupils and a teacher; the school keeps a dossier of the player's offences and punishes by steps (warning, reprimand, expulsion).
From 15 the player may try for Crown Hill High (4 years), which is hard to enter and pays back in smarts, connections and its own small crimes. Pupils never vanish: at 18 and 25 each is given an adult role, so the class becomes the player's first contacts.
Everything here follows the owner's agreed school plan (CLAUDE.md "School"); extras are marked NEW.

## 1. Timeline
| Age | School state |
|---|---|
| 5-14 | Elementary (attendance automatic). The yearly challenge (00-core: ages 5-17) runs alongside school: its stories are yard, block and home, and from 13 teen stories. `hs-entry` is an extra event at 15 (a mid-year consequence, 00-core 3.2), never the year opening. |
| 15 | NEW event `hs-entry`: apply to Crown Hill High (optional, see 5). Not applying is a normal life; the alternative is "the street" (02-moves). |
| 15-18 | High school, if admitted. |
| 18 | graduation event `hs-grad` (diploma or not), or for non-attenders the "class reunion" is skipped. All pupils get an adult role (6). |
| 25 | second role pass, `reunion` flavour event (11-events). |
Expulsion ends school immediately at any age (the player is "off the books"; a year later a `truant_officer` event may return the player once).

## 2. The class (`rollClass()` at birth)
Seven pupils, `role: 'pupil'`, `origin: '<School name>, class of <born+5>'`, born within a year of the player. Template (archetype ids from 08):
1. `bully` (the biggest: str +5, `pow` 0)
2. `pet` (smartest: smarts 70-90; the one to "ask for help")
3. `clown`
4. `loner`
5. `hothead` or `schemer` (coin flip)
6. `loyal` or `dreamer` (coin flip)
7. any archetype for pupils, uniformly
Gender 50/50, names from the lists in 08; no two share a first name. One in three pupils is a `relative`-adjacent: shares the player's surname's neighbour (an old friend of the family), flavour only.
One class teacher (`teacher`, archetype `straight`, `hen` or `hardhead`) and the principal (07-city). They are part of the world (age, retire, die).
Pupils are the `npc` pool for the yearly stories (a story that needs "a kid from the year above" takes one; the bully first), so yard fights are with someone you will meet again. Guarantee: before age 15 the class `bully` is cast in at least 4 stories and one friendly pupil (the highest `op`) in at least 3 (`cast` resolver prefers them).

## 3. School place actions (from the agreed plan)
Shown in Activities as a fourth tab "School" while enrolled (age 5-14 and high school; 02 owns the tab, see its menu rules). Under age 10 the tab shows only Study, PE and Skip class (K-1: a child's menu is not a spreadsheet); Locker theft opens at 10. Each is once a year unless noted; none gives heat (children; at 15+ the school's own crimes follow 03-law). Gains use 00-core's `gain(stat, base)` (`floor(base*(1-v/100)+random)`, training stops at `TRAIN_CAP` 70), so the top is reached only through real deeds (owner). School moves are `small` moves (no Big slot).

| Action | Result | Dossier risk |
|---|---|---|
| Study | `smarts +gain('smarts', 3)` (+1 extra if a good teacher: archetype `hen`/`straight`); log line from pool | none |
| PE | `str +gain('str', 3)`; `health +rnd(0,1)`; 20% a small injury (hp -rnd(1,3)) when the class `bully` is in a mood: text pool | none |
| Skip class | `respect +2`, `smarts -1`; teacher op -3 | caught (35% - smarts/4 %, min 10): weight 1 entry |
| Theft from the locker room | `money +rnd(5,40)` (child; 20-120 at 15+), `soul -3`; a random pupil's op -10 | caught (30%): `respect -4`, weight 2 entry (weight 1 if the take was under $15) |
Cheating is "not for now" (owner): it does not exist in the MVP, in high school either.

Texts (pools in `SCHOOL_TEXT`, picked at random; no pronouns for NPC lines):
- Study: "You read the same page five times. On the sixth it finally agreed to make sense." / "Mrs. {t} gave you the book with the pictures. You learned the pictures." / "Long division. It divides, and nobody comes out whole."
- PE: "Dodgeball. {bully} aimed at you for forty minutes, and you got faster out of spite." / "Twelve laps. You stopped being able to feel the school." 
- Skip: "You spent the math lesson behind the boiler room. The boiler had better conversation." / "{teacher} marked you present. The bench by the river marked you absent."
- Theft: "Three coins and half a sandwich. Crime pays, by the pound." / "Locker 14 held a gold watch and a wrapped sandwich. You took only the sandwich, and the watch came for you later." (flavour, no effect)
- Caught: "{teacher} found the coins in your sock. {teacher} was not angry. {teacher} was disappointed, which lasts longer."

## 4. Person actions toward a pupil (agreed first version)
Each is once a year per pupil. They use `persuade` (08, from 00-core 4.1) where a check is needed. Every action sets `met` and may start a story.
| Action | Check | Success | Failure / side effects |
|---|---|---|---|
| Befriend | `persuade` easy 30 (normal 50 for `loner`/`hothead`) | op +8 (+12 if `likes` fits soul); a friend (op >= 40) unlocks "ask for help" and may help in a fight story | op -2, text |
| Take a lunch | none; their `str` vs yours | `money +rnd(2,8)`, `respect +1`, `soul -3`, victim op -15 (pet -25); victim fights if their `hothead`/`bully` (40%) or their op was low | caught by teacher 15%: weight 1 entry; fight goes through `brawl` (victim built from the pupil's own str/hp) |
| Challenge to a fight | none | `brawl`: win `respect +4` (+2 if the opponent had more str), op -10 for that pupil, class respect up; lose `respect -3`, hp loss as usual | either way the teacher may see: 30% -> weight 2 entry for the starter; pupils' op toward the loser of a public fight +/- 3 |
| Ask for help studying | needs op >= 0; the pupil's `smarts` > yours | `smarts +clamp(round((pupil.smarts - smarts)/15), 0, 4)` | denied: op -2, pet may tell the teacher (no entry) |
Not for now (owner): help, threaten, ask a favor. Bully archetype pupils may also initiate: `bully_demand` event (11): hand over lunch or fight (the player is the victim version of Take a lunch).

## 5. The school dossier (reusable file)
Uses the shared dossier of 00-core 9.6: `P.dossiers.school` is a list of `{ year, age, what, weight }` with weight 1 light, 2 heavy, 3 grave (grave is not used by the school). Entries are made by outcomes through `ex.rec = [{ inst: 'school', what, weight }]`; the engine's `fileAdd(inst, entry)` pushes it and calls `punish(inst)`, which returns the verdict (text, fx, ex) that the same outcome shows after the entry line. Count rule (00): an entry counts in full for 5 years and half for the next 5 (`fileCount(inst)` returns `{ L, H }`, the weighted number of weight-1 and weight-2 entries, rounded up).
School `punish('school')` runs on every new entry; the school is not asked again for the same entry:
| Verdict | When | Effect |
|---|---|---|
| warning | a new light entry while `L < 3` and `H = 0` | only the entry; "A note went into your file. A short one." |
| reprimand | the first heavy entry (`H = 1`), or `L >= 3` | `respect +3` (class op for `bully/hothead/clown` +5), `P.school.reprimands++`; parents' op -10; -8 to the entrance score (7) |
| expulsion | `H >= 3`, or a heavy entry when the player was already reprimanded for heavy | school ends (`P.school.expelled = year`), high school closed for good, `respect +5`, `soul -3`, parents' op -25; the yearly challenge goes on |
Nothing is shown before; entry weight and verdict appear afterward as a stamped line (13-ui). The verdict texts:
- warning: "The principal wrote it down and underlined it once."
- reprimand: "A letter went home. Your mother read it twice, then read it to the neighbors."
- expulsion: "Principal {name} used the word 'unsuitable'. The door used the rest."
School-internal offences never add heat and never reach the police record (03): the school handles its own. A teen crime committed outside the school (from 14) goes to 03's dossier only.

## 6. After school: what the pupils become
At 18 (and for any pupil still `pupil`) `assignRoles(class)` runs, and again at 25 for one more step. The mapping (archetype -> role at 18 -> possible step at 25):
| Archetype | 18 | 25 |
|---|---|---|
| bully | `associate` of the family strongest in the home district (if player not in it) or `cop` (30%) | `soldier`; 20% `capo` if `pow >= 40` |
| pet | `clerk` (or `lawyer` if smarts >= 70) | `lawyer` or `da` (20%) |
| clown | `bartender` or `drifter` | `clubowner` (30%) |
| loner | `drifter`, or `informant` (20%) | `informant` or gone (`died` 'vanished', 15%) |
| hothead | `soldier` (family) or `guard` | `capo` (25%) or dead (killed, 20%) |
| schemer | `fixer` role under a boss as `associate` | `capo` or `rival` boss (15%) |
| loyal | `crew`-eligible: stays a friend (`drifter`, in the home district) | `soldier`; the player's `crew` if recruited |
| dreamer | `clerk` or moves away (leaves the map, flavour) | gone |
| other | `shopkeeper` of a vacant shop, or `cop` | the same |
Family choice for a pupil who joins a family: the family that protects most places in their district. Placement uses 08's `place` and 07's owner roles when a place is open. A pupil who the player befriended (op >= 40) tends to land with the player: when the player joins a family, 30% of friendly pupils are already `associate`s there; when the player founds a crew, friends are the first recruits.
Their opinion stays what it was. A grudge from age 8 becomes "Ray Brennan, the Brennan kid you hit with a lunchbox, now a capo in the {fam} family".

## 7. High school (Crown Hill High)
**Entry** (`hs-entry` event, age 15, once): requirements are not shown beforehand (owner: failure not hinted), the player picks how to try:
| Choice | Check | Result |
|---|---|---|
| Sit the exam | `score = smarts + study_count*2 - 8*reprimands - 20*H`; the check is `check(score, 55)` with the usual clamp (so smarts 55 passes about half the time) | admitted: log "Crown Hill High took you. Barely, and with a look." else rejected |
| Pay the registrar ($1,500) | needs the money; 25% the registrar keeps it and rejects | admitted, `soul -2` |
| Forge a record | `check(smarts, 60)` | success: admitted, but a weight-2 entry waits (hidden): found out in 1-3 years (event `forgery-found`: expelled, respect -5); failure: rejected + weight-2 entry |
| Walk away | | the street path, 02-moves "work" |
Expelled players cannot apply; the event does not fire for them.
`study_count` = number of times the player chose Study in elementary (`P.school.study`).
**Years 15-18**: new class `hs_class` of 8 older/younger students (8 pupils, same archetype templates but with `climber`, `sleaze`, `gambler`, `fixer`, `snitch`; origin "Crown Hill High"). The old class members who also got in appear here, by their new roles at 18 (they stay pupils during high school).
**Place actions at high school** (once a year each; Activities > School): Study (`gain('smarts', 3)`, +1 with a `hen` teacher), PE as Boxing club or Debating society (choice, `str` or `smarts`), Skip class. Extra criminal activities NEW (heat only when they happen outside the school grounds, 14+ per 00-core 6; 02/03 own the exact rules):
- Sell forged hall passes (`check(smarts, 50)`, `money +rnd(30,150)`, caught: weight-2 entry and `respect -4`);
- Run a card game behind the gym (`money +/- rnd(20,200)` by luck+smarts; the gambler archetype is a regular);
- Lift wallets from the Harbor Heights exchange kids (the `pickpocket` move of 02, with its heat);
- Meet the recruiter: at 17 an `associate` (pupil's older brother) offers a "talk" about a family: sets the first family rumor with a named person (04, 10-world offers; the first rumor comes by age 12 per 00-core 2).
**Graduation** (`hs-grad` at 18, a mid-year event like `hs-entry`; the year opening stays the challenge or offer, 00-core 3.2): if the player attended at least 3 years and the file is not expelled: `P.edu = 'hs'` (diploma). Effects the other files can read: op +10 with `lawyer`, `banker`, `clerk`, `judge` and `teacher` roles; legit-front businesses (05-power laundering) cost 15% less; `smarts +gain('smarts', 4)`. No diploma: nothing lost except those.
Skip-year stories (11-events section on teens) fire at high school: the prom, a teacher's secret, the bully's return.

## 8. Report card (flavour, daily life)
Each year at school ends with one log line from a grade table: `grade = A/B/C/D/F` from `smarts` (A >= 75, B >= 55, C >= 35, D >= 20, else F) shifted +/-1 by Study count that year. Lines: A "Straight A's. The teacher suspects you are cheating, and is right once." / F "Your report card was mostly a draft of an apology." This line is a no-effect beat that guarantees no dead year in childhood (K-1). It also pays pocket money: `money +rnd(3,8)` at ages 5-14 (so kid stories like `lunch-tax` have a price to pay).

## 9. Implementation notes
- State: `P.school = { name, expelled: null, study: 0, reprimands: 0, hs: 'none'|'in'|'out', yearsHS: 0 }`; `P.edu`; `P.dossiers.school` (00).
- Functions: `rollClass()`, `schoolMoves()` (list for Activities), `doSchool(action)`, `doPupil(action, personId)`, `schoolFile(what, weight)` (builds the `ex.rec` entry), `assignRoles(pupils, age)`.
- Pupil fights reuse `brawl(fighterFrom(person), person.first, win, lose, flee)` exactly as `yardFight` does today. `yardFight`'s `FOES.kid` is replaced by the pupil's own stats.
- Tests: smoke test runs one life that studies every year and one that steals every year; expect an expulsion before 15 in the second.

Depends on: 00-core (dossier 9.6, check, gain, stages), 08-people (pupils, archetypes, persuade), 07-city (schools), 02-moves (the Activities menu shows School), 03-law (record separate), 11-events (stories), 06-balance (gains).
Open questions: whether the diploma effects fit 05-power (flag for W-A).

## 10. P-tags
| Item | Tag |
|---|---|
| Class of 7, teacher, `rollClass()` | P0 |
| School tab: Study, PE, Skip class; Locker theft (10+) | P0 |
| School dossier, warning/reprimand/expulsion via `ex.rec` | P0 |
| Pupil actions: Befriend, Take a lunch, Challenge, Ask for help | P0 (Take a lunch, Challenge, Befriend); Ask for help P1 |
| Report card line and pocket money | P0 |
| Role pass at 18 and at 25 (`assignRoles`, the same function called twice; the echoes `reunion-25`, `bully-return`, `kid-from-yard` need both) | P0 |
| High school: `hs-entry` (exam + bribe; forgery P2), `hs-grad`, hs class, hs actions | P1 (cut whole block if the wave is late: the street path is complete without it; 03's R >= 10 closure then has no effect) |
| High school criminal side activities | P2 |
03 note: a criminal record score R >= 10 closes high school (`hs-entry` does not fire; 03 owns the rule).
