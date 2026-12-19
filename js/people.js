// Living people: makePerson, npc, recall, shift, archetypes, persuade(), ageing (docs/mvp/08).
// Owner: B-A. Defines data and functions only; registers into MOVES, EVENTS or YEAR_HOOKS at load.
// A person lives in P.people[id] (shape in 08 section 1). Needs at call time: P, rnd, chance, pick, clamp, childHp, note.

// ---------- archetypes (08 section 3): likes (+1 good, -1 evil, 0 any), start op, yearly drift, rat/bribe/fear ----------
const ARCH = {
  bully: { name: 'The Bully', likes: -1, op: [-10, 10], drift: -1, rat: 0.05, bribe: 0.4, fear: 1.3 },
  pet: { name: 'The Teacher\'s Pet', likes: 1, op: [0, 15], drift: 0, rat: 0.30, bribe: 0.2, fear: 0.6 },
  clown: { name: 'The Clown', likes: 0, op: [10, 30], drift: 1, rat: 0.05, bribe: 0.5, fear: 0.7 },
  loner: { name: 'The Loner', likes: 0, op: [-15, 5], drift: 0, rat: 0.10, bribe: 0.3, fear: 1 },
  schemer: { name: 'The Schemer', likes: -1, op: [-5, 15], drift: 0, rat: 0.25, bribe: 0.8, fear: 0.8 },
  hothead: { name: 'The Hothead', likes: 0, op: [-15, 5], drift: -2, rat: 0.05, bribe: 0.3, fear: 1.5 },
  loyal: { name: 'The Loyalist', likes: 1, op: [5, 25], drift: 1, rat: 0.01, bribe: 0.1, fear: 0.8 },
  climber: { name: 'The Climber', likes: 0, op: [0, 20], drift: 0, rat: 0.20, bribe: 0.6, fear: 1.1 },
  sleaze: { name: 'The Sleaze', likes: -1, op: [-5, 10], drift: 0, rat: 0.20, bribe: 0.9, fear: 0.7 },
  straight: { name: 'The Straight Arrow', likes: 1, op: [-10, 10], drift: 0, rat: 0.30, bribe: 0.05, fear: 0.7 },
  lion: { name: 'The Old Lion', likes: 0, op: [-10, 5], drift: 0, rat: 0.02, bribe: 0.15, fear: 0.5 },
  snitch: { name: 'The Snitch', likes: 0, op: [0, 20], drift: 0, rat: 0.45, bribe: 0.6, fear: 1 },
  dreamer: { name: 'The Dreamer', likes: 1, op: [10, 30], drift: 1, rat: 0.05, bribe: 0.3, fear: 0.5 },
  hen: { name: 'The Mother Hen', likes: 1, op: [10, 30], drift: 0, rat: 0.05, bribe: 0.1, fear: 0.6 },
  hardhead: { name: 'The Hardhead', likes: 0, op: [-10, 10], drift: 0, rat: 0.03, bribe: 0.1, fear: 1.4 },
  gambler: { name: 'The Gambler', likes: -1, op: [0, 15], drift: 0, rat: 0.20, bribe: 0.8, fear: 0.8 },
  saint: { name: 'The Saint', likes: 1, op: [0, 20], drift: 0, rat: 0.15, bribe: 0, fear: 0.4 },
  fixer: { name: 'The Fixer', likes: -1, op: [0, 15], drift: 0, rat: 0.10, bribe: 0.7, fear: 0.8 },
};
const ALL_ARCH = Object.keys(ARCH);
const ROLE_ARCH = {
  pupil: ALL_ARCH.filter(a => !['lion', 'saint', 'fixer'].includes(a)),
  family: ['hothead', 'loyal', 'climber', 'hardhead', 'lion', 'schemer', 'fixer', 'gambler', 'snitch'],
  law: ['straight', 'climber', 'sleaze', 'hardhead', 'snitch', 'saint'],
  parent: ['hen', 'hardhead', 'gambler', 'straight'],
  teacher: ['straight', 'hen', 'hardhead'],
  default: ALL_ARCH,
};
const roleGroup = r => (/associate|soldier|capo|underboss|don|crew|rival/.test(r) ? 'family' : /cop|captain|detective|guard|warden|^da$|judge/.test(r) ? 'law' : r === 'parent' ? 'parent' : r === 'teacher' ? 'teacher' : r === 'pupil' ? 'pupil' : 'default');

// Stat ranges by role (08 section 4): [str, smarts, hp, pow]; a null hp range means a child's HP.
const statRanges = (role, age) => {
  if (role === 'pupil' && age <= 14) return [[5, 20], [15, 90], null, [0, 0]];
  if (/cop|guard|detective|captain|warden/.test(role)) return [[40, 75], [30, 70], [60, 95], [10, 30]];
  if (/associate|soldier|crew/.test(role)) return [[40, 80], [25, 75], [60, 100], [15, 40]];
  if (role === 'capo') return [[45, 80], [40, 80], [60, 100], [40, 60]];
  if (role === 'underboss') return [[40, 75], [50, 90], [55, 95], [60, 75]];
  if (role === 'don') return [[30, 70], [60, 95], [45, 90], [80, 95]];
  return [[20, 60], [20, 80], [40, 80], [0, 0]];
};
const rr = ([a, b]) => rnd(a, b);
const yearNow = () => P.born + Math.max(P.age, 5); // a life starts at 5: people rolled at birth share that clock

const person = id => (id && typeof id === 'object' ? id : P.people && P.people[id]) || null;
const ageOf = p => yearNow() - p.born;
const people = (f = () => true) => Object.values(P.people || {}).filter(f);
const living = (f = () => true) => people(p => p.alive && f(p));
const feel = p => (p.op <= -60 ? 'enemy' : p.op <= -25 ? 'hostile' : p.op < 25 ? 'neutral' : p.op < 60 ? 'friendly' : 'devoted');

function makePerson(role, o = {}) {
  P.people = P.people || {};
  P.pid = (P.pid || 0) + 1;
  const grp = roleGroup(role), arch = o.arch || pick(ROLE_ARCH[grp] || ROLE_ARCH.default), A = ARCH[arch];
  const gender = o.gender || (chance(0.5) ? 'M' : 'F');
  const age = o.age != null ? o.age : role === 'pupil' ? rnd(5, 7) : /cop|guard|detective|soldier|associate/.test(role) ? rnd(24, 50) : rnd(30, 62);
  const used = new Set(living().map(x => x.first));
  let first = o.first || pick(gender === 'M' ? FIRST_M : FIRST_F);
  for (let t = 0; !o.first && used.has(first) && t < 6; t++) first = pick(gender === 'M' ? FIRST_M : FIRST_F);
  const last = o.last || (o.fam && chance(0.6) ? o.fam : pick(LAST));
  const [rs, rm, rh, rp] = statRanges(role, age);
  const bias = { hothead: [10, 0, 0], schemer: [0, 10, 0], hardhead: [0, 0, 10] }[arch] || [0, 0, 0];
  const per = {
    id: 'p' + P.pid, name: `${first} ${last}`, first, last, gender, born: yearNow() - age, role, arch,
    op: o.op != null ? o.op : rr(A.op), str: clamp(rr(rs) + bias[0], 5, 100), smarts: clamp(rr(rm) + bias[1], 5, 100),
    hp: clamp(rh ? rr(rh) + bias[2] : childHp(), 5, 100), pow: rr(rp), fam: o.fam || null, rank: o.rank != null ? o.rank : null, place: o.place || null,
    alive: true, died: null, origin: o.origin || '', met: false, seen: 0,
  };
  if (o.nick) per.nick = o.nick;
  P.people[per.id] = per;
  return per;
}

// The people the world needs at birth; called once, lazily (place owners come from rollCity, the class from rollClass).
function ensurePeople() { if (!P.peopleRolled) { P.peopleRolled = true; rollPeople(); } }
function rollPeople() {
  ['F', 'M'].forEach(g => makePerson('parent', { last: P.last, gender: g, age: rnd(26, 40), origin: 'your parent', op: rnd(20, 50) }));
  const uncle = makePerson('relative', { last: P.last, gender: 'M', age: rnd(30, 50), origin: 'your uncle', op: rnd(10, 40) }); uncle.kin = 'uncle';
  const cousin = makePerson('relative', { last: P.last, age: rnd(5, 14), origin: 'your cousin', op: rnd(5, 30) }); cousin.kin = 'cousin';
  [['M', 'grandpa', 'your grandfather'], ['F', 'grandma', 'your grandmother']].forEach(([gender, kin, origin]) => { makePerson('relative', { last: P.last, gender, age: rnd(60, 75), origin, op: rnd(30, 60) }).kin = kin; });
  const nb = makePerson('neighbor', { gender: 'M', age: rnd(60, 78), origin: 'the old man down the street', arch: pick(['lion', 'hardhead', 'straight']) }); nb.kin = 'neighbor';
  FAMILIES.forEach(f => fillLeadership(f));
  makePerson('detective', { origin: 'Southside Precinct' });
  makePerson('da', { origin: 'the district attorney\'s office' });
  makePerson('judge', { origin: 'the courthouse' });
  makePerson('clerk', { origin: 'the city clerk\'s office' });
  if (typeof rollClass === 'function') rollClass();
}
const relativeName = kin => { if (!P || !P.born) return pick(FIRST_M); ensurePeople(); const r = living(x => x.kin === kin)[0]; return r ? r.first : pick(FIRST_M); };
const neighborName = () => { if (!P || !P.born) return pick(LAST); ensurePeople(); const r = living(x => x.kin === 'neighbor')[0]; return r ? r.last : pick(LAST); };

// A don, an underboss and two capos in every family (08 section 7); promotes the best from below or makes a new one.
function fillLeadership(fam) {
  const members = () => living(x => x.fam === fam);
  for (const [role, rank, n] of [['don', 4, 1], ['underboss', 3, 1], ['capo', 2, 2]]) {
    let have = members().filter(x => x.role === role);
    while (have.length < n) {
      const below = members().filter(x => x.rank === rank - 1 && x.pow >= (rank === 4 ? 55 : rank === 3 ? 62 : 45)).sort((a, b) => b.pow - a.pow)[0];
      if (below) { below.role = role; below.rank = rank; below.pow = Math.max(below.pow, rank === 4 ? 80 : rank === 3 ? 60 : 40); }
      else makePerson(role, { fam, rank, age: rank === 4 ? rnd(52, 70) : rnd(38, 58), arch: pick(ROLE_ARCH.family) });
      have = members().filter(x => x.role === role);
    }
  }
}

// An existing living person of that role, preferring opinions far from 0, then least seen (08 section 1).
function recall(role, filter = () => true) {
  ensurePeople();
  return living(p => p.role === role && filter(p)).sort((a, b) => Math.abs(b.op) - Math.abs(a.op) || a.seen - b.seen);
}
// A person for a story or a place: the owner of a place when one exists, else a returning person about half the time, else a new one.
function npc(role, opts = {}) {
  ensurePeople();
  if (opts.place) return living(p => p.place === opts.place)[0] || makePerson(role, opts);
  const pool = recall(role, opts.filter || (() => true));
  const per = pool.length && !opts.fresh && chance(opts.reuse != null ? opts.reuse : 0.5) ? pool[0] : makePerson(role, opts);
  per.seen = yearNow();
  return per;
}
// Names for an event's context (so c.first / c.full / c.pid are a real, returning person).
const castCtx = per => ({ first: per.first, last: per.last, full: per.name, pid: per.id, role: per.role });
function markMet(per, origin) {
  if (!per) return;
  per.met = true; per.seen = yearNow();
  if (!per.origin && origin) per.origin = origin;
  if (P.known) { P.known.people = P.known.people || []; if (!P.known.people.includes(per.id)) P.known.people.push(per.id); }
}

function shift(per, d) {
  const x = person(per);
  if (x) x.op = clamp(x.op + d, -100, 100);
  return x;
}

// ---------- persuade (08 section 9): persuade(person, kind) or persuade(kind, person) -> { ok, grade, score } ----------
const PERSUADE_D = { meet: 30, favor: 50, lie: 50, befriend: 30 };
function persuade(a, b) {
  const kind = typeof a === 'string' ? a : b, per = person(typeof a === 'string' ? b : a);
  if (!per) return { ok: chance(0.5), grade: 'ok', score: 50 };
  const A = ARCH[per.arch] || { likes: 0, fear: 1, bribe: 0.3 };
  let likes = A.likes;
  if (/cop|judge|priest|detective|captain/.test(per.role)) likes = 1; else if (['fixer', 'sleaze'].includes(per.arch)) likes = -1;
  const fit = 50 + 0.5 * P.soul * likes, resp = Math.min(40, 0.35 * P.respect * A.fear);
  const bonus = per.op / 5 + (per.op >= 40 ? 10 : 0);
  const score = (kind === 'threaten' ? 0.35 * P.smarts + resp + 0.3 * P.str : 0.5 * P.smarts + resp + 0.15 * fit) + bonus;
  const d0 = kind === 'bribe' ? 30 + (1 - A.bribe) * 50 : kind === 'threaten' ? 40 + per.pow / 2 : kind === 'recruit' ? 70 - per.op / 4 : (PERSUADE_D[kind] != null ? PERSUADE_D[kind] : 50);
  const d = d0 + (['threaten', 'bribe'].includes(kind) ? 0 : per.pow / 4), margin = score - d;
  const ok = Math.random() < clamp(0.5 + margin / 100, 0.05, 0.95);
  return { ok, grade: ok ? (margin >= 20 ? 'clean' : 'ok') : (margin > -10 ? 'near' : 'bad'), score };
}

// A person fights through their own stats (08 section 4): hp, pow = 12 + str/4, stamina 60 + 0.6 str; mix by archetype.
function fighterFrom(per) {
  const x = person(per), kid = ageOf(x) <= 14;
  const mix = ['hothead', 'bully'].includes(x.arch) ? { punch: 3, block: 1, grapple: 1 } : x.arch === 'hardhead' ? { punch: 1, block: 3, grapple: 1 } : { punch: 2, block: 1, grapple: 1 };
  return { ...(kid ? { spd: 0.8, cross: 1.6 } : { spd: +(0.9 + x.smarts / 200).toFixed(2) }), hp: Math.max(1, x.hp), pow: Math.round(12 + x.str / 4), stam: 60 + Math.round(x.str * 0.6), mix };
}

// ---------- the yearly tick (08 section 6), run in the world step ----------
const DEATH_P = a => (a < 40 ? 0.001 : a < 60 ? 0.005 : a < 70 ? 0.02 : a < 80 ? 0.05 : 0.12);
function tickPeople() {
  if (!P.peopleRolled) return;
  const yr = yearNow();
  for (const p of living()) {
    const age = yr - p.born;
    if (age >= 14 && age < 30) { p.str = Math.min(80, p.str + (chance(0.5) ? 1 : 0)); p.hp = Math.min(100, p.hp + 2); }
    else if (age > 50) { p.str = Math.max(20, p.str - 1); p.hp = Math.max(30, p.hp - 1); }
    if (p.met) {
      const extra = p.arch === 'climber' && P.respect > 50 ? Math.floor((P.respect - 50) / 10) : 0;
      p.op = clamp(p.op + ARCH[p.arch].drift + extra, -100, 100);
    }
    let dp = DEATH_P(age);
    if (p.role === 'doctor') dp /= 2; else if (p.role === 'don' && age > 65) dp *= 2;
    if (age >= 5 && (chance(dp) || age >= 90)) diePerson(p, 'natural'); // nobody lives past 90 (K-1)
  }
  // Rise inside families (08 section 6.3): a soldier with pow >= 45 takes a free capo chair, 20% a year; leadership refills.
  FAMILIES.forEach(f => {
    if (living(x => x.fam === f && x.role === 'capo').length < 2) {
      const s = living(x => x.fam === f && x.role === 'soldier' && x.pow >= 45)[0];
      if (s && chance(0.2)) { s.role = 'capo'; s.rank = 2; }
    }
    fillLeadership(f);
  });
  for (const p of people(x => !x.alive && !x.met && yr - x.died > 5)) delete P.people[p.id]; // housekeeping
}
function diePerson(p, how) {
  p.alive = false; p.died = yearNow(); p.diedHow = how;
  if (p.met || p.role === 'don' || p.role === 'underboss') { // strangers dying mean nothing in a child's log (K-1 fix 2)
    const tail = how === 'natural' ? pick(['Seven mourners and one informant.', 'The church was full and the first row was nervous.', 'Four wreaths, two of them unsigned.', 'A short service and a long guest list.', 'The flowers arrived before the news did.']) : pick(['The harbor offered no comment.', 'Nobody saw anything, at length.', 'The police called it unfortunate.', 'The neighborhood closed its curtains early.']);
    note(`${p.name}${p.nick ? `, called ${p.nick}` : ''}, ${p.role}, dead at ${Math.min(90, ageOf(p))}. ${tail}`, 'beat');
  }
  if (p.place && P.city && P.city[p.place]) { // the place passes on (07 section 4)
    const heir = makePerson(p.role, { place: p.place, last: chance(0.6) ? p.last : undefined, age: rnd(28, 50), origin: p.origin });
    P.city[p.place].owner = heir.id;
    if (typeof knowsPlace === 'function' && knowsPlace(p.place)) note(`${(placeById(p.place) || {}).name || 'The place'} passes to ${heir.first}.`, 'beat');
  }
}
registerHook('worldTick', tickPeople);
