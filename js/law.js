// The law: heat steps, caught roll, dossier entries, fines (docs/mvp/03). Wave 1: stubs, no arrest or prison yet.
// Owner: B-B. Defines data and functions only; registers into MOVES, EVENTS or YEAR_HOOKS at load.

// Heat steps (03 1.1). A climate (10) shifts every edge down: P.world.climate = 5 (watchful) or 10 (crackdown).
const LAW_STEPS = [[75, 'Wanted'], [50, 'Hunted'], [25, 'Watched'], [0, 'Quiet']];
function lawLabel(p = P) {
  if (p.state === 'prison') return 'Inside';
  const shift = (p.world && p.world.climate) || 0;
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
const caughtChance = (mods = 0) => clamp(0.25 + P.heat / 250 + mods, 0.2, 0.8);

// A failed crime: rolls caught. Returns { caught, ex?, fx?, line } for the move to fold into its outcome.
// what: dossier text ("Mugging"), weight 1-3. Under 18 it is a juvenile entry; for now every caught is an entry plus a fine
// of 300 x S (S = 1 + R/3, rounded), the ladder to arrest and prison comes in wave 2.
function lawCaught(what, weight = 1, mods = 0, place) {
  if (P.age <= 12 || !chance(caughtChance(mods))) return { caught: false, fx: {}, ex: {}, line: '' };
  const S = Math.max(1, Math.round(recordScore() + weight)), fine = Math.min(P.money, 300 * S);
  return {
    caught: true, fx: { money: -fine, heat: 2 }, ex: { rec: [{ what, weight, place, inst: 'criminal' }] },
    line: ` The police caught you. It goes on your file${fine ? `, and costs ${cash(fine)}` : ''}.`,
  };
}

// Natural cooling and the file's age, each Age +1 (03 1.2): -3 a year (-2 more for a Capo or better); none for children.
registerHook('lawTick', () => {
  if (P.age <= 12 || !P.heat) return;
  const cool = 3 + (P.fam && P.fam.rank >= 2 ? 2 : 0) + (P.state === 'prison' ? 2 : 0);
  applyFx({ heat: -cool });
});
