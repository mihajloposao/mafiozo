// People moves: meet, favor, bribe, threaten, recruit (docs/mvp/02, 08 section 9).
// Owner: B-B. Defines data and functions only; registers into MOVES, EVENTS or YEAR_HOOKS at load.
// They need people.js (B-A): npc(role), person(id), persuade(person, kind) -> { ok, grade }, shift(person, d). Until those exist
// every move here stays hidden (peopleReady()).

const peopleReady = () => typeof npc === 'function' && typeof persuade === 'function' && typeof shift === 'function';
const PEOPLE = { menu: 'activities', group: 'people', slot: 'small', count: 1, ages: [14, 99], price: {} };
// persuade accepts (person, kind) per 08; tolerate the other order and a plain boolean.
function talk(who, kind) {
  let r = persuade(who, kind);
  if (r === undefined) r = persuade(kind, who);
  return r && typeof r === 'object' ? r : { ok: !!r, grade: r ? 'ok' : 'bad' };
}
function know(who) {
  if (typeof markMet === 'function') markMet(who, 'a conversation');
  const k = P.known.people;
  if (who && who.id != null && !k.includes(who.id)) k.push(who.id);
  P.unread.profile = (P.unread.profile || 0) + 1;
}
const nm = who => (who && who.name) || 'the stranger';
// The person a move acts on: picked in the sheet (c.person) or, headless, a fitting known one or a new one.
const target = (c, role) => c.person || npc(role);

const MEET_ROLES = ['bartender', 'dockhand', 'clerk', 'shopkeeper', 'cabbie'];
const RUMOURS_MEET = ['The Volkovs drink at the docks. The Delacroix do not drink at all.', 'Someone is paying cash for quiet shopfronts.', 'A cop on Crown Hill takes lunch at the same hour every day.', 'The Castellanos pay on the first of the month, in person.'];

MOVES.push(
  { ...PEOPLE, id: 'meet', label: 'Meet someone', desc: 'A drink, a name, a rumor.', count: 2, req: peopleReady, who: 'new', roles: MEET_ROLES,
    run: (p, c) => {
      const who = npc(pick(MEET_ROLES)), r = talk(who, 'meet');
      if (r.ok) { shift(who, rnd(5, 10)); know(who); return ok(`${nm(who)} talked for an hour and meant maybe half of it. ${pick(RUMOURS_MEET)}`, { respect: 0 }); }
      shift(who, -2);
      return meh(`${nm(who)} gave a nod and no name.`);
    } },
  { ...PEOPLE, id: 'favor', label: 'Ask a favor', desc: 'Call in what is owed, or start owing.', req: p => peopleReady() && knownFriends().length > 0, who: 'known', pick: () => knownFriends(),
    run: (p, c) => {
      const who = c.person || knownFriends()[0], r = talk(who, 'favor');
      if (!r.ok) { shift(who, -8); return bad(`${nm(who)} looked at the floor. "Not this time." The door stays shut.`); }
      shift(who, -3);
      return ok(`${nm(who)} found an envelope. "Pay it back whenever. Do not make me ask."`, { money: rnd(300, 800) });
    } },
  { ...PEOPLE, id: 'bribe:cop', label: 'Bribe a cop', desc: 'A quiet word and an envelope.', ages: [18, 99], price: { money: 400 }, note: 'Heat -', req: peopleReady,
    run: (p, c) => {
      const who = npc('cop'), r = talk(who, 'bribe');
      if (r.ok) { shift(who, 5); know(who); return ok(`${nm(who)} took the envelope without breaking stride. A file got a little thinner.`, { heat: -10 }, '', { flag: { bribed: true } }); }
      shift(who, -15);
      return bad(`${nm(who)} looked at the envelope, then at you. "Put that away." It went on a report instead.`, { heat: 8 }, '', { flag: { bribed: true } });
    } },
  { ...PEOPLE, id: 'bribe:clerk', label: 'Bribe a clerk', desc: 'Paperwork has a price.', ages: [18, 99], price: { money: 600 }, req: p => peopleReady() && p.dossiers.criminal.some(e => e.weight === 1),
    run: (p, c) => {
      const who = npc('clerk'), r = talk(who, 'bribe');
      if (!r.ok) { shift(who, -15); return bad(`${nm(who)} stamped the envelope "received" and said nothing else.`, { heat: 4 }); }
      const i = p.dossiers.criminal.findIndex(e => e.weight === 1);
      if (i >= 0) p.dossiers.criminal.splice(i, 1);
      shift(who, 5);
      return ok(`${nm(who)} lost one page. Offices do that.`, {}, '', { flag: { bribed: true } });
    } },
  { ...PEOPLE, id: 'threaten', label: 'Lean on someone', desc: 'A quiet word with a loud meaning.', ages: [16, 99], note: 'Heat +, Soul -', req: p => peopleReady() && knownFriends(true).length > 0, who: 'known', pick: () => knownFriends(true),
    run: (p, c) => {
      const who = c.person || knownFriends(true)[0], r = talk(who, 'threaten');
      if (r.ok) { shift(who, -20); return ok(`${nm(who)} paid without being asked twice.`, { money: rnd(120, 400), heat: 3, soul: -5 }); }
      shift(who, -30);
      return bad(`${nm(who)} did not scare. There was a scuffle, and a small crowd.`, { heat: 3, soul: -5, health: -rnd(1, 4), respect: -2 });
    } },
  { ...PEOPLE, id: 'recruit', label: 'Recruit', desc: 'Someone who would follow you.', ages: [18, 99], req: p => peopleReady() && recruitable().length > 0, who: 'known', pick: () => recruitable(),
    run: (p, c) => {
      const who = c.person || recruitable()[0], r = talk(who, 'recruit');
      if (!r.ok) { shift(who, -5); return meh(`${nm(who)} said no, kindly. The kind kind.`); }
      if (typeof crewApply === 'function') crewApply({ add: [who.id] });
      return ok(`${nm(who)} shook on it. You are somebody's boss now.`, { respect: 1 }, '', { crew: { add: [who.id] } });
    } },
);

const recruitable = () => knownFriends().filter(w => w.op >= 5 && !(P.org && P.org.crew.includes(w.id)));
// Living people the player knows (met), optionally only those with a reason to fear or owe (op not hostile).
function knownFriends(any) {
  if (typeof person !== 'function') return [];
  return (P.known.people || []).map(id => person(id)).filter(w => w && w.alive !== false && (any || w.op >= 5));
}

// Extort (02, 06): lean on a place for a yearly payment. Success makes it your racket (power.js pays it each year);
// a place a family protects is its tax, so the local muscle answers. Solo crime tab, once a year.
const racketPay = tier => 500 * tier;
MOVES.push({ menu: 'crime', group: 'solo', tab: 'solo', id: 'extort', label: 'Squeeze a business', desc: 'A weekly envelope for being left alone.', slot: 'small', count: 1,
  ages: [16, 99], where: 'extort', price: {}, note: 'Heat +, Soul -',
  req: p => p.respect >= 5 || p.tally.jobs >= 1,
  run: (p, c) => {
    const pl = c.place || (typeof pickPlace === 'function' ? pickPlace(c, ['extort']) : null);
    if (!pl) return meh('Nobody worth squeezing came to mind.');
    const st = typeof cityOf === 'function' ? cityOf(pl.id) : {}, tier = pl.tier || 1, deed = { kind: 'extorted', place: pl.id, size: Math.min(3, tier) };
    const guarded = st && st.prot && st.prot !== 'player';
    if (guarded && st.prot !== 'police') {
      if (!check((p.smarts + p.str) / 2, 60 + tier * 5)) return bad(`${pl.name} already pays the ${typeof clan === 'function' ? clan(st.prot) : st.prot}. Their man made that clear, with his hands.`, { health: -rnd(1, 5), respect: -3, heat: 2 }, '', { deed });
    }
    if (!check(0.5 * p.smarts + 0.35 * p.respect + 0.15 * p.str, 35 + tier * 8)) {
      const L = typeof lawCaught === 'function' ? lawCaught('Extortion', 1, 0, pl.id) : { fx: {}, ex: {}, line: '' };
      return bad(`${pl.name} called your bluff and then called the police.${L.line}`, { heat: 2 + (L.fx.heat || 0), respect: -2 }, '', { ...L.ex, deed });
    }
    const first = racketPay(tier);
    return ok(`${pl.name} pays. The owner counts out ${cash(first)} without meeting your eyes. It will be the same next year.`, { money: first, respect: 2, soul: -3, heat: 3 }, '',
      { assets: { rackets: '+' + pl.id }, city: guarded ? undefined : { [pl.id]: { prot: 'player', pays: true } }, deed });
  } });
