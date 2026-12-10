# Mafiozo

BitLife-style crime life simulator for phones. Game UI in English; fictional modern city "Velmora City"; tone between gritty and darkly funny.
The owner does not write code and builds the game only by chatting (in Serbian). They watch their token budget, so keep sessions lean:
no exploratory reads beyond what a change needs, no subagents, and reply in short Serbian.

## Files
- `index.html` – PWA shell (manifest, service worker). Plain HTML/CSS/JS, no build step.
- `css/style.css` – all styling; color and font tokens on `:root` (single dark theme by design).
- `js/data.js` – content: names, families and their tests, the yearly challenge, fight opponents. New content goes here.
- `js/game.js` – engine (state `P`, aging, event queue, minigames, save) and UI rendering.
- `sw.js` – network-first cache. Bump `CACHE` on each release.
- `tools/smoke.js` – `node tools/smoke.js [shot.png]` plays 3 random lives headless; exits 1 on page errors.
- `tools/artifact.html` – shell for the claude.ai artifact build.

## Conventions
- Outcomes: `ok|bad|meh(text, fx, causeOfDeath)`. fx keys: money, health, str, smarts, respect, heat, soul (soul -100..100).
- Health is shown as HP and is your fight points: a life starts with 1-35, bell-shaped around 26 (childHp), capped at 35 up to age 12 and 100 later
  (agreed: HP grows by itself +0-5 a year, up to the cap; healing is not designed yet).
- Keep it simple: six stats, four nav buttons (Activities (empty for now), Crime (Seek Out a Family), Profile, Age +1), one move per fight round.
- Only explicitly agreed concepts exist (owner). Removed prototype concepts: crimes, arrests and prison, jobs, activities,
  school and graduation, street ranks, old-age death, heat cooling, crew and lockpicking, random yearly events.
- Events: `{ id, title, scene: true, when(p), ctx?(p), text(p,c), hint?, choices: [{ label, run(p,c) }] }` or `auto(p,c)` instead of text/choices (hint: a muted line under the text).
  A choice or activity may return `brawl(foe, name, win, lose, flee?)` (foes in `FOES`) to start the fight minigame; health lost in the fight is added to the outcome.
  Fights: the needle crosses once (too slow = the hit lands unopposed); Perfect/Solid zones widen with strength and shrink
  with lost stamina (to 60%), the needle gets up to 40% faster with lost stamina; stamina: punch -25, grapple -30,
  block +15 (not when Sloppy or broken by a grapple), no other recovery. Moves: punch full damage, stopped by a block;
  grapple 60% damage, breaks a block; a landed punch drains 5 stamina, a grapple 20; punch vs grapple both land;
  the same move on both sides lands at half.
  A block never deals damage, and timing grades every move (an incoming hit: Perfect x0.5, Solid x1, Sloppy x1.5): block vs punch: Perfect = blocked and the puncher is open
  (next move 50% harder), Solid = blocked, Sloppy = half gets through; punch vs block: Perfect = half damage through the
  guard, Solid = blocked, Sloppy = blocked and you are open. Fleeing depends on fight points and stamina left.
  The opponent has stamina too (70 + 2 x pow, same costs; the yard kid is built from str 5-20 / childHp() by your own formulas): tired it hits softer (to 60%) and backs off into blocks under 30.
  After every round a reveal shows both moves and the damage; the next round starts on 'Next round'.
  Feints and learning foes exist only in the Fight Test Room (F.v2) until the owner approves them.
  Events run only when started (Seek Out a Family runs a random FAMILY_TESTS event with c.fam set).
  Families: no visible requirements, only street rumors. Any family gives any test (ring, sneak, safe, collect) at random;
  each test also picks a random variant (venue, opponent, place). Use clan(fam) for the plural (the Morettis, the Delacroix).
  Sneaking minigame (turn-based grid, rooms in data.js): `startSneak({ room, entry, label, end })`; used by the sneak test, test room in Profile.
  Safe minigame (memory keypad): `startSafe(job, title)`; used by the safe test (DELACROIX_JOBS: method scope/closet/bribe), test room in Profile.
  Slingshot minigame (5 stones, 5 targets; drag down anywhere, longer pull = farther; while pulling a circle shows where
  the stone can land and it falls anywhere inside; smarts shrink the circle (radius 26 at 0 to 6 at 100); the hand shakes
  more the longer you hold, strength calms it (x1.6 to x0.5, calm 0.5 s to 1.2 s); scenes in SLING_SCENES, tunables in SLING):
  `startSling({ scene, str?, smarts?, end? }, title)`, or a choice returns `{ sling: { scene, end(grade, hits) } }`;
  str/smarts default to the life's, and for ages 5-12 strength is measured against a child's 5-20 (slStr; older ages not decided).
  Used by the 'uncle' and 'bet' stories; test room in Profile (a Settings button shows the Scene, Weak/Average/Strong and Dim/Average/Sharp picks).
  Agreed plan: 1 feel, 2 stats, 3 uncle, 4a kids' bet done; next 4b the windows story (house scene, first in the test room).
  Target: an average character hits about 3 of 5 (owner's playtest: 2.4 on a small test-room scene). TODO later (owner): a short slingshot tutorial.
  Memory minigame (pairs, DEBTORS): `startMemory(job, title)`; cards start hidden, matched pairs are taken; used by the collect test, test room in Profile.
  Collect night: P.collect holds the notebook (3 DEBTORS); events debtor/sweep/handover; skimming or lying for a debtor can be found out.
  Anyone noticing you = alarm: the guard chases 2 steps per turn and must tackle you, gives up if you stay hidden;
  the alarm wakes a knocked-out guard. Arrows (next move) always show; route dots only with smarts 65+.
  Endings: win (clean), loud (out with the target after an alarm), fled (out without it), caught.
  Context `c`: first, last, full, fam (plus what an event's ctx adds). Write NPC lines without pronouns.
- Save lives in localStorage under `mafiozo.save.v1`; change the key if the save shape changes incompatibly.

## Releasing
1. `node tools/smoke.js` must print "no page errors".
2. Bump `CACHE` in `sw.js`.
3. Republish the artifact: Artifact publish with `url` https://claude.ai/artifact/Fczgbf79W4LJCkRvMvyemV,
   `file_path` tools/artifact.html, `files` {"css/style.css","js/data.js","js/game.js"} mapped to themselves.
4. Commit and push. GitHub Pages (when enabled) serves https://mihajloposao.github.io/mafiozo/

## Vision (owner's decisions, planned top-down; details of each concept are still to be designed together)
- Scope: everything defined here is defined for the FIRST version of the game. Any concept can be worked out in more
  detail in later versions, so keep each first version simple and extensible. Anything marked "not confirmed" is not
  a decision: do not build it until the owner confirms it.
- Feeling: power first (rise and dominance), story second (every life a different anecdote). A crime-world simulation with many directions.
- No winning. Every direction has a top position, but reaching it is not victory and it can be lost (betrayal, coup, con).
  A life is scored at its end: separate records plus a final title. Measured for sure: money, reputation/fear, highest
  position reached. Territory and people are open until their concepts exist.
- Directions: inside someone else's organization, solo, own organization (all three certain). Running through all three,
  as real concepts to design later (not "just pay"): from the shadows (bought officials) and the double game (secret loyalty, rats).
  Specialist (a name in one craft that unlocks or eases things): later. The law is a constant force, not a direction.
  A "retire/exit" storyline: not confirmed (read as a no from the owner's answer, never confirmed). Legacy (a child inherits, universal across directions): undecided.
- Driver: the player's own ambition plus opportunities the world keeps offering. No imposed personal motive. What you
  build is never safe and does not grow linearly: the player must react and adapt (no generic decay for standing still).
- Stages: status opens new things and has priority, but age also counts in the math and in what happens.
- A life ends by death, violent or natural. How the year of natural death is set, what affects it and whether it can be
  slowed or sped up is a separate concept to design.
- Year rhythm: unlimited in variety (gym and pickpocketing and a job in the same year), NOT unlimited repeats of the
  same move: every move has its own yearly count set by its logic, and most small moves are once a year. Each move has its own natural price or risk (a fight costs HP, a robbery raises heat, going
  behind the boss's back hurts the relationship), heat as the common thread; status unlocks new kinds of moves.
  Limits must stay logical (e.g. the same family cannot be sought twice in one year).
  Five groups of moves, all agreed: work on yourself (gym, treatment, lying low), solo crime (pickpocketing, break-ins,
  robbery), people (meet, ask a favor, bribe, threaten), organization (seek a family, family jobs, later an own crew),
  money (buy, invest, launder). Which concrete moves exist and what each costs is still to be designed.
  Outcome: small moves (pickpocketing, gym) resolve instantly from stats and some luck; big jobs (a robbery, a family
  test, a showdown) are minigames.
  What the player sees before a move is decided per move, not by one rule: a simple move shows just its price (the
  gym), while a big job (robbing a bank) gets a detailed planning stage of its own.
- The law works in steps by heat: low heat does nothing; medium brings pressure (riskier jobs, people avoid you, the
  police watch you); high brings arrest, then a fine or prison depending on what you did and who stands with you.
  Prison is back as an agreed concept (years pass, life goes on inside and after); life inside gets its own plan.
- Opportunities: both ways. The menu serves the player's own initiative, and the world sometimes comes with an offer
  as a consequence of what the player did (never a random roll). Offers through acquaintances: a later layer.
- A living world: everything in it changes on its own in the background, not only the families but every concept we
  add (strength, bosses, wars), and the player's deeds push it further. It complicates the system a lot, so it gets its
  own careful plan before anything is built.
- Becoming a criminal is gradual: the early years mostly build stats and respect (with small transgressions), later
  age, status and stats together unlock different things.
- Stats (what each of the six does is still a separate plan): few hard locks, only where logical; otherwise a stat
  changes difficulty, how others see you and which offers arrive, and it can trigger situations of its own.
  The six stay for now, no new ones. Smarts is street cleverness, not school: it covers mind, talk (persuading, lying)
  and keeping cool. With people, the outcome comes from smarts (skill), respect (do they listen) and soul (who finds
  you convincing) together. 'Brains' is being considered as a new name for Smarts (not decided, do not rename yet).
  Movement: stats go up and down with outcomes, and age counts too: the body has an arc (strength and HP rise in youth
  and fall in old age, the mind does not); the numbers are still to be designed. No separate "rusts when unused" rule:
  that should come out of the living world by itself.
  Visibility: every stat is shown as an exact number for now. To reconsider later: own stats exact (HP, strength,
  smarts), but respect, heat and soul only approximate, since they depend on what others think and know.
  Respect is one general number for the whole city, and every living person also holds a personal opinion of the
  player (separate reputations per group: maybe later).
  Heat cools slowly by itself over time (too slowly for waiting alone to be the answer) and faster through the
  player's own moves. What the law does at high heat belongs to the law concept.
  Soul follows the player's deeds and the world sees it (people and offers react to it), but it never limits the
  player's choices. Both extremes carry their own advantages and drawbacks, so neither is the better one. Like the
  other stats it can count toward success, trigger short situations and unlock actions (details later).
  HP comes back slowly by itself and faster through treatment, which has a price. Serious wounds leave a mark: they
  lower the HP cap for good. Keep that simple: only outcomes explicitly flagged as a serious wound do it, by a fixed
  amount (a fist fight never does).
  Training: the player can work on a stat on purpose through moves that have a price (the Activities button), but the
  higher the stat, the less training gives; the top is reached only through real deeds.
  Birth: every character starts with different, random stats (today only HP is random). Origin shaping the start
  (parents, birthplace) may come later, together with legacy.
- People: everyone important to the city and to our character is alive (a name, traits, memory of what the player did;
  ages, rises, dies). The rest are nameless backdrop.
  People are not designed as a separate catalog: every concept we build must contain at least one living person,
  and a more complex concept several.
  First version of a person, simple but built to be extended and maintained: a name, a role in the city (e.g. pupil;
  the full list of roles is defined once all concepts exist), one number for the opinion of the player that
  accumulates everything that happened, and an archetype (shared among characters, covers what traits would do; the
  list is still to be designed). No memory of single deeds in the first version. Living people have stats (not yet
  decided that they are the same six as the player's); how those stats are initialized and how they change is still
  to be defined.
- Dossiers (a reusable concept): an institution keeps its own file on the player. Every school attended has one, the
  criminal record is a separate one, and later concepts can get theirs. Each time a new entry is made, the institution
  looks at the file and decides what kind of punishment applies. This is separate from failing itself: every action
  or minigame defines its own effect on stats in case of failure.
  An entry records what the offence was, the year, and its weight (lighter or heavier), so the file reads as a list
  and old entries can later count for less than fresh ones.
- Harshness: realistic. The higher you stand, the deeper the fall (cheap mistakes at the bottom, everything at stake at
  the top), and a single bad decision can still ruin or kill you at any time. The risk is NOT shown beforehand.
- The city (its own concept, still being planned): as realistic a picture of a city as possible, built to be extended.
  It is made of places, each carrying a concept (hypothetical first set: doctor, gym, prison, school, and businesses
  the player can rob, extort or own to launder money); a new concept later simply gets its place on the map.
  Districts may exist, but they are developed together with the families concept (how families come to be).
  A map shows visually what is what and who is where; it could be landscape. For now the map is only an overview:
  the game is still played through the menus (tapping a place to get its moves is not agreed).
  Same layout in every life (the places are always there), but a different state each life: who holds what, who the
  boss is, how strong everyone is.
  Two kinds of places. Businesses (shops, gym, bank) carry their type and moves, an owner (a living person who
  remembers what the player did), a protector (whom it pays, or nobody: the slot can be empty; a family's territory
  is simply the places paying it) and a value (how much a robbery, a racket or ownership brings); they share one base
  of actions (racket, buying, robbery), and each business type drops what does not fit and adds its own (the gym has
  no robbery but has training; the bank has laundering). Institutions (school, prison, police station) have a head
  as a living person (principal, warden, police chief) and their own dossier with punishments, and no protector or
  value. A changing state (new owner, ruin, fire, closing) comes later with the living world.
  First set of places, only those the owner is sure about: school, doctor's office, basic businesses, bank (the place
  exists first; stealing, buying and owning are developed later), prison, gym, police station. Family
  seats: not listed until the families concept is worked out in detail. The
  set stays open for more places and concepts.
  Two kinds of actions, decided separately: place actions belong to the place itself (school: study, PE, skip class,
  cheat), person actions belong to one living person (befriend, take a lunch, challenge to a fight).
  Person actions: one shared base set that works on every living person, plus additions per role. The base holds
  only actions whose meaning is the same with everyone; anything whose meaning depends on the concept (violence:
  bullying at school, taking someone out in a family) is a role addition. Base agreed for the first version:
  befriend (opinion slowly up), give a gift (costs money, opinion up faster), insult (opinion down; respect up or
  down depending on whom), pickpocket (secretly take money; if caught, opinion down and a dossier entry). For later
  iterations: flatter, apologize, gossip, ask around, lend money, ask for a loan. Additions: pupil: take a lunch,
  challenge to a fight; business owner: racket; inmate: attack (a fight in the yard or a cell; a win raises respect
  inside, guards catching you lengthen the sentence), extort (cigarettes or money from a weaker inmate by threat:
  money and respect up, soul and that inmate's opinion down, may end in a fight). Later for inmates: ask for
  protection (once inmates attack on their own, with the living world), snitch to the guards (with the double game).
  School place actions agreed for the first version: study (smarts up), PE (strength up), skip class (respect up,
  smarts down, the teacher may catch you), theft from the locker room (money up, soul down, respect down if caught).
  Cheating: not for now.
  Person actions toward a pupil agreed for the first version: befriend (opinion up), take a lunch (a little money
  and respect, soul down, the victim's opinion down, may end in a fight), challenge to a fight (the existing fight
  minigame; the outcome moves respect and opinion). Maybe also (not confirmed): ask for help with studying (the smarter that
  pupil is, the more smarts the player gains). Help, threaten, ask a favor: not for now.
  The class has six to eight pupils in the first version, each a living person.
  Elementary school lasts to about 14 or 15; after it the player may choose to enroll in high school (optional).
  High school is not easy to get into: it asks for smarts, maybe money, or no serious offences so far. In return it
  brings opportunities: more smarts, connections, and criminal activities of its own. Details still to be designed.
  School punishments, chosen from the school's file on each new entry: warning (first lighter offences, nothing but
  the entry), reprimand (first heavier offence or many lighter ones: respect among pupils goes up, high school gets
  harder to reach), expulsion (too many heavier offences: school ends early, high school is closed).
  After school the pupils stay: for now the game just keeps them and their opinion of the player, without a role.
  The main goal is that they hold a role later in life, given to them as the concepts they can appear in get built.
  Doctor's office, not confirmed (the owner named two options): one office with one action, treatment (pay, HP
  comes back), where who the doctor is matters little; or two offices to choose from, where whether a doctor reports
  you depends on the doctor's traits and opinion of the player. Proposed: the first now, the second later.
  Businesses: robbing a business is one concept, designed separately later; inside it the player picks the kind of
  job (e.g. petty theft, a night break-in, a daytime robbery or something else; the kinds are not fixed). For now
  only its existence is agreed. Racket: agreed; it also affects the owner (a living person); details to design.
  Buying is its own independent concept: what and where the character can buy is planned separately.
  Bank (first version): a place with an owner, a protector (the slot may be empty) and a value; it can be bought
  (through the buying concept), money can be laundered through it, and it is tied to the robbery concept. No credit
  or similar services for now (an account for keeping money was not chosen either). Laundering itself (dirty and
  clean money, how it is washed) is still to be designed.
  Prison (first version): a place like the school: its own place actions (listed below), a
  group of living inmates whose relations can matter later (they can get roles outside, like the pupils), and its
  own dossier (good behaviour shortens the sentence, offences lengthen it). Escape is in: the player can try to
  break out (e.g. through the sneaking minigame); its consequences are still to be designed.
  Prison place actions agreed for the first version: yard training (strength up), workshop work (a little money and
  good behaviour, which shortens the sentence), library (smarts up), smuggling (selling cigarettes and small items:
  money and respect up; if caught, the sentence gets longer); plus escape.
  Gym (first version, the owner's idea): a business like the others, but without robbery; its own action is
  training (costs money, strength up, the less the higher strength already is).
  Police station (first version): no player actions for now; it holds the inspector (the law's living person) and
  the criminal record, and arrests come from it.
  School (first version): a place with actions that can change stats, and a group of living people (the pupils)
  whose relations with the player can come to mean something during the game.
  The character has no place of its own in the city at first (the whole city is equally near). When buying a home is
  introduced, the place of birth comes in with it, and may then shape opportunities and what happens.

## Roadmap
1. Phase 1 (prototype): life loop, stats, death at 0 HP, save (its other concepts were removed, see Conventions).
2. Phase 2: the climb. Nothing is automatic or mandatory; staying a solo criminal is a valid life. Build one segment at a time:
   a. Joining a family on purpose (done: Volkov ring, Moretti sneaking, Delacroix safe, Castellano collecting). "Seek Out a Family" in Crime, once a year;
      each family runs approach, minigame test, verdict. The owner plans every segment before it is built: never build unasked.
   Agreed order of the next segments (each planned with the owner first):
   1. Life inside a family (most important: joining only gives a title today): yearly family jobs that reuse the
      minigames, trust with the boss, ranks associate/soldier/capo/underboss with a promotion event each,
      rank perks (yearly income, family lawyer), the boss takes a cut.
   2. Joining by chance: a family notices you after something memorable (big score, won fight). Small step.
   3. Founding your own family (b below). 4. Conflicts and the road to Don (c below).
   Small cleanups on the way: remove the three test rooms from Profile once the owner no longer needs them.
   b. Founding your own family: name a crew, recruit, take Velmora districts one by one (crew, gang, family); existing families see a threat.
   c. Conflicts and the road to Don for both paths: succession or coup, DA deal to testify, loyalty tests, family wars.
   Later: relationships (family members, partner, heirs, crew friends).
   Yearly challenge (planning, owner's decisions): every year from early childhood one short minigame with a short
   backstory, chosen at random from scenarios that fit the age and situation (no repeat two years in a row). The result
   (great/ok/bad) raises or lowers stats; the trained stat is NOT shown beforehand. Mandatory, no skip. It replaces the
   automatic stat growth (a school concept comes later). New minigame mechanics will be built for it.
   Scenario = mechanic + story + difficulty + stat. Planning starts with the earliest age, then later ages.
   Decided: a new life starts at age 5 (birth year counted back) with a short early-childhood summary in the log
   (birthplace, parents, one or two small memories reusing the age 2-6 'kid' events); TODO later: refine that summary.
   The first challenge runs right at the start, at age 5. Childhood scenarios (ages 5-12) are detailed one by one.
   Chosen first childhood stories (each still to be detailed): chess with grandpa; schoolyard fight (with a choice to
   fight or not); slingshot and cans; school quiz (with a chance to cheat); school cross-country run (with variations).
   Built: CHALLENGES (data.js: story id, game, age range) + queueChallenge(): each year first a minigame at random (never the
   same twice in a row when there is a choice), then one of its stories, so every minigame comes up equally often;
   a life starts at 5 with a 'Born' log block. Done stories: 'yard' (schoolyard fight: hit first soul-3 respect+2 then fight;
   back off soul+3 respect-4; teacher respect-8; joke succeeds (smarts) respect+4 or fails respect-3 then fight;
   fight great/ok/bad/fled set str/respect/health exactly); 'uncle' (slingshot, cans; random uncle name and one of
   UNCLE_WHYS; great smarts+4 str+2, ok smarts+2 str+1, bad smarts-1 str-1; the uncle gives no slingshot and no story
   is a prerequisite for another); 'bet' (slingshot, cans; older kids bet you can't hit 2 of 5, pride only, leader c.first,
   one of BET_WHYS; great respect+4 smarts+2, ok respect+2 smarts+1, bad respect-3 smarts-2; or walk away: excuse
   works by smarts like the yard joke respect-1, else 'chicken' respect-5). No stat grows automatically (owner: not until it is explicitly agreed): the yearly
   smarts/strength growth, the prison respect and the graduation at 18 were removed; agreed: HP +0-5 a year.
   All random yearly events from the first prototype were removed (owner: only agreed content), and with them the
   yearly random roll (queueEvent); KID_MEMORIES feeds the 'Born' block.
   Moral stories are separate from the yearly challenge: choice events (no minigame) that move Soul, to be built later.
   Childhood ideas: defend the new kid being teased; carry the old neighbor's bags; find a lost dog's owner;
   broke a window with a ball (own up or run); late home (lie or tell the truth).
   Stats redesign (open, owner decides later): stat 'Soul' is in the game (-100 evil to +100 good, starts at 0, shown,
   but nothing changes it and it affects nothing yet; later it may
   affect luck or how people react). For it AND for the existing five (health, strength, smarts, respect, heat), what
   they affect and how they change is NOT decided yet and will be defined together; the current code stays until then.
3. Phase 3: businesses, property, money laundering, courts and lawyers.
4. Phase 4: art, sound, balance, store release (Capacitor).
