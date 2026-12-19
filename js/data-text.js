// Texts: VERDICTS, health scares, money events, year beats (docs/mvp/11, 13).
// Owner: B-B. Defines data and functions only; registers into MOVES, EVENTS or YEAR_HOOKS at load.

// The certificate's Remarks line, by class of death (13 sections 9.2 and 14).
const VERDICTS = {
  natural: ['Died in bed, the only place it was ever safe.', 'The obituary ran short. The gossip ran long.', 'Everyone expected it. The cake was ordered in advance.',
    'Died in bed. In this city, that is practically a retirement plan.', 'The doctor signed it before the pen dried.', 'A long life, by Velmora standards. Apologies to everyone who waited.'],
  shot: ['Shot on the steps of a church. The church declined to comment.', 'Someone had the last word. It was a short one.', 'The cause is listed as lead. The motive is listed as obvious.',
    'Left a will, a debt and a hat.', 'The shooter was never found. Nobody looked, which is a form of looking.', 'A quiet street, a loud noise, a short list of suspects.'],
  fight: ['Lost a fight. A rare mistake, since it was the last.', 'Pride took the first swing. Pride lost.', 'Beaten to death for reasons that did not survive the evening.',
    'Down in the first round of a long argument.', "The last thing seen was a fist. The last thing said was 'what'.", 'Proof that confidence is not armor.'],
  prison: ['Died in Saltmarsh. The library lost a reader and the yard lost a rumor.', 'Paid the debt in full. The wall had no change.', 'The guard noted the time of death and the time of lunch.',
    'The sentence ended before the sentence did.', 'Visiting hours were extended. The visitor was not.'],
  betrayed: ['Trusted the wrong man, who came highly recommended.', 'A friend. A kiss would have been more honest.', 'The informant was paid in full. The informer in advance.',
    'Trust was extended on credit. The interest was fatal.', 'The deal was sealed with a handshake and a second handshake, nearby.'],
  executed: ['The state took its due, with paperwork.', 'Finally, a deadline met.', 'The law kept its appointment.', 'A long road, ending on a short date.'],
  accident: ['A banana peel took what the families could not.', 'The cause is under investigation, by nobody.', 'Fate does not need a motive.', 'A stairwell had other plans.'],
};
const VERDICT_TAILS = {
  'the Last Don': 'The throne is empty. A crowd is already disagreeing about it.',
  'the Rat': 'The funeral was held in two cities, so everyone could skip it.',
  'the Good': 'Mourners came from all sides of the city and several sides of the law.',
  'the Unlucky': 'Nothing went right, which at least was consistent.',
};
// A simple keyword map from the cause text; the fallback class is 'fight' (13 section 13).
function causeClass(cause = '') {
  const c = cause.toLowerCase();
  if (/execut/.test(c)) return 'executed';
  if (/betray|rat\b|setup|set up|informant|skimming/.test(c)) return 'betrayed';
  if (/shot|gun|bullet|ambush|hit\b/.test(c)) return 'shot';
  if (/prison|saltmarsh|inmate|cell/.test(c)) return 'prison';
  if (/died (in|peacefully)|heart|illness|armchair|passed away|natural|sleep/.test(c)) return 'natural';
  if (/accident|fell|crash|stair/.test(c)) return 'accident';
  return 'fight';
}
function verdictFor(p = P) {
  const title = typeof finalTitle === 'function' ? finalTitle(p) : '', lines = [pick(VERDICTS[causeClass(p.cause)] || VERDICTS.fight)];
  if (VERDICT_TAILS[title]) lines.push(VERDICT_TAILS[title]);
  return lines;
}

// Events owned by the core spine. They run only when core.js queues them.
EVENTS.push(
  { id: 'broke', title: 'Behind on Rent', scene: true, when: () => true,
    text: p => `The month ended and ${p.debt > 3000 ? 'the debt has a face now: a landlord with a cousin' : 'the money did not'}. You owe ${cash(p.debt)}.`,
    hint: 'Nobody here forgives a debt. They only wait.',
    choices: [
      { label: 'Work odd jobs', run: p => { const n = Math.min(p.debt, rnd(300, 800)); return meh(`A week hauling crates at the docks. ${cash(n)} off the debt, and your back wants a word.`, { health: -rnd(1, 3) }, 'Worked to death', { debt: -n }); } },
      { label: 'Lean on a neighbor', run: p => (check(p.smarts, 45)
        ? ok('A neighbor lends it with a sigh and a long speech. Debt gone, pride bruised.', { respect: -1 }, '', { debt: -p.debt })
        : bad('The neighbor laughs, then tells the whole stairwell.', { respect: -3 })) },
      { label: 'Let it ride', run: p => bad('You ignored the pile of notices. It grew.', { respect: -1 }, '', { debt: Math.round(p.debt * 0.25) }) },
    ] },
  { id: 'scare', title: 'A Warning', scene: true, when: () => true,
    text: (p, c) => ({ 4: 'A tightness in the chest on the stairs. It passes. It does not feel like it is finished.', 2: 'You wake at three in the morning with your arm gone numb. The clock ticks louder than usual.', 1: 'The doctor reads your chart for a long time and then reads it again.' }[c.left] || 'Something in your body has started keeping a different schedule.'),
    choices: [
      { label: 'See a doctor', run: p => { const ok1 = (p.checkups || 0) < 10; P.checkups = (P.checkups || 0) + 1; return ok(ok1 ? 'A grey doctor tells you to stop smoking, stop worrying and stop brawling. You pay $300 and feel a little younger.' : 'The doctor has nothing new to add. You pay anyway.', { money: -300 }, '', { fate: ok1 ? 0.3 : 0 }); } },
      { label: 'Push on', run: () => meh('You told yourself it was indigestion.') },
      { label: 'Put affairs in order', run: p => (p.flags.affairs ? meh('Everything was in order already. Nobody believed it.')
        : ok('You write letters and settle small debts. It feels like closing a window before a storm.', { soul: 4 }, '', { fate: 0.5, flag: { affairs: true } })) },
    ] },
);

// Year beats (11 section 8, 00 3.6): one line a year at the opening, so no year is empty. {n} a first name, {o} a surname,
// {boss} a full name, {fam} a family, {place} a street spot.
const BEATS = {
  kid: ['The ice-cream man at the corner disappeared. The ice cream stayed.', 'Mrs. {o} changed her door lock again.', '{n} grew a whole inch and told everyone.',
    'A pigeon died on the school roof. Mrs. {o} gave a eulogy.', 'You found a coin under the fridge, the best thing that happens all week.'],
  teen: ["{n} got a tattoo. It says 'MOM' and spells it right, which was a risk.", 'A black car sat outside Nonna\'s Diner all night. Nobody ordered.', 'Someone burned the Southside pool. The pool was already dry.',
    'The {fam} were mentioned at a funeral. Quietly, and by name.'],
  adult: ['{boss} was seen at the bakery eating an eclair. It was not a social call.', 'The price of a lawyer went up 10%, as did the price of needing one.',
    'The harbor froze at the edges; a {fam} crate floated off with the ice.', 'A new bar opened on the Strip. It lasted a month, which is a record.', 'Velmora hosted a gala for orphans. The orphans left with a car.'],
  old: ['Another name on the list of people who know where the body is.', 'Your knees chose a side in the weather.', 'Someone named a bench after {n}. You sat on it out of spite.'],
};
function yearBeat(p = P) {
  const pool = BEATS[p.age <= 12 ? 'kid' : p.age <= 17 ? 'teen' : p.age >= 60 ? 'old' : 'adult'], last = p.seen.beat;
  const line = pick(pool.filter(l => l !== last).length ? pool.filter(l => l !== last) : pool);
  p.seen.beat = line;
  return line.replace('{n}', pick(FIRST_M.concat(FIRST_F))).replace('{o}', pick(LAST)).replace('{boss}', `${pick(FIRST_M)} ${pick(LAST)}`)
    .replace('{fam}', pick(FAMILIES)).replace('{place}', pick(['the docks', 'the Strip', 'the old market']));
}
registerHook('openYear', () => { if (P.seen.worldBeat !== P.age) note(yearBeat(), 'beat'); });
