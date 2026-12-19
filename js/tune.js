// Tunable numbers: TUNE, RESPECT_TIERS, FINAL_BASE, FINAL_EPITHET, NATURAL_CAUSES, ORG_NAMES (docs/mvp/06, 00).
// Owner: B-A. Defines data and functions only; registers into MOVES, EVENTS or YEAR_HOOKS at load.
// Every price, payout and rate in the system files comes from here (06 section 1-3); change numbers here only.

const TUNE = {
  bigSlots: 2, trainCap: 70, dieMean: 78, dieSd: 7, dieMin: 52, dieMax: 92,
  livingFrom: 22, livingBase: 500, livingPerStanding: 700, // per year (06 section 1); core.js reads these two keys through tuned()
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
const livingCost = (age, standing, flat) => (age < TUNE.livingFrom ? 0 : Math.max(0, TUNE.livingBase + TUNE.livingPerStanding * standing - (flat ? 200 + 300 * standing : 0)));
const wageFor = (rank, fam) => Math.round(TUNE.wage[Math.min(rank, TUNE.wage.length - 1)] * ((FAMILIES_DATA[fam] || {}).wageMul || 1));

// The street's word for your respect (00 4.2). tierOf(respect) -> { name, min }
const RESPECT_TIERS = [
  { name: 'Unknown', min: 0 }, { name: 'Local', min: 10 }, { name: 'Known', min: 25 },
  { name: 'Respected', min: 45 }, { name: 'Feared', min: 70 }, { name: 'Legend', min: 90 },
];
const respectTier = r => RESPECT_TIERS.reduce((t, x) => (r >= x.min ? x : t), RESPECT_TIERS[0]);

// Final titles, epithets and natural causes live in core.js (TITLE_BASE, CORE_CAUSES; B-B): not declared here.

// Names for an own organization (05 3.1).
const ORG_NAMES = ['The Narrows Boys', 'Quay Street Syndicate', 'The Saltmarsh Union', 'The Southside Crew', 'Crown Hill Associates', 'The Strip Collective', 'Heights Holdings', 'The Iron Harbor Gang'];
