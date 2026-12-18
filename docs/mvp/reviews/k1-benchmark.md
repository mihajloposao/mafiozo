# K-1 benchmark: what a stranger expects, enjoys and drops

Critic 1 (fun, player experience, pacing, clarity). Early note for W-A and W-B, written before their second file.
Sources: general knowledge of BitLife-style life sims and crime/management games, CLAUDE.md's vision, and a headless
playthrough of ages 5-12 of the current build (390x844, random choices).

## 1. What the genre's players want

Life-sim players (BitLife, Choices-style text games, Football Manager "one more season" players) come for four things:

1. **The anecdote.** The game is a story generator. Players screenshot and retell a life ("I was a plumber who became a
   senator and died in a prison fight"). Surprise and contrast matter more than balance.
2. **Agency with a button.** One clear "advance" action plus a few optional levers. Every tap changes something visible.
3. **Short sessions with a hook.** A life of 80 years is about 15-40 minutes in the leaders. A session is 3-10 minutes,
   often on a bus. Progress survives an interrupted session.
4. **Another life.** Death is not failure but a reroll with a new twist. The urge to "try it as the other kind of person" drives retention.

Crime-game players (Mafia-style browser games, GTA-like, Papers-Please-style dilemmas, crime tycoon idlers) add:
- **Rise fantasy**: visible rungs (associate, soldier, capo, Don) and the smell of being someone in the city.
- **Risk with teeth**: a heist that can actually go wrong, a boss who can actually turn on you.
- **Moral grey**: "do I rat out my friend", not "pick the good or evil button".

## 2. What bores or frustrates them

| Problem | Why players leave |
|---|---|
| Nothing to decide on most years | The "Age +1" button becomes a chore. Dead years are worse than hard years. |
| Repeated content | The same fight/event text three times in ten years reads as a loop, not a life. |
| Hidden numbers that punish with no explanation | Players accept random loss, not unreadable loss. They want "I see why I died". |
| Grind gates ("train 30 times to unlock") | Kills the first evening. |
| Dead ends without feedback | Bad stats and no moves = "is the game broken?" |
| Minigames that are long, fiddly or unfair on a phone | Thumb occlusion, tiny targets, no retry or skip culture. A minigame that is a chore each year is hated by year 3. |
| Walls of text | Phone readers skim. Anything over ~45 words per beat is skipped. |
| Unfair instant death with no warning at all | Acceptable only if the game has *signaled* danger in general (heat, rumors) and the death text is a payoff. |

## 3. What would make Mafiozo stand out

1. **Power, not just life.** BitLife has careers; nobody has a tight, short *crime-rise with three paths* (inside, solo,
   own) in the same life-sim frame. Rank titles, a boss who can betray you, and a top that can be lost are the hook.
2. **Playable minigames inside a life sim.** The five existing minigames (fight with timing/stamina, sneak grid, safe
   memory keypad, slingshot, memory pairs) give "I did that" memories that a pure text sim lacks. Keep them short and rare enough to stay special.
3. **A city that remembers.** Living people with one opinion number: the bully from age 7 who turns up as a capo at 30
   is the single strongest anecdote engine. Prioritize *recurring named people* over new event types.
4. **Tone.** Gritty and darkly funny, dry, short lines ("Uncle Enzo collects the cans in silence"). That voice is already
   the best thing in the build. Protect it.
5. **Dossier look.** The Noir Dossier skin and the death certificate are a shareable end-of-life artifact. Make the
   certificate the screenshot players post (name, cause, title, records, one cruel remark).
6. **Fair surprise.** Risk is not shown beforehand (owner rule), so the death/fall must be *legible afterward*: the
   certificate and last log lines must state what went wrong.

## 4. The current build, played

Ages 5-12, random choices, three events and two minigame types per ~8 years.

**Works**
- Voice and brevity: "One joke, and the whole yard was laughing at Stefan instead of you." Short, specific, funny.
- Each beat is one card: story, 2-4 choices, outcome, chip list of stat changes. Fast to read.
- Stat chips on outcomes (Respect +4, Soul -3) give instant feedback. The "Born" block is a nice opener.
- The fight shows an incident report per round with both moves; readable and tense.
- Random names make each yard fight read slightly different.

**Thin**
- **Variety**: ages 5-12 gave the yard fight three times and the slingshot three times, nothing else. Biggest replay risk.
- **Dead years**: "Age +1" with no beat, often two in a row.
- **Slingshot**: a blind first drag scored 0 of 5 twice; four wasted stones at age 6 feel punishing.
- **Stats**: smarts 89 at age 5, cash $0 at 12; nothing to want, no rival, no family rumor pulling toward the crime fantasy.
- **No year summary**: the log is one long scroll.

## 5. Do / Don't list for the MVP

**Session length and pacing**
- DO target 5-8 minutes for a childhood-to-prime stretch, and 25-40 minutes for a full life. DON'T exceed 60 minutes in a life.
- DO make a year take 5-20 seconds when nothing special happens, 1-2 minutes with a minigame.
- DO compress: ages 5-14 about 5 minutes, 15-30 the densest decisions, 60+ fast and stakes-heavy.
- DON'T allow two empty "Age +1" in a row: guarantee a small beat (a rumor, a memory, a person) each year.

**Choices per year**
- DO give 2-4 meaningful options per year in adulthood (an event plus 1-3 optional moves), at most one big minigame per year.
- DON'T give 15 menu moves at once. Show 4-6 available moves; hide locked ones or show them as street rumors.
- DO let the player skip optional minigames (auto-resolve with a worse roll) after the first time; mandatory ones stay short (under 45 seconds).

**Anecdote variety**
- DO build the anecdote engine from *recurring people + consequences*, not from more one-off events. 40 events with memory beat 150 without.
- DO reserve a pool of rare, memorable events (4-6 per life) with large swings; make them reference the player's past (deeds, people, family).
- DON'T repeat the same story id inside 8 years or the same minigame twice in a row (already in code, extend it).

**Endings and replay**
- DO make death a payoff: certificate with cause, years, records (money, respect/fear, top rank), a final title and a one-line verdict. DON'T let death be silent.
- DON'T call anything "winning" (owner rule): titles are epitaphs, not trophies.

**Phone UX**
- DO keep every tap target at least 44px, one thumb, portrait, no horizontal scroll. Primary action bottom center.
- DO autosave on every year and on every screen; resume exactly where left.
- DON'T require precision under 1 second on a small target without a visible grace zone; DO keep the needle/slingshot sensitivity forgiving on first run.

**Difficulty and fairness**
- DO make risk invisible *before* but explainable *after*: every bad outcome says in one line what went wrong.
- DO give heat a legible ladder in the UI (quiet, watched, hunted) even if the number is shown (owner: exact numbers for now).
- DO give a comeback route after a fall (prison, exile, a debt-ridden restart as a fixer) so a failed rise is a chapter, not the end.
- DON'T have one bad roll in childhood doom a life (owner: realistic harshness applies from the start of crime, not to a 6-year-old).
- DO ensure every path (inside a family, solo, own) has a top position reachable in a good life and a fall that can be survived or fatal.

**Text tone**
- DO keep lines under 30 words, concrete nouns, dry humor, understatement. DON'T explain jokes.
- DO write NPC lines without pronouns (CLAUDE.md), vary names, and let past events be referenced by name.
- DON'T use real brands or people; DON'T use graphic cruelty for shock. Gritty is a tone, not gore.
- DO give the player's own "voice" in outcomes (second person, past tense: "You walked away.").

## 6. Priorities for W-A / W-B

1. **Variety first**: at least 25-30 childhood/teen events (not 4), with recurring people. (W-B 11, 08, 09)
2. **No dead years**: a flavor beat or small move every year. (W-A 00, 02)
3. **Make the rise visible**: rank, boss, a district on the map, a named rival; the first family rumor by age 12. (W-A 04, W-B 07)
4. **Clear failure texts and a great death certificate.** (W-B 13, W-A 00)
5. **Skippable repeats for minigames** after the first time per type. (W-B 12)
6. **Pacing numbers** in 06-balance for the first 5/30/60 minutes of play, not just per-year formulas. (W-A 06)
