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
| `new-kid` | 7-12 | bully + new pupil | "A new kid is being tipped into the bin by {n} and a friend. Step in / Watch / Fetch {t}" | step in: `brawl` vs a stronger foe (`hp` x1.5, no new rule), win `soul +4, respect +4`, the new kid becomes a pupil with op +30; watch: `soul -3`; fetch: `respect -2, soul +1`, the teacher stops it |
| `rope-swing` | 8-13 | hothead | "{n} dares you to fight on the rope swing over the river. No grown-ups, only an audience." Fight / Decline ('Go swing alone.') | plain `brawl` (the pupil's own stats); win `respect +6`; decline `respect -3`, `smarts +1` |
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
| `snitch-offer` | 14-17 | "A plainclothes man at the bus stop asks about a boy who got in a fight. Free sweets for the answer." | tell (`soul -3`, `respect -4`; a rumour only, NO `rat` flag at this age: the teen's choice costs opinion, not a family hit), lie (`respect +2`), say nothing |

Sample outcome lines: lost-dog return: "The owner cried so hard the dog looked embarrassed. You got $5 and a handshake that lasted too long." Keep: "The dog lived in the stairwell. So did the landlord's opinion of you." Found-wallet keep: "You spent the money on things that did not feel like yours, which they were not."

## 4. World offers (triggers in 10 section 4; texts and choices here)
Each offer is one sheet with 2-3 choices; outcomes give fx and `ex`.
| Id | Opening text | Choices -> outcomes |
|---|---|---|
| `notice-ring` | "The Volkov lieutenant from the Iron Bear watched you in that fight. 'You hit like a man with a debt. Come Friday.'" | Come Friday -> the `ring` test event, champion fight option; Not interested -> `eye` -5; Ask what it pays -> `money` +$100 advance then ring |
| `notice-score` | "{boss} of the {fam} is sitting in your corner of the diner, which is not an accident. 'Word is you cleaned out {place}. Come work for people who say thank you.'" | Join as Associate (no test, `trust 20`, respect +5); Decline (eye -3, anger 0); Ask for money instead (`money +$500`, eye +8) |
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
- `scare-1` (dieAt-4): "A pain in the chest, or a very rude pastry." Choices: Checkup now (the `checkup` move at its `TUNE.price.checkup`, +0.3 dieAt) / Push on / Put affairs in order (fate +0.5 once).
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

## 10. Authored beats for W-A's systems (new in revision)
Texts only; rules, numbers and choices belong to the file named in the first column. NPC lines carry no pronouns.

### 10.1 Chapters and the Crossroads (K-1 B1, M3, M9)
| Id | When | Content |
|---|---|---|
| `chapter-12` | end of age 12, a recap sheet (no choices, one tap) | "Twelve. The yard knows your name, or knows to be careful with it." Then one line chosen by the player's highest of str / smarts / respect / lowest soul: strong "Your fists got a reputation before you did." clever "You can count to a hundred and lie to two." known "Half the block says hello; the other half crosses the street." cruel (soul <= -20) "Nobody in the class lends you anything. They also never ask for it back." kind (soul >= 20) "People tell you things, which is how rumors start." Ends on a rumor (the home turf family, 07). |
| `chapter-17` | end of age 17 | Same pattern, plus "Next year the city stops forgiving you for being young." |
| `crossroads-1`, `-2`, `-3` | three world offers with `when` age 17-19 (one per door, any order, at most one a year; each refusable with "Not for me", which only delays the next door by a year) | Door texts as street talk, no requirements shown (owner): (1) "The bakery on Crown Hill is hiring quiet men." (2) "A fence on the Strip pays cash and forgets faces." (3) "Nobody owns the Narrows yet. Two kids you know are asking who should." Accepting a door sets `P.nudge` (13) at one concrete first move: (1) `seek` (a family rumor is revealed by name), (2) `pickpocket` or the pawn fence (first success pays $150, K-1 m2), (3) `extort` a Narrows shop, or `recruit` if two pupils have `op >= 25`. Nothing is locked by choosing. If no door was taken by 24 and `P.dir === 'none'`, `crossroads-again` offers the same three lines once more as one sheet. |
| `teen-chapter-13`, `-15` | 13 and 15 | 13: "first rumor you act on": the nearest family's name is dropped in a story you can answer (take the hint or ignore); 15: the `hs-entry` decision (09) or "The street" line. |

### 10.2 The law (03)
| Id | Trigger | Opening text sample |
|---|---|---|
| `knock` | Watched, 3-year cooldown | "A man in a gray coat introduces himself as Detective {n}. Then he asks about your Tuesdays." Choices: charm / shut the door / bribe. |
| `stopped` | Hunted | "A patrol car boxes you in. The officer is polite, which is how it begins." |
| `raid` -> `arrest` | Hunted roll | "Hands against the wall. The wall has a long memory." |
| `trial` | step >= 3 | "The judge reads your file out loud. It takes the whole morning and part of lunch." |
| `manhunt` | Wanted | "Your face is on the evening news, beside the weather. The weather looks better." |
| `informant` | `rat` chance | "Someone told. The only question is who, and the only answer is a list." |
| `audit` | wealth check | "An inspector asks how a person with no job owns a car with its own name." |
| `release` | end of sentence | "Out. The sun is still there. So is the file." |
| Prison year events (pick one per year): `cellmate` "Your cellmate, {n}, has a theory about everything and a lawyer for none of it." (first prison year is a full named sheet), `yard-threat` "The yard has a rule. The rule is {n}.", `guard-offer` "A guard sells peace by the month.", `visitor` "A visitor brings a cake with a file in it. The cake is for the guard.", `family-message` "A note from {boss}: 'Hold on.' Four words that cost a family a lawyer.", `parole-board` "Three people with clipboards decide how sorry you are." |

### 10.3 Family life (04)
Wrappers for the yearly `fjob` (K-1 B2c): each test has 3+ story versions with a named person and a twist, using the same minigame variants. Samples (placeholders: {cap} a capo, {n} a person from 08, {place}):
| Game | Wrapper | Twist |
|---|---|---|
| ring | "{cap} needs a debt settled in the cold-storage ring. The debtor is {n}, who coached your first cousin." | win and {n} thanks you; lose and {n} sends flowers |
| ring | "A visiting fighter from Odessa insults the Iron Bear's coffee. It is a matter of honor." | the foe is better than listed (tier +1) |
| sneak | "A cop on the Southside takes envelopes from two families. Photograph the ledger." | a second target `$` is the other family's envelope (op shifts) |
| sneak | "The Morettis' old Don left something in a rival's club. 'Bring it back or bring the club.'" | the room has the jeweler's ring as the bonus |
| safe | "A notary on Rue Royale holds a will the family would prefer unread." | the safe also holds a love letter: read it? (soul +/-) |
| safe | "A gallery safe, a forged Vermeer and a curator who whistles." | clock 3 s shorter |
| collect | "Three names again. One is your old teacher, {t}." | `teacher` op decides the plea |
| collect | "The notebook has a fourth name, crossed out. Nobody will say why." | pocketing it is a trust test |
Other beats: `waiting` ("The old man is not dying fast enough."), `sitdown` ("The Don asks a question with an answer already in mind."), `council` ("Six chairs, one vote that matters."), `command` ("The family looks at you. For once nobody looks at the Don."), `promotion-ceremony` (per rank: Soldier "A pin of nothing, worn on nothing."; Capo "A thumb, a drop of wine, a name you will pay for."), `welcome-home` ("A bottle of something older than you and a job smaller than your sentence.").

### 10.4 Power and falls (05)
`warfront` ("The {fam} moved a truck into the Narrows. Three ways to answer.") with fronts Strike / Defend / Parley. `succession` ("The old men shake your hand. One does not look up.") and `coup` flavor in 05. Each fall has a warning beat (a rumor one year before), a reaction choice, and a closing line:
| Fall | Warning beat | Closing line if it lands |
|---|---|---|
| Betrayal | "Someone was seen with a man in a raincoat. Nobody will say who." | "The informant's lawyer wore the same raincoat. Nobody was surprised." |
| Coup | "The Underboss stopped coming to Sunday dinner." | "They gave you a quiet room and a long walk. You took the walk." |
| Con | "A man named Quill has a sure thing, and an offer that expires tonight." | "Quill's office was a rented chair. The chair has been returned." |
| Law | "The commissioner has a photograph of you on his wall, next to the fish." | "The indictment was twelve pages. The dessert was a different story." |
| War lost | "Your places are burning. Strategically, say the old men." | "The map no longer has your color. The map did not ask." |
A reaction that works leaves a line too ("Quill got the wrong idea and a dead plant.").
The fall check in 05 writes the warning at once and the fall resolves next year (K-1 M4): this file supplies the texts only.

### 10.5 Teen-sized versions
`snitch-offer` and `hitman-contract` are scaled (see their rows): the teen's `snitch-offer` costs opinion and a rumor, not a `rat` flag. `hitman-contract` always shows the line "A name for a name." and offers a clean "Refuse" with no opinion loss, plus "Warn the target" as the third door.

## 11. P-tags (content set for the MVP)
| Group | P0 (ship) | P1 | P2 |
|---|---|---|---|
| Challenge stories (17) | yard, uncle, bet, windows, lunch-tax, new-kid, chess-grandpa, quiz, ball-fence, candy-heist, night-roof, grandma-tin, corner-boys, first-gloves, hall-fight, card-night, school-office | pigeons, rope-swing, rooftop-brawl, back-of-the-club, cargo-night, pawn-lockbox, back-ledger, fair-stall, bottle-yard | all Run stories (cross-country, tag-and-run, purse-snatcher, paper-round) move to P1 only if 12's Run is built, else P2 |
| Moral (8 P0) | lost-dog, neighbour-bags, found-wallet, ball-window, copy-homework, friend-lifts, mothers-purse, bullied-friend | late-home, teacher-tears, charity-jar, funeral-flowers, exam-whisper, snitch-offer (scaled) | - |
| Offers | per 10 section 9 (9 P0) | the rest | `wake-up` |
| Adult stories (9 P0) | first-rent, wrong-wallet, cousin-trouble, bar-bystander, boss-birthday, press-man, rival-peace, old-rival-visits, grandchild-question | `crew-gossip`, `betrayal-hint` (need crew tasks and standing 4-5 content) and the other 11 | `rewrite-the-will`, `the-gift` |
| Echoes | 7 (all but `first-victim`, which needs place closure/new shop, a P1 world event) | `first-victim` | - |
| Year beats | 20 (5 kid, 5 teen, 5 adult, 5 world-driven) | the rest | - |
| Health scares and natural causes | all | - | - |
| 10.1 chapters/crossroads | all (they carry the pitch) | - | - |
| 10.2 law events | arrest, trial, release, knock, raid, prison `cellmate` and one more | the others | - |
| 10.3 wrappers | 1 per game per family set (4 total) | the rest | - |
| 10.4 falls | warning + closing for Betrayal, Coup, Law | Con, War lost | - |
Verdict rule for texts: a P0 story needs `when`, `weight`, `cooldown`, `cast`, text, choices and fx; `tools/sim.js` instantiates every P0 event with a fake `c` and fails on "undefined" or a leaked "{".
Counts after cutting: P0 = 17 challenges, 8 moral, 9 offers, 9 adult, 7 echoes, 20 beats (50 stories plus beats). Everything else stays in this file as the P1/P2 backlog.
