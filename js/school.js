// School: the class, school moves, pupil actions, the school's dossier and punishments, report card, role passes (docs/mvp/09).
// Owner: B-A. Defines data and functions only; registers into MOVES and YEAR_HOOKS at load.
// Elementary runs from 5 to 14 (high school is P1: not built). State: P.school = { name, class: [ids], teacher, expelled, study, reprimands, hrep }.
// Needs at call time: P, people.js (makePerson, person, shift, persuade, fighterFrom, castCtx, markMet), core.js (gain, check), ok/bad/meh, brawl.

const SCHOOL_TEXT = {
  study: ['You read the same page five times. On the sixth it finally agreed to make sense.', '{t} gave you the book with the pictures. You learned the pictures.', 'Long division. It divides, and nobody comes out whole.'],
  pe: ['Dodgeball. {b} aimed at you for forty minutes, and you got faster out of spite.', 'Twelve laps. You stopped being able to feel the school.', 'Rope climbing. The rope won twice and you won once.'],
  skip: ['You spent the math lesson behind the boiler room. The boiler had better conversation.', '{t} marked you present. The bench by the river marked you absent.'],
  locker: ['Three coins and half a sandwich. Crime pays, by the pound.', 'Locker 14 held a gold watch and a wrapped sandwich. You took only the sandwich.'],
  caught: ['{t} found the coins in your sock. {t} was not angry. {t} was disappointed, which lasts longer.'],
};
const GRADE_LINES = {
  A: ['Straight A\'s. The teacher suspects you are cheating, and is right once.', 'All A\'s. Your mother cried, then asked who copied whom.', 'Top of the class. The class has noticed and is deciding how to feel.', 'An A in everything. The principal shook your hand and checked his watch.'],
  B: ['A solid B. Your mother framed it and then hid the frame.', 'Mostly B\'s. Nobody is worried and nobody is proud.', 'A respectable B. The kind of mark that never gets you noticed.', 'B\'s and one remark about talking in class.'],
  C: ['A C. Nobody threw a party, nobody called home.', 'Mostly C\'s. "Could try harder," said the note. You could.', 'C\'s and a long look from the teacher.', 'Average. The card says so twice.'],
  D: ['A D, with a note that said "potential" in very small letters.', 'D\'s. Your mother signed it without reading and read it afterwards.', 'Barely a D. The teacher sighed in your direction.', 'D\'s, and a suggestion to find a hobby.'],
  F: ['Your report card was mostly a draft of an apology.', 'F\'s. The teacher wrote "see me" and underlined it twice.', 'A card that could not be shown to anyone.', 'F\'s. The dog could not eat it, because there is no dog.'],
};
const VERDICTS_SCHOOL = {
  warning: 'The principal wrote it down and underlined it once.',
  reprimand: 'A letter went home. Your mother read it twice, then read it to the neighbors.',
  expulsion: 'Principal {name} used the word "unsuitable". The door used the rest.',
};

const schoolOf = () => placeById(SCHOOL_OF[P.district] || 'school_narrows');
const teacherOf = () => person(P.school && P.school.teacher);
const classOf = () => ((P.school && P.school.class) || []).map(person).filter(Boolean);
const inSchool = () => P.age >= 5 && P.age <= 14 && !(P.school && P.school.expelled);
const txt = (list, rep = {}) => pick(list).replace(/\{(\w+)\}/g, (m, k) => (rep[k] != null ? rep[k] : m));
const tName = () => { const t = teacherOf(); return t ? `${t.gender === 'M' ? 'Mr.' : 'Mrs.'} ${t.last}` : 'The teacher'; };

// ---------- the class (09 section 2) ----------
function rollClass() {
  const sc = schoolOf();
  Object.assign(P.school, { name: sc.name, class: [], expelled: null, study: 0, reprimands: 0, hrep: false, hs: 'none' });
  const origin = `${sc.name}, class of ${P.born + 5}`;
  const plan = ['bully', 'pet', 'clown', 'loner', pick(['hothead', 'schemer']), pick(['loyal', 'dreamer']), pick(ROLE_ARCH.pupil)];
  plan.forEach(arch => {
    const p = makePerson('pupil', { arch, age: rnd(4, 6), origin });
    if (arch === 'bully') p.str = Math.min(30, p.str + 5);
    if (arch === 'pet') p.smarts = rnd(70, 90);
    P.school.class.push(p.id);
  });
  const t = makePerson('teacher', { age: rnd(30, 60), origin: sc.name }); P.school.teacher = t.id;
}
const classBully = () => classOf().find(p => p.arch === 'bully' && p.alive) || classOf()[0];

// ---------- the school's file and punishments (09 section 5): returns { line, fx } to fold into the outcome ----------
const fileFactor = e => { const old = P.age - e.age; return old < 5 ? 1 : old < 10 ? 0.5 : 0; };
function schoolFileCount() {
  const list = (P.dossiers && P.dossiers.school) || [];
  const sum = w => Math.ceil(list.filter(e => e.weight === w).reduce((s, e) => s + fileFactor(e), 0));
  return { L: sum(1), H: sum(2) };
}
function schoolFile(what, weight = 1) {
  if (!inSchool()) return { line: '', fx: {} };
  P.dossiers.school.push({ year: P.born + P.age, age: P.age, what, weight, inst: 'school' });
  const { L, H } = schoolFileCount(), S = P.school, parents = living(x => x.role === 'parent');
  if (H >= 3 || (weight === 2 && S.hrep)) {
    S.expelled = P.born + P.age;
    parents.forEach(x => shift(x, -25));
    const principal = person((P.city[schoolOf().id] || {}).owner);
    return { line: ' ' + VERDICTS_SCHOOL.expulsion.replace('{name}', principal ? principal.last : 'Pryce'), fx: { respect: 5, soul: -3 } };
  }
  if (weight === 2 || L >= 3) {
    S.reprimands++; if (weight === 2) S.hrep = true;
    parents.forEach(x => shift(x, -10));
    classOf().filter(x => ['bully', 'hothead', 'clown'].includes(x.arch)).forEach(x => shift(x, 5));
    return { line: ' ' + VERDICTS_SCHOOL.reprimand, fx: { respect: 3 } };
  }
  return { line: ' ' + VERDICTS_SCHOOL.warning, fx: {} };
}
const addF = (a, b) => { const o = { ...a }; for (const k in b) o[k] = (o[k] || 0) + b[k]; return o; };
// Fold a school entry into an outcome: text + verdict line, fx + verdict fx.
const withFile = (r, what, weight) => { const f = schoolFile(what, weight); return { ...r, text: r.text + f.line, fx: addF(r.fx || {}, f.fx) }; };

// ---------- school moves (09 section 3): the School tab ----------
const schoolMove = (o) => MOVES.push({ group: 'school', menu: 'activities', tab: 'school', slot: 'small', count: 1, ages: [5, 14], price: { money: 0 }, note: '', where: null, ...o, req: p => inSchool() && (!o.req || o.req(p)) });
schoolMove({ id: 'school:study', label: 'Study', desc: 'Smarts, one page at a time.',
  run: p => {
    const t = teacherOf(), bonus = t && ['hen', 'straight'].includes(t.arch) ? 1 : 0, g = p.smarts >= TUNE.trainCap ? 0 : gain('smarts', 3) + bonus;
    p.school.study++; p.school.lastStudy = p.age;
    return ok(txt(SCHOOL_TEXT.study, { t: tName() }), g ? { smarts: g } : {});
  } });
schoolMove({ id: 'school:pe', label: 'PE', desc: 'Strength, and the class bully.',
  run: p => {
    const b = classBully(), g = p.str >= TUNE.trainCap ? 0 : gain('str', 3), hurt = chance(0.2);
    return ok(txt(SCHOOL_TEXT.pe, { b: b ? b.first : 'Somebody' }), { str: g, health: hurt ? -rnd(1, 3) : rnd(0, 1) });
  } });
schoolMove({ id: 'school:skip', label: 'Skip class', desc: 'Respect up, smarts down. The teacher may notice.',
  run: p => {
    const t = teacherOf(), caught = chance(Math.max(0.1, 0.35 - p.smarts / 400)), r = ok(txt(SCHOOL_TEXT.skip, { t: tName() }), { respect: 2, smarts: -1 });
    if (t) shift(t, -3);
    return caught ? withFile({ ...r, tone: 'bad', text: r.text + ' Caught.' }, 'Skipped class', 1) : r;
  } });
schoolMove({ id: 'school:locker', label: 'Rob the locker room', desc: 'Money, and a guilty feeling.', ages: [10, 14], note: 'Soul -.',
  run: p => {
    const take = rnd(5, 40), victim = pick(classOf().filter(x => x.alive) .concat([]));
    if (victim) shift(victim, -10);
    if (chance(0.3)) return withFile(bad(txt(SCHOOL_TEXT.caught, { t: tName() }), { respect: -4, soul: -3 }), 'Theft from the locker room', take < 15 ? 1 : 2);
    return ok(txt(SCHOOL_TEXT.locker), { money: take, soul: -3 });
  } });

// Pupil actions: the menu asks which pupil (move.person = 'pupil') and passes c.person; without it a pupil is picked here.
const pupilFor = c => { const x = person(c && c.person); return x && x.alive && x.role === 'pupil' ? x : pick(classOf().filter(y => y.alive && y.role === 'pupil')) || null; };
const didThisYear = (x, k) => (x.did && x.did[k] === P.born + P.age);
const markDid = (x, k) => { x.did = x.did || {}; x.did[k] = P.born + P.age; markMet(x, `${P.school.name}, class of ${P.born + 5}`); };
const soulFits = x => { const l = ARCH[x.arch].likes; return l === 0 || (l > 0 && P.soul > 0) || (l < 0 && P.soul < 0); };
schoolMove({ id: 'school:befriend', label: 'Befriend a classmate', desc: 'Someone to sit with.', count: 2, person: 'pupil',
  run: (p, c) => {
    const x = pupilFor(c);
    if (!x) return meh('Nobody to talk to today.');
    if (didThisYear(x, 'befriend')) return meh(`${x.first} already knows you. Nothing new to say.`);
    markDid(x, 'befriend');
    const r = persuade(x, ['loner', 'hothead'].includes(x.arch) ? 'favor' : 'befriend');
    if (r.ok) return ok(pick([`${x.first} shared a sandwich and an opinion about the teacher.`, `${x.first} saved you a seat. The seat was next to the radiator, which was the point.`]), {}, null, { op: { [x.id]: soulFits(x) ? 12 : 8 } });
    return meh(`${x.first} looked at you, looked away, and kept eating.`, {}, null, { op: { [x.id]: -2 } });
  } });
schoolMove({ id: 'school:lunch', label: 'Take a lunch', desc: 'A little money, a little respect. Soul down.', count: 2, person: 'pupil', note: 'Soul -. May become a fight.',
  run: (p, c) => {
    const x = pupilFor(c);
    if (!x) return meh('Nobody worth a lunch today.');
    if (didThisYear(x, 'lunch')) return meh(`${x.first} hid the lunch better this time.`);
    markDid(x, 'lunch');
    const money = rnd(2, 8), op = x.arch === 'pet' ? -25 : -15;
    const done = (text, fx) => { let r = ok(text, { money, respect: 1, soul: -3, ...fx }, null, { op: { [x.id]: op } }); return chance(0.15) ? withFile(r, 'Took a lunch', 1) : r; };
    if (['hothead', 'bully'].includes(x.arch) && chance(0.4) || x.op < -25) {
      return brawl(fighterFrom(x), x.first,
        () => done(`${x.first} said no, and then said ouch. The lunch changed hands.`, { respect: 2 }),
        () => bad(`${x.first} kept the lunch and added a bruise.`, { respect: -3, soul: -3 }, null, { op: { [x.id]: op } }),
        () => meh(`You ran. ${x.first} ate your reputation for lunch.`, { respect: -3 }));
    }
    return done(`${x.first} handed it over without a word. The sandwich was worse than the silence.`, {});
  } });
schoolMove({ id: 'school:challenge', label: 'Challenge to a fight', desc: 'Behind the gym, after class.', count: 1, person: 'pupil',
  run: (p, c) => {
    const x = pupilFor(c);
    if (!x) return meh('Nobody to fight today.');
    markDid(x, 'challenge');
    const strong = x.str > p.str, seen = chance(0.3), after = r => (seen ? withFile(r, 'Fighting at school', 2) : r);
    return brawl(fighterFrom(x), x.first,
      () => after(ok(`${x.first} went down behind the gym. The yard heard about it before lunch.`, { respect: strong ? 6 : 4 }, null, { op: { [x.id]: -10 } })),
      () => after(bad(`${x.first} won. Half the class was there to see it.`, { respect: -3 }, null, { op: { [x.id]: 3 } })),
      () => meh(`You did not show up. ${x.first} did.`, { respect: -3 }));
  } });

// ---------- report card and pocket money (09 section 8); role passes at 18 and 25 (section 6) ----------
const gradeOfSmarts = (s, study) => { const g = ['F', 'D', 'C', 'B', 'A'], i = s >= 75 ? 4 : s >= 55 ? 3 : s >= 35 ? 2 : s >= 20 ? 1 : 0; return g[clamp(i + (study ? 1 : 0), 0, 4)]; };
registerHook('worldTick', () => {
  if (!P.school || !P.school.class) return;
  if (P.age >= 6 && P.age <= 15 && !P.school.expelled) {
    const g = gradeOfSmarts(P.smarts, P.school.lastStudy === P.age - 1), pocket = rnd(10, 20);
    // The card is a beat only when the grade changes or every third year; the pocket money always comes (K-1 fix 1).
    const last = P.school.lastGrade; P.school.lastGrade = g;
    if (g !== last || P.age % 3 === 0) note(`Report card: ${pick(GRADE_LINES[g])} Pocket money: $${pocket}.`, 'beat');
    applyFx({ money: pocket });
  }
  if (P.age === 18) assignRoles(18);
  if (P.age === 25) assignRoles(25);
});

// A pupil's adult stats: re-roll body stats for the new role, keep smarts.
function setRole(x, role, o = {}) {
  const [rs, , rh, rp] = statRanges(role, 18);
  Object.assign(x, { role, str: Math.max(x.str, rr(rs)), hp: rh ? rr(rh) : x.hp, pow: rr(rp) }, o);
}
const homeFamily = () => { const h = DISTRICT_HOME[P.district]; return h ? h[0] : pick(FAMILIES); };
function nextRole(x, stage) {
  const fam = homeFamily();
  if (stage === 18) {
    switch (x.arch) {
      case 'bully': return chance(0.3) ? { role: 'cop' } : { role: 'associate', fam, rank: 0 };
      case 'pet': return { role: x.smarts >= 70 ? 'lawyer' : 'clerk' };
      case 'clown': return { role: pick(['bartender', 'drifter']) };
      case 'loner': return { role: chance(0.2) ? 'informant' : 'drifter' };
      case 'hothead': return chance(0.5) ? { role: 'soldier', fam, rank: 1 } : { role: 'guard' };
      case 'schemer': return { role: 'associate', fam, rank: 0 };
      case 'loyal': return { role: 'drifter' };
      case 'dreamer': return chance(0.5) ? { role: 'clerk' } : { gone: 'vanished' };
      default: return { role: chance(0.5) ? 'shopkeeper' : 'cop' };
    }
  }
  switch (x.arch) { // 25
    case 'bully': return x.role === 'associate' ? (chance(0.2) && x.pow >= 40 ? { role: 'capo', fam: x.fam, rank: 2 } : { role: 'soldier', fam: x.fam, rank: 1 }) : {};
    case 'pet': return x.role === 'lawyer' && chance(0.2) ? { role: 'da' } : x.role === 'clerk' ? { role: 'lawyer' } : {};
    case 'clown': return chance(0.3) ? { role: 'clubowner' } : {};
    case 'loner': return chance(0.15) ? { gone: 'vanished' } : x.role === 'drifter' ? { role: 'informant' } : {};
    case 'hothead': return chance(0.2) ? { gone: 'killed' } : chance(0.25) && x.fam ? { role: 'capo', fam: x.fam, rank: 2 } : {};
    case 'schemer': return chance(0.15) ? { role: 'rival' } : x.fam ? { role: 'capo', fam: x.fam, rank: 2 } : {};
    case 'loyal': return { role: 'soldier', fam: fam, rank: 1 };
    case 'dreamer': return { gone: 'vanished' };
    default: return {};
  }
}
function assignRoles(stage) {
  const pupils = classOf().filter(x => x.alive);
  let shown = null;
  for (const x of pupils) {
    const r = nextRole(x, stage);
    if (r.gone) { x.alive = false; x.died = P.born + P.age; x.diedHow = r.gone; continue; }
    if (r.role) { const was = x.role; setRole(x, r.role, { fam: r.fam || null, rank: r.rank != null ? r.rank : null }); if (was !== r.role && (!shown || Math.abs(x.op) > Math.abs(shown.op))) shown = x; }
  }
  if (shown) note(`${shown.name}, who sat in your class at ${P.school.name}, is now a ${shown.role}${shown.fam ? ` of the ${shown.fam} family` : ''}.`, 'beat');
}
