// Childhood and teen stories (docs/mvp/11 sections 2-3): 17 challenge stories with a minigame, 8 moral stories, and the draw.
// Owner: B-A. Defines data and functions only; pushes into EVENTS and CHALLENGES at load.
// The draw: drawYear() returns [{ id, c }] for the year opening (ages 5-17): one challenge (a game that fits, never the same game twice
// in a row, no story again within `cooldown` years) and sometimes one moral story. game.js puts them on P.pending (see the request in the report).

const kidFx = (o, k = 1) => { const r = {}; for (const key in o) r[key] = Math.round(o[key] * k); return r; };
const grade = (game, how, extra) => gradeOf(game, how, extra);
const opEx = (c, n) => (c.pid ? { op: { [c.pid]: n } } : {});
// Who is in the story: a living classmate (the bully first when asked), else any pupil, else a made-up one.
function castPupil(arch) {
  const pool = classOf().filter(x => x.alive && x.role === 'pupil' && (!arch || x.arch === arch));
  const per = pool.sort((a, b) => a.seen - b.seen)[0] || npc('pupil', { reuse: 0.8 });
  per.seen = yearNow();
  return castCtx(per);
}
const castKin = kin => { const k = living(x => x.kin === kin)[0]; return k ? castCtx(k) : {}; };
const foeOf = (c, k = 1) => { const per = c.pid && person(c.pid); const f = per ? fighterFrom(per) : { ...FOES.kid, hp: 20, pow: 14, mix: FOES.kid.mix }; return k === 1 ? f : { ...f, hp: Math.round(f.hp * k) }; };
// A fight against the story's person; win/lose get the final fight state (taken, youMax).
const duel = (c, k, win, lose, flee) => brawl(foeOf(c, k), c.first, win, lose, flee);
const clean = f => f.taken < f.youMax / 3;
const smartsCheck = (p, d = 20) => chance(clamp((p.smarts - d) / 60, 0.05, 0.95));

const STORY = []; // meta rows, merged into CHALLENGES below
// A challenge story is an ordinary event plus meta (game, ages, weight, cooldown).
function story(meta, ev) {
  EVENTS.push({ scene: true, weight: meta.weight || 5, cooldown: meta.cooldown || 8, ...ev, when: p => p.age >= meta.min && p.age <= meta.max });
  CHALLENGES.push({ id: ev.id, game: meta.game, min: meta.min, max: meta.max, weight: meta.weight || 5, cooldown: meta.cooldown || 8 });
}
function moral(meta, ev) { EVENTS.push({ scene: true, moral: true, weight: meta.weight || 5, cooldown: 8, ...ev, when: p => p.age >= meta.min && p.age <= meta.max }); MORALS.push({ id: ev.id, min: meta.min, max: meta.max, weight: meta.weight || 5 }); }
const MORALS = [];
// The four built stories keep their ids; they get weights and cooldowns.
CHALLENGES.forEach(c => { c.weight = c.weight || 5; c.cooldown = c.cooldown || 8; });
// The schoolyard fight now uses the class bully (first in the cast) and his or her own stats.
(() => {
  const yard = EVENTS.find(e => e.id === 'yard');
  if (yard) { const old = yard.ctx; yard.ctx = (p, c) => ({ ...(old ? old(p, c) : {}), ...castPupil('bully') }); }
})();

// ---------- fight stories ----------
story({ game: 'fight', min: 6, max: 12 }, { id: 'lunch-tax', title: 'Lunch Tax', ctx: () => castPupil('bully'),
  text: (p, c) => `${c.first} is waiting at the gate with an open hand and a closed expression. "Lunch tax. Everyone pays."`,
  choices: [
    { label: 'Pay', run: (p, c) => meh(`You handed over the lunch. ${c.first} nodded like a customs officer.`, { money: -3, respect: -2 }, null, opEx(c, 5)) },
    { label: 'Fight', run: (p, c) => duel(c, 1, f => ok(clean(f) ? `${c.first} sat down hard and the tax was abolished.` : 'You won, with the bruises of a tax collector.', { respect: clean(f) ? 5 : 3, str: clean(f) ? 2 : 1 }, null, opEx(c, -10)),
      () => bad(`${c.first} took the lunch and the dignity.`, { respect: -3 }), () => meh('You ran. The tax went up.', { respect: -4 })) },
    { label: 'Outsmart', run: (p, c) => (smartsCheck(p, 30) ? ok('"The teacher counts the lunches." The hand disappeared into a pocket.', { respect: 3, smarts: 1 }) : duel(c, 1, f => ok('The bluff failed, the fight did not.', { respect: 2 }), () => bad('The bluff failed and so did you.', { respect: -3 }), () => meh('You ran.', { respect: -3 }))) },
  ] });
story({ game: 'fight', min: 7, max: 12 }, { id: 'new-kid', title: 'The New Kid', ctx: () => castPupil('bully'),
  text: (p, c) => `The new kid arrived with a violin case. The bin arrived a minute later, with the new kid in it, and ${c.first} holding the lid.`,
  choices: [
    { label: 'Step in', run: (p, c) => duel(c, 1.5, f => ok('The new kid climbed out and shook your hand. The violin was fine.', { soul: 4, respect: 4 }, null, opEx(c, -10)), () => bad('You went into the bin too. The violin played at your funeral. Not really.', { respect: -2, soul: 2 }), () => meh('You ran. The lid stayed shut.', { respect: -3, soul: -1 })) },
    { label: 'Watch', run: () => meh('You watched. The bin watched back.', { soul: -3 }) },
    { label: 'Fetch the teacher', run: () => meh('The teacher stopped it. Nobody thanked you, least of all the bully.', { respect: -2, soul: 1 }) },
  ] });
story({ game: 'fight', min: 14, max: 17 }, { id: 'corner-boys', title: 'The Corner', ctx: () => castPupil('hothead'),
  text: () => 'Four boys on the corner want a toll to pass. A man in a leather coat watches from a doorway and pretends not to.',
  choices: [
    { label: 'Fight the leader', run: (p, c) => duel(c, 1.2, f => ok('The leader went down. The man in the leather coat wrote nothing down, which was a compliment.', { respect: 6, heat: 0 }, null, { deed: { kind: 'fightwon', size: 1 } }), () => bad('Four against one, and the one lost.', { respect: -2, health: -rnd(2, 6) }), () => meh('You ran. The corner kept its toll.', { respect: -4 })) },
    { label: 'Pay $20', run: p => (p.money >= 20 ? meh('You paid. The toll was worth exactly what it cost.', { money: -20, respect: -4 }) : bad('No money, no toll. They took the shoes.', { respect: -4 })) },
    { label: 'Walk through', run: p => (smartsCheck(p, 40) ? ok('You walked through like the corner belonged to you. For one minute it did.', { respect: 3 }) : bad('The corner disagreed.', { respect: -3, health: -rnd(1, 4) })) },
  ] });
story({ game: 'fight', min: 12, max: 17 }, { id: 'first-gloves', title: 'Thursday Sparring', ctx: () => ({}),
  text: () => 'The Iron Bear lets teenagers spar on Thursday. The coach pushes a pair of gloves at you without looking up.',
  choices: [
    { label: 'Spar', run: () => brawl({ hp: 40, pow: 12, spd: 0.9, mix: { punch: 2, block: 1, grapple: 1 } }, 'a sparring partner',
      f => ok('The coach grunted. From him, that was a medal.', { str: 2, respect: 3 }), () => meh('You lost, and learned where your chin was.', { str: 2 }), () => meh('You left the gloves on the floor.', { respect: -2 })) },
    { label: 'Clean the ring', run: () => ok('Mopping the ring floor teaches you what a ring costs.', { money: 20, str: 1 }) },
  ] });
story({ game: 'fight', min: 13, max: 17 }, { id: 'hall-fight', title: 'Behind the Gym', ctx: () => castPupil(),
  text: (p, c) => `${c.first} told the whole hall what you did. Name it a lie, or settle it behind the gym.`,
  choices: [
    { label: 'Fight', run: (p, c) => duel(c, 1.1, f => ok(`${c.first} took it back, loudly.`, { respect: 4 }, null, opEx(c, -10)), () => bad(`${c.first} won, and the story grew.`, { respect: -3 }), () => meh('You ran. The story grew.', { respect: -4 })) },
    { label: 'Deny it', run: (p, c) => (smartsCheck(p, 30) ? ok('A calm face and a good lie. The hall moved on.', { respect: 2 }) : meh('Nobody believed it.', { respect: -3 })) },
  ] });

// ---------- sneak stories ----------
const sneakStory = (id, title, min, max, room, text, labels, ends) => story({ game: 'sneak', min, max }, { id, title, ctx: () => ({}), text,
  choices: labels.map((label, i) => ({ label, run: (p, c) => (i === 0 ? { sneak: { room: sneakRoom(room), entry: 'front', label: title, end: (how, bonus) => ends(p, c, how, bonus) } } : ends.alt(p, c, i)) })) });
sneakStory('ball-fence', 'Over the Fence', 7, 12, 'kid_yard', (p, c) => 'The ball went over the fence, and the old man behind it has a dog and a long memory.', ['Sneak in'],
  Object.assign((p, c, how, bonus) => {
    if (how === 'win') return ok('Ball back, nobody the wiser. You even took a pear.', { smarts: 2 });
    if (how === 'loud') return meh('You were seen, nobody was caught, and the ball came home.', { respect: 1 });
    if (how === 'quit') return meh('You left the ball. Some balls are not worth it.');
    return bad('Caught and walked home by the ear.', { respect: -2 }, null, { op: Object.fromEntries(living(x => x.role === 'parent').map(x => [x.id, -5])) });
  }, { alt: () => meh('You went home without the ball.') }));
sneakStory('candy-heist', 'The Dare', 7, 11, 'kid_shop', (p, c) => 'A bigger kid dares you to lift a bag of sweets from the corner shop at the stroke of noon.', ['Take it', 'Pay with lunch money'],
  Object.assign((p, c, how) => {
    if (how === 'win' || how === 'loud') return ok('The bag of sweets tasted of victory and mild guilt.', { respect: how === 'win' ? 4 : 2, soul: -3 });
    if (how === 'quit') return meh('You backed out. The sweets are still there.');
    return bad('The owner held you by the collar and called home.', { respect: -4, soul: -1 });
  }, { alt: () => meh('You paid honestly. The older kid laughed, the owner did not.', { respect: -2, soul: 1 }) }));
sneakStory('night-roof', 'The Roof', 10, 14, 'school_roof', () => 'You want to see the city from the school roof. The caretaker has a flashlight and a cough.', ['Climb up'],
  Object.assign((p, c, how) => {
    if (how === 'win') return ok('The whole of Velmora under one flat sky. You kept that for later.', { smarts: 2, soul: 1 });
    if (how === 'loud') return meh('You saw the city, and the caretaker saw you.', { respect: 1 });
    if (how === 'quit') return meh('You looked at the roof from the ground.');
    return withFile(bad('The flashlight found you before the view did.', { respect: -2 }), 'Roof after hours', 1);
  }, { alt: () => meh('You stayed down.') }));

// ---------- safe stories ----------
story({ game: 'safe', min: 10, max: 14 }, { id: 'grandma-tin', title: 'Grandma\'s Tin', ctx: () => castKin('grandparent'),
  text: () => 'Grandma\'s tin box holds the burial money and a code. The code is the birthday of someone who is dead.',
  choices: ['Open it and take it', 'Open it and give it back'].map((label, i) => ({ label, run: (p, c) => ({ safe: safeJob('grandma-tin', 0, (how, tries) => {
    if (how === 'open') return ok(i === 0 ? 'The tin held coins and older receipts. You kept the coins.' : 'The tin held coins and older receipts. You put the coins back and said nothing.', i === 0 ? { smarts: 3, soul: -2, money: 20 } : { smarts: 3, soul: 3 }, null, opEx(c, i === 0 ? -5 : 5));
    if (how === 'quit') return meh('You put the tin back. It was heavier on the shelf.');
    return bad('The tin stayed shut and grandma found you with it.', { respect: -2 }, null, opEx(c, -20));
  }) }) })) });
story({ game: 'safe', min: 14, max: 17 }, { id: 'school-office', title: 'Report Card Day', ctx: () => ({}),
  text: () => 'Report card day. The principal\'s safe holds the originals, and a good week for a different set of grades.',
  choices: [{ label: 'Break in', run: () => ({ safe: safeJob('school-office', 0, (how, tries) => {
    if (how === 'open') return ok('The F became a C. The C became a feeling.', { smarts: 2, heat: 1 }, null, { rec: [{ what: 'School records tampering', weight: 1, inst: 'criminal' }] });
    if (how === 'quit') return meh('You walked away from the safe. The F stayed an F.');
    return bad('The safe stayed shut and the caretaker did not.', { respect: -3, heat: 1 }, null, { rec: [{ what: 'Break-in at school', weight: 1, inst: 'criminal' }] });
  }) }) }, { label: 'Take the F', run: () => meh('You took the F home. It was an honest F.', { soul: 1 }) }] });

// ---------- memory stories ----------
const memStory = (id, title, min, max, theme, text, mk, labels) => story({ game: 'memory', min, max }, { id, title, ctx: mk.ctx || (() => ({})), text,
  choices: labels.map((label, i) => ({ label, run: (p, c) => mk.run(p, c, i) })) });
const memRun = (theme, ends) => (p, c, i) => (ends.skip && ends.skip(p, c, i)) || ({ memory: memoryJob(theme, 0, (how, taken) => ends.end(p, c, i, grade('memory', how, { goal: MEMORY_THEMES[theme].goal, taken })), { place: ends.place || '' }) });
memStory('chess-grandpa', 'Chess with Grandpa', 5, 12, 'chess', () => 'Grandpa sets out the pieces. "Chess is only remembering what the other one wants."', {
  ctx: () => castKin('grandparent'),
  run: memRun('chess', { place: 'the kitchen table', end: (p, c, i, g) => {
    const cheat = i === 1;
    if (cheat && chance(0.4)) return bad('Grandpa watched you tilt the table and said nothing, loudly.', { respect: -2, soul: -3 }, null, opEx(c, -10));
    return g === 'great' ? ok('You remembered every piece. Grandpa lost gracefully, which is a skill.', { smarts: cheat ? 2 : 4, soul: cheat ? -3 : 0 }, null, opEx(c, 20)) : g === 'ok' ? ok('A fair game. Grandpa smiled.', { smarts: 2 }, null, opEx(c, 10)) : meh('Grandpa let you lose gently.', { smarts: 1 });
  } }) }, ['Play', 'Cheat by tilting the table']);
memStory('quiz', 'The Quiz', 8, 14, 'quiz', () => 'The school quiz: definitions on slips, five minutes, the teacher watching from the back.', {
  run: memRun('quiz', { end: (p, c, i, g) => (i === 1 && chance(0.2) ? withFile(bad('Caught reading the next desk.', { soul: -3, respect: -2 }), 'Cheating at the quiz', 1)
    : g === 'great' ? ok('Top of the quiz. The teacher looked suspicious, then proud.', { smarts: 4, respect: 2, soul: i === 1 ? -3 : 0 }) : g === 'ok' ? ok('Mostly right.', { smarts: 2, soul: i === 1 ? -3 : 0 }) : meh('A blank where a word should be.', { smarts: 1 })) }) }, ['Study first', 'Peek at the next desk']);
memStory('card-night', 'Card Night', 13, 17, 'cards', () => 'Behind the gym the boys play cards. Whoever counts, wins. A seat costs $20.', {
  run: memRun('cards', { skip: (p, c, i) => (i === 1 ? meh('You watched. The boys played without you.') : p.money < 20 ? meh('No $20, no seat.') : null),
    end: (p, c, i, g) => (g === 'great' ? ok('You counted every card. The boys paid up and were polite about it.', { money: 60 - 20, smarts: 2 }) : g === 'ok' ? ok('You broke even.', { smarts: 1 }) : bad('You lost your $20 and your pride.', { money: -20, respect: -2 })) }) }, ['Sit in ($20)', 'Watch']);

// ---------- sling stories use the built ones (uncle, bet, windows) ----------

// ---------- moral stories (11 section 3): no minigame, fixed soul changes ----------
moral({ min: 6, max: 12 }, { id: 'lost-dog', title: 'The Dog', text: () => 'A dog with a collar and a sad face follows you home. The collar has a phone number.', choices: [
  { label: 'Return it', run: () => ok('The owner cried so hard the dog looked embarrassed. You got $5 and a handshake that lasted too long.', { soul: 4, money: 5 }) },
  { label: 'Keep it', run: () => meh('The dog lived in the stairwell. So did the landlord\'s opinion of you.', { soul: -1, health: 1 }) },
  { label: 'Sell it to the pawn shop', run: () => bad('The pawn shop paid $15. The dog looked back the whole way.', { soul: -5, money: 15 }) },
] });
moral({ min: 6, max: 13 }, { id: 'neighbour-bags', title: 'Four Flights', ctx: () => castKin('neighbor'), text: () => 'The old neighbor on the fourth floor carries groceries up four flights, alone.', choices: [
  { label: 'Carry them', run: (p, c) => ok('Four flights, two bags, one real thank you.', { soul: 3, str: 1 }, null, opEx(c, 20)) },
  { label: 'Ignore it', run: () => meh('You went up the other stairs.') },
  { label: 'Take a coin from the bag', run: () => bad('A coin. You felt it all the way home.', { soul: -4, money: 3 }) },
] });
moral({ min: 8, max: 17 }, { id: 'found-wallet', title: 'The Wallet', text: () => 'A wallet on the tram seat. $120 and a photo of someone\'s kid.', choices: [
  { label: 'Return it', run: () => ok('The owner counted the money twice, then looked at you instead.', { soul: 5 }) },
  { label: 'Keep it', run: () => bad('You spent the money on things that did not feel like yours, which they were not.', { soul: -4, money: 120 }) },
  { label: 'Take the cash, return the wallet', run: () => meh('The photo went back to the kid\'s parent. The cash did not.', { soul: -2, money: 120 }) },
] });
moral({ min: 6, max: 12 }, { id: 'ball-window', title: 'The Window', ctx: () => castPupil(), text: (p, c) => `Your ball met ${c.first}'s neighbour's window. The window won.`, choices: [
  { label: 'Own up', run: () => ok('You rang the bell. The neighbour sighed and got a broom.', { soul: 3, respect: -1 }) },
  { label: 'Run', run: () => meh('You ran. The window kept your ball.', { soul: -2 }) },
  { label: 'Blame the other kid', run: (p, c) => bad(`${c.first} took the blame. ${c.first} will remember.`, { soul: -4 }, null, opEx(c, -25)) },
] });
moral({ min: 8, max: 15 }, { id: 'copy-homework', title: 'Copy Homework', ctx: () => castPupil(), text: (p, c) => `${c.first} asks to copy your answers. ${c.first} also holds the key to the gym.`, choices: [
  { label: 'Give them', run: (p, c) => meh(`${c.first} copied everything, including your mistakes.`, { soul: -1 }, null, opEx(c, 15)) },
  { label: 'Refuse', run: (p, c) => meh('The key stayed in a pocket.', { respect: -1, soul: 1 }) },
  { label: 'Sell them ($5)', run: p => bad('Five dollars for an honest day\'s work, if you leave out the honest.', { soul: -3, money: 5 }) },
] });
moral({ min: 11, max: 17 }, { id: 'friend-lifts', title: 'Your Turn', ctx: () => castPupil(), text: (p, c) => `${c.first} lifts a lighter from the shop. "Your turn." The owner watches in a mirror.`, choices: [
  { label: 'Stop them', run: (p, c) => ok('You put the lighter back. The owner nodded at the mirror.', { soul: 3 }, null, opEx(c, -10)) },
  { label: 'Join in', run: () => bad('The lighter worked. Your conscience did not.', { soul: -3, heat: 1 }) },
  { label: 'Warn the owner', run: () => meh('The owner gave you a coin. The yard gave you a name.', { respect: -5 }) },
] });
moral({ min: 10, max: 16 }, { id: 'mothers-purse', title: 'The Purse', text: () => 'Your mother\'s purse has $40 inside and your mother has turned her back.', choices: [
  { label: 'Take it', run: () => bad('$40. It weighed more than it should.', { soul: -3, money: 40 }) },
  { label: 'Leave it', run: () => meh('You left it. Nobody knew, which was the point.') },
  { label: 'Put in $20 of your own', run: p => (p.money >= 20 ? ok('Your mother found it and said nothing. She told the neighbors.', { soul: 3, money: -20 }) : meh('You had nothing to put in. The thought counted.')) },
] });
moral({ min: 9, max: 15 }, { id: 'bullied-friend', title: 'The Loner', ctx: () => castPupil('loner'), text: (p, c) => `${c.first}, the loner, is being laughed at. You are laughing too, a little.`, choices: [
  { label: 'Stop it', run: (p, c) => ok(`${c.first} did not say thanks. ${c.first} did not have to.`, { soul: 3, respect: -2 }, null, opEx(c, 15)) },
  { label: 'Join in', run: (p, c) => bad('The laugh was loud and short and got you nothing but a laugh.', { soul: -3, respect: 2 }, null, opEx(c, -15)) },
  { label: 'Walk off', run: () => meh('You walked off. The laughing followed.') },
] });

// ---------- the draw (11 section 1) ----------
const weighted = list => { let x = Math.random() * list.reduce((s, e) => s + e.weight, 0); for (const e of list) { x -= e.weight; if (x < 0) return e; } return list[list.length - 1]; };
function drawYear() {
  const out = [];
  if (P.age < 5 || P.age > 17) return out;
  P.seen = P.seen || {}; const seen = P.seen.story = P.seen.story || {};
  const ready = e => P.age >= e.min && P.age <= e.max && eventOk(EVENTS.find(x => x.id === e.id)) && !(seen[e.id] != null && P.age - seen[e.id] < (e.cooldown || 8));
  let fits = CHALLENGES.filter(ready);
  if (!fits.length) fits = CHALLENGES.filter(c => P.age >= c.min && P.age <= c.max && eventOk(EVENTS.find(x => x.id === c.id)));
  const games = [...new Set(fits.map(c => c.game))], fresh = games.filter(g => g !== P.lastGame), game = pick(fresh.length ? fresh : games);
  if (game) {
    const meta = weighted(fits.filter(c => c.game === game)), e = EVENTS.find(x => x.id === meta.id);
    P.lastGame = game; seen[meta.id] = P.age;
    out.push({ id: e.id, c: makeCtx(e) });
  }
  if (P.age >= 6 && chance(0.4)) { // one moral story, never the same twice within 8 years
    const m = MORALS.filter(x => P.age >= x.min && P.age <= x.max && !(seen[x.id] != null && P.age - seen[x.id] < 8));
    if (m.length) { const pickM = weighted(m), e = EVENTS.find(x => x.id === pickM.id); seen[e.id] = P.age; out.push({ id: e.id, c: makeCtx(e) }); }
  }
  return out;
}
