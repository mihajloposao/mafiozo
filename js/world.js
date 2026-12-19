// The living world: families, tension, deeds, the hit check, offers, year beats from the news (docs/mvp/10).
// Owner: B-B (moved over from B-A). People age and die in people.js (tickPeople); this file runs after it each Age +1.
// Defines data and functions only; registers into EVENTS and YEAR_HOOKS at load.

const FAMS = () => (typeof FAMILIES !== 'undefined' ? FAMILIES : ['Moretti', 'Volkov', 'Delacroix', 'Castellano']);
const pairKey = (a, b) => [a, b].sort().join('-');
const homeFam = () => { const h = typeof DISTRICT_HOME !== 'undefined' ? DISTRICT_HOME[P.district] : null; return h ? h[0] : FAMS()[0]; };
const don = f => (typeof living === 'function' ? living(x => x.fam === f && x.role === 'don')[0] : null);

function ensureWorld(p = P) {
  const w = p.world;
  if (w.fam) return w;
  w.fam = {}; w.tension = {}; w.econ = 'normal'; w.climate = 'calm'; w.climateLeft = rnd(2, 4); w.deeds = []; w.offers = {}; w.news = []; w.cross = { taken: [], last: -9 };
  for (const f of FAMS()) w.fam[f] = { power: 3, boss: null, mood: 'calm', anger: 0, eye: 0, war: null };
  const fs = FAMS();
  for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) w.tension[pairKey(fs[i], fs[j])] = 0;
  return w;
}
// Climate reaches the law as a number (03): watchful lowers every heat edge by 5, crackdown by 10.
const climateShift = () => ({ watchful: 5, crackdown: 10 }[(P.world && P.world.climate)] || 0);

function famPower(f) {
  const paying = typeof territoryOf === 'function' ? territoryOf(f).length : 2, members = typeof living === 'function' ? living(x => x.fam === f).length : 4;
  return clamp(Math.round(1 + 0.5 * paying + members / 8), 1, 10);
}

// ---------- deeds (10 3.4): counters of what the player did, six years, never stored on a person ----------
function recordDeed(d) {
  const w = ensureWorld(), size = d.size || 1, pl = d.place && typeof placeById === 'function' ? placeById(d.place) : null, st = pl && typeof cityOf === 'function' ? cityOf(pl.id) : null;
  const fam = d.fam || (st && st.prot && st.prot !== 'player' && st.prot !== 'police' ? st.prot : null);
  const rec = { ...d, fam, age: P.age, size, tier: pl ? pl.tier : 0, paying: !!(st && st.pays && fam), used: false };
  w.deeds.push(rec);
  const owner = st && st.owner && typeof person === 'function' ? person(st.owner) : null;
  const bump = (f, k, n) => { if (f && w.fam[f]) w.fam[f][k] = clamp(w.fam[f][k] + n); };
  if (d.kind === 'robbed') { if (owner && typeof shift === 'function') shift(owner, -25); bump(fam, 'anger', 10 * size); if (pl && pl.tier >= 3) { bump(fam || homeFam(), 'eye', 10); FAMS().forEach(f => f !== fam && bump(f, 'eye', 5)); } }
  else if (d.kind === 'extorted') { if (owner && typeof shift === 'function') shift(owner, -15); bump(fam, 'anger', 6 * size); }
  else if (d.kind === 'killed') bump(fam || homeFam(), 'anger', 25);
  else if (d.kind === 'fightwon') bump(homeFam(), 'eye', 8 * size);
  else if (d.kind === 'ratted') FAMS().forEach(f => { w.fam[f].eye = 0; w.fam[f].anger = Math.max(w.fam[f].anger, 40); });
  if (w.deeds.length > 40) w.deeds.shift();
}
const onDeed = recordDeed; // core.js applyEx calls this

// ---------- the hit check (10 8.3): the one place an attempt on the player is rolled ----------
// reason: 'anger' | 'rat' | 'drop' | 'coup' | 'defect'; base overrides the chance. Queues the `hit` event; returns true if it did.
function hitCheck(fam, reason, base) {
  ensureWorld();
  const p = base != null ? base : (P.world.fam[fam] ? P.world.fam[fam].anger : 50) / 450;
  if (P.age < 18 || (P.cool.hit || 0) > P.age || P.pending.some(e => e.id === 'hit') || !chance(p)) return false;
  P.cool.hit = P.age + 4; // one attempt in five years at most
  P.pending.push({ id: 'hit', c: { fam, reason, first: pick(FIRST_M), last: pick(LAST), gun: pick(['a knife in the Narrows', 'a bullet from a passing car', 'a rooftop rifle', 'a blow in a stairwell', 'poisoned grappa at a wedding', 'a bomb under the car']) } });
  return true;
}

// ---------- the yearly tick (10 2) ----------
const news = (text, weight = 1) => { P.world.news.unshift({ text, weight, age: P.age }); P.world.news.length = Math.min(P.world.news.length, 12); };
registerHook('worldTick', () => {
  if (P.age < 5) return;
  const w = ensureWorld();
  const fs = FAMS();
  // decay and expiry
  for (const f of fs) { w.fam[f].anger = Math.max(0, w.fam[f].anger - 5); w.fam[f].eye = Math.max(0, w.fam[f].eye - 3); }
  w.deeds = w.deeds.filter(d => P.age - d.age <= 6);
  const fresh = [];
  // families: succession, mood, one action each
  for (const f of fs) {
    const st = w.fam[f], boss = don(f);
    if (boss && st.boss && st.boss !== boss.id) { st.mood = 'hungry'; news(`A new Don sits at the head of the ${typeof clan === 'function' ? clan(f) : f}. The funeral was big.`, 3); if (P.fam && P.fam.name === f) { fresh.push('succession'); } }
    st.boss = boss ? boss.id : st.boss;
    if (st.mood === 'calm' && st.power < famPower(f)) st.mood = 'calm';
    if (st.anger >= 40) st.mood = 'angry'; else if (st.mood === 'angry') st.mood = 'calm';
    const roll = Math.random() * 100, [e, s, q] = { calm: [15, 30, 35], hungry: [40, 65, 90], angry: [10, 20, 80] }[st.mood];
    if (roll < e) {
      const places = typeof PLACES !== 'undefined' ? PLACES.filter(pl => pl.tier >= 1 && pl.tier <= 3 && !pl.tags.includes('p2') && cityOf(pl.id).state === 'open' && !cityOf(pl.id).prot) : [];
      if (places.length) { const pl = pick(places), c = cityOf(pl.id); c.prot = f; c.pays = true; st.mood = 'calm'; news(`The ${typeof clan === 'function' ? clan(f) : f} took ${pl.name}. Nobody is saying it loud.`, 2); }
    } else if (roll < s) { /* squeeze: a quiet year for the street */ }
    else if (roll < q) {
      const other = pick(fs.filter(x => x !== f)), k = pairKey(f, other); w.tension[k] = Math.min(8, w.tension[k] + 2);
      news(`${w.tension[k] >= 6 ? 'Shots on the docks' : 'A quarrel on a street corner'}: the ${typeof clan === 'function' ? clan(f) : f} and the ${typeof clan === 'function' ? clan(other) : other}.`, w.tension[k] >= 6 ? 3 : 1);
      if (typeof living === 'function' && chance(0.25)) { const sol = living(x => x.fam === f && x.role === 'soldier')[0]; if (sol) diePerson(sol, 'violent'); }
    }
  }
  for (const k in w.tension) w.tension[k] = Math.max(0, w.tension[k] - 1);
  for (const f of fs) { w.fam[f].power = famPower(f); if (w.fam[f].anger >= 60) hitCheck(f, 'anger'); }
  if (standingNow(P) >= 3 && P.heat >= 50) hitCheck(pick(fs), 'heat', 0.08); // a name this loud sells the contract to someone
  // climate
  if (--w.climateLeft <= 0) {
    const r = Math.random(), crack = P.world.deeds.some(d => d.size >= 3) || P.tally.prison > 0;
    w.climate = r < 0.5 ? 'calm' : r < 0.85 || !crack ? 'watchful' : 'crackdown'; w.climateLeft = rnd(2, 4);
    if (w.climate !== 'calm') news(w.climate === 'crackdown' ? 'The commissioner announced a crackdown. The newspapers printed it twice.' : 'Extra patrols on the Strip. The pickpockets took the night off.', 2);
  }
  if (fresh.includes('succession') && typeof queueSuccession === 'function' && P.fam) queueSuccession();
  // the log: a consequence of the player's own deed (10 8.1), else the best news
  let line = null;
  if (P.age >= 18 && P.age <= 28) {
    const d = w.deeds.find(x => !x.used && P.age - x.age >= 1 && P.age - x.age <= 5 && x.place);
    if (d) {
      d.used = true;
      const pl = placeById(d.place), own = cityOf(pl.id).owner && person(cityOf(pl.id).owner);
      line = own ? `${own.first}, whose ${pl.name.replace(/^The /, '')} you ${d.kind === 'robbed' ? 'robbed' : 'leaned on'}, ${pick(['still checks the lock twice', 'put up a second camera', 'tells the story at every wedding'])}.` : null;
    }
  }
  if (!line && w.news.length && w.news[0].age === P.age) line = w.news.slice(0, 2).sort((a, b) => b.weight - a.weight)[0].text;
  const seen = P.seen.beatMem || (P.seen.beatMem = {});
  if (line && !(seen[line] != null && P.age - seen[line] < 6)) { seen[line] = P.age; note(line, 'beat'); P.seen.worldBeat = P.age; }
  pickOffer();
});

// ---------- offers (10 4): at most one a year, each caused by a deed or a state ----------
const OFFERS = [];
function offer(id, o) { OFFERS.push({ id, cooldown: 3, ...o }); }
const recent = (kind, yrs = 2) => P.world.deeds.filter(d => d.kind === kind && P.age - d.age <= yrs).sort((a, b) => b.age - a.age)[0];
const askers = () => (typeof living === 'function' ? living(x => x.met && x.op >= 40 && !['pupil', 'kid'].includes(x.role) && !x.asked) : []);

offer('notice-ring', { cooldown: 4, when: () => { const d = recent('fightwon'); return !P.fam && d && P.respect >= 10 && P.world.fam.Volkov.eye >= 8 ? {} : null; } });
offer('notice-score', { when: () => { const d = recent('robbed'); return !P.fam && d && d.tier >= 2 ? { fam: d.fam || homeFam(), place: d.place } : null; } });
offer('protection-call', { when: () => {
  if (!(P.fam || P.respect >= 25) || typeof PLACES === 'undefined') return null;
  const pl = PLACES.find(x => x.type === 'shop' && x.tier <= 2 && cityOf(x.id).state === 'open' && !cityOf(x.id).prot && knowsPlace(x.id));
  return pl ? { place: pl.id, fam: homeFam() } : null;
} });
offer('visit-from-protector', { cooldown: 5, when: () => { const d = recent('robbed', 1); return d && d.paying && (d.size || 1) >= 2 && !d.met ? (d.met = true, { fam: d.fam, place: d.place, tier: d.tier || 1 }) : null; } });
offer('old-friend', { cooldown: 5, when: () => { const x = askers()[0]; return x && P.age >= 20 ? { pid: x.id } : null; } });
offer('old-grudge', { cooldown: 6, when: () => { const x = typeof living === 'function' ? living(x => x.met && x.op <= -60 && x.pow >= 35 && !x.asked)[0] : null; return x ? { pid: x.id } : null; } });
offer('hit-warning', { cooldown: 6, when: () => { const f = FAMS().find(k => P.world.fam[k].anger >= 60); return f ? { fam: f } : null; } });
for (const [i, line] of ['The bakery on Crown Hill is hiring quiet men.', 'A fence on the Strip pays cash and forgets faces.', 'Nobody owns the Narrows yet. Two kids you know are asking who should.'].entries()) {
  offer(`crossroads-${i + 1}`, { cooldown: 99, when: () => (P.age >= 17 && P.age <= 19 && P.dir === 'none' && !P.fam && P.world.cross.last < P.age && !P.world.cross.taken.includes(i + 1) ? { door: i + 1, line } : null) });
}

function pickOffer() {
  const w = P.world;
  if (P.age < 17 || P.state === 'prison' || P.pending.some(e => OFFERS.some(o => o.id === e.id))) return;
  const open = OFFERS.filter(o => P.age - (w.offers[o.id] == null ? -99 : w.offers[o.id]) >= o.cooldown);
  const order = open.sort(() => Math.random() - 0.5); // freshest-deed ordering is for later; any holding trigger may open
  for (const o of order) {
    const c = o.when();
    if (!c) continue;
    w.offers[o.id] = P.age;
    if (o.id.startsWith('crossroads')) w.cross.last = P.age;
    P.pending.push({ id: o.id, c: { first: pick(FIRST_M), last: pick(LAST), ...c } });
    return;
  }
}

const famName = f => (typeof clan === 'function' ? clan(f) : f);
const placeNm = id => (typeof placeById === 'function' && placeById(id) ? placeById(id).name : 'the corner shop');
const askPerson = c => (typeof person === 'function' ? person(c.pid) : null);
EVENTS.push(
  { id: 'notice-ring', title: 'Come Friday', scene: true, offer: true, when: () => true,
    text: 'The Volkov lieutenant from the Iron Bear watched you in that fight. "You hit like a man with a debt. Come Friday."',
    choices: [
      { label: 'Come Friday', run: () => { P.pending.unshift({ id: 'ring', c: makeCtx(EVENTS.find(e => e.id === 'ring'), { fam: 'Volkov' }) }); return meh('You showed up on Friday. The room was already loud.'); } },
      { label: 'Ask what it pays', run: () => { P.pending.unshift({ id: 'ring', c: makeCtx(EVENTS.find(e => e.id === 'ring'), { fam: 'Volkov' }) }); return meh('"A hundred now, more if you last." You took the hundred.', { money: 100 }); } },
      { label: 'Not interested', run: () => { P.world.fam.Volkov.eye = Math.max(0, P.world.fam.Volkov.eye - 5); return meh('The lieutenant shrugged. "The door is a door."'); } },
    ] },
  { id: 'notice-score', title: 'A Quiet Conversation', scene: true, offer: true, when: () => true,
    text: (p, c) => `A man from the ${famName(c.fam)} is sitting in your corner of the diner, which is not an accident. "Word is you cleaned out ${placeNm(c.place)}. Come work for people who say thank you."`,
    choices: [
      { label: 'Join as an Associate', run: (p, c) => { if (p.fam) return meh('You already answer to somebody.'); P.flags.offerJoin = true; const r = joinFamily(c.fam, 'You shook his hand.'); computeStanding(); return { ...r, tone: 'promoted' }; } },
      { label: 'Ask for money instead', run: (p, c) => { P.world.fam[c.fam].eye = clamp(P.world.fam[c.fam].eye + 8); return meh('"Five hundred, then. Do not spend it all in one bar."', { money: 500 }); } },
      { label: 'Decline', run: (p, c) => { P.world.fam[c.fam].eye = Math.max(0, P.world.fam[c.fam].eye - 3); return meh('He finished his coffee and left a tip. A real one.'); } },
    ] },
  { id: 'protection-call', title: 'An Envelope Under the Coffee', scene: true, offer: true, when: () => true,
    text: (p, c) => `The owner of ${placeNm(c.place)} puts coffee in front of you and an envelope under it. "The ${famName(c.fam)} say they protect me. They also say the price went up."`,
    choices: [
      { label: 'Take the job', run: (p, c) => ok('You took the envelope and the street. It is a racket now, and a small one.', { soul: -2, respect: 1 }, '', { assets: { rackets: '+' + c.place }, city: { [c.place]: { prot: 'player', pays: true } } }) },
      { label: 'Tell the family', run: (p, c) => { P.world.fam[c.fam].eye = clamp(P.world.fam[c.fam].eye + 6); return meh('The family sent a man with a thank-you and a bruise for the owner.', { soul: -2 }); } },
      { label: 'Refuse', run: () => meh('You drank the coffee and left the envelope. The owner looked relieved and ashamed.', { soul: 2 }) },
    ] },
  { id: 'visit-from-protector', title: 'This Was Ours', scene: true, offer: true, when: () => true,
    text: (p, c) => `A capo from the ${famName(c.fam)} looks at the broken lock of ${placeNm(c.place)} and then at you. "This was ours."`,
    choices: [
      { label: p => 'Pay up', run: (p, c) => { const n = 800 * (c.tier || 1); if (p.money < n) return bad(`You could not find ${cash(n)}. The capo wrote it down.`, { respect: -3 }); P.world.fam[c.fam].anger = Math.max(0, P.world.fam[c.fam].anger - 15); return meh(`${cash(n)} changed hands. The capo called it a misunderstanding.`, { money: -n }); } },
      { label: 'Fight', run: (p, c) => { P.world.fam[c.fam].anger = clamp(P.world.fam[c.fam].anger + 20); return brawl('thug', 'the capo\'s man', () => ok('He went down in the street. The family will not forget it.', { respect: 5 }), () => bad('You lost, and the lock got fixed on your dime.', { health: -rnd(3, 8), respect: -2 }), () => bad('You ran, and everyone watched.', { respect: -4 })); } },
      { label: 'Run', run: () => bad('You left the district for a week. The story arrived first.', { respect: -4 }) },
    ] },
  { id: 'old-friend', title: 'Remember Me?', scene: true, offer: true, when: () => true,
    text: (p, c) => { const x = askPerson(c); return `${x ? x.name : 'An old face'}, who shared a classroom with you, is now ${x ? 'a ' + x.role : 'somebody'}. "You remember me? Of course you do. I have a favor."`; },
    choices: [
      { label: 'Help', run: (p, c) => { const x = askPerson(c); if (x) { x.asked = true; shift(x, 25); } return ok('You did the favor. It cost an afternoon and bought a friend.', { soul: 2, respect: 1 }); } },
      { label: 'Ask for a favor back', run: (p, c) => { const x = askPerson(c); if (x) x.asked = true; return check(p.smarts, 50) ? ok('Fair is fair. You left with a promise and a phone number.', { money: rnd(200, 500) }) : meh('"We will see." That is what a no sounds like in a good suit.'); } },
      { label: 'Refuse', run: (p, c) => { const x = askPerson(c); if (x) { x.asked = true; shift(x, -15); } return meh('The old friend nodded slowly. Old friends keep long lists.'); } },
    ] },
  { id: 'old-grudge', title: 'Payback', scene: true, offer: true, when: () => true,
    text: (p, c) => { const x = askPerson(c); return `${x ? x.name : 'Somebody'}, the one you hit in the third grade, is now ${x ? 'a ' + x.role : 'someone'}. "I never forgot. I did get better at math."`; },
    choices: [
      { label: 'Pay $500', run: (p, c) => { const x = askPerson(c); if (x) x.asked = true; if (p.money < 500) return bad('You did not have it. He smiled like a man with a long memory and a longer ledger.', { respect: -2 }); if (x) shift(x, 10); return meh('Five hundred dollars for a grudge. Cheap, as grudges go.', { money: -500 }); } },
      { label: 'Smooth-talk', run: (p, c) => { const x = askPerson(c); if (x) x.asked = true; const r = typeof persuade === 'function' ? persuade(x, 'favor') : { ok: chance(0.5) }; if (r.ok) { if (x) shift(x, 30); return ok('You talked. He laughed in the wrong places, then in the right ones. Whatever it was, it is over.', { respect: 1 }); } return bad('You talked too long and said too little.', { respect: -2 }); } },
      { label: 'Fight', run: (p, c) => { const x = askPerson(c); if (x) x.asked = true; return brawl(x && typeof fighterFrom === 'function' ? fighterFrom(x) : 'thug', x ? x.first : 'the grudge', () => ok('You settled it behind a bar. Third grade, round two.', { respect: 4 }), () => bad('He did get better at math. And at this.', { health: -rnd(3, 8), respect: -3 }), () => bad('You walked out. The grudge stayed.', { respect: -3 })); } },
    ] },
  { id: 'hit-warning', title: 'A Dead Fish', scene: true, offer: true, when: () => true,
    text: (p, c) => `A dead fish arrives at your door, wrapped in the ${famName(c.fam)}'s newspaper. The neighbor says it was delivered by a polite man.`,
    choices: [
      { label: 'Pay $2,000', run: (p, c) => { if (p.money < 2000) return bad('You did not have it. The fish was only the first message.', { respect: -2 }); P.world.fam[c.fam].anger = Math.max(0, P.world.fam[c.fam].anger - 30); return meh('An envelope went one way and a quieter year the other.', { money: -2000 }); } },
      { label: 'Leave the district', run: (p, c) => { P.world.fam[c.fam].anger = Math.max(0, P.world.fam[c.fam].anger - 20); return meh('You spent a year on a cousin\'s couch in another district. The anger cooled a little.', { respect: -3 }); } },
      { label: 'Be ready', run: () => meh('You started carrying something heavy. It did not make the nights easier.', { soul: -2 }) },
    ] },
  { id: 'hit', title: 'The Wrong Street', scene: true, when: () => true,
    ctx: p => ({ gun: pick(['a knife in the Narrows', 'a bullet from a passing car', 'a rooftop rifle', 'a blow in a stairwell', 'poisoned grappa at a wedding', 'a bomb under the car']) }),
    text: (p, c) => `Two men step out of a car on a quiet street. One of them knows your name. ${c.reason === 'rat' ? 'The word "rat" comes up.' : 'It is business, and not yours.'}`,
    choices: [
      { label: 'Fight', run: (p, c) => brawl('thug', 'the gunman', () => ok('You came out of it breathing. They will send better ones, but not this month.', { respect: 6 }), () => ({ ...bad('Two against one was not a fight. It was a lesson.', { health: -rnd(15, 40), respect: -4 }, `Killed by ${famName(c.fam)} hired hands: ${c.gun}`), ex: { scar: 5 } }), () => bad('You ran, and one of them was faster.', { health: -rnd(8, 25) }, `Cut down running from the ${famName(c.fam)}: ${c.gun}`)) },
      { label: 'Run', run: (p, c) => (check((p.str + p.smarts) / 2 + 10, 55) ? meh('Three alleys, a fence and a laundry line. They did not follow.', { respect: -2 }) : { ...bad('The alley was a dead end. The rest was loud.', { health: -rnd(10, 30) }, `Cornered in an alley by the ${famName(c.fam)}: ${c.gun}`), ex: { scar: 5 } }) },
    ] },
  ...[1, 2, 3].map(i => ({ id: `crossroads-${i}`, title: ['A Quiet Job', 'A Man on the Strip', 'Two Kids on the Corner'][i - 1], scene: true, offer: true, when: () => true,
    text: (p, c) => c.line, hint: 'Nothing is locked by choosing.',
    choices: [
      { label: ['Ask about it', 'Look him up', 'Hear them out'][i - 1], run: (p, c) => {
        P.world.cross.taken.push(i);
        if (i === 1) { P.nudge = 'The families are listening for new names. Seek one out.'; return meh('A man at the bakery says nothing for a long time, then names a family. A first door.', { respect: 1 }); }
        if (i === 2) { const pl = typeof learnRumourPlace === 'function' ? learnRumourPlace('shop', 'pawn') : null; P.nudge = 'The fence pays cash and forgets faces. Try a pocket.'; return meh(`${pl ? pl.name : 'A pawn shop'} is the place. Cash, no questions, a forgettable face.`, { smarts: 1 }); }
        P.nudge = 'The Narrows has no owner. Squeeze a shop, or recruit.'; return meh('The Narrows has no boss. Two kids want one. Neither says who.', { respect: 1 });
      } },
      { label: 'Not for me', run: () => meh('You shook your head. The offer was not offended. Offers rarely are.') },
    ] })),
);

// The strongest family's power (1-10), from the living world; the top of an own organization must beat it (05).
const strongestFamilyPower = () => { const w = ensureWorld(); return Math.max(...FAMS().map(f => w.fam[f].power || 1)); };
