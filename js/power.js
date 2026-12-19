// Power: computed standing, solo rungs, own organization (found, crew, claim, tasks), the chair, the falls (docs/mvp/05).
// Owner: B-B. Defines data and functions only; registers into MOVES, EVENTS or YEAR_HOOKS at load.
// Guarded against files that may be missing: person()/npc() (people.js), hitCheck (world.js), families.js state (P.fam).

const hookFirst = (name, fn) => (YEAR_HOOKS[name] = YEAR_HOOKS[name] || []).unshift(fn); // runs before hooks loaded later
const CREW_WAGE = 1500;
const crewList = () => (P.org ? P.org.crew : []);
const crewCap = () => 4 + 3 * (P.org ? P.org.tier : 0);
const heldPlaces = () => (P.org ? P.org.places.map(id => PLACES.find(x => x.id === id)).filter(Boolean) : []);
// Recognized (05): the city has noticed the organization; set once at 5+ places and respect 50+, and it stays.
const recognizedNow = p => { if (!p.flags.recognized && p.org && p.org.places.length >= 5 && p.respect >= 50) { p.flags.recognized = true; note('The families stopped pretending not to know your name. A man in a good coat left a message.', 'good'); } return !!p.flags.recognized; };
const districtsOf = list => new Set(list.map(pl => pl.district)).size;
const orgPower = () => clamp(Math.round(1 + 0.5 * heldPlaces().length + crewList().length / 8), 1, 10);

// ---------- standing is computed (05 1) ----------
const SOLO_NAMES = ['', 'Small-timer', 'Hustler', 'Operator', 'Outlaw', 'the Ghost'];
const OWN_NAMES = ['', 'Crew founder', 'Crew boss', 'Gang boss', 'Head of a Family', 'Don of Velmora'];
function soloRung(p) {
  const t = p.tally, R = recordScore(p), jobs = t.jobs || 0, rack = p.assets.rackets.length + p.assets.stakes.length;
  const sentenced = p.flags.lastSentence != null && p.age - p.flags.lastSentence < 5;
  let n = 0;
  if (jobs >= 1 || (p.dossiers.criminal || []).length) n = 1;
  if (n >= 1 && p.respect >= 15 && t.peak >= 5000 && jobs >= 3) n = 2;
  if (n >= 2 && p.respect >= 35 && p.money >= 30000 && rack >= 1 && (t.bestTier || 0) >= 3) n = 3;
  if (n >= 3 && p.respect >= 60 && jobs >= 8 && p.money >= 150000 && ((t.bestTier || 0) >= 5 || p.flags.bank)) n = 4;
  if (n >= 4 && p.respect >= 80 && p.money >= 500000 && jobs >= 14 && R <= 6 && p.heat < 25 && !sentenced) n = 5;
  return n;
}
function ownTier(p) {
  const o = p.org;
  if (!o) return 0;
  const crew = o.crew.length, held = heldPlaces(), d = districtsOf(held);
  let n = crew >= 2 ? 1 : 0;
  if (n >= 1 && crew >= 4 && held.length >= 2) n = 2;
  if (n >= 2 && crew >= 8 && held.length >= 5 && d >= 2) n = 3;
  if (n >= 3 && crew >= 10 && held.length >= 8 && d >= 3 && recognizedNow(p)) n = 4;
  if (n >= 4 && held.length >= 11 && crew >= 14 && (typeof strongestFamilyPower !== 'function' || orgPower() >= strongestFamilyPower())) n = 5;
  return n;
}
// Runs before the year opens and after a promotion. A rung is lost only after two year ends of failing it (the Ghost at once).
function computeStanding() {
  if (P.fam) { P.dir = 'inside'; P.standing = P.fam.rank + 1; return; }
  P.dir = P.org ? 'own' : P.standing > 0 || P.tally.jobs ? 'solo' : 'none';
  const target = P.org ? ownTier(P) : soloRung(P), names = P.org ? OWN_NAMES : SOLO_NAMES;
  if (P.org) P.org.tier = Math.max(1, target);
  if (target > P.standing) { setStanding(target); P.flags.miss = 0; note(`The street has a new word for you: ${names[target]}.`, 'good'); }
  else if (P.standing === 5 && !P.org && (recordScore() > 6 || P.heat >= 50 || target < 5)) { setStanding(target); note('The Ghost became a man again: someone noticed.', 'bad'); }
  else if (target < P.standing) {
    P.flags.miss = (P.flags.miss || 0) + 1;
    if (P.flags.miss >= 2) { P.flags.miss = 0; setStanding(P.standing - 1); note(`You slipped a rung. The street calls you ${names[P.standing] || 'nobody'} now.`, 'bad'); }
  } else P.flags.miss = 0;
}
hookFirst('openYear', computeStanding);

// ---------- income and wages: before the living cost is taken ----------
hookFirst('moneyTick', () => {
  const half = P.state === 'prison' ? 0.5 : 1;
  let income = 0;
  for (const pl of heldPlaces()) income += placePay(pl.tier || 1);
  for (const id of P.assets.rackets) { const pl = PLACES.find(x => x.id === id); if (pl && !(P.org && P.org.places.includes(id))) income += racketPay ? racketPay(pl.tier || 1) : 500; }
  for (const id of P.assets.stakes) { const pl = PLACES.find(x => x.id === id); if (pl) income += 350 * (pl.tier || 1); }
  income = Math.round(income * half);
  const wages = crewList().length * CREW_WAGE;
  if (!income && !wages) return;
  const paid = Math.min(wages, P.money + income);
  P.money += income - paid;
  P.ym = Object.assign(P.ym || {}, { income, wages: paid, owed: wages });
  if (paid < wages) crewList().forEach(id => { const w = typeof person === 'function' ? person(id) : null; if (w && w.crew) w.crew.loyalty = clamp(w.crew.loyalty - 15); });
  const racks = P.assets.rackets.length + Math.max(0, heldPlaces().length - 3) * 0.5;
  if (racks && P.age > 12) P.heat = clamp(P.heat + Math.round(racks));
  recordTick();
});

// ---------- crew (05 3.2) ----------
function crewApply(ex) {
  const o = P.org;
  for (const id of ex.add || []) {
    if (o) { if (o.crew.length >= crewCap()) continue; if (!o.crew.includes(id)) o.crew.push(id); }
    const w = typeof person === 'function' ? person(id) : null;
    if (w) w.crew = { loyalty: clamp(Math.round(50 + (w.op || 0) / 2)), wage: CREW_WAGE, since: P.age };
  }
  for (const id of ex.remove || []) if (o) o.crew = o.crew.filter(x => x !== id);
  if (o) recordTick();
}
// A crew member's yearly drift: loyalty under 20 risks leaving.
registerHook('worldTick', () => {
  if (!P.org) return;
  for (const id of [...P.org.crew]) {
    const w = typeof person === 'function' ? person(id) : null;
    if (w && w.alive === false) { crewApply({ remove: [id] }); note(`${w.name} is gone. The crew is smaller.`, 'bad'); }
    else if (w && w.crew && w.crew.loyalty < 20 && chance(0.3)) { crewApply({ remove: [id] }); note(`${w.name} walked out with a grudge and a good memory for faces.`, 'bad'); }
  }
});

// ---------- the organization moves ----------
const ORG = { menu: 'crime', group: 'org', tab: 'org', slot: 'small', count: 1, ages: [18, 99], price: {} };
const FALLBACK_ORG_NAMES = ['The Narrows Boys', 'Quay Street Syndicate', 'The Saltmarsh Union', 'Southside Associates', 'The Crown Hill Club', 'Harbor Light Society'];
const friendsOf = () => (typeof knownFriends === 'function' ? knownFriends().filter(w => w.op >= 25) : []);

// A place the crew can take: known, open, small enough, nobody's tax (a family's place is a war act).
function claimable() {
  const base = pl => pl && pl.tier >= 1 && pl.tier <= 2 + (P.org ? P.org.tier : 1) && placeOpen(pl.id) && !pl.tags.includes('p2') && !(P.org && P.org.places.includes(pl.id));
  const ok = pl => base(pl) && !cityOf(pl.id).prot;
  const sitdown = pl => base(pl) && P.org && P.org.tier >= 2 && famOf(pl) && cityOf(pl.id).prot !== 'police'; // a family's place: a sit-down or a fight, not a wall
  const known = knownPlaces().filter(ok);
  if (known.length) return known;
  for (let i = 0; i < 12 && typeof learnRumourPlace === 'function'; i++) { const pl = learnRumourPlace(); if (!pl) break; if (ok(pl)) return [pl]; } // rumours until one is free for the taking
  return knownPlaces().filter(sitdown);
}
const famOf = pl => { const q = cityOf(pl.id).prot; return q && q !== 'player' && q !== 'police' ? q : null; };
function takePlace(pl, how) {
  const owed = famOf(pl);
  if (owed && P.world && P.world.fam && P.world.fam[owed]) { P.world.fam[owed].anger = clamp(P.world.fam[owed].anger + 25); how += ` The ${typeof clan === 'function' ? clan(owed) : owed} will remember.`; }
  const tier = pl.tier || 1, deed = { kind: 'extorted', place: pl.id, size: Math.min(3, tier) };
  P.org.places.push(pl.id);
  return ok(`${pl.name} is yours now. ${how} The owner already knows how to count the envelope.`, { money: 0, respect: 2, soul: -3, heat: 3 }, '', { city: { [pl.id]: { prot: 'player', pays: true } }, deed });
}
function claimRun(score, label) {
  const list = claimable(), pl = list.length ? pick(list) : null;
  if (!pl) return meh('There is nothing left to take that nobody already owns.');
  if (!check(score, 40 + 8 * (pl.tier || 1) + (famOf(pl) ? 15 : 0))) return bad(`${pl.name} would not bend. ${label} went home with a bruise and a message.`, { heat: 2, respect: -2 });
  return takePlace(pl, label);
}
const orgReq = p => !!p.org;
const hasCrew = p => !!p.org && p.org.crew.length >= 1;
const crewScore = () => { const l = crewList().map(id => (typeof person === 'function' ? person(id) : null)).filter(Boolean); return l.length ? l.reduce((s, w) => s + ((w.str || 40) + (w.smarts || 40)) / 2, 0) / l.length : 40 + P.respect / 5; };

// A new hand through word of mouth: a living adult outside every family and crew, if the player's name carries.
function hireHand(p, odds = 45) {
  if (!P.org || P.org.crew.length >= crewCap()) return null;
  const pool = typeof living === 'function' ? living(w => w.alive !== false && !w.fam && !w.crew && !['pupil', 'kid', 'teacher', 'don'].includes(w.role) && (w.age == null || w.age >= 17)) : [];
  const who = pool.length ? pick(pool) : null;
  if (!who || !check(0.5 * p.respect + 0.3 * p.smarts + 0.2 * p.str, odds)) return null;
  if (typeof markMet === 'function') markMet(who, 'hired by word of mouth');
  crewApply({ add: [who.id] });
  return ok(`${who.first || who.name} showed up with a borrowed coat and a good reason. Hired.`, { respect: 1 }, '', {});
}

MOVES.push(
  { ...ORG, id: 'found', label: 'Found a crew', desc: 'Two people you trust and a name of your own.', ages: [20, 99], price: {}, req: p => !p.fam && !p.org && p.respect >= 20 && p.money >= 10000 && friendsOf().length >= 2,
    run: () => { P.pending.push({ id: 'found', c: { names: [...FALLBACK_ORG_NAMES].sort(() => Math.random() - 0.5).slice(0, 3) } }); return meh('You pick two people you trust and sit them down. Now the only matter is the name.'); } },
  { ...ORG, id: 'claim', label: 'Claim a place', desc: 'Make a business yours to protect, and to tax.', note: 'Heat +', req: orgReq,
    get count() { return Math.max(1, Math.floor(crewList().length / 2)); },
    run: p => claimRun(0.5 * p.smarts + 0.35 * p.respect + 0.15 * p.str, 'You') },
  { ...ORG, id: 'task:collect', label: 'Send the crew to collect', desc: 'Tribute, a little early.', req: p => !!p.org && p.org.places.length >= 1,
    get count() { return 1 + Math.min(3, Math.floor(crewList().length / 4)); },
    run: () => { const sum = heldPlaces().reduce((s, pl) => s + placePay(pl.tier || 1), 0), n = Math.max(200, Math.round(0.25 * sum)); const r = ok(`The crew made the rounds. ${cash(n)} before the year was out.`, { money: n }, '', { deed: { kind: 'extorted', size: 1 } }); const h = hireHand(P, 55); if (h) r.text += ' ' + h.text; return r; } },
  { ...ORG, id: 'task:muscle', label: 'Send the crew to take a place', desc: 'Orders, not labour.', note: 'Heat +', req: hasCrew,
    get count() { return 1 + Math.min(3, Math.floor(crewList().length / 4)); },
    run: () => claimRun(crewScore(), 'The crew') },
  { ...ORG, id: 'task:hire', label: 'Send the crew to find new hands', desc: 'Word goes round: someone is hiring.', req: p => !!p.org && p.org.crew.length >= 1 && p.org.crew.length < crewCap(),
    get count() { return 1 + Math.min(2, Math.floor(crewList().length / 5)); },
    run: p => {
      return hireHand(p) || meh('A few men came by, looked at the room, and left. Nobody wants to be first.');
    } },
  { ...ORG, id: 'coup', label: 'Move against the Don', desc: 'There is a chair, and there is a man in it.', slot: 'big', ages: [25, 99], cool: 3, note: 'Heat +, Soul -',
    req: p => !!p.fam && p.fam.rank === 3 && p.fam.trust >= 20,
    run: () => {
      const room = typeof sneakRoom === 'function' ? sneakRoom('club_back') : (typeof SNEAK_TEST !== 'undefined' ? SNEAK_TEST : null);
      const end = how => coupEnd(how);
      return room ? { sneak: { room, entry: 'mask', label: 'The coup', end } } : end(chance(0.5) ? 'win' : 'caught');
    } },
);

function coupEnd(how) {
  const fam = P.fam;
  if (how === 'win' || how === 'loud') {
    fam.rank = 4; P.tally.kills = (P.tally.kills || 0) + 1; computeStanding();
    return ok('A quiet room, a short silence, a chair that was never going to stay empty. The old men shake your hand. One of them does not look up.', { soul: -20, heat: 20, respect: 10 }, '', { trust: 0, deed: { kind: 'killed', fam: fam.name, size: 3 } });
  }
  if (how === 'caught') {
    P.flags.dropped = true; if (P.standing >= 5) P.flags.fallen = true; P.fam = null; P.standing = 0; computeStanding();
    return { ...bad('Guards, a locked door and a Don who did not need to raise his voice. You are out of the family, or about to be out of everything.', { heat: 10, respect: -10, health: chance(0.4) ? -200 : -rnd(5, 15) }, 'Killed by a Don after a failed coup'), tone: 'bad' };
  }
  return meh('You backed out before the room knew your name. The Don did not hear of it. Probably.', { soul: -2 }, '', { trust: -5 });
}

EVENTS.push(
  { id: 'found', title: 'A Name', scene: true, when: () => true,
    text: 'Every crew needs a name the police can misspell. Pick one.',
    choices: [0, 1, 2].map(i => ({ label: (p, c) => c.names[i], run: (p, c) => {
      P.org = { name: c.names[i], crew: [], places: [], tier: 1, war: null, treasury: 0 };
      P.dir = 'own';
      const ids = friendsOf().slice(0, 2).map(w => w.id);
      crewApply({ add: ids });
      computeStanding();
      return ok(`${c.names[i]} is now a name on a few lips. Two people stand with you, and nobody has been robbed in its name yet.`, { respect: 3 }, '', { dir: 'own' });
    } })) },
  { id: 'succession', title: 'The Empty Chair', scene: true, when: p => !!p.fam,
    text: 'The old Don is gone. The family sits in a circle of folding chairs. Nobody mentions the empty one.',
    choices: [
      { label: 'Stand for the chair', run: p => {
        const support = clamp((p.fam.trust + p.respect / 2) / 100, 0, 1);
        if (p.fam.rank >= 3 && p.fam.trust >= 80 && chance(0.35 + 0.5 * support)) { p.fam.rank = 4; computeStanding(); return ok('The old men shake your hand. One of them does not look up.', { respect: 8 }); }
        return bad('The votes were counted twice and came out the same. Not enough.', { respect: -3 }, '', { trust: -5 });
      } },
      { label: 'Back the other man', run: () => meh('You raised a glass to the new Don. He remembers who raised it first.', {}, '', { trust: 5 }) },
      { label: 'Wait', run: () => meh('You kept your rank and your counsel. The mood in the room is hungry.') },
    ] },
);
// For world.js (10): the Don of the player's family died.
const queueSuccession = () => { if (P.fam && P.fam.rank >= 2) P.pending.push({ id: 'succession', c: {} }); };

// ---------- the falls (05 8): a warning, a year to react, then it lands ----------
const FALL_WARN = { betrayal: 'Someone has been seen with a man in a raincoat.', coup: 'The Underboss stopped coming to Sunday dinner.', law: 'The commissioner has your photograph on his wall.' };
registerHook('worldTick', () => {
  if (P.fall && P.age >= P.fall.year) return landFall();
  const s = standingNow(P);
  if (s < 4 || P.state === 'prison' || P.fall) return;
  const R = recordScore();
  const p = 0.05 + 0.02 * (s - 4) + (P.heat >= 50 ? 0.04 : 0) + (R >= 6 ? 0.03 : 0) + (P.soul <= -40 ? 0.03 : 0) - (P.assets.officials.captain ? 0.03 : 0);
  if (!chance(p)) return;
  const kinds = [];
  if (P.org || P.fam) kinds.push('betrayal');
  if (P.fam) kinds.push('coup');
  if (P.heat >= 50 && R >= 6) kinds.push('law');
  const kind = kinds.length ? pick(kinds) : 'law';
  P.fall = { kind, year: P.age + 1 };
  note(FALL_WARN[kind], 'bad');
  P.pending.push({ id: 'fallwarn', c: { kind } });
});
function landFall() {
  const { kind } = P.fall;
  P.fall = null;
  if (kind === 'betrayal') { P.flags.extraStep = 2; applyFx({ respect: -6, heat: 10 }); note('A man you trusted talked. There is an indictment with your name spelled right. The next arrest will weigh more.', 'bad'); }
  else if (kind === 'coup' && P.fam) { const name = P.fam.name; P.flags.dropped = true; if (P.standing >= 5) P.flags.fallen = true; P.fam = null; setStanding(0); P.dir = 'solo'; applyFx({ respect: -15, heat: 15 }); note(`The ${typeof clan === 'function' ? clan(name) : name} voted you out. The vote was unanimous and the walk home was long.`, 'bad'); }
  else { fileAdd('criminal', { what: 'Indictment', weight: 3 }); P.pending.push({ id: 'arrest', c: { what: 'Indictment', weight: 3, S: 6 + recordScore(), raid: true } }); note('The photograph on the commissioner\'s wall turned into a warrant.', 'bad'); }
}
EVENTS.push({ id: 'fallwarn', title: 'A Bad Feeling', scene: true, when: () => true,
  text: (p, c) => ({ betrayal: 'The whispers have a pattern now: someone close is talking.', coup: 'The chairs at Sunday dinner have rearranged themselves, and you are not at the head.', law: 'A black car is parked across from your door, again.' }[c.kind]),
  hint: 'It is not too late to do something. Yet.',
  choices: [
    { label: (p, c) => ({ betrayal: 'Purge the doubters', coup: 'Call a sitdown', law: 'Hire a lawyer ($5,000)' }[c.kind]), run: (p, c) => react(c.kind, { betrayal: ['str', -10], coup: ['smarts', 0], law: ['smarts', 0] }[c.kind], c.kind === 'law' ? 5000 : 0) },
    { label: (p, c) => ({ betrayal: 'Pay them quiet ($2,000)', coup: 'Send a gift ($5,000)', law: 'Lie low' }[c.kind]), run: (p, c) => react(c.kind, ['smarts', 0], { betrayal: 2000, coup: 5000, law: 0 }[c.kind], c.kind === 'law' ? 15 : 0) },
    { label: 'Ignore it', run: () => meh('You told yourself it was nothing. Something in the building shifted anyway.') },
  ] });
function react(kind, [stat, soul], cost, cool = 0) {
  if (P.money < cost) return bad('You did not have the money to do it properly.');
  P.money -= cost;
  if (cool) applyFx({ heat: -cool });
  if (soul) applyFx({ soul });
  if (check(P[stat], 50)) { P.fall = null; return ok('It worked. For now. The feeling in the building eased.', { respect: 1 }); }
  return bad('You did the right things in the wrong order. The feeling stayed.', { respect: -1 });
}

// One short money line a year (income, wages, rent folded together) so the log keeps room for stories. Runs last in moneyTick.
registerHook('moneyTick', () => {
  const m = P.ym; P.ym = null;
  if (!m) return;
  const out = (m.wages || 0) + (m.rent || 0), inc = m.income || 0, parts = [];
  if (inc) parts.push(`${cash(inc)} came in`);
  if (out) parts.push(`${cash(out)} went on ${m.wages && m.rent ? 'rent and wages' : m.wages ? 'wages' : 'rent and food'}`);
  if (m.owed && m.wages < m.owed) parts.push('the crew was shorted');
  if (parts.length) note(`The year in money: ${parts.join(', ')}.`, '');
});
