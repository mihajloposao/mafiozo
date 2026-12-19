// Core rules: check, gain, bodyTick, moneyTick, deathCheck, applyEx, records, titles, hall (docs/mvp/00).
// Owner: B-B. Defines data and functions only; registers into MOVES, EVENTS or YEAR_HOOKS at load.
// Numbers: read TUNE (tune.js, B-A) when it has the key, else the default given here.

const tuned = (key, dflt) => (typeof TUNE === 'object' && TUNE && TUNE[key] !== undefined ? TUNE[key] : dflt);

// ---------- the two seams every system uses (00 9.3b) ----------
const check = (score, d) => Math.random() < clamp(0.5 + (score - d) / 100, 0.05, 0.95);
const gain = (stat, base) => Math.floor(base * (1 - P[stat] / 100) + Math.random()); // training; above TRAIN_CAP the move itself refuses
const TRAIN_CAP = 70;

// ---------- the body (00 5.4, 5.6) ----------
const ageCap = age => (age <= 12 ? 35 : age <= 54 ? 100 : Math.max(40, 100 - 2 * (age - 54)));
const hpCap = () => Math.max(20, ageCap(P.age) - (P.scars || 0));
function stageOf(p) {
  if (p.age <= 12) return 'Kid';
  if (p.age <= 17) return 'Teen';
  if (p.age >= 60) return 'Old';
  const s = standingNow(p);
  return s >= 4 ? 'Power' : s >= 2 ? 'Rising' : 'Rookie';
}
// Standing 0-5: inside a family it follows the rank (Associate = 1); otherwise what power.js/the moves set in P.standing.
const standingNow = p => (p.fam ? p.fam.rank + 1 : p.standing || 0);

// ---------- a new or loaded life gets every v2 field (00 9.3); safe to call again ----------
function ensureV2(p) {
  const d = { dir: 'none', standing: 0, big: 0, cool: {}, scars: 0, fate: 0, state: 'free', prison: null, debt: 0, origin: {}, flags: {},
    dossiers: { criminal: [], school: [] }, org: null, assets: { stakes: [], rackets: [], flat: false, suitUntil: 0, officials: {} },
    dirty: 0, known: { places: [], people: [] }, city: {}, people: {}, world: {}, school: {}, edu: {}, unread: { activities: 0, crime: 0, profile: 0 }, fall: null,
    checkups: 0, trained: 0, seen: {} };
  for (const k in d) if (p[k] == null) p[k] = d[k];
  if (p.dieAt == null) p.dieAt = drawDieAt();
  if (p.fam && p.fam.trust == null) p.fam.trust = 30;
  const t = p.tally || (p.tally = {});
  for (const [k, v] of Object.entries({ peak: 0, peakRespect: 0, places: 0, crew: 0, prison: 0, jobs: 0, kills: 0 })) if (t[k] == null) t[k] = v;
  if (!t.top) t.top = { n: 0, dir: 'none' };
  return p;
}

function drawDieAt() { // normal(mean 74, sd 7), clamped 52-92; never shown
  const z = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  return clamp(tuned('dieMean', 74) + tuned('dieSd', 7) * z, 52, 92);
}
const smartsDraw = () => Math.round((rnd(15, 90) + rnd(15, 90)) / 2); // triangular: fewer extremes

// ---------- Age +1 steps ----------
registerHook('deathCheck', () => {
  // the year that just ended leaves its marks on the hidden death year
  if (P.heat >= 70) P.dieAt -= 0.5;
  if (P.state === 'prison') P.dieAt -= 0.5;
  if (P.health < hpCap() / 4) P.dieAt -= 0.3;
  P.dieAt = clamp(P.dieAt, 52, 92); // natural death only between 52 and 92 (00 7)
  if (P.age >= Math.round(P.dieAt) && P.age >= 52) {
    die(pick(P.state === 'prison' ? CORE_CAUSES.prison : CORE_CAUSES.free)); // runYear skips the rest and still saves and renders
    return;
  }
  const left = Math.round(P.dieAt) - P.age;
  if ([4, 2, 1].includes(left) && !(P.seen.scare || {})[left]) {
    (P.seen.scare = P.seen.scare || {})[left] = 1;
    P.pending.push({ id: 'scare', c: makeCtx(EVENTS.find(e => e.id === 'scare'), { left }) });
  }
});
// Natural causes live here (core.js owns them); tune.js need not define NATURAL_CAUSES.
const CORE_CAUSES = {
  free: ['Died peacefully in bed', 'Heart gave out in the night', 'Passed away after a short illness', 'Died in an armchair with the radio on', 'Heart failure on the stairs', 'Pneumonia, after a hard winter', 'Went to sleep and did not wake', 'Died at the kitchen table over a crossword'],
  prison: ['Died in the Saltmarsh infirmary', 'Heart gave out in a cell', 'Died of pneumonia behind the wall', 'Passed away in the prison hospital, unvisited'],
};

registerHook('bodyTick', () => {
  const a = P.age, notes = [];
  const regen = a <= 44 ? rnd(0, 5) : a <= 54 ? rnd(0, 3) : a <= 64 ? rnd(0, 2) : rnd(0, 1);
  const sd = a >= 75 ? -2 : a >= 55 ? -1 : a >= 45 ? (chance(0.5) ? -1 : 0) : a >= 25 ? 0 : a >= 18 ? (P.str < 55 ? 1 : 0) : a >= 13 ? (P.str < 60 ? 1 : 0) : 0;
  const cap = hpCap();
  if (P.health > cap) { P.health = cap; if (a > 54) notes.push('Your body keeps less in reserve now.'); }
  applyFx({ health: regen });
  if (sd) {
    const was = P.str;
    P.str = Math.max(5, P.str + sd);
    if (P.str < was && sd < 0) notes.push(pick(['Your knees have opinions.', 'Stairs have become a negotiation.', 'The old punches land a little slower.']) + ` Strength ${P.str - was}.`);
  }
  notes.forEach(t => note(t, ''));
});

// Income and upkeep (06 1): living cost from 22; a shortfall becomes the 'broke' event instead of vanishing.
registerHook('moneyTick', () => {
  if (P.state === 'prison') return; // living cost suspended inside; stakes and wages run at half elsewhere
  const stand = standingNow(P), old = P.age >= 65;
  let cost = P.age < 22 ? 0 : tuned('livingBase', 500) + tuned('livingPerStanding', 700) * stand - (P.assets.flat ? 300 * stand + 200 : 0);
  if (old) cost = Math.round(cost / 2); // the old live smaller
  cost = Math.max(0, cost);
  const owed = cost + (P.assets.lawyer ? 3000 : 0) + P.debt; // the lawyer's retainer
  if (!owed) return;
  if (P.money >= owed) { P.money -= owed; P.debt = 0; if (cost) note(`Rent, food and the usual: ${cash(owed)}.`, ''); return; }
  const first = P.debt === 0, paid = P.money, cap = 3000 + 3 * cost; // debt stops growing at a cap
  P.debt = Math.min(owed - P.money, cap);
  P.money = 0;
  note(paid ? `You paid ${cash(paid)} of the ${cash(owed)} you owe. The rest is waiting.` : `You owe ${cash(P.debt)} and have nothing.`, 'bad');
  if (first || P.age - (P.seen.broke == null ? -9 : P.seen.broke) >= 6) { // a meaningful event, not a yearly loop
    P.seen.broke = P.age;
    P.pending.push({ id: 'broke', c: makeCtx(EVENTS.find(e => e.id === 'broke')) });
  }
});

// ---------- extras on outcomes (00 9.2) ----------
function applyEx(ex) {
  if (!ex) return;
  if (ex.trust && P.fam) P.fam.trust = clamp(P.fam.trust + ex.trust);
  if (ex.op && typeof shift === 'function') for (const [id, n] of Object.entries(ex.op)) shift(id, n);
  for (const r of ex.rec || []) fileAdd(r.inst || 'criminal', r);
  if (ex.scar) { P.scars += ex.scar; P.dieAt -= ex.scar / 5; P.health = Math.min(P.health, hpCap()); }
  if (ex.fate) P.dieAt = clamp(P.dieAt + ex.fate, 52, 92);
  if (ex.dir) P.dir = ex.dir;
  if (ex.standing) setStanding(P.standing + ex.standing);
  if (ex.flag) Object.assign(P.flags, ex.flag);
  if (ex.cool) Object.assign(P.cool, ex.cool);
  if (ex.debt) P.debt = Math.max(0, P.debt + ex.debt);
  if (ex.city) for (const [id, patch] of Object.entries(ex.city)) P.city[id] = { ...(P.city[id] || {}), ...patch };
  if (ex.deed) {
    if (['robbed', 'extorted', 'killed', 'fightwon'].includes(ex.deed.kind)) P.tally.jobs = (P.tally.jobs || 0) + (ex.deed.kind === 'fightwon' ? 0 : 1);
    const pl = ex.deed.place && typeof PLACES !== 'undefined' ? PLACES.find(x => x.id === ex.deed.place) : null;
    if (pl) P.tally.bestTier = Math.max(P.tally.bestTier || 0, pl.tier);
    if (typeof onDeed === 'function') onDeed(ex.deed);
  }
  if (ex.assets) {
    const a = P.assets;
    for (const k of ['stakes', 'rackets']) if (ex.assets[k]) { const v = ex.assets[k]; typeof v === 'string' && v[0] === '-' ? (a[k] = a[k].filter(x => x !== v.slice(1))) : a[k].push(String(v).replace(/^\+/, '')); }
    if (ex.assets.flat != null) a.flat = ex.assets.flat;
    if (ex.assets.suitUntil != null) a.suitUntil = ex.assets.suitUntil;
    if (ex.assets.officials) Object.assign(a.officials, ex.assets.officials);
  }
  if (ex.crew && typeof crewApply === 'function') crewApply(ex.crew);
  if (ex.state) P.state = ex.state;
  recordTick();
}

function setStanding(n) {
  n = clamp(Math.round(n), 0, 5);
  if (P.standing === 5 && n < 5) P.flags.fallen = true;
  P.standing = n;
}

// ---------- dossiers (00 9.6): fileAdd pushes an entry and asks the institution what it does about it ----------
// An institution registers PUNISHERS[inst] = entry => { text, fx, ex, tone } | null (school.js does for 'school').
// The criminal file has none: its punishment is the arrest (law.js).
const PUNISHERS = {};
function fileAdd(inst, entry) {
  const list = P.dossiers[inst] = P.dossiers[inst] || [];
  const e = { year: P.born + P.age, age: P.age, weight: 1, inst, ...entry };
  list.push(e);
  return punish(inst, e);
}
function punish(inst, entry) {
  const f = PUNISHERS[inst], v = f ? f(entry) : null;
  if (v) { if (v.text) note(v.text, v.tone || ''); applyFx(v.fx); if (v.ex) applyEx(v.ex); }
  return v;
}
// Weighted number of light (L) and heavy (H) entries: full for 5 years, half for the next 5, then nothing; rounded up.
function fileCount(inst, p = P) {
  const c = { L: 0, H: 0 };
  for (const e of p.dossiers[inst] || []) { const old = p.age - e.age, f = old < 5 ? 1 : old < 10 ? 0.5 : 0; if (e.weight === 1) c.L += f; else if (e.weight === 2) c.H += f; }
  return { L: Math.ceil(c.L), H: Math.ceil(c.H) };
}

// ---------- records (00 8.1) ----------
function recordTick() {
  const t = P.tally;
  t.peak = Math.max(t.peak || 0, P.money);
  t.peakRespect = Math.max(t.peakRespect || 0, P.respect);
  const n = standingNow(P);
  const dir = P.fam ? 'inside' : P.dir === 'none' ? 'solo' : P.dir;
  if (n > 0) (t.dirs = t.dirs || {})[dir] = true;
  if (n > (t.top ? t.top.n : 0)) t.top = { n, dir };
  if (P.org) { t.places = Math.max(t.places || 0, (P.org.places || []).length); t.crew = Math.max(t.crew || 0, (P.org.crew || []).length); }
}

// ---------- the final title (00 8.3) ----------
const TITLE_BASE = {
  solo: ['the Nobody', 'the Small-timer', 'the Hustler', 'the Operator', 'the Outlaw', 'the Ghost of Velmora'],
  inside: ['the Nobody', 'the Errand Boy', 'the Soldier', 'the Capo', 'the Underboss', 'the Don'],
  own: ['the Nobody', 'the Gang of Three', 'the Street Boss', 'the Gang Boss', 'the Family Head', 'the Don of Velmora'],
};
function finalTitle(p = P) {
  const t = p.tally, top = t.top || { n: 0, dir: 'none' }, row = TITLE_BASE[top.dir] || TITLE_BASE.solo;
  let base = row[top.n];
  if (top.n === 5 && standingNow(p) === 5) return 'the Last ' + base.replace(/^the /, '');
  if (top.n === 5 && p.flags.fallen) return 'the Fallen ' + base.replace(/^the /, '');
  const f = p.flags, cr = p.cause || '';
  const killed = /shot|killed|beaten|stabbed|ambush|\bhit\b/i.test(cr);
  const ep = p.age < 21 ? 'the Dead Young' : p.soul <= -60 && top.n >= 3 ? 'the Butcher' : p.soul >= 60 ? 'the Good' : f.rat ? 'the Rat'
    : t.prison >= 10 ? 'the Jailbird' : t.peak >= 1000000 ? 'the Rich' : killed && top.n >= 3 ? 'the Hunted' : p.age >= 80 ? 'the Survivor'
    : top.n <= 1 && p.age < 40 ? 'the Unlucky' : t.places >= 10 ? 'the Landlord' : '';
  return ep ? `${ep} ${base.replace(/^the /, '')}` : base;
}

// ---------- the hall (00 8.2): written at death, read by the Start screen and the certificate ----------
const HALL_KEY = 'mafiozo.hall.v1';
function hallRead() {
  try { const h = JSON.parse(localStorage.getItem(HALL_KEY)); if (h && h.best && Array.isArray(h.lives)) return h; } catch (e) { /* none */ }
  return { best: { peak: 0, peakRespect: 0, topN: 0, places: 0, crew: 0, years: 0 }, lives: [] };
}
// Returns which records this life beat, e.g. { peak: true }. Called once per life (P.flags.hallDone guards a repeat).
function hallWrite(p = P) {
  const h = hallRead(), t = p.tally, now = { peak: t.peak, peakRespect: t.peakRespect, topN: t.top ? t.top.n : 0, places: t.places || 0, crew: t.crew || 0, years: p.age };
  const beat = {};
  for (const k in now) if (now[k] > h.best[k]) { beat[k] = true; h.best[k] = now[k]; }
  if (!p.flags.hallDone) {
    p.flags.hallDone = true;
    h.lives.unshift({ name: `${p.first} ${p.last}`, born: p.born, age: p.age, title: finalTitle(p), cause: p.cause, top: t.top, peak: t.peak });
    h.lives.length = Math.min(h.lives.length, 12);
    try { localStorage.setItem(HALL_KEY, JSON.stringify(h)); } catch (e) { /* storage blocked */ }
  }
  return beat;
}
