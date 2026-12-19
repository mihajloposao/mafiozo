# Mafiozo – MVP design docs

Started 2026-12-18 on branch `claude/trusting-ptolemy-34vqkp`, at the owner's request.
This file is the team charter and the index of the documentation.

## Mandate (owner, 2026-12-18, translated from Serbian)
"Open a separate branch. Two agents together compose the whole documentation, to the end, for the MVP, so that it
becomes a real game, interesting for potential players. Everything that does not exist yet is free to be decided and
created according to what we have built. Then two agents build all of it, and two agents review and criticize both."

On this branch:
1. **Binding**: every owner decision recorded in CLAUDE.md (Vision, Roadmap, Conventions): anything stated as agreed or
   decided, "no X (owner)", "not for now", "do not rename", "until the owner approves". Examples: six stats and no new
   ones; the name Smarts; no tutorial; no retire/exit storyline; a life starts at 5; children (5-12) get no heat; no
   winning; the risk of a move is not shown beforehand; the law works in heat steps; families show no requirements,
   only rumors; the same family cannot be sought twice a year; the minigame rules as written; the Noir Dossier look
   (gold only for family membership and rank, manila only for rare moments).
2. **Free to decide**: everything CLAUDE.md marks as open, undecided, later, "to be designed", maybe or proposed, and
   everything it does not mention. Decide it for the MVP. Follow the owner's leanings where they exist; where you go
   against one, say why in one line.
3. CLAUDE.md's "only explicitly agreed concepts exist", "never build unasked" and "no subagents" are lifted on this
   branch by this mandate. "Reply in short Serbian" is for replies to the owner; agents report to the orchestrator in
   short English.
4. Hard limits: plain HTML/CSS/JS, no build step, no backend, no new external libraries, save in localStorage, phone
   portrait first, English UI, Velmora City, tone between gritty and darkly funny. No real people or brands, and no
   recreation of an existing game.

## Goal: a real game
The MVP is the first version a stranger plays for an evening and comes back to. It needs:
- a complete life from 5 to death, where all three directions (inside a family, solo, own organization) are playable
  up to their top position, and where the top can be lost;
- short-term goals at every stage, and choices with real risk and reward;
- varied, surprising anecdotes, so no two lives read the same;
- a strong ending (records and a final title) that makes the player want another life;
- named target players, and pacing targets (length of a session, of a full life) designed for them.

## Team (all agents report to the orchestrator, the main session)
| Role | Agent | Owns |
|---|---|---|
| Writer A: the player's life (systems) | W-A | 00, 02-06, 14 |
| Writer B: the world (content, presentation) | W-B | 01, 07-13, SAZETAK |
| Builders | B-A, B-B | code, as 14-build-plan assigns |
| Critic 1: fun, player experience, pacing, clarity | K-1 | reviews/k1-* |
| Critic 2: consistency, owner rules, numbers, feasibility, code quality | K-2 | reviews/k2-* |

## Files
| File | Owner | Content |
|---|---|---|
| 00-core.md | W-A | pillars, target players, core loop and year rhythm, the six stats (ranges, effects, change rules, age arc, birth), life stages, natural death, end-of-life scoring and titles, shared data conventions |
| 01-current-state.md | W-B | what the code has today (screens, flow, state P, events, minigame APIs, families and tests, stories, data, save, tools) and what the MVP keeps, changes, removes |
| 02-moves.md | W-A | the Activities and Crime menus: every move of the five groups with unlock, yearly count, price and risk, outcome formula, fx, what the player sees before |
| 03-law.md | W-A | heat steps, cooling, pressure, arrest, charges, the criminal record, fines, lawyers, trial, prison life and release |
| 04-families.md | W-A | the four families, seeking out (existing tests), joining by chance, life inside: trust, ranks, yearly jobs, promotions, perks, the boss's cut, leaving and betrayal |
| 05-power.md | W-A | the solo top, own organization (crew, gang, family; recruiting; territory = places paying you), conflicts and wars, the road to Don, MVP versions of "from the shadows" and "the double game", falls (betrayal, coup, con) |
| 06-balance.md | W-A | money scale and prices, income curves, stat gain and loss tables, heat values, pacing per stage, three sample lives year by year |
| 07-city.md | W-B | Velmora: districts, places (type, moves, owner, protector, value), the map overview screen |
| 08-people.md | W-B | living people: data shape, roles, archetypes, opinion, stats, ageing and death, how they enter the game, person actions |
| 09-school.md | W-B | elementary school, the class, place and person actions, the school dossier and punishments, high school |
| 10-world.md | W-B | the living world for the MVP: what changes each year on its own, and world offers triggered by the player's deeds |
| 11-events.md | W-B | yearly challenge scenarios by age, moral stories, world offers, flavour events: ids, triggers, choices, outcomes, sample texts |
| 12-minigames.md | W-B | the five existing minigames, where each is reused and with what parameters, any new MVP minigame |
| 13-ui.md | W-B | screens and navigation, the log, Profile, the map, end of life and the death certificate, text style guide |
| 14-build-plan.md | W-A | waves of work for two builders, file ownership, save key, test plan |
| SAZETAK.md | W-B | short summary in Serbian for the owner: what the game is, what is new, what was decided |
| reviews/ | K-1, K-2 | critiques |

## Rules for writers
- English. Precise and implementable: concrete numbers, formulas, tables, ids, sample texts. A builder must never guess.
- Reuse the code's conventions (fx keys, ok/bad/meh, event shape, brawl, minigame APIs); extend rather than replace.
- Simple first versions, built to extend. Cut rather than half-design: a small finished system beats a big vague one.
- Each file opens with a three-line summary and ends with "Depends on" (what it assumes about other files) and
  "Open questions" (empty when final).
- Edit only your own files. A change needed in someone else's file goes into your report.
- Size: about 25-35k words for the whole set. Tables over prose.

## Rules for critics
- Concrete: quote the line, say why it is a problem, propose the fix. Rank each point BLOCKER, MAJOR or MINOR.
- K-1 judges whether a stranger would enjoy the game and come back. K-2 judges whether it is consistent, keeps the
  owner's rules, has sane numbers, and can be built (and later: whether the code is correct).

## Process
1. Critics write early notes (reviews/k1-benchmark.md, reviews/k2-tech-audit.md) while the writers draft.
2. Writers draft all files. 3. Critics review. 4. Writers revise, W-A writes the build plan, W-B the Serbian summary.
5. Critics sign off. 6. Builders build in waves; after each wave the critics review the merged result.
