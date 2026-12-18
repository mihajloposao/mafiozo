# 11 - Events: challenges, stories, offers, beats

Summary: the content catalog. About 30 yearly-challenge stories for ages 5-17 (each one minigame plus a short story), 14 moral choice stories, 19 world offers (triggers in 10), 22 adult stories by stage, 8 "echoes" that bring back people and deeds, health scares, year beats and obituaries.
Every story reuses a person from 08 where it names one (`npc(role)`), so names return. Texts are in the game's voice: second person, past tense, short (under 30 words a beat), no pronouns in NPC lines. Numbers are starting values for 06-balance.

## 1. Rules for this catalog
- Event shape: 00-core 9.7 (`{ id, title, when, ctx, text, hint, choices|auto, weight, cooldown, stage, once }`). Ids are kebab-case; the old ids (`yard uncle bet windows ring sneak safe collect debtor sweep handover nabbed`) stay.
- Challenge = story + minigame, mandatory, no skip. The trained stat is never shown beforehand. `great / ok / bad` grade comes from the minigame (12): fight win clean / win hurt / lose or flee; sling 4-5 / 2-3 / 0-1 hits; sneak win / loud / fled-or-caught; safe open first try / later tries / locked; memory all-or-most / half / few; run first / close / behind.
- Selection (extends `queueChallenge`): `CHALLENGES = [{ id, game, min, max, weight, cast }]`; pick a game among those fitting the age, never the same game twice in a row; pick a story of that game by weight; no story id again within 8 years; a story with `cast` needs `npc(role)` to resolve (else it is skipped). From 18 the year opening is an offer (10-world 4) or an adult story (section 5).
- Children (5-12) never get heat. Teens 13-17: only stories marked `heat` give 1-3, and only from 14.
- fx scale per grade for kids: great primary +3..+5 and secondary +1..+2; ok +1..+2; bad -1..-3 or respect -3..-5. Teen scale is x1.5.
- Every challenge outcome may add `ex.op` for the cast person (+/-5 to 15).

## 2. Yearly challenge stories (30)
Format: id (ages, minigame) - setup - choices - outcomes. `{n}` a pupil (role per cast), `{t}` teacher, `{u}` uncle, `{g}` grandparent, `{o}` owner.

### 2.1 Fight stories
| id | Ages | Cast | Setup and choices | Outcomes |
|---|---|---|---|---|
| `yard` (existing) | 5-12 | pupil (bully first) | as built; the foe is now the pupil's own stats | as built; `ex.op` bully -10 on win, +5 on loss |
| `lunch-tax` | 6-12 | bully | "{n} holds out a hand at the gate. 'Tax.' Pay / Fight / Outsmart ('The teacher counts the lunches.')" | pay: `money -$3` (or lunch), `respect -2`, op bully +5; fight: `brawl` kid; outsmart: smarts check, success `respect +3`, fail fight |
| `new-kid` | 7-12 | bully + new pupil | "A new kid is being tipped into the bin by {n} and a friend. Step in / Watch / Fetch {t}" | step in: fight (2 on 1 for HP half), win `soul +4, respect +4`, the new kid becomes a pupil with op +30; watch: `soul -3`; fetch: `respect -2, soul +1`, the teacher stops it |
| `rope-swing` | 8-13 | hothead | "{n} dares you to fight on the rope swing over the river. No grown-ups, only an audience." Fight / Decline ('Go swing alone.') | fight on a damaged-grip rule: HP loss x1.3; win `respect +6`; decline `respect -3`, `smarts +1` |
| `first-gloves` | 12-17 | Volkov boxer | "The Iron Bear lets teenagers spar on Thursday. The coach pushes a pair of gloves at you." Spar / Run errands (clean the ring) | spar `brawl` vs `SPARRING` Easy; any result `str +2`; win `respect +3` and a Volkov rumor (eye +5); errands `money +$20`, `str +1` |
| `corner-boys` | 14-17 | hothead + family associate | "Four boys on the corner of {street} want a toll to pass. A man in a leather coat watches from a doorway. Pay / Fight the leader / Walk through" | fight: win `respect +6`, the man's op +15 and a family `eye +8`; lose `health -rnd(5,12)`; pay `money -$20, respect -4`; walk through: smarts check (50) |
| `hall-fight` | 13-17 | rival pupil | "{n} told the whole hall what you did. Name it a lie or settle it behind the gym." Deny / Fight / Prank back | fight uses `yardFight`-style add; a school weight-2 entry if seen (30%); deny: smarts check |
| `rooftop-brawl` | 15-17 | thug | "Someone is selling jackets on the roof of the Narrows market. The jackets were yours." Fight the seller / Buy back ($40) / Report | `FOES.thug` scaled x0.7, heat +2 if win and police arrive (14+) |

Sample opening texts: `lunch-tax`: "{n} is waiting at the gate with an open hand and a closed expression. 'Lunch tax. Everyone pays.'" New-kid: "The new kid arrived with a violin case. The bin arrived a minute later, with the new kid in it."

### 2.2 Slingshot stories (scenes: `cans`, `house`, plus data-only `rooftop` and `fair`)
| id | Ages | Cast | Setup and choices | Outcomes |
|---|---|---|---|---|
| `uncle`, `bet`, `windows` | 5-12 | as built | as built | as built; `bet` leader and Mr. {o} are persons |
| `pigeons` | 9-13 | cousin | "{n} says the pigeons on the market roof are 'worth a coin each to a man in the Narrows'. Take the shot / Refuse ('That is fraud.')" | scene `rooftop` kind can; great `money +$12, str +1, smarts +1`; ok `money +$4`; bad `respect -2`; refuse `soul +2` |
| `fair-stall` | 13-17 | stall owner | "A shooting gallery at the Strip fair. Five shots, the big bear is $30. Pay $5 / Haggle (smarts) / Walk on" | scene `fair`; great the bear (resell `money +$30`, `respect +2`), ok a keychain; haggle: smarts check for 2 free shots |
| `bottle-yard` | 12-16 | Volkov hand | "A Saltmarsh dockhand lines bottles on a barrel. 'Hit three and the next round is on me.'" | great `respect +4`, Volkov dock hand op +15; bad `respect -2` |

### 2.3 Sneak stories (small rooms 7x6; kid rooms use the existing glyphs, guard `cop` is a grown-up with the cone)
| id | Ages | Setup | Outcomes |
|---|---|---|---|
| `ball-fence` | 7-12 | "The ball went over Mr. {o}'s fence, and Mr. {o} has a dog and a long memory." Sneak in (front/back) | win: `smarts +2`, ball back, Mr. {o} op +0; loud: `respect +1` ('you were seen, nobody was caught'); caught: walked home, parents op -5, `respect -2` |
| `candy-heist` | 7-11 | "{n} dares you to lift a bag of sweets from the corner shop at the stroke of noon." Take it / Pay with the lunch money / Dare back | win `respect +4, soul -3`; caught by owner `respect -4`, parents op -10; pay `respect -2`, `soul +1` |
| `night-roof` | 10-14 | "You want to see the city from the roof of the school. The caretaker has a flashlight and a cough." | win `smarts +2, soul +1` (a quiet beauty line); caught: weight-1 school entry |
| `back-of-the-club` | 14-17 | "Club Velvet takes no minors. The back door takes the delivery boy." heat 1-2 | win `respect +4, heat +1`; caught: `respect -3`, a bouncer's op -10 |
| `cargo-night` | 15-17 | "A shopkeeper pays $60 for oranges. The oranges are in a container at Old Quay." heat 2 | win `money +$60, heat +2`; loud `money +$30, heat +3`; caught: cops call parents (`nabbed` softened), `heat +3` |

### 2.4 Safe stories
| id | Ages | Setup | Outcomes |
|---|---|---|---|
| `grandma-tin` | 10-14 | "Grandma's tin box holds the burial money and a code. The code is the birthday of someone who is dead." Watch / Ask / Give up | 4 digits, 25 s; open: `smarts +3, soul -2` (if taken) or give back `soul +3`; locked `respect -2`, grandma's op -20 |
| `school-office` | 14-17 | "Report card day. The principal's safe holds the originals." Binoculars (window) / Closet / Pay the caretaker ($50) | open first try: the F becomes a C, `smarts +2, heat +1`, weight-2 school entry hidden (1 in 3 found, 'forgery-found'); locked: weight-2 entry |
| `pawn-lockbox` | 15-17 | "Gold Standard Pawn has a lockbox of watches. A watch is $400 if the fence does not look." | open `money +$250`, heat +3; caught: `nabbed` (juvenile hold) |

### 2.5 Memory stories (the pairs game, themed in 12)
| id | Ages | Setup | Outcomes (all pairs = great) |
|---|---|---|---|
| `chess-grandpa` | 5-12 | "{g} sets out the pieces. 'Chess is only remembering what the other one wants.'" Play / Cheat by tilting the table | great `smarts +4`, grandpa op +20; ok `smarts +2`; bad `smarts +1` ('grandpa lets you lose gently'); cheat `soul -3`, caught 40%: `respect -2` |
| `quiz` | 8-14 | "The school quiz: definitions on slips, five minutes, {t} watching. Study / Peek at {n}'s answers" | memory pairs word-definition; peek: one revealed pair free, `soul -3`, 20% caught: weight-1 entry |
| `card-night` | 13-17 | "Behind the gym the boys play cards. Whoever counts, wins. Sit in ($20) / Watch" | memory with card ranks; great `money +$60`, `smarts +2`; bad `money -$20, respect -2` |
| `back-ledger` | 14-17 | "A shopkeeper pays $30 to a kid with a good memory: reconcile his tab books in ten minutes." | great `money +$30, smarts +2`; bad `money +$5` |

### 2.6 Run stories (new minigame, 12)
| id | Ages | Setup | Outcomes |
|---|---|---|---|
| `cross-country` | 8-14 | "Cross-country day. Mrs. {t} has a stopwatch and no mercy." Run / Take the shortcut through the cemetery | first: `str +3, respect +2`; middle: `str +2`; last: `str +1, respect -2`; shortcut: `smarts` check, success a strong placing, fail `respect -3` and a school light entry |
| `tag-and-run` | 14-17 | "Spray paint, a bridge, and a patrol car that appeared from nowhere." heat 1-3 | first: `respect +4, heat +1`; caught: `heat +3`, juvenile entry (03) |
| `purse-snatcher` | 12-17 | "A boy grabbed Mrs. {o}'s bag. The boy is faster than your reasons." Chase / Let go | catch: `respect +5, soul +3, str +1`; lose: `respect -1`; let go: `soul -1` |
| `paper-round` | 11-14 | "The newspaper man pays by the minute. The dogs of the Narrows do not." | first: `money +$15, str +1`; bad: `health -2` |

## 3. Moral stories (soul movers, no minigame; ages 6-17, a few adult)
Mechanics: a 2-3 choice event; the soul change is fixed and visible after; the story id is picked when the year has no challenge slot left or as the second event (at most one per year). Hints: none.
| id | Ages | Setup | Choices (fx) |
|---|---|---|---|
| `lost-dog` | 6-12 | "A dog with a collar and a sad face follows you home. The collar has a phone number." | return it (`soul +4`, owner op +15, `money +$5` reward); keep it (`soul -1`, a dog follows you for the year: +`health` regen 1); sell it to a pawn ($15, `soul -5`) |
| `neighbour-bags` | 6-13 | "The old neighbor on the fourth floor carries groceries up four flights, alone." | carry (`soul +3`, `str +1`, neighbor op +20); ignore; take a coin from the bag (`soul -4`, `money +$3`) |
| `found-wallet` | 8-17 | "A wallet on the tram seat. $120 and a photo of someone's kid." | return it (`soul +5`); keep (`soul -4`, `money +$120`); take the cash, return the wallet (`soul -2`, `money +$120`) |
| `ball-window` | 6-12 | "Your ball met Mrs. {o}'s window. The window won." | own up (`soul +3`, `respect -1`); run (`soul -2`, a weight-1 entry if seen); blame {n} (`soul -4`, {n} op -25) |
| `late-home` | 6-12 | "Dinner started an hour ago. Your father asks where you were." | truth (`soul +2`, `respect 0`); lie (`soul -1`, smarts check, caught: `respect -2`) |
| `teacher-tears` | 9-16 | "{t} cried in the supply closet. The class decided not to have seen it." | comfort (`soul +3`, {t} op +20), tell everyone (`respect +3`, `soul -4`), say nothing |
| `copy-homework` | 8-15 | "{n} asks to copy your answers. {n} also holds the key to the gym." | give (`soul -1`, {n} op +15), refuse (`respect -1`, `soul +1`), sell ($5, `soul -3`, `money +$5`) |
| `friend-lifts` | 11-17 | "{n} lifts a lighter from the shop. 'Your turn.' The owner watches in a mirror." | stop {n} (`soul +3`, {n} op -10), join (`soul -3`, weight-1 risk), warn the owner (`respect -5`, owner op +25) |
| `charity-jar` | 7-16 | "The jar for the church roof sits unwatched on the shop counter." | add a coin (`soul +2`, `money -$1`), take it (`soul -5`, `money +$12`), leave it |
| `bullied-friend` | 9-15 | "{n}, the loner, is being laughed at. You are laughing too, a little." | stop (`soul +3`, `respect -2`), join (`soul -3`, `respect +2`), walk off |
| `mothers-purse` | 10-16 | "Your mother's purse has $40 inside and your mother has turned her back." | take (`soul -3`, `money +$40`), leave, put $20 of yours in (`soul +3`) |
| `funeral-flowers` | 12-17 | "A funeral at St. Aurelio. The flowers are too many for one grave." | take one bouquet to sell (`soul -4`, `money +$10`), carry them to another grave (`soul +3`), stay |
| `exam-whisper` | 13-17 | "{n} fails unless the answer is whispered. {t} is looking at the window on purpose." | whisper (`soul +1`, weight-1 entry 20%), ignore (`soul 0`) |
| `snitch-offer` | 14-17 | "A plainclothes man at the bus stop asks about a boy who got in a fight. Free sweets for the answer." | tell (`soul -3`, `respect -4`, flag `rat` begins: `ex.deed ratted` size 1), lie (`respect +2`), say nothing |

Sample outcome lines: lost-dog return: "The owner cried so hard the dog looked embarrassed. You got $5 and a handshake that lasted too long." Keep: "The dog lived in the stairwell. So did the landlord's opinion of you." Found-wallet keep: "You spent the money on things that did not feel like yours, which they were not."

## 4. World offers (triggers in 10 section 4; texts and choices here)
Each offer is one sheet with 2-3 choices; outcomes give fx and `ex`.
| Id | Opening text | Choices -> outcomes |
|---|---|---|
| `notice-ring` | "The Volkov lieutenant from the Iron Bear watched you in that fight. 'You hit like a man with a debt. Come Friday.'" | Come Friday -> the `ring` test event, champion fight option; Not interested -> `eye` -5; Ask what it pays -> `money` +$100 advance then ring |
| `notice-score` | "{boss} of the {fam} is sitting in your corner of the diner, which is not an accident. 'Word is you cleaned out {place}. Come work for people who say thank you.'" | Join as Associate (no test, `trust 0`, respect +5); Decline (eye -3, anger 0); Ask for money instead (`money +$500`, eye +8) |
| `protection-call` | "{o} of {place} puts coffee in front of you and an envelope under it. 'The {fam} say they protect me. They also say the price went up.'" | Take the job (racket: 05, `soul -2`); Refuse (`soul +2`); Tell the {fam} (`eye +6`, owner op -20) |
| `visit-from-protector` | "A capo from the {fam} looks at the broken lock of {place} and then at you. 'This was ours.'" | Pay $tier*X (anger -15); Return the take (all money back, anger -25); Fight (`brawl`, anger +20); Run (respect -4) |
| `old-friend` | "{n}, who sat behind you at {school}, is now {role}. 'You remember me? Of course not. I have a favor.'" | Help (op +25, the favor is a move: 02), Refuse (op -15), Ask for a favor back (check) |
| `old-grudge` | "{n}, the one you hit with a lunchbox in the third grade, is now {role}. 'I never forgot. I did get better at math.'" | Pay $X (op +10), Fight (brawl vs their stats), Smooth-talk (people check, `soul` fit) |
| `cop-whisper` | "A man in a bad suit sits down on the bus and says nothing for four stops. Then: 'A file can lose itself for $1,000.'" | Pay (`heat -15`, `money -$1,000`, fate of cop: bribe op), Refuse, Report (soul +, `ratted`) |
| `lawyer-card` | "Pryce & Dunn, Attorneys. The card smells of cologne and billable hours." | Take it (lawyer retainer: 03), Throw it away |
| `da-deal` | "The DA slides a folder across. 'You could be a witness. Witnesses live in nice apartments. Briefly.'" | Testify (`ratted`, charges drop, family anger 80), Refuse, Play both sides (double game flag: 05) |
| `shadows-friend` | "Councilman {n} invites you to a lunch with no menu. 'Velmora needs people who know how things are done.'" | Accept (`money +$5,000`, flag `shadows`, `heat -10`), Decline |
| `hitman-contract` | "A man in a hat slides a photo of {n}. 'A name for a name.'" | Take it (`soul -15`, `money +$20,000`, a sneak or fight job, 02), Refuse (`soul +3`), Warn the target (`soul +8`, hitman's op -40) |
| `priest-ask` | "Father {n} asks you for something no one in your world has asked in years: a favor with no price." | Help (`money -$300`, `soul +6`), Decline |
| `tax-man` | "An inspector named {n} reads out your income. 'It has no job. Funny, for money.'" | Bribe ($1,500, `heat -5`), Cooperate (a front business, 05), Threaten (`heat +10`) |
| `shop-for-sale` | "{o} of {place} is selling. 'I am tired. The {fam} are not.'" | Buy (cost tier*$X, 05), Pass |
| `recruit-hopeful` | "A kid with a split lip says {n}'s name and yours in one sentence. 'I want to work for you.'" | Take on (a `crew` person, wage), Send away, Test first (a fight or sneak) |
| `hit-warning` | "A dead fish arrives at your door, wrapped in the {fam}'s newspaper. Mrs. {o} next door says it was delivered by a polite man." | Pay $X; Leave the district for a year; Prepare (a `brawl` ambush later) |
| `war-call` | "The {fam} are at war with {vs}. The call comes at 3 a.m., a voice with an accent and nothing to ask." | Answer (family war job, 04), Hide (`respect -6`, trust -) |
| `funeral-invite` | "The funeral of {boss} is at St. Aurelio. Four families, three police cars, and one priest who knows more than he says." | Attend (respect/soul by conduct; informants note you), Stay home |
| `wake-up` | "The family of {n} knocks on your door. Nobody brings food." | Pay $X; Fight; Disappear for a year |

## 5. Adult stories by stage (opening events from 18; weighted pool, cooldown 8 years per id)
| Stage | id | Trigger | Setup and choices (short) |
|---|---|---|---|
| Rookie (18+) | `first-rent` | age 18 | "The landlord wants three months. Pay $300 / Talk him down (smarts) / Disappear" |
| | `wrong-wallet` | respect < 15 | "You lifted a wallet from a man with a very small gun. The man says: 'Return it, or work for me.'" |
| | `cousin-trouble` | has relative | "Your cousin {n} owes a man $400. 'Help' or 'learn what family means.'" |
| | `bar-bystander` | any | "A fight at {place}. Join / Break it up / Take the till" |
| | `pawn-tip` | smarts >= 40 | "The fence says a watch in the window is hot. You say so?" |
| | `the-recruiter` | no family, respect >= 10 | "A friendly man mentions an opening, a car, and a favor" -> notice-score variants |
| Rising (standing 2-3) | `boss-birthday` | in family | "The boss's wife's birthday. A present from the crew: yours must be bigger" - trust choices |
| | `new-capo-test` | in family, rank >= Soldier | "A new capo tests the crew with a small lie" - report / join / keep quiet |
| | `wedding` | in family | "A wedding in Crown Hill. A rival cousin is the groom" - dance, listen, steal the cake |
| | `landlord-visit` | owns a place | "The tax man and the priest sit in the same row" |
| | `crew-gossip` | has crew | "Someone is skimming. Everyone looks at you or at the new guy" |
| | `press-man` | respect >= 45 | "A reporter named {n} wants a quote. 'Say something quotable and untrue.'" |
| Power (4-5) | `betrayal-hint` | standing >= 4 | "A man you trusted says 'good night' too carefully" - investigate (smarts), confront, ignore |
| | `old-friend-in-court` | person with op >= 40 in prison | "{n} is on trial. Your name may come up" |
| | `rival-peace` | tension high | "A rival's boss proposes dinner. Both of you will pretend." |
| | `kid-with-a-gun` | respect >= 70 | "A teenager points a gun at you in your own hallway" - talk, disarm (brawl), shoot (soul -10) |
| | `the-gift` | standing 5 | "A priest sends you a gift: a prayer card with your name" |
| Old (60+) | `old-rival-visits` | alive rival | "Your oldest enemy sits on the same bench. Neither of you has teeth" |
| | `last-card-game` | age >= 65 | "The old men of Crown Hill play a last game. The stakes are who is buried first" |
| | `grandchild-question` | has relative | "A child asks if you were a good man. What do you say?" - soul check line |
| | `doctor-visit` | HP < 40% | (health scare, see 7) |
| | `rewrite-the-will` | money > 20,000 | "A lawyer asks whom to leave it to. 'The city', 'the church', 'the nephew', 'nobody'" (flavor; money goes to the record only) |

## 6. Echoes (rare, memorable, 4-6 per life; draw from 08 and the deeds list)
Rule: an echo fires only if a stored person or deed matches; each echo is `once` per person.
| Id | Trigger | Text sample |
|---|---|---|
| `reunion-25` | age 25 | "Class reunion at the Iron Bear, because nothing else would take the bill. {n} is a {role}, {m} is a {role}, {k} is dead. The cake is excellent." |
| `bully-return` | the class bully holds role of power | "{n} stops at your table. 'You remember third grade?' A pause. 'I do not. Free coffee?'" |
| `teacher-funeral` | {t} dies | "{t} is buried on a gray Tuesday. Seven pupils came. Two did not recognize the others." |
| `uncle-letter` | uncle has op >= 40 and age >= 30 | "A letter from Uncle {u}: five cans, a slingshot, and the sentence 'You never did say thank you.'" |
| `old-class-photo` | any pupil dead | "You find the class photo. Four of the seven are dead, or politicians." |
| `first-victim` | a person with `rob`/extort deed op <= -60 | "The shop you robbed at 16 is a bank branch now. The owner's picture hangs on a wall of fame. For something else." |
| `mother-calls` | parents alive, age 30+ | "Your mother calls on a Sunday, which only means two things. This is the other one." |
| `kid-from-yard` | a pupil now `capo`/`cop` | "The kid from the yard fight is the new captain at Southside. 'You were taller then.'" |

## 7. Health scares and endings (00-core 7)
- `scare-1` (dieAt-4): "A pain in the chest, or a very rude pastry." Choices: Checkup now ($80, +0.3 dieAt) / Push on / Put affairs in order (fate +0.5 once).
- `scare-2` (dieAt-2): "The doctor says words you will not look up." / `scare-3` (dieAt-1): "You write letters to people who will not answer."
- Natural causes (`NATURAL_CAUSES`, 10 lines): Certificate causes (no pronouns): "Heart gave out during a card game. Held a pair of aces.", "Passed in bed. Nobody was surprised, least of all the doctor.", "Choked on an olive at a wedding. The olive was the one thing nobody saw coming.", "Pneumonia, in a cheap apartment, with a good cigar.", "A stroke at the barber's, mid-sentence.", "Peacefully, in the garden, over the last of the tomatoes.", prison variant: "Died in Saltmarsh Penitentiary, in the library, of a book that was overdue."
- Obituary lines (08, for dead named people the player met): "{n}, {role}, dead at {age}. {cause}. Seven mourners and one informant." / "{n} was found in the harbor. The harbor offered no comment."

## 8. Year beats (00-core 3.6; at least one a year; 40 lines, pick by stage)
Kid: "The ice-cream man at the corner disappeared. The ice cream stayed." / "Mrs. {o} changed her door lock again." / "{n} grew a whole inch and told everyone." / "A pigeon died on the school roof. Mrs. {t} gave a eulogy." / "You found a coin under the fridge, the best thing that happens all week."
Teen: "{n} got a tattoo. It says 'MOM' and spells it right, which was a risk." / "A black car sat outside Nonna's Diner all night. Nobody ordered." / "Someone burned the Southside pool. The pool was already dry."
Adult: "{boss} was seen at Crown Hill bakery eating an éclair. It was not a social call." / "The price of a lawyer went up 10%, as did the price of needing one." / "The harbor froze at the edges; a Volkov crate floated off with the ice." / "A new bar opened on the Strip. It lasted a month, which is a record." / "Velmora hosted a gala for orphans. The orphans left with a car."
Old: "Another name on the list of people who know where the body is." / "Your knees chose a side in the weather." / "Someone named a bench after {n}. You sat on it out of spite."
World-driven (from news): "The {fam} took {place}." / "{place} burned. The insurance was ahead of schedule." / "A capo in the {fam} was promoted. The old one was promoted too, in a manner of speaking."

## 9. Authoring checklist for builders
Each event is data: `id`, `when`, `weight`, `cooldown`, `cast`, `text` with placeholders, `choices` with `run` returning `ok|bad|meh(text, fx, cause, ex)` or a minigame object. Sample texts above are the voice reference; every new line is checked by: second person past tense, no pronouns in NPC speech, under 30 words, a concrete noun, one dry turn.
`tools/sim.js` fails if any id here never fires in 200 lives or if a challenge story resolves without applying its fx.

Depends on: 00-core (event shape, ex, check), 07-city (places named), 08-people (npc, cast, op), 09-school (entries, pupils), 10-world (offer triggers), 12-minigames (games and grades), 02/03/04/05 (moves and jobs named in outcomes).
Open questions: none blocking. Count check: 30 challenges, 14 moral, 19 offers, 22 adult, 8 echoes.
