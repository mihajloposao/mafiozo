// Tunable numbers: TUNE, RESPECT_TIERS, FINAL_BASE, FINAL_EPITHET, NATURAL_CAUSES, ORG_NAMES (docs/mvp/06, 00).
// Owner: B-A. Defines data and functions only; registers into MOVES, EVENTS or YEAR_HOOKS at load.
// Every price, payout and rate in the system files comes from here (06 section 1-3); change numbers here only.

const TUNE = {
  bigSlots: 2, trainCap: 70, dieMean: 74, dieSd: 7, dieMin: 52, dieMax: 92,
  livingFrom: 22, living: { base: 500, perStanding: 700 }, // per year (06 section 1); a flat lowers it (02)
  wage: [4000, 9000, 24000, 60000], // family wage by rank, times FAMILIES_DATA.wageMul
  placePayUnit: 1500, racketUnit: 500, stakeCost: 2500, stakeReturn: 350, crewWage: 3000, retainer: 3000,
  soloLoot: 1.25, // x on loot when not in a family
  caught: { base: 0.25, perHeat: 1 / 250 }, // 02: caught = base + heat / 250 after a failed crime check
  econ: { boom: 1.2, normal: 1, bust: 0.8 },
  price: { gym: 40, gymVolkov: 15, treatPerHp: 15, treatMin: 150, treatMaxHp: 25, checkup: 300, lielow: 0, pickpocket: 0, bribeCop: 400, bribeClerk: 600, bribeJudge: 4000, candle: 20, tools: [100, 300] },
  loot: { pickpocket: 60, pickpocketFirst: 150, shoplift: 50, mugMin: 150, mugMax: 450, holdup: 1500, breakin: 3000, fightnight: 200, bank: [60000, 120000] },
  heat: { pickpocket: 2, shoplift: 2, mug: 3, extort: 3, fightnight: 3, holdupBase: 5, breakinBase: 3, bank: 25, cool: 3, lielow: 10, failHalf: true, none: 12 }, // heat never grows up to age 12
  soul: { shoplift: -1, mug: -4, holdup: -2, breakin: -1, extort: -3, threaten: -5, kill: -20 },
  diff: { easy: 30, normal: 50, hard: 70, brutal: 90, pickpocket: 35, pickpocketRich: 55, mug: 35, shopliftBase: 25, tierStep: 10 }, // tierD: d = 25 + 10 * tier
  gain: { gym: 3, streets: 2, spar: 2 },
  greatPerks: { respect: 4, smarts: 2 }, // sneak/safe/memory crime table (06 section 3)
  heatCool: 3, // yearly natural cooling (03)
  money: { treatCap: 25, fine: 300 }, // fine = 300 x weight
};

const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const placePay = tier => TUNE.placePayUnit * tier * tier; // what a place pays its protector a year
const racket = tier => TUNE.racketUnit * tier;
const livingCost = (age, standing, flat) => (age < TUNE.livingFrom ? 0 : Math.max(0, TUNE.living.base + TUNE.living.perStanding * standing - (flat ? 200 + 300 * standing : 0)));
const wageFor = (rank, fam) => Math.round(TUNE.wage[Math.min(rank, TUNE.wage.length - 1)] * ((FAMILIES_DATA[fam] || {}).wageMul || 1));

// The street's word for your respect (00 4.2). tierOf(respect) -> { name, min }
const RESPECT_TIERS = [
  { name: 'Unknown', min: 0 }, { name: 'Local', min: 10 }, { name: 'Known', min: 25 },
  { name: 'Respected', min: 45 }, { name: 'Feared', min: 70 }, { name: 'Legend', min: 90 },
];
const respectTier = r => RESPECT_TIERS.reduce((t, x) => (r >= x.min ? x : t), RESPECT_TIERS[0]);

// Final title (00 8.3): base by [top.dir][top.n]; 'none' and 'solo' share a row.
const FINAL_BASE = {
  solo: ['the Nobody', 'the Small-timer', 'the Hustler', 'the Operator', 'the Outlaw', 'the Ghost of Velmora'],
  inside: ['the Nobody', 'the Errand Boy', 'the Soldier', 'the Capo', 'the Underboss', 'the Don'],
  own: ['the Nobody', 'the Gang of Three', 'the Street Boss', 'the Gang Boss', 'the Family Head', 'the Don of Velmora'],
};
FINAL_BASE.none = FINAL_BASE.solo;
// First matching epithet wins (00 8.3). Each test reads the finished life: p = P, top = P.tally.top.
const FINAL_EPITHET = [
  { name: 'the Dead Young', test: p => p.age < 21 },
  { name: 'the Butcher', test: p => p.soul <= -60 && (p.tally.top || {}).n >= 3 },
  { name: 'the Good', test: p => p.soul >= 60 },
  { name: 'the Rat', test: p => !!(p.flags || {}).rat },
  { name: 'the Jailbird', test: p => (p.tally.prison || 0) >= 10 },
  { name: 'the Rich', test: p => (p.tally.peak || 0) >= 1000000 },
  { name: 'the Hunted', test: p => !!(p.flags || {}).killed && (p.tally.top || {}).n >= 3 },
  { name: 'the Survivor', test: p => p.age >= 80 },
  { name: 'the Unlucky', test: p => ((p.tally.top || {}).n || 0) <= 1 && p.age < 40 },
  { name: 'the Landlord', test: p => (p.tally.places || 0) >= 10 },
];
// finalTitle(p): "the Last Don", "the Fallen Capo" style per 00 8.3.
function finalTitle(p) {
  const top = (p.tally && p.tally.top) || { n: 0, dir: 'none' }, bases = FINAL_BASE[top.dir] || FINAL_BASE.solo, base = bases[Math.min(top.n || 0, 5)];
  if (top.n >= 5 && p.standing >= 5) return base.replace('the ', 'the Last ');
  if ((p.flags || {}).fallen) return base.replace('the ', 'the Fallen ');
  const e = FINAL_EPITHET.find(x => { try { return x.test(p); } catch (err) { return false; } });
  return e ? `${e.name} ${base.replace(/^the /, '')}` : base;
}

// Natural death causes, written without pronouns (11 section 7). A prison variant is used when P.state is 'prison'.
const NATURAL_CAUSES = [
  'Heart gave out during a card game. Held a pair of aces.',
  'Passed in bed. Nobody was surprised, least of all the doctor.',
  'Choked on an olive at a wedding. The olive was the one thing nobody saw coming.',
  'Pneumonia, in a cheap apartment, with a good cigar.',
  'A stroke at the barber\'s, mid-sentence.',
  'Peacefully, in the garden, over the last of the tomatoes.',
  'Slipped away during the second act of an opera. The first act was worse.',
  'Heart stopped on the stairs of the Crown Hill church, one step short of confession.',
  'Old age, which finally won a case nobody else could.',
];
const NATURAL_CAUSES_PRISON = ['Died in Saltmarsh Penitentiary, in the library, of a book that was overdue.', 'Died in a Saltmarsh cell. The warden sent flowers, which was a first.'];

// Names for an own organization (05 3.1).
const ORG_NAMES = ['The Narrows Boys', 'Quay Street Syndicate', 'The Saltmarsh Union', 'The Southside Crew', 'Crown Hill Associates', 'The Strip Collective', 'Heights Holdings', 'The Iron Harbor Gang'];
