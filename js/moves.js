// Moves: MOVES entries and the self and solo crimes (docs/mvp/02 sections 1-3).
// Owner: B-A. Defines data and functions only; registers into MOVES at load.
//
// Contract with the menus (game.js, B-B): a move is { id, group, menu, tab, label, desc, slot, count, ages, req(p), where, price, note, run(p, c) }.
//  - startMove charges price.money, counts P.done[id], spends a Big slot and sets c.place (a PLACES object) when `where` (one place type or id) is given.
//  - Moves whose places are a mix of types (breakin, fightnight) leave `where` empty and pick a known place themselves (pickPlace).
//  - run() returns ok|bad|meh(text, fx, cause, ex), a brawl(...), or { sneak|safe } whose end() returns an outcome.
//  - Caught: lawCaught(what, weight, mods, place) from law.js decides; its fx/ex/line are folded into the outcome.
// Needs at call time: P, ok/bad/meh, brawl, rnd, chance, pick, check, gain, cash, hpMax, lawCaught, tune.js, city.js, minigames.js.

const heatAt = n => (P.age < 13 ? 0 : n); // children never gain heat (owner)
const lootOf = (unit, tier) => Math.round(unit * tier * rnd(60, 140) / 100 * (P.fam ? 1 - famCut() : TUNE.soloLoot));
const placeObj = c => (c && c.place ? (typeof c.place === 'string' ? placeById(c.place) : c.place) : null);
// A place for a move: the one the menu passed, else a known open one of the given types/ids, else a rumour, else any.
function pickPlace(c, types) {
  let pl = placeObj(c);
  if (!pl || !placeOpen(pl.id)) {
    const known = knownPlaces(...types);
    pl = known.length ? pick(known) : learnRumourPlace(...types) || pick(placesOfType(...types).filter(x => placeOpen(x.id)));
  }
  if (pl) learnPlace(pl.id);
  return pl || null;
}
const placeName = pl => (pl ? pl.name : 'a stranger');
const addFx = (a, b) => { const o = { ...a }; for (const k in b) o[k] = (o[k] || 0) + b[k]; return o; };
const bonusFx = (room, bonus) => (bonus && room && room.bonus ? room.bonus.fx || {} : {});

// A failed crime: the law rolls caught (heat full when caught, half on a clean failure; 02 section 2).
function failed(what, text, { heat = 0, weight = 1, place = null, fx = {}, deed = null, cause = null } = {}) {
  const L = typeof lawCaught === 'function' ? lawCaught(what, weight, 0, place && place.id) : { caught: false, fx: {}, ex: {}, line: '' };
  const ex = { ...L.ex };
  if (deed) ex.deed = deed;
  return bad(text + L.line, addFx({ ...fx, heat: heatAt(L.caught ? heat : Math.ceil(heat / 2)) }, L.fx), cause, ex);
}

// ---- Self (Activities) ----
MOVES.push({
  id: 'gym', group: 'self', menu: 'activities', tab: 'self', label: 'Hit the Iron Bear', desc: 'Strength, slowly.', slot: 'small', count: 1, ages: [14, 99], where: null,
  get price() { return { money: P.age < 18 ? 0 : P.fam && P.fam.name === 'Volkov' ? TUNE.price.gymVolkov : TUNE.price.gym }; }, note: '',
  run: p => {
    const g = p.str >= TUNE.trainCap ? 0 : gain('str', TUNE.gain.gym);
    return g ? ok(pick(['Three sets, one bruise. The bar was heavier than it looked.', 'You lifted until the old man in the corner nodded once.', 'Sweat, iron and Russian swearing. Something grew.']), { str: g })
      : meh('You have lifted everything the Iron Bear owns. Only real fights make you stronger now.');
  },
});
MOVES.push({
  id: 'streets', group: 'self', menu: 'activities', tab: 'self', label: 'Learn the streets', desc: 'Smarts, and a rumour.', slot: 'small', count: 1, ages: [13, 99], where: null,
  price: { money: 0 }, note: '',
  run: p => {
    const g = p.smarts >= TUNE.trainCap ? 0 : gain('smarts', TUNE.gain.streets), pl = learnRumourPlace();
    return ok(`You walked until the city started talking. ${DISTRICT_LINES[pl ? pl.district : p.district]}${pl ? ` People say ${pl.name} is worth a look.` : ''}`, g ? { smarts: g } : {});
  },
});
MOVES.push({
  id: 'treat', group: 'self', menu: 'activities', tab: 'self', label: 'Patch up', desc: 'The clinic fixes you for a price.', slot: 'small', count: 1, ages: [5, 99], where: 'clinic',
  req: p => p.health < hpMax() && placeOpen('clinic'),
  get price() { const miss = Math.min(TUNE.price.treatMaxHp, hpMax() - P.health); return { money: Math.max(TUNE.price.treatMin, miss * TUNE.price.treatPerHp) }; },
  note: 'The doctor writes things down.',
  run: p => {
    learnPlace('clinic');
    const miss = Math.max(0, Math.min(TUNE.price.treatMaxHp, hpMax() - p.health));
    return p.heat >= 25 // an honest doctor reports suspicious wounds
      ? ok(`Stitched and bandaged. The doctor asked no questions and wrote down every answer. HP back by ${miss}.`, { health: miss, heat: heatAt(4) }, null, { rec: [{ what: 'Treated for wounds', weight: 1, place: 'clinic', inst: 'criminal' }] })
      : ok(`The clinic fixed you up. HP back by ${miss}.`, { health: miss });
  },
});
MOVES.push({
  id: 'lielow', group: 'self', menu: 'activities', tab: 'self', label: 'Lie low', desc: 'Heat down. No solo crime this year.', slot: 'small', count: 1, ages: [14, 99], req: p => p.heat >= 5, where: null,
  price: { money: 0 }, note: '',
  run: () => ok(pick(['You stayed in, kept the curtains shut and learned the names of every pigeon outside.', 'Three weeks of boring. The best weeks of your year.']), { heat: -TUNE.heat.lielow }),
});

// ---- Solo (Crime) ----
MOVES.push({
  id: 'pickpocket', group: 'solo', menu: 'crime', tab: 'solo', label: 'Pick a pocket', desc: 'Small money, small risk.', slot: 'small', count: 2, ages: [14, 99], where: null,
  price: { money: 0 }, note: 'Heat +',
  run: p => {
    const rich = ['Harbor Heights', 'Crown Hill'].includes(p.district) ? chance(0.5) : chance(0.2), d = rich ? TUNE.diff.pickpocketRich : TUNE.diff.pickpocket;
    if (check(p.smarts, d)) {
      const first = !p.flags.pickedOnce, money = first ? TUNE.loot.pickpocketFirst : Math.round(TUNE.loot.pickpocket * rnd(60, 140) / 100 * (rich ? 2 : 1));
      return ok(first ? 'Your first wallet. It was lighter than your conscience, which was already light.' : pick(['A wallet, a tram, a lucky smile.', 'The tourist never felt a thing. Neither did you.']),
        { money, respect: 1, heat: heatAt(TUNE.heat.pickpocket) }, null, { flag: { pickedOnce: true } });
    }
    return failed('Pickpocketing', rich ? 'The mark wore a coat that cost more than your block, and the hand inside it was quick.' : 'A hand clamped on your wrist halfway to the pocket.', { heat: 4, fx: { respect: -2 } });
  },
});
MOVES.push({
  id: 'shoplift', group: 'solo', menu: 'crime', tab: 'solo', label: 'Shoplift', desc: 'A shelf, a coat, a keeper who looks away. Sometimes.', slot: 'small', count: 1, ages: [14, 99], where: 'shop',
  price: { money: 0 }, note: 'Heat +. Hurts if it goes wrong.',
  run: (p, c) => {
    const pl = pickPlace(c, ['shop']), tier = (pl && pl.tier) || 1;
    if (check(p.smarts, TUNE.diff.shopliftBase + TUNE.diff.tierStep * tier)) {
      const money = Math.round(TUNE.loot.shoplift * tier * rnd(60, 140) / 100);
      return ok(`${placeName(pl)} never saw the shelf get lighter. Worth about ${cash(money)} on the street.`, { money, heat: heatAt(TUNE.heat.shoplift), soul: TUNE.soul.shoplift });
    }
    return failed('Shoplifting', 'The keeper had a bat and a bad mood.', { heat: 4, place: pl, fx: { health: -rnd(2, 6), respect: -1 } });
  },
});
MOVES.push({
  id: 'mug', group: 'solo', menu: 'crime', tab: 'solo', label: 'Mug someone', desc: 'Fast cash. A bad pick becomes a fight.', slot: 'small', count: 1, ages: [16, 99], where: null,
  price: { money: 0 }, note: 'Heat +. Soul -.',
  run: p => {
    if (check(p.str, TUNE.diff.mug)) {
      const money = rnd(TUNE.loot.mugMin, TUNE.loot.mugMax);
      return ok(`A quiet alley, a loud argument, ${cash(money)} in your pocket.`, { money, respect: 2, heat: heatAt(TUNE.heat.mug), soul: TUNE.soul.mug }, null, { deed: { kind: 'robbed', size: 1 } });
    }
    return brawl('thug', 'the mark',
      () => ok('The mark swung first and lost. You took what fell out of the pockets.', { money: rnd(40, 120), respect: 2, heat: heatAt(5), soul: TUNE.soul.mug }),
      () => failed('Mugging', 'Bigger than you. A lot bigger. The mark kept the wallet and gave you a lesson.', { heat: 5, weight: 2, fx: { respect: -2 }, cause: 'Beaten in an alley over a wallet' }),
      () => meh('You ran before it got ugly. Your pride stayed in the alley.', { respect: -2, heat: heatAt(3) }));
  },
});
MOVES.push({
  id: 'fightnight', group: 'solo', menu: 'crime', tab: 'solo', label: 'Back-room fight', desc: 'A cage, a crowd and a stake.', slot: 'big', count: 1, ages: [16, 99], where: null,
  price: { money: 100 }, note: 'Stake $100. Hurts. Heat +',
  run: (p, c) => {
    const pl = pickPlace(c, ['bar_quay', 'iron_bear', 'coldstore']), tier = clampN((pl && pl.tier) || 1, 1, 3), stake = 100;
    const foeName = tier >= 3 ? pick(NIGHT_FIGHTER_NAMES_HI) : pick(NIGHT_FIGHTER_NAMES), prize = stake * 2 + TUNE.loot.fightnight * tier, Name = foeName[0].toUpperCase() + foeName.slice(1);
    return brawl('nightfighter' + tier, foeName,
      () => ok(`${Name} went down and the room paid up. ${cash(prize)} and a few new friends.`, { money: prize, respect: rnd(3, 8), heat: heatAt(TUNE.heat.fightnight) }, null, { deed: { kind: 'fightwon', place: pl && pl.id, size: 1 } }),
      () => bad(`${Name} was better tonight. The stake is gone, and so is a tooth.`, { respect: -2, heat: heatAt(TUNE.heat.fightnight) }, `Beaten to death in a back-room fight against ${foeName}`),
      () => meh('You ran out of the cage. The crowd remembered.', { respect: -4, heat: heatAt(TUNE.heat.fightnight) }));
  },
});
// Holdup: quiet (a sneak) or loud (strength; a fight if it fails). The way follows the player's strengths.
MOVES.push({
  id: 'holdup', group: 'solo', menu: 'crime', tab: 'solo', label: 'Hold up a place', desc: 'A till, a threat, a head start.', slot: 'big', count: 1, ages: [17, 99], where: 'shop',
  price: { money: 0 }, note: 'Heat +. Soul -.',
  run: (p, c) => {
    const pl = pickPlace(c, ['shop', 'betting', 'nightclub']), tier = clampN((pl && pl.tier) || 1, 1, 4), heat = TUNE.heat.holdupBase + tier, what = `Holdup at ${placeName(pl)}`;
    const deed = { kind: 'robbed', place: pl && pl.id, size: 2 }, full = lootOf(TUNE.loot.holdup, tier);
    const win = (text, money, extra = {}, hx = heat) => ok(text, addFx({ money, respect: 3, heat: heatAt(hx), soul: TUNE.soul.holdup }, extra), null, { deed });
    const d = 25 + TUNE.diff.tierStep * tier;
    if (Math.random() >= p.smarts / (p.smarts + p.str * 2 + 1)) { // loud
      if (check(p.str, d)) return win(`${placeName(pl)} emptied the till and stared at the floor. You were out before the bell stopped ringing.`, full);
      return brawl('thug', `the owner of ${placeName(pl)}`,
        () => win('The owner pulled a bat. You pulled harder. The till was yours after all.', Math.round(full * 0.6)),
        () => failed(what, 'The owner had a bat and a bad mood, and the neighbours had a phone.', { heat: 10, weight: 2, place: pl, fx: { respect: -4 }, deed }),
        () => failed(what, 'You bolted with nothing but a story.', { heat: 8, place: pl, fx: { respect: -2 } }));
    }
    const room = sneakRoom(ROOM_FOR_TYPE[pl ? pl.type : 'shop'] || 'shop_quiet');
    return { sneak: { room, entry: 'front', label: `Holdup: ${placeName(pl)}`, end: (how, bonus) => {
      const extra = bonusFx(room, bonus);
      if (how === 'win') return win(`Nobody saw you take it from ${placeName(pl)}. Nobody ever will.`, full, extra);
      if (how === 'loud') return win(`It got loud at ${placeName(pl)}, but the cash came with you.`, Math.round(full * 0.6), extra, heat + 10);
      if (how === 'quit') return meh('You backed off before it went wrong. Maybe next year.');
      if (how === 'fled') return failed(what, 'You got out, but empty-handed.', { heat: 6, place: pl, fx: { respect: -2 } });
      return failed(what, 'The guard had you before the till was open.', { heat: 12, weight: 2, place: pl, fx: { respect: -4 }, deed });
    } } };
  },
});
// Break in: a safe at jewelers and galleries, a sneak at hotels and the marina. Tools cost money.
MOVES.push({
  id: 'breakin', group: 'solo', menu: 'crime', tab: 'solo', label: 'Break in', desc: 'Somebody else\'s door, somebody else\'s safe.', slot: 'big', count: 1, ages: [17, 99], where: null,
  price: { money: 200 }, note: 'Tools: $200. Heat +.',
  run: (p, c) => {
    const pl = pickPlace(c, ['jeweler', 'gallery', 'hotel', 'marina']), tier = clampN((pl && pl.tier) || 3, 1, 5), heat = TUNE.heat.breakinBase + tier, what = `Break-in at ${placeName(pl)}`;
    const deed = { kind: 'robbed', place: pl && pl.id, size: 2 }, full = lootOf(TUNE.loot.breakin, tier);
    const done = (how, extra, text) => {
      if (how === 'win') return ok(text, addFx({ money: full, respect: 4, smarts: 1, heat: heatAt(heat), soul: TUNE.soul.breakin }, extra), null, { deed });
      if (how === 'loud') return ok(text, addFx({ money: Math.round(full * 0.6), respect: 1, heat: heatAt(heat + 8), soul: TUNE.soul.breakin }, extra), null, { deed });
      if (how === 'quit') return meh('You walked away before it went wrong. Maybe next year.');
      return failed(what, how === 'fled' ? 'You got out, but empty-handed.' : 'An alarm, a flashlight, a short conversation.', { heat: how === 'fled' ? 6 : 12, weight: how === 'fled' ? 1 : 2, place: pl, fx: { respect: how === 'fled' ? -2 : -4 }, deed: how === 'fled' ? null : deed });
    };
    if (pl && ['jeweler', 'gallery'].includes(pl.id)) {
      const job = safeJob('pawn-lockbox', clampN(tier - 3, 0, 2), how => done(how === 'open' ? 'win' : how === 'quit' ? 'quit' : 'caught', {}, `${placeName(pl)} opened up for you. Cold steel, quiet hands.`));
      return { safe: { ...job, place: pl.name, brief: `${pl.name} keeps its best things behind a steel door. The code is five digits and a bad habit.`, win: `${pl.name} was a lot lighter when you left.` } };
    }
    const room = sneakRoom(ROOM_FOR_TYPE[pl ? pl.type : 'hotel'] || 'club_back');
    return { sneak: { room, entry: 'front', label: `Break-in: ${placeName(pl)}`, end: (how, bonus) => done(how, bonusFx(room, bonus), `You were in and out of ${placeName(pl)} like a rumour.`) } };
  },
});
