// Adult stories and echoes (docs/mvp/11 sections 5 and 6): the yearly opening from 18 when no world offer opened the year.
// Owner: B-B. Defines data and functions only; registers into EVENTS and YEAR_HOOKS at load.

const STORY_COOLDOWN = 8; // years before the same story may come again
const fill = t => (typeof t === 'string' && t.includes('{') ? (p, c) => t.replace(/\{(\w+)\}/g, (m, k) => (c[k] != null ? c[k] : m)) : t);
const A = (id, title, weight, when, text, choices, extra = {}) => ({ id, title, scene: true, story: true, weight, when, text: fill(text), choices, ...extra });
const known = () => (typeof living === 'function' ? living(x => x.met) : []);

EVENTS.push(
  A('first-rent', 'Three Months', 10, p => p.age === 18, 'The landlord wants three months, in cash, today. He has a clipboard and no sense of humor.', [
    { label: 'Pay $300', run: () => (P.money >= 300 ? meh('He counted it twice and gave you a receipt that mentions your mother.', { money: -300 }) : bad('You did not have it. He took the radio.', { respect: -1 })) },
    { label: 'Talk him down', run: p => (check(p.smarts, 50) ? ok('Twenty minutes, one sob story, one lie. He took half and thanked you.', { money: -100, smarts: 1 }) : bad('He had heard it before. From better liars.', { respect: -2 })) },
    { label: 'Disappear', run: () => meh('You moved out at night with everything you owned in a bag. It was a short list.', { soul: -1 }) },
  ]),
  A('wrong-wallet', 'The Wrong Wallet', 6, p => p.respect < 15 && p.age < 30, 'You lifted a wallet from a man with a very small gun. He says: "Return it, or work for me."', [
    { label: 'Return it', run: () => meh('He counted the bills, nodded, and took the gun back inside his coat. You exhaled for a week.', { respect: -1, soul: 1 }) },
    { label: 'Work for him', run: () => ok('He had a van and a list. The pay was real and the questions were none.', { money: 400, heat: 3, respect: 2 }) },
    { label: 'Run', run: p => (check(p.str, 45) ? ok('You were faster than a very small gun. Barely.', { respect: 2 }) : bad('He was faster than you thought.', { health: -rnd(2, 6), respect: -2 })) },
  ]),
  A('bar-bystander', 'A Fight at the Bar', 6, p => p.age >= 18, 'Two men are throwing chairs at a bar on the Strip. The till is open and nobody is watching it.', [
    { label: 'Join in', run: () => brawl('thug', 'a drunk', () => ok('You hit the right man at the right time. Free drinks for a month.', { respect: 3, health: -rnd(1, 4) }), () => bad('You hit the wrong man. He hit back.', { health: -rnd(3, 8), respect: -2 }), () => meh('You slipped out the side door.', { respect: -1 })) },
    { label: 'Break it up', run: p => (check(p.respect + 30, 50) ? ok('A raised voice, a raised hand, and the room remembered its manners.', { respect: 3, soul: 3 }) : bad('Nobody listened. A chair did.', { health: -rnd(2, 5) })) },
    { label: 'Take the till', run: () => ok('Two hundred dollars, a fast walk, no witnesses. Almost.', { money: 200, soul: -3, heat: 2 }) },
  ]),
  A('pawn-tip', 'A Hot Watch', 5, p => p.smarts >= 40 && p.age >= 18, 'The fence says the watch in the window is hot, and the police are asking about it. He lowers his voice. "Do you say so?"', [
    { label: 'Say nothing', run: () => meh('You nodded. Some things are better with a nod.') },
    { label: 'Buy it cheap', run: p => (p.money >= 150 ? ok('A hundred and fifty for a watch worth ten times that. You wear it on the inside of the wrist.', { money: -150, smarts: 1 }) : meh('You could not afford the nerve.')) },
    { label: 'Tell the police', run: () => meh('A detective wrote your name down with both hands. You are not sure which of you was pleased.', { soul: 3, heat: -2 }, '', { flag: { ratted: true } }) },
  ]),
  A('the-recruiter', 'An Opening', 7, p => !p.fam && !p.org && p.respect >= 10 && p.age >= 18 && p.age < 40, 'A friendly man at the diner mentions an opening, a car, and a favor. He pays for your coffee.', [
    { label: 'Hear him out', run: p => { const f = homeFam(); P.fam = { name: f, rank: 0, trust: 20, joined: p.age, jobs: 0, rankJobs: 0 }; computeStanding(); return { ...ok(`The favor was small. The handshake was not. You are now an Associate of the ${f} family.`, { respect: 4 }), tone: 'promoted' }; } },
    { label: 'Take the coffee only', run: () => meh('You drank the coffee. He left a card on the table. You left it there.') },
  ]),
  A('boss-birthday', 'A Present', 7, p => !!p.fam && p.age >= 18, "The boss's wife has a birthday. The crew is putting in for a present, and yours has to be bigger.", [
    { label: 'Give generously ($500)', run: () => (P.money >= 500 ? ok('A gold bracelet and a card in your own handwriting. Your name was said at the table.', { money: -500 }, '', { trust: 6 }) : meh('You gave what you had. It was noticed, politely.', {}, '', { trust: 1 })) },
    { label: 'Chip in like the rest', run: () => meh('A bottle of wine, one of seven. Nobody was offended.', { money: -60 }, '', { trust: 2 }) },
    { label: 'Skip it', run: () => bad('The boss noticed who was not in the photo.', {}, '', { trust: -4 }) },
  ]),
  A('press-man', 'A Quotable Quote', 5, p => p.respect >= 45, 'A reporter named {n} wants a quote. "Say something quotable and untrue."', [
    { label: 'Say something big', run: p => (check(p.smarts, 50) ? ok('"I am a businessman." The headline wrote itself, and so did the lawyer.', { respect: 3, heat: 3 }) : bad('You said the quiet part loudly.', { heat: 6, respect: -1 })) },
    { label: 'No comment', run: () => meh('"No comment." It ran as a full paragraph.', { respect: 1 }) },
  ], { ctx: () => ({ n: pick(FIRST_M.concat(FIRST_F)) }) }),
  A('betrayal-hint', 'Good Night', 7, p => standingNow(p) >= 4, 'A man you trusted says "good night" too carefully. Nobody else notices. You do.', [
    { label: 'Look into it', run: p => (check(p.smarts, 55) ? ok('A small lie, found. You moved a few things. Nothing happened, which was the point.', { smarts: 1 }) : meh('You found nothing, which is its own kind of worry.')) },
    { label: 'Confront him', run: () => meh('He laughed. The laugh was the wrong length.', { respect: 1, soul: -1 }) },
    { label: 'Ignore it', run: () => meh('You told yourself you were tired. That was true, too.') },
  ]),
  A('kid-with-a-gun', 'A Teenager in the Hallway', 5, p => p.respect >= 70, 'A teenager points a gun at you in your own hallway. His hand is shaking more than yours is.', [
    { label: 'Talk him down', run: p => (check(p.smarts + p.respect / 2, 70) ? ok('Ten minutes. A glass of water. He left crying and without the gun.', { soul: 5, respect: 3 }) : bad('Words were not enough.', { health: -rnd(5, 15) })) },
    { label: 'Disarm him', run: () => brawl('kid', 'the teenager', () => ok('It took one move and a lot of regret.', { respect: 2 }), () => bad('He was quicker than he looked.', { health: -rnd(5, 15) }), () => meh('You backed out of your own hallway.')) },
    { label: 'Shoot first', run: () => bad('It was over before the argument. It is not over.', { soul: -10, heat: 15, respect: -3 }, '', { deed: { kind: 'killed', size: 2 }, rec: [{ what: 'Shooting', weight: 3 }] }) },
  ]),
  A('last-card-game', 'The Last Game', 6, p => p.age >= 65, 'The old men of Crown Hill play a last card game. The stakes are who gets buried first.', [
    { label: 'Sit down', run: () => ok('You lost nothing but the hand. Everyone laughed the whole way through.', { soul: 3 }) },
    { label: 'Watch', run: () => meh('You watched, and understood what they were really playing for.') },
  ]),
  A('grandchild-question', 'Were You a Good Man?', 6, p => p.age >= 55, 'A child at the table asks if you were a good man. The table goes quiet in a way that is not polite.', [
    { label: 'Tell the truth', run: p => meh(p.soul >= 20 ? '"Mostly." Nobody doubted it.' : p.soul <= -20 ? '"No." The child nodded as if this was already known.' : '"Some days." That is the honest answer in this city.', { soul: 1 }) },
    { label: 'Lie', run: () => meh('"Yes." The child believed it. Nobody else did.', { soul: -1 }) },
  ]),
  A('rewrite-the-will', 'The Will', 5, p => p.money > 20000 && p.age >= 50, 'A lawyer asks whom to leave it to. The pen waits.', [
    { label: 'The city', run: () => meh('The lawyer wrote "the city" and looked at you the way one looks at a very long joke.', { soul: 2 }) },
    { label: 'The church', run: () => meh('Father Aurelio will be surprised, and well-funded.', { soul: 3 }) },
    { label: 'The nephew', run: () => meh('A good boy, mostly.') },
    { label: 'Nobody', run: () => meh('The lawyer wrote "nobody". It was the shortest will of his career.') },
  ]),
  // Echoes (6): rare, only when something stored matches; each fires once.
  A('reunion-25', 'Class Reunion', 0, p => p.age === 25, 'Class reunion at the Iron Bear, because nothing else would take the bill. {k} is a {r1}, {m} is a {r2}, {d} is dead. The cake is excellent.', [{ label: 'Raise a glass', run: () => ok('You raised it. Everybody did. For a minute the old yard was a place again.', { soul: 2 }) }],
    { echo: true, ctx: () => { const l = typeof living === 'function' ? living(x => x.role !== 'teacher').slice(0, 2) : []; return { k: (l[0] || { first: 'Marco' }).first, m: (l[1] || { first: 'Dino' }).first, r1: (l[0] || { role: 'clerk' }).role, r2: (l[1] || { role: 'cop' }).role, d: pick(FIRST_M) }; } } ),
  A('old-class-photo', 'The Class Photo', 0, p => p.age >= 30 && typeof people === 'function' && people(x => x.alive === false && x.role === 'pupil').length >= 1, 'You find the old class photo in a drawer. Some of the seven are dead, or politicians.', [{ label: 'Keep it', run: () => meh('You put it back, face down.', { soul: 1 }) }], { echo: true }),
  A('mother-calls', 'A Sunday Call', 0, p => p.age >= 30 && p.age < 70, 'Your mother calls on a Sunday, which only means two things. This is the other one.', [{ label: 'Listen', run: () => ok('She talked about the weather and the neighbors for an hour. It was the best hour of the month.', { soul: 3 }) }], { echo: true }),
);

// The opening of a year from 18: an echo now and then, otherwise a weighted story; never in prison, never twice within 8 years.
function pickStory() {
  const seen = P.seen.story = P.seen.story || {};
  if (P.age < 18 || P.state === 'prison' || P.pending.length) return;
  const stage = e => e.story && eventOk(e) && (seen[e.id] == null || (!e.echo && P.age - seen[e.id] >= STORY_COOLDOWN));
  const echo = EVENTS.filter(e => e.echo && stage(e) && seen[e.id] == null);
  let e = P.age === 18 && seen['first-rent'] == null ? EVENTS.find(x => x.id === 'first-rent') : echo.length && chance(0.4) ? pick(echo) : null;
  if (!e) {
    const pool = EVENTS.filter(x => x.story && !x.echo && stage(x));
    const total = pool.reduce((s, x) => s + x.weight, 0);
    if (!pool.length || chance(0.25)) return; // some years carry only the beat
    let r = Math.random() * total;
    e = pool.find(x => (r -= x.weight) < 0) || pool[0];
  }
  seen[e.id] = P.age;
  P.pending.push({ id: e.id, c: makeCtx(e) });
}
registerHook('openYear', pickStory);
