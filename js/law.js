// The law: heat steps, caught roll, dossier and R, the sentence ladder, arrest, heat events, prison (docs/mvp/03).
// Owner: B-B. Defines data and functions only; registers into MOVES, EVENTS or YEAR_HOOKS at load.

// ---------- heat steps (03 1.1) ----------
// A climate (10) shifts every edge down: P.world.climate = 5 (watchful) or 10 (crackdown).
const LAW_STEPS = [[75, 'Wanted'], [50, 'Hunted'], [25, 'Watched'], [0, 'Quiet']];
function lawLabel(p = P) {
  if (p.state === 'prison') return 'Inside';
  const shift = typeof climateShift === 'function' ? climateShift() : 0;
  return LAW_STEPS.find(([edge]) => p.heat >= edge - (edge ? shift : 0))[1];
}

// Record score R: juvenile entries count half once 18; fresh x1, 5-9 years x0.5, older 0 (03 2).
function recordScore(p = P) {
  return (p.dossiers.criminal || []).reduce((sum, e) => {
    const old = p.age - e.age, f = old < 5 ? 1 : old < 10 ? 0.5 : 0;
    return sum + e.weight * f * (e.age < 18 && p.age >= 18 ? 0.5 : 1);
  }, 0);
}

// caught = clamp(0.25 + heat/250 + mods, 0.2, 0.8); mods is a plain sum from the caller (protection, bought captain...).
const caughtChance = (mods = 0) => clamp(tuned('caught', { base: 0.25, perHeat: 1 / 250 }).base + P.heat * tuned('caught', { perHeat: 1 / 250 }).perHeat + mods, 0.2, 0.8);

// ---------- the sentence ladder (03 3.1) ----------
const SENTENCE_YEARS = [0, 0, 1, 4, 8]; // years per step; step 1 is a fine
const stepOfS = S => (S <= 3 ? 1 : S <= 6 ? 2 : S <= 10 ? 3 : 4);
// o: { lawyer, plea, armed, bank, extra } (extra: steps added by a resisted arrest).
function sentenceStep(S, weight, o = {}) {
  let st = stepOfS(S);
  if (o.lawyer || P.assets.lawyer) st--;
  if (P.fam && P.fam.rank >= 1) st -= P.fam.rank >= 2 ? 2 : 1; // the family lawyer
  if (o.plea) st--;
  if (P.soul >= 40) st--;
  if (P.soul <= -40) st++;
  if (o.armed) st++;
  if (o.bank) st++;
  if (P.state === 'prison') st++;
  if (P.flags.probation >= P.age) st++;
  st += (o.extra || 0) + (P.flags.extraStep || 0); P.flags.extraStep = 0; // an indictment (05) weighs on the next sentence
  st = clamp(st, 0, 4);
  if (weight >= 3) st = Math.max(st, 3);
  if (P.age < 18) st = Math.min(st, 2);
  return st;
}

// A failed crime: rolls caught. Returns { caught, fx, ex, line } for the move to fold into its outcome. On caught the entry
// is made and an `arrest` event waits in P.pending (it opens after the outcome sheet). opts: { armed, bank, hurt }.
function lawCaught(what, weight = 1, mods = 0, place, opts = {}) {
  if (P.age <= 12 || !chance(caughtChance(mods))) return { caught: false, fx: {}, ex: {}, line: '' };
  const S = 2 * weight + recordScore();
  P.pending.push({ id: 'arrest', c: { what, weight, S, place, armed: !!(opts.armed || opts.hurt), bank: !!opts.bank } });
  return { caught: true, fx: { heat: 2 }, ex: { rec: [{ what, weight, place, inst: 'criminal' }] }, line: ' The police were waiting.' };
}

// The verdict: turns an arrest into a result. Returns an outcome.
function sentence(c, o = {}) {
  const st = sentenceStep(c.S, c.weight, { armed: c.armed, bank: c.bank, ...o }), junior = P.age < 18;
  const plea = o.plea ? { respect: -2 } : {};
  if (st === 0) {
    const f = P.dossiers.criminal; if (f.length) f.pop();
    return ok(`The case fell apart on a technicality. The file forgot ${c.what.toLowerCase()}.`, { ...plea });
  }
  if (st === 1) {
    const fine = 300 * Math.max(1, Math.round(c.S)), seized = Math.round(P.dirty * 0.2);
    if (fine <= P.money) { P.dirty -= seized; return meh(`A fine of ${cash(fine)}${seized ? ` and ${cash(seized)} seized` : ''}, a stern look, a form. ${cap(c.what.toLowerCase())} stays on file.`, { money: -fine, ...plea }); }
    return sentenceTerm(c, 2, plea, 'You could not pay the fine. ');
  }
  return sentenceTerm(c, st, plea, '');
}
function sentenceTerm(c, st, plea, lead) {
  const years = P.age < 18 ? 1 : SENTENCE_YEARS[st];
  enterPrison(years);
  P.flags.lastSentence = P.age;
  return { ...bad(`${lead}${years === 1 ? 'One year' : `${years} years`} ${P.age < 18 ? 'in juvenile hall' : 'at Saltmarsh'}. The judge wishes you a productive stay.`, { ...plea }, ''), tone: 'arrested' };
}

// ---------- prison (03 5) ----------
function enterPrison(years) {
  P.state = 'prison';
  P.prison = { left: years, term: years, clean: 0, served: 0, cleanYear: false, safe: false, parole: false };
  P.big = 0;
}
function release(early) {
  const pr = P.prison, yrs = pr.served;
  applyFx({ respect: Math.min(8, yrs), soul: -Math.floor(yrs / 2), heat: -Math.max(0, P.heat - 30) });
  P.state = 'free'; P.prison = null;
  if (early) P.flags.probation = P.age + 2;
  note(`Out after ${plural(yrs, 'year')}${early ? ' on parole' : ''}. The city looks the same. It is not waiting for you.`, 'released');
}

// ---------- Age +1: cooling, pressure, the prison year (03 1.2, 4, 5.1) ----------
function queueLaw(id, c = {}) { P.pending.push({ id, c: { first: pick(FIRST_M), last: pick(LAST), ...c } }); }
registerHook('lawTick', () => {
  if (P.age <= 12) return;
  if (P.state === 'prison') return prisonYear();
  if (P.heat) applyFx({ heat: -(tuned('heatCool', 3) + (P.fam && P.fam.rank >= 2 ? 2 : 0)) });
  if (P.age < 13) return;
  const label = lawLabel(P), R = recordScore();
  if (label === 'Wanted') queueLaw('manhunt');
  else if (label === 'Hunted') {
    if (chance(((P.heat - 40) / 100) * (1 + R / 20))) P.pending.push({ id: 'arrest', c: { what: 'Police raid', weight: P.dirty > 0 ? 2 : 1, S: 2 * (P.dirty > 0 ? 2 : 1) + R, raid: true } });
    else if (chance(0.3)) queueLaw('stopped');
  } else if (label === 'Watched' && P.age - (P.seen.knock == null ? -9 : P.seen.knock) >= 3 && chance(0.5)) { P.seen.knock = P.age; queueLaw('knock'); }
  if (P.heat >= 50 && P.flags.bribed && !P.seen.copWhisper) { P.seen.copWhisper = 1; queueLaw('cop-whisper'); }
  if ((P.heat >= 40 || P.dossiers.criminal.length) && !P.seen.lawyerCard && !P.assets.lawyer) { P.seen.lawyerCard = 1; queueLaw('lawyer-card'); }
});

function prisonYear() {
  const pr = P.prison;
  pr.served++; pr.left--; P.tally.prison++;
  if (pr.cleanYear) pr.clean++;
  const safe = pr.safe; pr.cleanYear = false; pr.safe = false;
  applyFx({ heat: -5 });
  if (pr.left <= 0) return release(false);
  note(pick(['Another year of the same four walls.', 'The yard, the count, the soup. Repeat.', 'A new cellmate. He snores in two keys.', 'A letter came. It was from the tax office.']), '');
  if (!safe && chance(0.45)) queueLaw('yardthreat');
  if (pr.served >= pr.term * 0.6 && pr.clean >= pr.served * 0.6) queueLaw('parole');
}

// ---------- events ----------
const copFoe = () => (typeof FOES !== 'undefined' && FOES.cop ? 'cop' : 'thug');
EVENTS.push(
  { id: 'arrest', title: 'Hands Against the Wall', scene: true, when: () => true,
    text: (p, c) => (c.raid ? 'Boots on the stairs at dawn. The door goes in before the knock.' : `${c.what}. A hand on the shoulder, a badge, a car that was already waiting.`),
    hint: 'What you do now sets the sentence.',
    choices: [
      { label: 'Go quietly', run: (p, c) => sentence(c) },
      { label: p => (p.assets.lawyer ? 'Call your lawyer' : 'Hire a lawyer ($5,000)'), run: (p, c) => (p.assets.lawyer || p.money >= 5000
        ? (p.assets.lawyer || (P.money -= 5000), sentence(c, { lawyer: true })) : sentence(c)) },
      { label: 'Plead guilty', run: (p, c) => sentence(c, { plea: true }) },
      { label: 'Resist', run: (p, c) => brawl(copFoe(), 'the officer',
        () => meh('You broke free in the stairwell and the whole block saw it. Heat goes up. The charge for assaulting an officer does too.', { heat: 20, respect: 2 }, '', { rec: [{ what: 'Assault on an officer', weight: 2 }] }),
        () => { const s = sentence(c, { extra: 1 }); return { ...s, fx: { ...s.fx, health: (s.fx.health || 0) - rnd(3, 8) } }; },
        () => sentence(c, { extra: 1 })) },
      { label: 'Run', run: (p, c) => (check((p.str + p.smarts) / 2, 60)
        ? ok('You went over the fence and through three backyards. They will remember your face.', { heat: 15 }, '', { flag: { fugitive: true } })
        : sentence(c, { extra: 1 })) },
    ] },
  { id: 'knock', title: 'A Visit', scene: true, when: () => true,
    text: (p, c) => `A man in a rumpled coat stands in the doorway. "Detective ${c.last}. Just a chat. Nobody is in trouble. Yet."`,
    choices: [
      { label: 'Charm him', run: p => (check(p.smarts, 50) ? ok('Two coffees later he was telling you about his divorce. Heat eases.', { heat: -4 }) : bad('He wrote something down while you were still talking.', { heat: 4 })) },
      { label: 'Shut the door', run: () => meh('The door closed. The notebook stayed open.', { heat: 2 }) },
      { label: 'Slip him $400', run: p => (p.money >= 400 ? meh('The envelope left your hand and never came back. Neither did he.', { money: -400, heat: -6 }, '', { flag: { bribed: true } }) : meh('You reached for money you did not have. He understood anyway.', { heat: 2 })) },
    ] },
  { id: 'stopped', title: 'Stopped', scene: true, when: () => true,
    text: 'A patrol car, a flashlight in the face, hands on the hood. They know what a pocket looks like when it is heavy.',
    choices: [
      { label: 'Let them search', run: p => { const lost = Math.round(p.dirty * 0.2); P.dirty -= lost; return bad(`They found ${cash(lost)} of something and took it with a smile.`, { heat: 3 }); } },
      { label: 'Slip a bribe ($400)', run: p => (p.money >= 400 ? meh('The flashlight found the sky. You walked on.', { money: -400 }, '', { flag: { bribed: true } }) : bad('You had nothing to slip. They searched anyway.', { heat: 3 })) },
    ] },
  { id: 'manhunt', title: 'Manhunt', scene: true, when: () => true,
    text: 'Your face is on a board in the precinct. Every patrol knows it. The city is getting smaller.',
    choices: [
      { label: 'Surrender', run: p => { const w = 3; return sentence({ what: 'Wanted on several charges', weight: 2, S: 2 * w + recordScore() }, { plea: true }); } },
      { label: 'Run for a year', run: p => { P.assets.rackets = P.assets.rackets.slice(0, Math.floor(P.assets.rackets.length / 2)); P.assets.stakes = P.assets.stakes.slice(0, Math.floor(P.assets.stakes.length / 2)); if (P.fam) P.fam.trust = clamp(P.fam.trust - 20); return meh('A year in a cousin\'s attic in another town. You came back thinner and a little forgotten.', { heat: -30, respect: -5 }); } },
      { label: 'Hide ($3,000)', run: p => (p.money >= 3000 ? meh('A back room, a clean cot, a man who asks nothing for three thousand dollars.', { money: -3000, heat: -15 }) : bad('You had no money to hide on. You ran instead, badly.', { heat: -10, respect: -4 })) },
    ] },
  { id: 'yardthreat', title: 'The Yard', scene: true, when: p => p.state === 'prison',
    text: 'A man with a shaved head wants the spot you stand in. A circle forms in the yard without anyone saying a word.',
    choices: [
      { label: 'Stand your ground', run: () => brawl('thug', 'the inmate', () => ok('He went down. The circle opened for you after that.', { respect: 4 }), () => bad('You lost the spot and a tooth.', { respect: -2, health: -rnd(3, 6) }), () => bad('You gave up the spot and the whole yard watched.', { respect: -4 })) },
      { label: 'Pay him off', run: p => (p.money >= 200 ? meh('Two hundred dollars of commissary credit. A tax with better manners.', { money: -200, respect: -1 }) : bad('You had nothing to pay. It was explained to you.', { health: -rnd(2, 5) })) },
      { label: 'Take the beating', run: () => bad('You curled up and counted. He lost interest before you did.', { health: -rnd(3, 8), respect: -3 }) },
    ] },
  { id: 'parole', title: 'The Board', scene: true, when: p => p.state === 'prison',
    text: 'Three people at a long table, one pen between them. They have read your file. They want to hear you say it.',
    choices: [
      { label: 'Make your case', run: p => { if (check(p.smarts + p.respect / 2, 55)) { release(true); return ok('"Early release, with conditions." The pen finally moved.'); } return meh('"Denied. Come back next year." The pen did not move.'); } },
      { label: 'Say nothing', run: () => meh('You sat in silence. The silence was noted.') },
    ] },
  { id: 'cop-whisper', title: 'A Man on the Bus', scene: true, when: () => true,
    text: 'A man in a bad suit sits down on the bus and says nothing for four stops. Then: "A file can lose itself for $1,000."',
    choices: [
      { label: 'Pay', run: p => (p.money >= 1000 ? ok('The file lost itself. The man lost interest.', { money: -1000, heat: -15 }, '', { flag: { bribed: true } }) : meh('You did not have it. He got off at the next stop.')) },
      { label: 'Refuse', run: () => meh('He nodded like a man who has been refused before.') },
      { label: 'Report him', run: () => ok('The desk sergeant thanked you with the face of someone writing a name down.', { soul: 3, heat: -2 }, '', { flag: { ratted: true } }) },
    ] },
  { id: 'lawyer-card', title: 'The Card', scene: true, when: () => true,
    text: 'Pryce & Dunn, Attorneys. The card smells of cologne and billable hours. It was slipped under your door with a note: "When, not if."',
    hint: 'A lawyer on retainer costs $3,000 a year and softens every sentence.',
    choices: [
      { label: 'Take it', run: () => ok('You pocketed the card. The retainer starts next year.', {}, '', { assets: { lawyer: true } }) },
      { label: 'Throw it away', run: () => meh('The card went in the bin. It will find its way back.') },
    ] },
);

// ---------- prison moves (03 5.2): the menus show these instead of the free ones while inside ----------
const PRISON = { menu: 'activities', group: 'self', tab: 'inside', prison: true, count: 1, slot: 'small', ages: [0, 99], price: {} };
MOVES.push(
  { ...PRISON, id: 'p:lift', label: 'Work out', desc: 'Pull iron in the yard.', run: () => ok('Push-ups until the count was called.', { str: gain('str', 2) }) },
  { ...PRISON, id: 'p:read', label: 'Library', desc: 'A cart of paperbacks with the covers torn off.', run: () => ok('You read the same book twice. The second time it made sense.', { smarts: gain('smarts', 2) }) },
  { ...PRISON, id: 'p:headdown', label: 'Keep your head down', desc: 'No trouble this year.', run: () => { P.prison.cleanYear = true; P.prison.safe = true; return meh('You were furniture for twelve months. Furniture is rarely stabbed.'); } },
  { ...PRISON, id: 'p:guard', label: 'Pay a guard', desc: 'A quiet year for a price.', price: { money: 1000 }, run: () => { P.prison.cleanYear = true; P.prison.safe = true; return meh('A guard looks at the ceiling while you pass the envelope. The year gets quieter.'); } },
  { ...PRISON, id: 'p:meet', label: 'Make friends', desc: 'Someone knows someone.', run: () => (typeof npc === 'function' ? (() => { const who = npc('inmate'); typeof shift === 'function' && shift(who, 8); return meh(`${who.name} shared a cigarette and a rumor.`, { respect: 1 }); })() : meh('A prisoner shared a cigarette and a rumor.', { respect: 1 })) },
  { ...PRISON, id: 'serve', label: 'Serve the rest', desc: 'Let the years pass until something needs you.', run: () => { const was = P.age; serveYears(); return meh(`${plural(P.age - was, 'year')} went by.`); } },
  { ...PRISON, menu: 'crime', tab: 'plans', id: 'p:yard', label: 'Win the yard', desc: 'Make the yard know your name.', slot: 'big',
    run: () => { P.prison.cleanYear = false; return brawl('thug', 'an inmate', () => ok('The yard moved aside for you.', { respect: 4 }), () => bad('You went down hard.', { respect: -2, health: -rnd(4, 10) }), () => bad('You backed away. The yard noticed.', { respect: -3 })); } },
);

// Years pass without the UI until an event waits, the sentence ends or the life does.
function serveYears() {
  const was = HEADLESS;
  HEADLESS = true;
  try {
    for (let i = 0; i < 12 && P.alive && P.state === 'prison' && !P.pending.length; i++) runYear();
  } finally { HEADLESS = was; }
}
