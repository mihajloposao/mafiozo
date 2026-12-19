// Mafiozo – engine and UI. Game content (crimes, events, names) lives in data.js.

const SAVE_KEY = 'mafiozo.save.v2';
const SAVE_VERSION = 2; // bump with SAVE_KEY when the shape changes; the old key is left alone in storage
const STATS = [['health', 'HP'], ['str', 'Strength'], ['smarts', 'Smarts'], ['respect', 'Respect'], ['heat', 'Heat'], ['soul', 'Soul']]; // soul runs -100 (evil) to +100 (good)
const LABEL = Object.fromEntries(STATS);
let P = null; // the life being played, saved after every change

// ---------- helpers (data.js uses these too) ----------

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const chance = p => Math.random() < p;
const pick = list => list[Math.floor(Math.random() * list.length)];
const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
// Starting HP for a child: 1-35, bell-shaped around 26 (a draw outside the range is drawn again).
function childHp() {
  for (;;) {
    const v = Math.round(26 + 6 * Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()));
    if (v >= 1 && v <= 35) return v;
  }
}
const hpMax = () => hpCap(); // the cap by age and scars (core.js)
const cash = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const esc = s => String(s).replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);
const $ = sel => document.querySelector(sel);
const num = n => (n < 0 ? `−${-n}` : `${n}`); // a real minus sign on screen
const signed = n => (n > 0 ? `+${n}` : num(n));
const mmss = s => { const t = Math.max(0, Math.ceil(s)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
// A family's seal: dashed until you belong to that family, gold once you do. size: '' | 'lg' | 'xl'.
const seal = (fam, gold, size = '') => `<span class="seal ${size}${gold ? ' gold' : ''}" aria-hidden="true"><span>${esc(fam[0])}</span></span>`;

// An outcome: a line for the life log, stat effects, and the cause of death if it kills you.
const ok = (text, fx = {}, cause, ex) => ({ text, fx, cause, ex, tone: 'good' });
const bad = (text, fx = {}, cause, ex) => ({ text, fx, cause, ex, tone: 'bad' });
const meh = (text, fx = {}, cause, ex) => ({ text, fx, cause, ex, tone: '' });

const rank = p => (p.fam ? `${FAM_RANKS[p.fam.rank]}, ${p.fam.name} family` : '');

// ---------- the life ----------

function newLife(first, last, gender) {
  P = {
    first, last, gender, age: 0, born: new Date().getFullYear() - 5, district: pick(DISTRICTS),
    money: 0, health: childHp(), str: rnd(5, 20), smarts: smartsDraw(), respect: 0, heat: 0, soul: 0,
    alive: true, cause: '', done: {}, pending: [], tally: { peak: 0 }, log: [],
  };
  ensureV2(P);
  newYear();
  note(`You were born in ${CITY}, in ${P.district}. It's a ${gender === 'M' ? 'boy' : 'girl'}.`);
  const pi = rnd(0, PARENTS.length - 1);
  note(PARENTS[pi]);
  if (typeof rollCity === 'function') rollCity();
  const pt = typeof applyParents === 'function' ? applyParents(pi) : null;
  if (pt) note(pt);
  [...new Set([pick(KID_MEMORIES), pick(KID_MEMORIES)])].forEach(t => note(t)); // a couple of early memories
  P.age = 5; // life starts in earnest at five, with the first challenge
  newYear();
  queueYear();
  if (HEADLESS) return;
  save();
  render();
  nextEvent();
}

function newYear() {
  P.done = {};
  P.big = 0;
  P.log.push({ age: P.age, items: [] });
  if (P.log.length > 100) P.log.shift();
}

function note(text, tone = '', fx = '') {
  P.log[P.log.length - 1].items.push({ text, tone, fx });
}

// Applies stat effects and returns a readable summary like "+$300 · Respect +4".
function applyFx(fx = {}) {
  const parts = [];
  for (const [k, v] of Object.entries(fx)) {
    if (!v) continue;
    if (k === 'money') {
      const before = P.money;
      P.money = Math.max(0, P.money + v);
      if (P.money !== before) parts.push((v > 0 ? '+' : '') + cash(P.money - before));
    } else {
      const before = P[k];
      P[k] = clamp(P[k] + v, k === 'soul' ? -100 : 0, k === 'health' ? hpMax() : 100);
      const d = P[k] - before;
      if (d) parts.push(`${LABEL[k]} ${d > 0 ? '+' : ''}${d}`);
    }
  }
  recordTick();
  return parts.join(' · ');
}

function die(cause) {
  P.alive = false;
  P.cause = cause;
  P.pending = [];
  note(`You died at ${P.age}. ${cause}.`, 'bad');
  P.flags.beat = hallWrite(P); // the certificate marks records this life beat
}

function save() {
  if (P) P.v = SAVE_VERSION;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(P)); } catch (e) { /* storage blocked: play without saving */ }
}

// The one place a stored life is checked: returns a usable life, or null (a new life starts). Older versions are reset here;
// when v3 comes, convert v2 in this function instead.
function migrate(s) {
  if (!s || typeof s !== 'object' || s.v !== SAVE_VERSION || typeof s.age !== 'number' || !Array.isArray(s.log) || !Array.isArray(s.pending)) return null;
  if (s.str == null) s.str = 20;
  if (s.soul == null) s.soul = 0;
  return ensureV2(s);
}

function load() {
  try { return migrate(JSON.parse(localStorage.getItem(SAVE_KEY))); } catch (e) { return null; }
}

// ---------- families ----------

function joinFamily(name, text, fx = {}) {
  P.fam = { name, rank: 0 }; // famInit (families.js) fills the rest at the next hook; set P.flags.offerJoin first when joining by an offer (trust 20)
  return ok(`${text} You are now an Associate of the ${name} family.`, { respect: 5, ...fx });
}

// An event may run only while its `when(p)` holds (events without one always may).
const eventOk = e => !!e && (typeof e.when !== 'function' || !!e.when(P));

// Starts a random test for that family right away.
function seekFamily(name) {
  closeSheet();
  const tests = FAMILY_TESTS.filter(k => eventOk(EVENTS.find(x => x.id === k)));
  if (!tests.length) return render();
  const kind = pick(tests), e = EVENTS.find(x => x.id === kind);
  P.seekTry = { fam: name, age: P.age };
  P.pending.unshift({ id: e.id, c: makeCtx(e, { fam: name }) });
  save();
  nextEvent();
}

// ---------- years and events ----------

// Age +1 runs YEAR_ORDER (registry.js, 00-core 3.4); every function registered for a step runs in load order.
// A hook returning false stops the year (pendingGuard does, while an event waits). After a death only saveAndRender still runs.
// YEAR holds what the hooks share during one run: hp0 (HP before the year, for the flash on the stat grid).
let HEADLESS = false; // DEBUG.runYears plays without the UI
const YEAR = { hp0: 0 };

function runYear() {
  YEAR.hp0 = P.health;
  for (const name of YEAR_ORDER) {
    if (!P.alive && name !== 'saveAndRender') continue;
    for (const fn of YEAR_HOOKS[name] || []) if (fn() === false) return false;
  }
  return true;
}

registerHook('pendingGuard', () => {
  if (!P.alive) { if (!HEADLESS) render(); return false; }
  if (P.pending.length) { if (!HEADLESS) nextEvent(); return false; }
});
registerHook('ageStep', () => { P.age++; newYear(); });
registerHook('openYear', () => queueYear());
// The year's opening challenge: events-childhood.js draws it (ages 5-17); the old random pick stays as a fallback.
function queueYear() { if (typeof drawYear === 'function') P.pending.unshift(...drawYear()); else queueChallenge(); }
registerHook('saveAndRender', () => {
  if (HEADLESS) return;
  save();
  render({ fresh: true, moved: { health: P.health - YEAR.hp0 } }); // the new age flips in, the year's heading types itself
  const age = P.age;
  setTimeout(() => { if (P && P.alive && P.age === age && modal.hidden && sheet.hidden) nextEvent(); }, 520);
});

function ageUp() { UI.recap = false; runYear(); }

// The yearly challenge: first a minigame that fits the age (never the same one twice in a row when there is a
// choice), then one of its stories, so every minigame comes up equally often however many stories it has.
function queueChallenge() {
  const fits = CHALLENGES.filter(c => P.age >= c.min && P.age <= c.max && eventOk(EVENTS.find(x => x.id === c.id))), games = [...new Set(fits.map(c => c.game))];
  const fresh = games.filter(g => g !== P.lastGame), game = pick(fresh.length ? fresh : games);
  if (!game) return;
  P.lastGame = game;
  const story = pick(fits.filter(c => c.game === game)).id, e = EVENTS.find(x => x.id === story);
  P.pending.unshift({ id: e.id, c: makeCtx(e) });
}

function makeCtx(e, extra = {}) {
  const first = pick(FIRST_M.concat(FIRST_F)), last = pick(LAST);
  const c = {
    first, last, full: `${first} ${last}`, fam: pick(FAMILIES), ...extra,
  };
  return { ...c, ...(e.ctx ? e.ctx(P, c) : {}) };
}

const titleOf = (e, c) => (typeof e.title === 'function' ? e.title(P, c) : e.title);

// Shows the next queued event, skipping any that no longer exist (an old save).
function nextEvent() {
  while (P.pending.length) {
    const { id, c } = P.pending[0];
    const e = EVENTS.find(x => x.id === id);
    if (!eventOk(e)) { P.pending.shift(); continue; } // gone from the game, or its when(p) no longer holds
    if (e.auto) { P.pending.shift(); EV = evOf(e, c); return resolve(e.auto(P, c), EV.title); }
    return showEvent(e, c);
  }
}

// The event on screen, kept so its outcome can land on the same sheet (also after a minigame) and the minigames
// can show the family's seal.
let EV = null;
const COLLECT_NIGHT = ['debtor', 'sweep', 'handover'];
const evOf = (e, c) => ({ title: titleOf(e, c), kicker: e.kicker ? `Age ${P.age} · ${e.kicker}` : `Age ${P.age} · Event`,
  fam: FAMILY_TESTS.includes(e.id) ? c.fam : COLLECT_NIGHT.includes(e.id) ? P.collect?.fam : null });

function showEvent(e, c) {
  EV = { ...evOf(e, c), text: typeof e.text === 'function' ? e.text(P, c) : e.text, hint: e.hint, choices: e.choices.map(ch => (typeof ch.label === 'function' ? ch.label(P, c) : ch.label)), cast: castOf(e, c) };
  showModal(eventSheet(EV));
}

function choose(i) {
  const { id, c } = P.pending.shift();
  const e = EVENTS.find(x => x.id === id);
  if (EV) EV.chosen = EV.choices?.[i];
  P.live = { id, c, i }; // a minigame may start: saved so a reload mid-game ends it instead of losing it (see settleLive)
  save();
  play(e.choices[i].run(P, c), titleOf(e, c));
}

// An outcome either resolves right away or starts a fight first.
const play = (r, title) => (r.fight ? startFight(r, title) : r.sneak ? startSneak(r.sneak, title) : r.safe ? startSafe(r.safe, title) : r.memory ? startMemory(r.memory, title) : r.sling ? startSling(r.sling, title) : resolve(r, title));

// Puts an outcome into the life (stats, extras, log line, death at 0 HP). Returns the stat summary text.
function settle(r) {
  let fx = applyFx(r.fx);
  const extra = [];
  if (r.ex && r.ex.trust && P.fam) extra.push(`Trust ${signed(r.ex.trust)}`);
  if (r.ex && r.ex.op && typeof person === 'function') for (const [id, n] of Object.entries(r.ex.op)) { const w = person(id); if (w && n) extra.push(n > 0 ? `${w.first || w.name} thinks more of you` : `${w.first || w.name} thinks less of you`); }
  if (extra.length) fx = [fx, ...extra].filter(Boolean).join(' · ');
  note(r.text, r.tone || 'meh', fx);
  applyEx(r.ex);
  if (P.seekTry && P.seekTry.age === P.age && !P.fam && !P.pending.length && !P.collect) { P.cool['seek:' + P.seekTry.fam] = P.age + 3; P.seekTry = null; } // a failed test: that family waits 3 years
  else if (P.fam) P.seekTry = null;
  if (P.health <= 0 && P.alive) die(r.cause || 'Your injuries were too much');
  return fx;
}

function resolve(r, title) {
  if (P) P.live = null;
  const was = Object.fromEntries(STATS.map(([k]) => [k, P[k]]));
  const fx = settle(r);
  const tone = P.alive ? (r.tone || 'meh') : 'dead';
  save();
  const still = !modal.hidden && !!modal.querySelector('.evs'); // the choice was made on this sheet: no new drop
  render();
  const ev = EV && EV.title === title ? EV : { title, kicker: `Age ${P.age}` };
  EV = null;
  showModal(eventSheet(ev, { text: r.text, tone, fx, still, moved: Object.fromEntries(STATS.map(([k]) => [k, P[k] - was[k]])) }));
  const box = modal.querySelector('.evs-in'), from = modal.querySelector('.opt.chosen') || modal.querySelector('.outc');
  if (box && from && box.scrollHeight > box.clientHeight) box.scrollTop = from.offsetTop - 16; // bring the outcome up
}

// Stamps and stat lines. An fx summary reads like "+$300 · Respect +4 · Heat -2".
const STAMP = { dead: 'Dead', good: 'Good', bad: 'Bad', meh: 'Noted', arrested: 'Arrested', released: 'Released', entry: 'Entry', promoted: 'Promoted', demoted: 'Demoted' };
const stamp = (tone, size = '') => (STAMP[tone] ? `<em class="stamp ${tone} ${size}">${STAMP[tone]}</em>` : '');
const fxParts = fx => fx.split(' · ').map(s => {
  const m = s.match(/^(.+) ([+-]\d+)$/);
  if (!m && !/^[+\-−]?\$/.test(s)) return { label: s, val: '' }; // a plain note ("Petra thinks more of you"), not a number
  const [label, v] = m ? [m[1], m[2]] : ['Cash', s], minus = v.startsWith('-');
  return { label, val: minus ? `−${v.slice(1)}` : v, good: label === LABEL.heat ? minus : !minus }; // less heat is good
});
const leads = fx => `<div class="leads">${fxParts(fx).map(f => `<div class="lead"><span>${esc(f.label)}</span>${f.val ? `<i></i><b class="${f.good ? 'c-up' : 'c-down'}">${esc(f.val)}</b>` : ''}</div>`).join('')}</div>`;
const chips = fx => fxParts(fx).map(f => `<span class="fxs">${esc(f.label)}${f.val ? ` <b class="${f.good ? 'c-up' : 'c-down'}">${esc(f.val)}</b>` : ''}</span>`).join('');

// Up to three named people on an event (c.cast, or e.cast(p, c)): chips with name, role and how they feel about you.
function castOf(e, c) {
  const list = (typeof e.cast === 'function' ? e.cast(P, c) : c.cast) || [];
  return list.map(w => (typeof w === 'string' && typeof person === 'function' ? person(w) : w)).filter(w => w && w.name).slice(0, 3);
}
const castStrip = cast => (cast && cast.length ? `<div class="cast">${cast.map(w => `<span>${esc(w.name)}${w.role ? ` · ${esc(w.role)}` : ''}${typeof feel === 'function' ? ` · ${esc(feel(w))}` : ''}</span>`).join('')}</div>` : '');

// The event sheet: drops over the dossier with the choices; after a pick (or the minigame it started) the same sheet
// shows what you chose, the outcome with its stamp and stat lines, and the stats with what changed.
function eventSheet(ev, out) {
  const head = `<div class="head"><div><p class="kicker">${esc(ev.kicker)}</p><h2>${esc(ev.title)}</h2></div>${ev.fam ? seal(ev.fam, P.fam?.name === ev.fam, 'lg') : ''}</div><hr class="dash">`;
  const text = ev.text ? `<p class="ev-text${out ? ' dim' : ''}">${esc(ev.text)}</p>${!out && ev.hint ? `<p class="ev-hint">${esc(ev.hint)}</p>` : ''}` : '';
  const body = !out ? `<div class="choices">${ev.choices.map((label, i) => `<button class="opt" data-choice="${i}"><i class="box"></i><span>${esc(label)}</span></button>`).join('')}</div>`
    : `<div class="outc">${ev.chosen ? `<div class="opt chosen"><i class="box">X</i><span>${esc(ev.chosen)}</span></div>` : ''}
      <div class="out"><div class="out-row"><p>${esc(out.text)}</p>${stamp(out.tone, 'lg')}</div>${out.fx ? leads(out.fx) : ''}</div></div>`;
  return `<div class="evs${out?.still ? ' still' : ''}" role="dialog" aria-modal="true" aria-label="${esc(ev.title)}"><span class="clip l" aria-hidden="true"></span>
    <div class="evs-in">${head}${castStrip(ev.cast)}${text}${body}<div class="gap"></div>${out ? `<button class="stamp-btn" data-do="next">${out.tone === 'dead' ? 'Face it' : 'Continue'}</button>` : ''}${statGrid(out?.moved)}</div></div>`;
}

// ---------- fights ----------
// Each round the opponent picks a move and you pick yours while the needle crosses. Punch hits hardest but a block
// stops it; Grapple hits softer but breaks a block and drains stamina; Block stops a punch and gets stamina back;
// Punch against Grapple: both land. Where the needle is grades your timing for every move, blocks included.
// Strength sets your hit power and zone size, HP (the health stat) your fight points, smarts can reveal the next move;
// lost stamina makes the needle faster and the zones narrower.
const FIGHT_MOVES = { punch: 'Punch', block: 'Block', grapple: 'Grapple' };
const TELLS = { punch: 'pulls a fist back', block: 'raises both arms', grapple: 'crouches low, arms wide' };
const COUNTER = { punch: 'block', grapple: 'punch', block: 'grapple' }; // the best answer to each move (test room reads)
const COST = { punch: 25, grapple: 30, block: 0, flee: 0 }; // stamina a move costs the one who makes it
const DRAIN = { punch: 5, grapple: 20 }; // stamina a landed move takes from the one it hits
const GRAPPLE = 0.6; // a grapple hits for 60% of a punch
const cap = s => s[0].toUpperCase() + s.slice(1);
let F = null; // the fight in progress (not saved)

// `foe` is a key of FOES or a fighter object; win/lose/flee get the final fight state.
// A foe with str/health ranges is built by your own rules: HP from health, punch and stamina formulas as you.
const fighter = f => {
  if (!f.str) return f;
  const s = rnd(...f.str), h = typeof f.health === 'function' ? f.health() : rnd(...f.health);
  return { ...f, hp: h, pow: Math.round(12 + s / 4), stam: 60 + Math.round(s * 0.6) };
};
const brawl = (foe, name, win, lose, flee) => ({ fight: { ...fighter(typeof foe === 'string' ? FOES[foe] : foe), name }, win, lose, flee });

function startFight(r, title) {
  const you = Math.max(1, P.health); // you fight with the HP you have
  F = { ...r, title, foe: r.fight, you, youMax: you, them: r.fight.hp, round: 1, taken: 0, last: r.intro || '' };
  Object.assign(F, { stam: 60 + Math.round(P.str * 0.6), stamMax: 60 + Math.round(P.str * 0.6), hist: [], reads: 0 });
  F.fstam = F.fstamMax = F.foe.stam || 70 + F.foe.pow * 2; // the opponent's stamina, same costs as yours
  fightMenu();
}

// A minigame fills the screen: kicker, title (and the place), the family's seal on a family job.
const mgHead = (kicker, title, place = '', fam = null) => `<div class="mg-head"><div><p class="kicker">${esc(kicker)}</p><h2>${esc(title)}</h2>${place ? `<p class="place">${esc(place)}</p>` : ''}</div>${fam ? seal(fam, P?.fam?.name === fam, 'lg') : ''}</div>`;
const sv = (label, val, id = '') => `<span><small>${label}</small><b${id ? ` id="${id}"` : ''}>${val}</b></span>`; // one value in a status strip
const jobFam = job => (job.end && EV ? EV.fam : null); // test rooms have no family

function fightCard(body) {
  const gauge = (label, v, max, cls) => { v = Math.max(0, v); return `<div class="gauge ${cls}${cls === 'hp' && v < max / 4 ? ' low' : ''}"><div><span>${label}</span><b>${cls === 'hp' ? `${v}/${max}` : v}</b></div><i style="--v:${(v / max) * 100}%"></i></div>`; };
  const card = (who, name, hp, hpTop, st, stTop) => `<div class="fcard"><div class="who"><small>${who}</small><b>${esc(name)}</b></div>${gauge('HP', hp, hpTop, 'hp')}${gauge('Stamina', st, stTop, 'st')}</div>`;
  return `<div class="mg fight" role="dialog" aria-modal="true">${mgHead(`Round ${F.round} · Strength ${P.str}`, F.title, '', F.test ? null : EV?.fam)}
    <div class="fighters">${card('You', P.first, F.you, F.youMax, F.stam, F.stamMax)}${card('Opponent', cap(F.foe.name), F.them, F.foe.hp, F.fstam, F.fstamMax)}</div>${body}</div>`;
}

// Each round the needle waits a moment (longer with smarts), then crosses the meter once. The zones are wider with
// strength and narrower as stamina runs out: the bright middle is Perfect, the band around it Solid, the rest Sloppy.
function fightMenu() {
  const mix = F.foe.mix;
  let roll = Math.random() * Object.values(mix).reduce((x, y) => x + y, 0);
  F.next = Object.keys(mix).find(k => (roll -= mix[k]) < 0) || 'punch';
  if (F.fstam < 30 && F.next !== 'block' && chance(0.6)) F.next = 'block'; // a tired opponent backs off to catch a breath
  if (F.v2) foeThinks();
  const fit = Math.max(0, F.stam) / F.stamMax; // 1 fresh, 0 out of stamina
  const tired = 0.6 + 0.4 * fit; // out of stamina the zones shrink to 60%
  const solid = (12 + P.str * 0.12) * tired, perfect = (4 + P.str * 0.04) * tired, x = 15 + Math.random() * (85 - solid);
  F.zone = { x, solid, px: x + (solid - perfect) / 2, perfect };
  F.delay = 200 + P.smarts * 6;
  F.speed = (F.foe.cross ? 100 / F.foe.cross : F.foe.spd * 60) * (1 + 0.4 * (1 - fit)); // percent per second; up to 40% faster tired
  const t0 = (F.t0 = performance.now());
  const shown = F.v2 ? F.shown : chance(P.smarts / 130) ? F.next : null;
  const tell = (shown ? `${cap(F.foe.name)} ${TELLS[shown]}.` : `You can't read ${F.foe.name}.`) + (F.fstam < 30 ? ` ${cap(F.foe.name)} is out of breath.` : '');
  const lab = v => Math.min(91, Math.max(9, v)); // labels under the track stay on it
  const sloppy = x > 100 - x - solid ? x / 2 : (x + solid + 100) / 2; // in the bigger empty part
  showModal(fightCard(`<div class="tellbox">${F.last ? `<p class="last">${esc(F.last)}</p>` : ''}<p class="tell">${esc(tell)}</p></div>
    <div class="timing"><div class="track"><i class="solid" style="left:${x}%;width:${solid}%"></i><i class="perfect" style="left:${F.zone.px}%;width:${perfect}%"></i><b id="needle"></b></div>
      <div class="zl" aria-hidden="true"><span style="left:${lab(sloppy)}%">Sloppy</span><span class="p" style="left:${lab(F.zone.px + perfect / 2)}%">Perfect</span><i style="left:${x}%;width:${solid}%"></i><span class="s" style="left:${lab(x + solid / 2)}%">Solid</span></div></div>
    <div class="moves">${Object.entries(FIGHT_MOVES).map(([k, v]) => `<button class="mv" data-move="${k}">${v}<small>${k === 'block' ? '+15' : `−${COST[k]}`} stamina</small></button>`).join('')}</div>
    <button class="walk" data-do="flee">Run for it</button>
    <p class="mg-rules">Tap a move while the needle is in the bright zone. It crosses only once: hesitate and the hit lands unopposed.<br>Punch hits hardest, Block stops it · Grapple hits softer, breaks Block and drains stamina · Punch and Grapple both land<br>Timing counts for every move. Only a clean block gets stamina back; the less stamina, the faster the needle and the narrower the zones.${F.v2 ? '<br>A tell can be a feint, and fighters punish a move you keep repeating.' : ''}</p>`), 'mgo');
  const sweep = () => {
    if (!F || F.t0 !== t0) return; // the next round or the end of the fight stops this loop
    const pos = needlePos();
    $('#needle').style.left = `${pos}%`;
    if (pos >= 100) return hesitate();
    requestAnimationFrame(sweep);
  };
  requestAnimationFrame(sweep);
}

// One pass: the needle waits F.delay ms, then crosses at F.speed percent per second.
const needlePos = () => Math.min(100, Math.max(0, ((performance.now() - F.t0 - F.delay) / 1000) * F.speed));

// The opponent's blow before your timing counts: harder if you were left open, softer (down to 60%) when out of breath.
const foeHit = () => rnd(F.foe.pow - 3, F.foe.pow + 3) * (F.exposed ? 1.5 : 1) * (0.6 + (0.4 * Math.max(0, F.fstam)) / F.fstamMax);

// The needle ran out before you picked a move, so the opponent's move lands unopposed.
function hesitate() {
  const them = F.next, Name = cap(F.foe.name), hit = foeHit();
  F.reads = 0;
  F.opening = F.exposed = false;
  if (them === 'block') return hitRound({ text: `${Name} only kept a guard up.`, label: 'Too slow.' });
  hitRound({ took: Math.round(them === 'grapple' ? hit * GRAPPLE : hit), drainMe: DRAIN[them], label: 'Too slow.',
    text: them === 'grapple' ? `${Name} took you down.` : `${Name} hit you clean.` });
}

function strike(me) {
  const pos = needlePos(), z = F.zone;
  const [q, label] = pos >= z.px && pos <= z.px + z.perfect ? [1.5, 'Perfect!'] : pos >= z.x && pos <= z.x + z.solid ? [1, 'Solid.'] : [0.5, 'Sloppy.'];
  F.hist.push(me);
  if (F.v2) F.reads = F.shown && me === COUNTER[F.shown] ? F.reads + 1 : 0; // following the tell again and again gets noticed
  const them = F.next, name = F.foe.name, Name = cap(name); // Name starts a sentence
  const flabel = F.fstam < 30 ? 'Tired.' : '', hit = foeHit();
  const power = (12 + P.str / 4) * q * (F.opening ? 1.5 : 1); // your punch; someone left open last round takes 50% more
  F.opening = F.exposed = false;
  const mine = Math.round(me === 'grapple' ? power * GRAPPLE : power);
  const theirs = Math.round((them === 'grapple' ? hit * GRAPPLE : hit) * (2 - q)); // your timing decides how well you take it
  let dealt = 0, took = 0, drainThem = 0, drainMe = 0, text;
  const land = (share = 1) => { dealt = Math.round(mine * share); drainThem = Math.round(DRAIN[me] * share); };
  const hurt = (share = 1) => { took = Math.round(theirs * share); drainMe = Math.round(DRAIN[them] * share); };
  if (me === 'block' && them === 'block') text = 'You both kept your guard up. Nothing landed.';
  else if (me === them) { land(0.5); hurt(0.5); text = me === 'punch' ? 'You traded punches.' : `You and ${name} went down wrestling.`; }
  else if (me === 'block' && them === 'punch') { // a block never hurts anyone; its timing decides how much gets through
    if (q === 1.5) { F.opening = true; text = `Perfect block. ${Name} is wide open.`; }
    else if (q === 1) text = `You blocked ${name}'s punch.`;
    else { took = Math.round(hit / 2); drainMe = Math.round(DRAIN.punch / 2); text = `Your guard came up late. Half of ${name}'s punch got through.`; }
  } else if (me === 'punch' && them === 'block') { // and the punch's timing decides what the guard does with it
    if (q === 1.5) { land(0.5); text = `Your punch broke through ${name}'s guard.`; }
    else if (q === 1) text = `${Name} blocked your punch.`;
    else { F.exposed = true; text = `${Name} blocked your sloppy punch. You are wide open.`; }
  } else if (me === 'grapple' && them === 'block') { land(); text = `You got past the guard and took ${name} down.`; }
  else if (me === 'block' && them === 'grapple') { hurt(); text = `${Name} got past your guard and took you down.`; }
  else { // punch against grapple: both land
    land(); hurt();
    text = me === 'punch' ? `You caught ${name} coming in, but ${name} still took you down.` : `You took ${name} down, but ate a punch on the way in.`;
  }
  if (F.v2 && F.feint) text += ' It was a feint.';
  if (F.v2 && F.learned && took) text += ` ${Name} saw that coming.`;
  hitRound({ dealt, took, text, mine: me, label, flabel, drainMe, drainThem,
    rest: me === 'block' && q > 0.5 && them !== 'grapple', frest: them === 'block' && me !== 'grapple' });
}

// Applies a round, then shows both moves side by side; the next round starts only when the player asks for it.
// Stamina: each move costs its maker, a landed move drains the one it hits, a block that held gets 15 back.
function hitRound({ dealt = 0, took = 0, text, mine = null, label = '', flabel = '', drainMe = 0, drainThem = 0, rest = false, frest = F.next === 'block' }) {
  F.t0 = null; // stops this round's needle
  F.stam = Math.min(F.stamMax, Math.max(0, F.stam - (mine ? COST[mine] : 0) - drainMe) + (rest ? 15 : 0));
  F.fstam = Math.min(F.fstamMax, Math.max(0, F.fstam - COST[F.next] - drainThem) + (frest ? 15 : 0));
  F.them -= dealt;
  F.you -= took;
  F.taken += took;
  F.clash = { mine, label, theirs: F.next, flabel, text, dealt, took };
  F.ended = F.them <= 0 ? 'win' : F.you <= 0 ? 'lose' : null;
  const c = F.clash, name = cap(F.foe.name);
  const GRADE = { 'Perfect!': 'good', 'Solid.': 'plain', 'Sloppy.': 'bad', 'Too slow.': 'bad' }; // a timing grade is a stamp
  const side = (who, move, note, cls = '') => `<div class="${cls}"><small>${esc(who)}</small><b>${move ? FIGHT_MOVES[move] || 'Ran' : 'Nothing'}</b>${note ? `<em class="stamp ${GRADE[note] || ''}">${esc(note.replace(/[.!]$/, ''))}</em>` : ''}</div>`;
  const dmg = (label, n, cls) => `<div class="lead"><span>${label}</span><i></i><b class="${n ? cls : 'mute'}">${n ? `−${n}` : '0'}</b></div>`;
  showModal(fightCard(`<section class="report"><h3 class="rule-h">Incident report · Round ${F.round}</h3>
      <div class="clash">${side('You', c.mine, c.label)}<span>vs</span>${side(name, c.theirs, c.flabel, 'r')}</div>
      <p>${esc(c.text)}</p><div class="leads">${dmg('Damage dealt', c.dealt, 'c-up')}${dmg('Damage taken', c.took, 'c-down')}</div></section>
    <div class="grow"></div><button class="stamp-btn" data-do="fightNext">${F.ended ? 'Continue' : 'Next round'}</button>`), 'mgo');
}

function fightNext() {
  if (!F) return;
  if (F.ended) return endFight(F.ended);
  F.round++;
  F.last = F.opening ? `${cap(F.foe.name)} is wide open: your move lands 50% harder.` : F.exposed ? 'You are wide open: the next hit against you lands 50% harder.' : '';
  fightMenu();
}

// Getting away depends on how much fight you have left in you right now: fight points and stamina.
// A failed run ends in a grapple: grapple damage and its stamina drain.
function flee() {
  if (chance(0.15 + (0.35 * Math.max(0, F.you)) / F.youMax + (0.3 * F.stam) / F.stamMax)) return endFight('flee');
  F.next = 'grapple'; // you were grabbed on the way out
  const took = Math.round(foeHit() * GRAPPLE);
  F.opening = F.exposed = false;
  hitRound({ took, drainMe: DRAIN.grapple, mine: 'flee', text: `You tried to run. ${cap(F.foe.name)} grabbed you and dragged you back.` });
}

function endFight(kind) {
  if (F.test) { // fight test room: show the result, touch nothing in the life
    const { title, foe, round, testFoe } = F;
    F = null;
    return showModal(`<div class="mg" role="dialog" aria-modal="true">${mgHead(title, { win: 'You Won', lose: 'You Lost', flee: 'You Ran' }[kind])}
      <section class="report"><h3 class="rule-h">Final report</h3><p>${kind === 'win' ? `You beat ${esc(foe.name)} in ${round} rounds.` : kind === 'lose' ? `${esc(cap(foe.name))} put you down in round ${round}.` : 'You ran for the door.'}</p></section>
      <div class="grow"></div><button class="stamp-btn" data-ft="${testFoe}">Fight again</button><button class="opt" data-ft="menu">Pick another opponent</button><button class="walk" data-ft="close">Close</button></div>`, 'mgo');
  }
  const r = F[kind] ? F[kind](F) : meh('You ran. Your pride did not make it.', { respect: -2 });
  if (!r.exact) r.fx = { ...r.fx, health: (r.fx.health || 0) - Math.round(F.taken * 0.35) }; // `exact` outcomes set their own injuries
  const title = F.title;
  F = null;
  resolve(r, title);
}

// New rules (fight test room for now): fighters punish a move you keep repeating and sometimes fake their tell,
// more often the more you blindly follow their tells. Smarts make tells show up more often and feints rarer.
function foeThinks() {
  const recent = F.hist.slice(-3), fav = Object.keys(FIGHT_MOVES).find(m => recent.filter(x => x === m).length >= 2);
  F.learned = !!fav && chance(F.foe.learn || 0.4);
  if (F.learned) F.next = COUNTER[fav];
  F.feint = false;
  F.shown = null;
  if (chance((F.foe.read ?? 0.7) * (0.7 + P.smarts / 333))) {
    F.feint = chance(Math.min(0.8, (F.foe.feint || 0.15) * (1 + F.reads) * (1 - P.smarts / 200)));
    F.shown = F.feint ? pick(Object.keys(FIGHT_MOVES).filter(m => m !== F.next)) : F.next;
  }
}

function fightTestMenu() {
  showModal(`<div class="mg" role="dialog" aria-modal="true">${mgHead('Fight test', 'Pick a Sparring Partner')}
    <p class="tip">Extra rules here: a tell can be a feint, and fighters punish a move you keep repeating. Nothing here affects your life.</p>
    <div class="choices">${SPARRING.map((f, i) => `<button class="opt" data-ft="${i}">${esc(cap(f.name))} · ${f.level}</button>`).join('')}</div>
    <div class="grow"></div><button class="walk" data-ft="close">Close</button></div>`, 'mgo');
}

function ftCmd(v) {
  if (v === 'close') return hideModal();
  if (v === 'menu') return fightTestMenu();
  const f = SPARRING[+v];
  startFight({ ...brawl(f, f.name), v2: true, test: true, testFoe: v }, 'Fight Test');
}

// ---------- sneaking (turn-based) ----------
// Tap a tile next to you to step there, wait, or toss a coin. After every action the guards take their turn.
// Guards and cameras see a cone in front of them (walls and desks block it); the dog smells the 4 tiles around it.
// Whoever notices you (guard, camera or dog) sounds the alarm: the guard runs at you, two steps for each of yours,
// to where you were last seen, looks around there and gives up if you stay hidden. Only a tackle catches you.
// Step on a guard from right behind to knock them out.
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const DIR8 = { ...DIRS, 'up-left': [-1, -1], 'up-right': [1, -1], 'down-left': [-1, 1], 'down-right': [1, 1] };
const ARROW = { up: '↑', down: '↓', left: '←', right: '→', 'up-left': '↖', 'up-right': '↗', 'down-left': '↙', 'down-right': '↘' };
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
const CCW = { up: 'left', left: 'down', down: 'right', right: 'up' };
const GUARD_ICON = { cop: '👮', cam: '📷', dog: '🐕' };
const ALARM = { cop: 'The guard spotted you. Run!', cam: 'The camera spotted you. The guard is coming!', dog: 'The dog started barking. The guard is coming!' };
const ENDING = { win: ['Clean Job', 'good'], loud: ['Got Away', 'good'], fled: ['Slipped Out', ''], caught: ['Caught', 'bad'], quit: ['Walked Away', ''] };
const CONE = { cop: 3, cam: 3 }; // how many tiles deep each one sees
const dirOf = (a, b) => (b[0] > a[0] ? 'right' : b[0] < a[0] ? 'left' : b[1] > a[1] ? 'down' : 'up');
let S = null; // the sneak in progress (not saved)

// `job` is { room, entry?, label?, end?(how, bonus) }. Entry: 'mask' (guards only notice you up close but never let go),
// 'back' (start at R), 'shift' (one guard fewer, limited moves). With `end`, the result goes back into the life.
function startSneak(job, title) {
  const room = job.room, entry = job.entry || 'front', door = entry === 'back' ? 'R' : 'S';
  const tiles = room.map.map(r => r.split('').map(t => ('SR'.includes(t) && t !== door ? '#' : t === '$' && !room.bonus ? '.' : t))); // no bonus defined: a '$' is plain floor
  const y = tiles.findIndex(r => r.includes(door)), x = tiles[y].indexOf(door);
  const guards = room.guards.filter((g, i) => !(entry === 'shift' && i === room.shiftOff))
    .map(g => ({ face: g.turns ? g.turns[0] : 'down', k: 0, wait: 0, path: [], looks: [], ...g }));
  S = { job, title, room, tiles, guards, x, y, door, mask: entry === 'mask', limit: entry === 'shift' ? room.shiftMoves : 0,
    got: false, loud: false, bonus: false, coins: 2, moves: 0, aiming: false, over: null, msg: '' };
  guards.forEach(planGuard);
  renderSneak();
}

const say = text => { S.msg = S.msg ? `${S.msg} ${text}` : text; };
const tileAt = (x, y) => (S.tiles[y] || [])[x];
const clearAt = (x, y) => { const t = tileAt(x, y); return !!t && t !== '#' && t !== 'B'; }; // sight and steps pass
const guardAt = (x, y) => S.guards.find(g => !g.down && g.x === x && g.y === y);
const walkable = (x, y) => clearAt(x, y) && !guardAt(x, y);
const seeable = (x, y) => clearAt(x, y) && !'SR'.includes(tileAt(x, y)); // nobody sees into a doorway
const roamable = (x, y) => ['.', '$'].includes(tileAt(x, y)); // guards keep off the door and the target
const chased = () => S.guards.some(g => g.chase);

// Shortest walk for a guard, as a list of steps.
function pathTo(x0, y0, [gx, gy]) {
  const prev = { [`${x0},${y0}`]: null }, queue = [[x0, y0]];
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === gx && y === gy) {
      const steps = [];
      for (let k = `${x},${y}`; prev[k]; k = prev[k]) steps.unshift(k.split(',').map(Number));
      return steps;
    }
    for (const [dx, dy] of Object.values(DIRS)) {
      const k = `${x + dx},${y + dy}`;
      if (!(k in prev) && roamable(x + dx, y + dy)) { prev[k] = `${x},${y}`; queue.push([x + dx, y + dy]); }
    }
  }
  return [];
}

function lineClear(x0, y0, x1, y1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 1; i < n; i++) if (!clearAt(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n))) return false;
  return true;
}

// Tiles a guard covers, with their distance: a cone for guards and cameras, the 4 neighbors for the dog.
function sightOf(g) {
  if (g.down) return [];
  if (g.type === 'dog' || (g.type === 'cop' && S.mask)) return Object.values(DIRS).map(([dx, dy]) => [g.x + dx, g.y + dy, 1]).filter(([x, y]) => seeable(x, y));
  const [fx, fy] = DIR8[g.face], fl = Math.hypot(fx, fy), out = [];
  S.tiles.forEach((row, y) => row.forEach((t, x) => {
    const dx = x - g.x, dy = y - g.y, dist = Math.hypot(dx, dy);
    if (dist && dist <= CONE[g.type] + 0.5 && seeable(x, y) && (dx * fx + dy * fy) / (dist * fl) >= 0.85 && lineClear(g.x, g.y, x, y)) out.push([x, y, dist]);
  }));
  return out;
}
const sees = g => sightOf(g).some(([x, y]) => x === S.x && y === S.y);

// Each guard decides its next action a turn ahead, so the arrows can show it.
function planGuard(g) {
  if (g.down) return;
  if (g.type === 'cam') g.plan = { face: g.turns[(g.k + 1) % g.turns.length] };
  else if (g.type === 'cop' && g.chase) planChase(g);
  else if (g.type === 'cop' && g.wait > 0) g.plan = { stay: true }; // listening for the coin
  else if (g.looks.length) g.plan = { face: g.looks[0] };
  else if (g.type === 'dog') g.plan = dogStep(g);
  else {
    if (!g.path.length) g.path = pathTo(g.x, g.y, pick(g.points.filter(([x, y]) => x !== g.x || y !== g.y)));
    if (g.path.length && chance(0.1)) { g.looks = [OPP[g.face]]; g.plan = { face: OPP[g.face] }; } // a look over the shoulder
    else g.plan = g.path.length ? { to: g.path[0] } : { stay: true };
  }
}

// Runs to where you were last seen; once there, looks around, then goes back to the patrol.
function planChase(g) {
  g.path = pathTo(g.x, g.y, g.chase);
  if (g.path.length) return (g.plan = { run: true });
  if (!g.searched) Object.assign(g, { searched: true, looks: [CCW[g.face], OPP[CCW[g.face]], OPP[g.face]] });
  if (g.looks.length) return (g.plan = { face: g.looks[0] });
  Object.assign(g, { chase: null, searched: false });
  say('The guard lost your trail.');
  planGuard(g);
}

function dogStep(g) {
  if (g.goal) {
    const path = g.wait > 0 ? pathTo(g.x, g.y, g.goal) : [];
    if (path.length) return { to: path[0] }; // running to the coin
    g.goal = null;
  }
  if (chance(0.3)) return { stay: true }; // nose to the floor
  const [x1, y1, x2, y2] = g.zone;
  const steps = Object.values(DIRS).map(([dx, dy]) => [g.x + dx, g.y + dy])
    .filter(([x, y]) => x >= x1 && x <= x2 && y >= y1 && y <= y2 && roamable(x, y));
  return steps.length ? { to: pick(steps) } : { stay: true };
}

// Carries out the planned action. Returns why you got caught, if you did.
function actGuard(g) {
  const p = g.plan;
  if (g.down || !p) return '';
  if (g.type === 'cam') { g.k = (g.k + 1) % g.turns.length; g.face = g.turns[g.k]; }
  else if (p.run) {
    for (let n = 0; n < 2; n++) {
      if (S.mask || sees(g)) g.chase = [S.x, S.y]; // in disguise, once they make you they never let go
      const next = pathTo(g.x, g.y, g.chase)[0];
      if (!next) break;
      if (next[0] === S.x && next[1] === S.y) return 'The guard tackled you.';
      if (guardAt(...next)) break;
      g.face = dirOf([g.x, g.y], next);
      [g.x, g.y] = next;
    }
  } else if (p.to) {
    const onYou = p.to[0] === S.x && p.to[1] === S.y;
    if (onYou && g.type === 'cop') return 'The guard walked right into you.';
    if (!onYou && !guardAt(...p.to)) {
      g.face = dirOf([g.x, g.y], p.to);
      [g.x, g.y] = p.to;
      if (g.type === 'cop') {
        g.path.shift();
        if (!g.path.length && chance(0.5)) g.looks = [CCW[g.face], OPP[CCW[g.face]]]; // arrived: look left, then right
      }
    }
  } else if (p.face) { g.face = p.face; g.looks.shift(); }
  if (g.wait > 0) g.wait--;
  planGuard(g);
  return '';
}

// Sends every guard running at you; the noise even wakes a guard you knocked out.
function alarm(text) {
  const cops = S.guards.filter(g => g.type === 'cop');
  if (!chased()) say(text);
  if (cops.some(c => c.down)) say('The noise woke the guard up!');
  S.loud = true;
  for (const c of cops) { Object.assign(c, { down: false, chase: [S.x, S.y], searched: false, looks: [], wait: 0 }); planGuard(c); }
}

function detect() {
  const watchers = S.guards.filter(g => !g.down && sees(g));
  if (watchers.length) alarm(ALARM[(watchers.find(g => g.type === 'cop') || watchers[0]).type]);
}

function endTurn(msg) {
  S.moves++;
  if (msg) say(msg);
  for (const g of S.guards) { const why = actGuard(g); if (why) return sneakOver('caught', why); }
  detect();
  if (S.limit && S.moves >= S.limit) { S.limit = 0; alarm('The next shift walked in!'); }
  renderSneak();
}

function sneakOver(how, msg) {
  S.over = how;
  S.msg = msg;
  renderSneak();
}

function sneakTap(key) {
  if (!S || S.over) return;
  const [x, y] = key.split(',').map(Number);
  const dist = Math.abs(x - S.x) + Math.abs(y - S.y);
  if (S.aiming) {
    if (dist > 3 || !clearAt(x, y)) return;
    Object.assign(S, { aiming: false, coins: S.coins - 1, msg: '' });
    for (const g of S.guards) {
      const far = Math.abs(g.x - x) + Math.abs(g.y - y), dx = x - g.x, dy = y - g.y;
      if (g.down) continue;
      if (g.type === 'cop' && g.chase && far <= 6) Object.assign(g, { chase: [x, y], searched: false, looks: [] }); // runs to check the sound
      else if (g.type === 'cop' && !g.chase && far <= 5) {
        g.face = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
        Object.assign(g, { wait: 2, looks: [] });
      } else if (g.type === 'dog' && far <= 6) Object.assign(g, { goal: [x, y], wait: 4 });
      else continue;
      planGuard(g);
    }
    return endTurn('Clink. Heads turn toward the sound.');
  }
  if (dist !== 1) return;
  const g = guardAt(x, y);
  if (g) {
    const [dx, dy] = DIRS[g.face] || [0, 0];
    if (g.type !== 'cop' || S.x !== x - dx || S.y !== y - dy) return; // only from right behind
    if (!chance(Math.min(0.95, 0.45 + P.str / 150))) return sneakOver('caught', 'The guard turned around just in time.');
    Object.assign(g, { down: true, chase: null });
    S.msg = '';
    return endTurn('You choked the guard out. Lights out.');
  }
  if (!walkable(x, y)) return;
  Object.assign(S, { x, y, msg: '' });
  const t = tileAt(x, y);
  if (t === '*') { S.got = true; S.tiles[y][x] = '.'; say('Got it. Now get back to the door.'); }
  if (t === '$') { S.bonus = true; S.tiles[y][x] = '.'; say(S.room.bonus.text); }
  if (t === S.door && (S.got || chased())) {
    S.moves++;
    if (!S.got) return sneakOver('fled', 'You slipped out the door empty-handed.');
    return sneakOver(S.loud ? 'loud' : 'win', S.loud ? `You got out with it, but they saw your face. ${S.moves} moves.` : `Clean job in ${S.moves} moves.`);
  }
  detect();
  endTurn('');
}

function sneakCmd(cmd) {
  if (cmd === 'done') { // a real job: hand the result back to the life
    const { job, title, over, bonus } = S;
    S = null;
    hideModal();
    const r = job.end(over, bonus);
    return r ? resolve(r, title) : nextEvent();
  }
  if (cmd === 'quit' && S.job.end && !S.over) return sneakOver('quit', 'You slipped back out before anyone noticed.');
  if (cmd === 'quit') { S = null; return hideModal(); }
  if (cmd === 'retry') return startSneak(S.job, S.title);
  if (S.over) return;
  if (cmd === 'wait') { S.msg = ''; return endTurn('You held still.'); }
  if (cmd === 'coin' && S.coins) { S.aiming = !S.aiming; renderSneak(); }
}

function renderSneak() {
  const cover = {}, next = {}, route = new Set(), readsRoutes = !!P && P.smarts >= 65;
  for (const g of S.guards) {
    for (const [x, y, dist] of sightOf(g)) { // one red for every watcher, stronger close to a guard or camera
      const k = `${x},${y}`;
      cover[k] = Math.max(cover[k] || 0, g.type === 'dog' ? 0.2 : dist <= 1.5 ? 0.42 : dist <= 2.5 ? 0.3 : 0.2);
    }
    if (g.down || !g.plan) continue;
    if (g.plan.to) next[g.plan.to.join(',')] = g.type;
    if (g.plan.run) g.path.slice(0, 2).forEach(t => (next[t.join(',')] = 'cop')); // two steps a turn
    if (g.type === 'cop' && readsRoutes) g.path.forEach(([x, y]) => route.add(`${x},${y}`)); // only smart crooks read the route
  }
  let cells = '';
  S.tiles.forEach((row, y) => row.forEach((t, x) => {
    const key = `${x},${y}`, g = guardAt(x, y), a = cover[key], d = Math.abs(x - S.x) + Math.abs(y - S.y);
    const ko = S.guards.find(o => o.down && o.x === x && o.y === y);
    const cls = ['#B'.includes(t) && 'block', a && 'seen', next[key] && 'next', // walls and desks: one filled block
      !S.over && (S.aiming ? d <= 3 && clearAt(x, y) && 'aim' : d === 1 && walkable(x, y) && 'near')].filter(Boolean).join(' ');
    const icon = { '*': S.room.target, $: S.room.bonus?.icon, S: '🚪', R: '🚪' }[t];
    let inner = icon ? `<span class="e">${icon}</span>` : ko ? `<span class="e ko">${ko.icon || GUARD_ICON.cop}</span>` : '';
    if (x === S.x && y === S.y) inner = '<span class="e">🥷</span>';
    else if (g) {
      const p = g.plan || {}, arrow = p.run ? '!' : p.to ? ARROW[dirOf([g.x, g.y], p.to)] : p.face ? ARROW[p.face] : '';
      inner = (g.type === 'cam' ? `<i class="camb"></i>${CAM_SVG.replace('<svg', `<svg${g.face.includes('left') ? ' style="transform:scaleX(-1)"' : ''}`)}`
        : `<span class="e">${g.icon || GUARD_ICON[g.type]}</span>`) + (arrow ? `<i class="ar">${arrow}</i>` : '');
    }
    if (route.has(key)) inner += '<i class="rt"></i>';
    cells += `<button class="tl ${cls}"${a ? ` style="--a:${a}"` : ''} data-tile="${key}" aria-label="Tile ${x + 1}, ${y + 1}">${inner}</button>`;
  }));
  const tip = S.aiming ? 'Tap a tile up to 3 steps away to toss the coin.' : S.msg || `Grab the ${S.room.target} and get back to the door 🚪.`;
  const mission = !!S.job.end, alarm = !S.over && chased();
  const controls = S.over
    ? (mission ? '<button class="stamp-btn" data-sn="done">Continue</button>' : '<div class="row"><button class="stamp-btn" data-sn="retry">Try again</button><button class="ghost" data-sn="quit">Close</button></div>')
    : `<div class="ctl3"><button class="mv" data-sn="wait">Wait</button><button class="mv" data-sn="coin"${S.coins ? '' : ' disabled'}>${S.aiming ? 'Cancel' : `Coin ×${S.coins}`}</button><button class="mv quiet" data-sn="quit"${mission && chased() ? ' disabled' : ''}>${mission ? 'Give up' : 'Quit'}</button></div>`;
  const title = S.over ? ENDING[S.over][0] : 'Sneak In';
  showModal(`<div class="mg sneak" role="dialog" aria-modal="true">${mgHead(S.job.label || 'Test room', title, '', jobFam(S.job))}
    <div class="strip">${sv('Move', `${S.moves}${S.limit ? `/${S.limit}` : ''}`)}${sv('Coins', S.coins)}${sv('Target', S.got ? 'Got it' : 'Not yet')}${alarm ? '<span class="alarm">Alarm</span>' : ''}</div>
    <p class="tip${alarm || S.over === 'caught' ? ' bad' : ''}">${esc(tip)}</p>
    <div class="sgrid${alarm ? ' alarm' : ''}" style="--cols:${S.tiles[0].length}">${cells}</div>
    <div class="grow"></div>${controls}
    <p class="mg-rules">${S.mask ? 'In disguise, guards only notice you right next to them, but then they never let go. ' : ''}${S.limit ? 'When the move counter runs out, the next shift walks in. ' : ''}Red tiles are watched: guards and cameras see ahead, the dog smells the tiles around it. Walls and desks block the view. Arrows show each one's next move. ${readsRoutes ? 'Your smarts let you read the guard\'s route (dots).' : 'A smarter crook could read the guard\'s whole route.'} If anyone notices you, the guard runs 2 steps for each of yours and has to catch you. Get out of sight and the guard gives up. Step on a guard from behind to knock them out.</p></div>`, 'mgo');
  modal.querySelector('.ctl3 button, [data-sn=done], [data-sn=retry]')?.focus({ preventScroll: true });
}

// A security camera, drawn in the dossier's line style (emoji cameras read as photo cameras).
const CAM_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.5l13.5 3.6-1.6 5.4L1.6 11.8z"/><path d="M16.3 11.5l3.7-1v4.2l-4.3-.9"/><path d="M8 14.3L7 18H3.5"/><path d="M3.5 15.5v5"/></svg>';

// ---------- safe cracking (memory) ----------
// Watch the owner punch in the code, then break in and type it from memory: three tries and a clock.
// Smarts keep each digit lit longer. Hiding in the closet gives a closer, longer look, unless the owner opens it
// (smarter crooks pick better hiding spots); a bribed insider writes down half the code.
const METHODS = { scope: 'Binoculars across the street', closet: 'Hide in the closet', bribe: 'Bribe the staff' };
const closetRisk = () => Math.max(0.05, 0.25 - P.smarts / 500);
const CLOSET_FOUND = 'The owner opened the closet to hang a coat. There you were.';
let V = null; // the safe job in progress (not saved)

function startSafe(job, title) {
  V = { job, title, code: Array.from({ length: job.digits }, () => rnd(0, 9)).join(''), phase: 'choose', input: '', tries: 3, msg: '', run: 0 };
  if (job.method) watchCode(); else renderSafe();
}

function startSafeTest() { startSafe({ ...pick(DELACROIX_JOBS), test: true }, 'Safe Test'); }

// Lights the keys one by one, as if you were watching the owner's finger.
function watchCode() {
  V.phase = 'watch';
  const run = ++V.run, seq = V.code.split('');
  const hold = (250 + P.smarts * 4) * (V.job.method === 'closet' ? 1.6 : 1); // up close, each key stays lit longer
  let i = 0;
  renderSafe();
  const tick = () => {
    if (!V || V.run !== run) return;
    const d = seq[i++];
    if (d === undefined) { V.phase = 'ready'; return renderSafe(); }
    const key = $(`.pad [data-key="${d}"]`);
    key.classList.add('lit');
    setTimeout(() => { key.classList.remove('lit'); setTimeout(tick, 120); }, hold);
  };
  setTimeout(tick, 600);
}

function breakIn() {
  V.phase = 'enter';
  V.deadline = performance.now() + V.job.time * 1000;
  const run = ++V.run;
  renderSafe();
  const tick = () => {
    if (!V || V.run !== run) return;
    const left = (V.deadline - performance.now()) / (V.job.time * 1000);
    if (left <= 0) return safeOver('late', 'Footsteps in the hall. The owner is back early.');
    tickClock(left, V.job.time);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function safeKey(k) {
  if (!V || V.phase !== 'enter') return;
  V.msg = '';
  if (k === 'ok') return tryCode();
  if (k === 'del') V.input = V.input.slice(0, -1);
  else if (V.input.length < V.code.length) V.input += k;
  renderSafe();
}

function tryCode() {
  if (V.input.length < V.code.length) return renderSafe();
  if (V.input === V.code) return safeOver('open', V.tries === 3 ? 'Click. The door swings open on the first try.' : `Click. It opens on try number ${4 - V.tries}.`);
  V.tries--;
  V.input = '';
  if (!V.tries) return safeOver('locked', 'Three wrong codes. The safe locks itself and an alarm starts screaming.');
  V.msg = `Wrong code. ${V.tries === 1 ? 'One try' : `${V.tries} tries`} left.`;
  V.shake = true;
  renderSafe();
}

function safeOver(how, msg) {
  const stopped = V.phase === 'enter' ? Math.max(0, (V.deadline - performance.now()) / 1000) : null; // the clock stops
  Object.assign(V, { phase: 'over', result: how, msg, run: V.run + 1, stopped });
  renderSafe();
}

function safeCmd(cmd) {
  if (cmd === 'done') { // a real job: hand the result back to the life
    const { job, title, result, tries } = V;
    V = null;
    hideModal();
    const r = job.end(result, tries);
    return r ? resolve(r, title) : nextEvent();
  }
  if (cmd === 'quit' && V.job.end && V.phase !== 'over') return safeOver('quit', 'You backed off and walked away.');
  if (cmd === 'quit') { V = null; return hideModal(); }
  if (cmd === 'retry') return startSafeTest();
  if (cmd === 'go') return breakIn();
  if (METHODS[cmd] && V.phase === 'choose') {
    V.job.method = cmd;
    if (cmd === 'closet' && chance(closetRisk())) return safeOver('found', CLOSET_FOUND);
    watchCode();
  }
}

function renderSafe() {
  const j = V.job, n = V.code.length, ph = V.phase, half = Math.ceil(n / 2);
  const title = { choose: 'Safe Test', watch: 'Watch Closely', ready: 'Ready?', enter: 'Crack It' }[ph]
    || { open: 'Open!', locked: 'Locked', late: 'Too Slow', quit: 'Walked Away', found: 'Found' }[V.result];
  const tell = {
    choose: `The safe in ${j.place} has a ${n}-digit code. How do you learn it?`,
    watch: j.method === 'closet' ? 'Through the crack in the closet door you watch the owner punch in the code.' : 'Through the binoculars you watch the owner punch in the code.',
    ready: 'You have the code in your head. Hopefully.',
    enter: V.msg || 'Type the code. The owner is back when the clock runs out.',
  }[ph] || `${V.msg} The code was ${V.code}.`;
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'];
  const led = ph === 'enter' ? ' on' : V.result === 'open' ? ' ok' : ''; // red while locked, lit while you type, green open
  const pad = `<div class="plate-wrap"><div class="plate"><i class="scr"></i><i class="scr"></i><i class="scr"></i><i class="scr"></i><div class="led-row"><i class="led${led}"></i></div>
    <div class="pad${ph === 'enter' ? ' live' : ''}">${keys.map(k => `<button class="key${k.length > 1 ? ' w' : ''}" data-key="${k}" aria-label="${k === 'del' ? 'Delete' : k === 'ok' ? 'Enter' : k}">${{ del: 'Del', ok: 'OK' }[k] || k}</button>`).join('')}</div></div></div>`;
  const slots = `<div class="slots${V.shake ? ' shake' : ''}">${Array.from({ length: n }, (_, i) => `<span class="${V.input[i] !== undefined ? 'on' : ph === 'enter' && i === V.input.length ? 'cur' : ''}">${V.input[i] ?? '·'}</span>`).join('')}</div>`;
  const note = j.method === 'bribe' && ph !== 'watch' ? `<p class="note"><small>${esc(cap(j.insider || 'the maid'))}'s note</small>${V.code.slice(0, half).split('').join(' ')}${' _'.repeat(n - half)}</p>` : '';
  const left = ph === 'enter' ? (V.deadline - performance.now()) / 1000 : V.stopped ?? j.time;
  const body = {
    choose: `<div class="choices">${Object.entries(METHODS).map(([k, v]) => `<button class="opt" data-sf="${k}"><i class="box"></i><span>${v}</span></button>`).join('')}</div>`,
    watch: pad,
    ready: `${note}${pad}<button class="stamp-btn" data-sf="go">Break in</button>`,
    enter: `${note}${slots}${pad}`,
  }[ph] || `${slots}<div class="grow"></div>${j.end ? '<button class="stamp-btn" data-sf="done">Continue</button>' : '<div class="row"><button class="stamp-btn" data-sf="retry">Try again</button><button class="ghost" data-sf="quit">Close</button></div>'}`;
  V.shake = false;
  showModal(`<div class="mg safe" role="dialog" aria-modal="true">${mgHead(V.title, title, `${cap(j.place)} · ${n} digits${j.method ? ` · ${METHODS[j.method]}` : ''}`, jobFam(j))}
    <div class="strip">${sv('Tries', `${'●'.repeat(V.tries)}${'○'.repeat(3 - V.tries)}`)}${sv('Clock', mmss(left), 'clock')}</div>
    <p class="tip${(ph === 'enter' && V.msg) || ['locked', 'late', 'found'].includes(V.result) ? ' bad' : ''}">${esc(tell)}</p>${body}
    ${ph === 'over' ? '' : `<button class="walk" data-sf="quit">${j.end ? 'Walk away' : 'Quit'}</button>`}</div>`, 'mgo');
  modal.querySelector('[data-sf]:not([data-sf=quit])')?.focus({ preventScroll: true });
}

// The clock in a minigame's strip: seconds left, red in the last 30%.
function tickClock(left, total) {
  const el = $('#clock'), t = mmss(left * total);
  if (!el) return;
  if (el.textContent !== t) el.textContent = t;
  el.classList.toggle('low', left < 0.3);
}

// ---------- collecting (memory) ----------
// The debtor swears there is nothing left, so you sweep the place. All cards start face down; flip two at a time
// and take every pair you match. Junk is worth nothing and only eats the clock. Smarts buy a few extra seconds.
let M = null; // the sweep in progress (not saved)

function startMemory(job, title) {
  const cards = job.items.flatMap((_, i) => [i, i]);
  for (let i = cards.length - 1; i > 0; i--) { const k = rnd(0, i); [cards[i], cards[k]] = [cards[k], cards[i]]; }
  M = { job, title, cards, done: cards.map(() => false), open: [], taken: 0, phase: 'intro', msg: '', run: 0,
    time: job.time + Math.round(P.smarts / 20) };
  renderMemory();
}

function startMemoryTest() { startMemory({ ...pick(DEBTORS), test: true }, 'Memory Test'); }

function memStart() {
  M.phase = 'play';
  M.deadline = performance.now() + M.time * 1000;
  const run = ++M.run;
  renderMemory();
  const tick = () => {
    if (!M || M.run !== run) return;
    const left = (M.deadline - performance.now()) / (M.time * 1000);
    if (left <= 0) return memOver('late', 'Time is up. Somebody called the cops.');
    tickClock(left, M.time);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// Flips happen in place (no re-render) so the cards can animate: turn over, pop on a match, shake on a miss.
function memFlip(i) {
  if (!M || M.phase !== 'play' || M.lock || M.done[i] || M.open.includes(i)) return;
  const el = n => modal.querySelector(`[data-card="${n}"]`);
  M.open.push(i);
  el(i).classList.add('up');
  if (M.open.length < 2) return;
  const [a, b] = M.open, run = M.run, live = () => M && M.run === run;
  M.open = [];
  M.lock = true; // no more flips until this pair is settled
  if (M.cards[a] === M.cards[b]) {
    const it = M.job.items[M.cards[a]];
    M.done[a] = M.done[b] = true;
    M.taken += it.value;
    M.msg = it.value ? `${it.name}. +${cash(it.value)}` : `${it.name}. Worthless.`;
    setTimeout(() => {
      if (!live()) return;
      [a, b].forEach(n => el(n).classList.add('got'));
      M.lock = false;
      const haul = modal.querySelector('.haul');
      haul.innerHTML = memHaul();
      haul.classList.toggle('c-up', M.taken >= M.job.owes);
      modal.querySelector('.mg.memo .tip').textContent = M.msg;
      modal.querySelector('#pairs').textContent = memPairs();
      if (M.done.every(Boolean)) setTimeout(() => live() && memOver('all', 'You cleaned the place out.'), 500);
    }, 350);
  } else {
    setTimeout(() => live() && [a, b].forEach(n => el(n).classList.add('miss')), 350);
    setTimeout(() => { if (!live()) return; [a, b].forEach(n => el(n).classList.remove('up', 'miss')); M.lock = false; }, 1000);
  }
}

function memOver(how, msg) {
  const stopped = M.phase === 'play' ? Math.max(0, (M.deadline - performance.now()) / 1000) : null; // the clock stops
  Object.assign(M, { phase: 'over', result: how, msg, run: M.run + 1, lock: false, stopped });
  renderMemory();
}

function memCmd(cmd) {
  if (cmd === 'done') { // a real job: hand the haul back to the life
    const { job, title, result, taken } = M;
    M = null;
    hideModal();
    const r = job.end(result, taken);
    return r ? resolve(r, title) : nextEvent();
  }
  if (cmd === 'start') return memStart();
  if (cmd === 'retry') return startMemoryTest();
  if (cmd === 'quit' && M.job.end && M.phase !== 'over') return memOver('quit', 'You walked out with what you had.');
  if (cmd === 'quit') { M = null; hideModal(); }
}

const memHaul = () => `${cash(M.taken)} <small>of ${cash(M.job.owes)}</small>`;
const memPairs = () => `${M.done.filter(Boolean).length / 2}/${M.job.items.length}`;
const MC_TILT = [-0.8, 0.5, -0.3, 0.9, 0.4, -0.6, 0.7, -0.4, -0.9, 0.3, -0.2, 0.6]; // pages of a notebook, never quite straight

function renderMemory() {
  const j = M.job, ph = M.phase, fam = jobFam(j);
  const cards = M.cards.map((k, i) => {
    const it = j.items[k], up = M.done[i] || M.open.includes(i);
    return `<button class="mc${up ? ' up' : ''}${M.done[i] ? ' got' : ''}" style="--rot:${MC_TILT[i % MC_TILT.length]}deg" data-card="${i}" aria-label="Card ${i + 1}"><span class="mc-in">
      <span class="face back"><span class="seal"><span>${esc(fam ? fam[0] : '?')}</span></span><small>p.${i + 1}</small></span>
      <span class="face front"><span class="ic">${it.icon}</span><span class="nm">${esc(it.name)}</span><b${it.value ? '' : ' class="junk"'}>${it.value ? cash(it.value) : 'junk'}</b><svg class="x" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M6 6L94 94M94 6L6 94" vector-effect="non-scaling-stroke"/></svg></span></span></button>`;
  }).join('');
  const tell = ph === 'intro' ? `${cap(j.who)} owes ${cash(j.owes)} and swears there is nothing left. Flip two at a time; every pair you match, you take. You have ${M.time} seconds.`
    : ph === 'play' ? M.msg || 'Every pair you match, you take.' : `${M.msg} You took ${cash(M.taken)} of the ${cash(j.owes)} owed.`;
  const walk = `<button class="walk" data-mm="quit">${j.end ? 'Walk away' : 'Quit'}</button>`;
  const controls = ph === 'intro' ? `<button class="stamp-btn" data-mm="start">Start</button>${walk}` : ph === 'play' ? walk
    : j.end ? '<button class="stamp-btn" data-mm="done">Continue</button>' : '<div class="row"><button class="stamp-btn" data-mm="retry">Try again</button><button class="ghost" data-mm="quit">Close</button></div>';
  const left = ph === 'play' ? (M.deadline - performance.now()) / 1000 : M.stopped ?? M.time;
  showModal(`<div class="mg memo" role="dialog" aria-modal="true">${mgHead(M.title, ph === 'over' ? { all: 'Cleaned Out', late: 'Time\'s Up', quit: 'Walked Out' }[M.result] : 'Clean the Place Out', cap(j.place), fam)}
    <div class="strip">${sv('Pairs', memPairs(), 'pairs')}${sv('Clock', mmss(left), 'clock')}</div>
    <p class="tip${M.result === 'late' ? ' bad' : ''}">${esc(tell)}</p>
    <div class="mgrid">${cards}</div>
    <div class="lead taken"><span>Taken</span><i></i><b class="haul${M.taken >= j.owes ? ' c-up' : ''}">${memHaul()}</b></div>
    <div class="grow"></div>${controls}</div>`, 'mgo');
  modal.querySelector('[data-mm=start], [data-mm=retry], [data-mm=done]')?.focus({ preventScroll: true });
  if (ph === 'over') modal.querySelectorAll('.mc:not(.up)').forEach((el, k) => setTimeout(() => el.classList.add('up'), 250 + k * 80)); // show what you missed
}

// ---------- slingshot ----------
// Five stones, five targets. Drag down anywhere and let go: the stone flies the opposite way, and the longer the pull,
// the farther it goes. While you pull, a circle shows where the stone can land (it falls anywhere inside it): smarts
// shrink the circle. The hand shakes harder the longer you hold the pull: strength keeps it calm for longer.
let SL = null; // the slingshot round in progress (not saved)
// pull: longest pull that counts; reach: how far the shortest and longest pull throw (canvas units).
// From stat 0 to stat 100: spread = landing circle radius (smarts); shake = times the wobble (base 0.8 units of pull,
// growing 3.5 a second) and calm = seconds before it starts to grow (both strength).
const SLING = { stones: 5, pull: 120, reach: [40, 300], spread: [26, 6], shake: [1.6, 0.5], calm: [0.5, 1.2] };
const slStat = (range, v) => range[0] + (range[1] - range[0]) * clamp(v) / 100;
let slTest = { scene: Object.keys(SLING_SCENES)[0], str: 50, smarts: 50, open: false }; // the test room's picks (open: shown)
// Strength on the slingshot's 0-100 scale, measured against the age: a child's strength runs 5-20 (older ages: not decided yet).
const slStr = p => (p.age <= 12 ? clamp((p.str - 5) / 15 * 100) : p.str);
const SL_W = 300, SL_H = 400, SL_O = { x: 150, y: 334 }; // canvas units; where the pouch rests
const SL_KINDS = { can: { w: 22, h: 30, hit: 'Clang!' }, window: { hit: 'Crash!' } }; // windows give their own w/h
const slHorizon = sc => (sc.wall ? sc.wall.top : sc.horizon);
const slBox = t => ({ w: t.w ?? SL.kind.w * t.s, h: t.h ?? SL.kind.h * t.s }); // a target's size on the canvas

function startSling(job, title) {
  const sc = SLING_SCENES[job.scene];
  const str = job.str ?? slStr(P), smarts = job.smarts ?? P.smarts;
  SL = { job, title, sc, kind: SL_KINDS[sc.kind], phase: 'aim', spread: slStat(SLING.spread, smarts),
    shake: slStat(SLING.shake, str), calm: slStat(SLING.calm, str), left: SLING.stones, hits: 0, run: 0, fx: [], stone: null,
    targets: sc.targets.map(t => ({ ...t, x: t.x + (t.s ? rnd(-8, 8) * t.s : 0), lit: sc.kind === 'window' && chance(0.4), down: null })),
    city: skyline(slHorizon(sc)) };
  renderSling();
}

function startSlingTest() { startSling({ ...slTest, test: true }, 'Slingshot Test'); }

// The city behind the fence: a row of rooftops with a few lit windows.
function skyline(top) {
  const roofs = [], lights = [];
  for (let x = -4; x < SL_W;) {
    const w = rnd(18, 42), h = rnd(14, 60);
    roofs.push({ x, w, h });
    for (let i = 0; i < 3; i++) if (chance(0.5)) lights.push({ x: x + rnd(3, w - 5), y: top - rnd(6, h - 4) });
    x += w + rnd(0, 4);
  }
  return { roofs, lights };
}

function renderSling() {
  const j = SL.job, over = SL.phase === 'over', n = SL.hits;
  const grade = { great: 'Great', ok: 'Ok', bad: 'Bad' }[SL.result];
  const title = over ? { great: 'Dead Eye', ok: 'Not Bad', bad: 'Way Off' }[SL.result] : SL.sc.kind === 'window' ? 'Break the Glass' : 'Knock Them Down';
  const tell = over ? `${n} of ${SLING.stones} down. Grade: ${grade}.`
    : 'Drag down anywhere and let go. The circle shows where the stone can land. Hold it too long and your hand starts to shake.';
  const row = (label, key, opts) => `<div class="chips"><span class="chip-l">${label}</span>${opts.map(([v, name]) =>
    `<button class="chip${v === slTest[key] ? ' on' : ''}" data-sl="${key}:${v}">${esc(name)}</button>`).join('')}</div>`;
  const picks = j.test && slTest.open ? row('Scene', 'scene', Object.entries(SLING_SCENES).map(([k, v]) => [k, v.name]))
    + row('Strength', 'str', [[10, 'Weak'], [50, 'Average'], [90, 'Strong']])
    + row('Smarts', 'smarts', [[10, 'Dim'], [50, 'Average'], [90, 'Sharp']]) : '';
  const settings = `<button class="ghost" data-sl="settings">${slTest.open ? 'Hide settings' : 'Settings'}</button>`;
  const controls = !over ? (j.test ? `<div class="row">${settings}<button class="ghost" data-sl="quit">Quit</button></div>` : '')
    : j.end ? '<button class="stamp-btn" data-sl="done">Continue</button>' : `<button class="stamp-btn" data-sl="retry">Try again</button><div class="row">${settings}<button class="ghost" data-sl="quit">Close</button></div>`;
  showModal(`<div class="mg sling" role="dialog" aria-modal="true">${mgHead(SL.title, title, SL.sc.name, jobFam(j))}
    <div class="strip" id="sl-hud">${slHud()}</div>
    <p class="tip${over && SL.result === 'bad' ? ' bad' : ''}">${esc(tell)}</p>
    <canvas id="sling" width="${SL_W}" height="${SL_H}" aria-label="Slingshot range: drag down and let go to shoot"></canvas>
    ${picks}${controls}</div>`, 'mgo');
  modal.querySelector('[data-sl=retry], [data-sl=done]')?.focus({ preventScroll: true });
  const cv = $('#sling'), dpr = window.devicePixelRatio || 1, cs = getComputedStyle(modal), card = modal.firstElementChild;
  const room = modal.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - (card.scrollHeight + card.offsetHeight - card.clientHeight - cv.offsetHeight);
  if (room < cv.offsetHeight) cv.style.width = `${Math.max(200, Math.floor(room * SL_W / SL_H))}px`; // short screens: the whole card fits
  cv.width = Math.round(cv.clientWidth * dpr) || SL_W;
  cv.height = Math.round(cv.width * SL_H / SL_W);
  Object.assign(SL, { cv, ctx: cv.getContext('2d'), k: cv.width / SL_W });
  cv.addEventListener('pointerdown', slDown);
  cv.addEventListener('pointermove', slMove);
  cv.addEventListener('pointerup', slUp);
  cv.addEventListener('pointercancel', () => { if (SL?.phase === 'pull') SL.phase = 'aim'; });
  const run = ++SL.run;
  const frame = now => {
    if (!SL || SL.run !== run || modal.hidden) return;
    if (SL.phase === 'fly' && now - SL.stone.t0 >= SL.stone.dur) slLand(now);
    slDraw(now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

const slHud = () => sv('Stones', `${'●'.repeat(SL.left)}${'○'.repeat(SLING.stones - SL.left)}`) + sv('Hits', SL.hits);

function slPoint(e) {
  const r = SL.cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * SL_W / r.width, y: (e.clientY - r.top) * SL_H / r.height };
}

function slDown(e) {
  if (!SL || SL.phase !== 'aim') return;
  e.preventDefault();
  SL.cv.setPointerCapture?.(e.pointerId);
  Object.assign(SL, { phase: 'pull', from: slPoint(e), drag: { x: 0, y: 0 }, held: performance.now(),
    noise: [0, 0, 0, 0].map(() => Math.random() * 6.3) });
}

function slMove(e) {
  if (SL?.phase !== 'pull') return;
  const p = slPoint(e);
  SL.drag = { x: p.x - SL.from.x, y: p.y - SL.from.y };
}

function slUp(e) {
  if (SL?.phase !== 'pull') return;
  slMove(e);
  const now = performance.now(), a = slAim(now);
  if (!a) { SL.phase = 'aim'; return; } // let go without pulling back: no stone used
  SL.left--;
  const r = SL.spread * Math.sqrt(Math.random()), ang = Math.random() * Math.PI * 2; // anywhere inside the circle
  SL.stone = { to: { x: a.at.x + r * Math.cos(ang), y: a.at.y + r * Math.sin(ang) }, t0: now, dur: 380 + 260 * a.p, hump: a.reach * 0.2 };
  SL.phase = 'fly';
  $('#sl-hud').innerHTML = slHud();
}

// The pull with the shaking hand on top, or null while it is too short to shoot. The angle stays within 55° of straight down.
// at: the centre of the landing circle.
function slAim(now) {
  if (SL.drag.y < 6 || Math.hypot(SL.drag.x, SL.drag.y) < 14) return null;
  const t = (now - SL.held) / 1000, n = SL.noise;
  const amp = SL.shake * (0.8 + 3.5 * Math.max(0, t - SL.calm) ** 1.3);
  const x = SL.drag.x + amp * (0.6 * Math.sin(8.2 * t + n[0]) + 0.4 * Math.sin(19.1 * t + n[1]));
  const y = SL.drag.y + amp * (0.6 * Math.sin(7.1 * t + n[2]) + 0.4 * Math.sin(17.3 * t + n[3]));
  const ang = clamp(Math.atan2(x, y), -0.96, 0.96), len = Math.min(Math.hypot(x, y), SLING.pull), p = len / SLING.pull;
  const reach = SLING.reach[0] + p * (SLING.reach[1] - SLING.reach[0]), dir = { x: -Math.sin(ang), y: -Math.cos(ang) };
  return { p, reach, dir, pull: { x: Math.sin(ang) * len, y: Math.cos(ang) * len }, at: { x: SL_O.x + dir.x * reach, y: SL_O.y + dir.y * reach } };
}

function slLand(now) {
  const to = SL.stone.to;
  SL.stone = null;
  const hit = slTargetAt(to);
  if (hit) {
    hit.down = { t0: now, dir: to.x < hit.x ? 1 : -1, at: { x: to.x - hit.x, y: to.y }, // where it broke
      ...(SL.sc.kind === 'window' ? slBreak(hit, to.x < hit.x ? 1 : -1) : {}) };
    SL.hits++;
  }
  SL.fx.push({ x: to.x, y: to.y, t0: now, text: hit ? SL.kind.hit : 'Miss', hit: !!hit });
  $('#sl-hud').innerHTML = slHud();
  if (SL.left) { SL.phase = 'aim'; return; }
  SL.phase = 'wait';
  const run = SL.run;
  setTimeout(() => {
    if (!SL || SL.run !== run) return;
    Object.assign(SL, { phase: 'over', result: SL.hits >= 4 ? 'great' : SL.hits >= 2 ? 'ok' : 'bad', fx: [] });
    renderSling();
  }, 900);
}

// The standing target a stone landing here knocks down (the closest one first).
function slTargetAt(to) {
  return SL.targets.filter(t => !t.down).sort((a, b) => b.y - a.y)
    .find(t => { const { w, h } = slBox(t); return Math.abs(to.x - t.x) <= w / 2 + 3 && to.y <= t.y + 3 && to.y >= t.y - h - 3; });
}

function slCmd(cmd) {
  if (cmd === 'done') { // a real challenge: hand the result back to the life
    const { job, title, result, hits } = SL;
    SL = null;
    hideModal();
    const r = job.end(result, hits);
    return r ? resolve(r, title) : nextEvent();
  }
  if (cmd === 'quit') { SL = null; return hideModal(); }
  if (cmd === 'retry') return startSlingTest();
  if (cmd === 'settings') { // show or hide the test room's picks; the round goes on
    if (SL.phase === 'wait') return;
    slTest.open = !slTest.open;
    return renderSling();
  }
  const [key, v] = cmd.split(':'); // a test room pick: scene, strength or smarts
  if (key in slTest) { slTest[key] = key === 'scene' ? v : +v; startSlingTest(); }
}

function slDraw(now) {
  const c = SL.ctx, sc = SL.sc, top = slHorizon(sc), bottom = sc.wall ? sc.wall.bottom : top;
  c.setTransform(SL.k, 0, 0, SL.k, 0, 0);
  let g = c.createLinearGradient(0, 0, 0, top);
  g.addColorStop(0, sc.sky[0]);
  g.addColorStop(1, sc.sky[1]);
  c.fillStyle = g;
  c.fillRect(0, 0, SL_W, top);
  c.fillStyle = sc.city;
  for (const r of SL.city.roofs) c.fillRect(r.x, top - r.h, r.w, r.h);
  c.fillStyle = 'rgba(202, 162, 76, .55)';
  for (const l of SL.city.lights) c.fillRect(l.x, l.y, 2, 3);
  g = c.createLinearGradient(0, bottom, 0, SL_H);
  g.addColorStop(0, sc.ground[0]);
  g.addColorStop(1, sc.ground[1]);
  c.fillStyle = g;
  c.fillRect(0, bottom, SL_W, SL_H - bottom);
  if (sc.wall) { // the back fence, plank by plank
    c.fillStyle = sc.wall.color;
    c.fillRect(0, top, SL_W, bottom - top);
    c.fillStyle = 'rgba(0, 0, 0, .3)';
    for (let x = 6; x < SL_W; x += 14) c.fillRect(x, top, 1, bottom - top);
    c.fillStyle = 'rgba(255, 255, 255, .1)';
    c.fillRect(0, top, SL_W, 2);
  }
  if (sc.house) slHouse(c, sc.house, top);
  const draw = sc.kind === 'window' ? slWindow : slCan;
  for (const t of [...SL.targets].sort((a, b) => a.y - b.y)) { slStand(c, t); draw(c, t, now); } // far to near

  SL.fx = SL.fx.filter(f => now - f.t0 < 800);
  c.textAlign = 'center';
  c.font = '400 16px "Special Elite", "Courier New", monospace';
  for (const f of SL.fx) {
    const k = (now - f.t0) / 800;
    c.globalAlpha = 1 - k;
    if (!f.hit) { // a puff of dust where it fell
      c.fillStyle = 'rgba(200, 190, 170, .6)';
      c.beginPath();
      c.arc(f.x, f.y, 3 + 9 * k, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = f.hit ? '#7eb488' : '#f1e7d2';
    c.fillText(f.text, f.x, f.y - 14 - 18 * k);
    c.globalAlpha = 1;
  }

  if (SL.stone) { // in flight: a lob that shrinks as it goes away from you
    const st = SL.stone, k = Math.min(1, (now - st.t0) / st.dur);
    const x = SL_O.x + (st.to.x - SL_O.x) * k, y = SL_O.y + (st.to.y - SL_O.y) * k - st.hump * Math.sin(Math.PI * k);
    slStone(c, x, y, 5.5 - 3.5 * k * clamp((SL_O.y - st.to.y) / 200, 0, 1));
  }

  const a = SL.phase === 'pull' ? slAim(now) : null;
  if (a) { // where it can land, and three dots leaving the fork
    c.fillStyle = 'rgba(241, 231, 210, .14)';
    c.strokeStyle = 'rgba(241, 231, 210, .7)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(a.at.x, a.at.y, SL.spread, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#f1e7d2';
    for (let d = 14; d <= 34; d += 10) {
      c.globalAlpha = 0.9 - d / 50;
      c.beginPath();
      c.arc(SL_O.x + a.dir.x * d, SL_O.y + a.dir.y * d, 2, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  const pouch = a ? { x: SL_O.x + a.pull.x * 0.42, y: SL_O.y + a.pull.y * 0.42 } : SL_O;
  const armL = { x: 126, y: 318 }, armR = { x: 174, y: 318 };
  c.lineCap = 'round';
  c.strokeStyle = '#6b4a2b';
  c.lineWidth = 10;
  slLine(c, { x: 150, y: 410 }, { x: 150, y: 360 });
  c.lineWidth = 7;
  slLine(c, { x: 150, y: 362 }, armL);
  slLine(c, { x: 150, y: 362 }, armR);
  c.strokeStyle = '#b0603e'; // rubber bands
  c.lineWidth = 3;
  slLine(c, armL, pouch);
  slLine(c, armR, pouch);
  if (SL.phase === 'aim' || SL.phase === 'pull') {
    c.fillStyle = '#3b2a1e';
    c.beginPath();
    c.ellipse(pouch.x, pouch.y + 2, 9, 5, 0, 0, Math.PI * 2);
    c.fill();
    slStone(c, pouch.x, pouch.y, 5.5);
  }
}

function slLine(c, a, b) { c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }

function slStone(c, x, y, r) {
  c.fillStyle = '#9a958a';
  c.strokeStyle = '#3a372f';
  c.lineWidth = 1;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.stroke();
}

// The front of a house standing on the ground line: walls with siding, a gable roof and a door.
function slHouse(c, hs, ground) {
  const { x0, x1, eave, peak } = hs, mid = (x0 + x1) / 2;
  c.fillStyle = hs.wall;
  c.fillRect(x0, eave, x1 - x0, ground - eave);
  c.fillStyle = 'rgba(0, 0, 0, .16)';
  for (let y = eave + 7; y < ground; y += 7) c.fillRect(x0, y, x1 - x0, 1);
  c.fillStyle = hs.roof;
  c.beginPath();
  c.moveTo(x0 - 12, eave + 2);
  c.lineTo(mid, peak);
  c.lineTo(x1 + 12, eave + 2);
  c.closePath();
  c.fill();
  c.fillStyle = hs.trim;
  c.fillRect(x0 - 12, eave, x1 - x0 + 24, 3);
  c.fillRect(mid - 15, ground - 47, 30, 47); // the door frame
  c.fillStyle = hs.door;
  c.fillRect(mid - 12, ground - 44, 24, 44);
  c.fillStyle = hs.trim;
  c.fillRect(mid + 6, ground - 23, 3, 3); // the knob
  c.fillRect(mid - 24, ground, 48, 4); // the step
}

// How a window breaks, rolled once on the hit: the hole's ragged edge, the cracks running out of it in a web, and
// the shards that fly out, fall and stay glittering on the ground.
function slBreak(t, dir) {
  const ground = SL.sc.horizon ?? t.y;
  return {
    hole: Array.from({ length: 11 }, () => 0.55 + Math.random() * 0.45),
    cracks: Array.from({ length: 8 }, (_, i) => ({ a: (i + Math.random() * 0.6) / 8 * Math.PI * 2, j: [0.8 + Math.random() * 0.4, 0.8 + Math.random() * 0.4] })),
    shards: Array.from({ length: 14 }, () => ({ ox: (Math.random() - 0.5) * 0.6, oy: (Math.random() - 0.5) * 0.6,
      vx: (Math.random() - 0.5) * 50 + dir * 12, vy: -8 - Math.random() * 30, r: 1.5 + Math.random() * 2.5,
      spin: (Math.random() - 0.5) * 16, land: ground + 2 + Math.random() * 16, tone: Math.random() < 0.5 })),
  };
}

// A window: a thick light frame, glass (dark or lit) and a cross. Once hit: the frame jolts, a flash, a black hole
// where the stone went through with a web of cracks around it, and shards that fly out and fall to the ground.
const SL_FALL = 260; // how fast shards fall (units/s²)
function slWindow(c, t, now) {
  const x = t.x - t.w / 2, y = t.y - t.h, d = t.down, k = d ? (now - d.t0) / 1000 : 0;
  c.save();
  if (d && k < 0.18) c.translate((Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 1.2); // the jolt
  c.fillStyle = '#e6dcc2';
  c.fillRect(x - 3, y - 3, t.w + 6, t.h + 6);
  c.fillStyle = t.lit ? '#d9a94f' : '#2c3f49';
  c.fillRect(x, y, t.w, t.h);
  if (d) {
    const cx = t.x + d.at.x, cy = Math.min(t.y - 2, Math.max(y + 2, d.at.y)), R = Math.min(t.w, t.h) * 0.4;
    c.save();
    c.beginPath();
    c.rect(x, y, t.w, t.h);
    c.clip();
    c.fillStyle = t.lit ? '#2a1d0c' : '#040606'; // the hole (a dim room behind a lit one)
    c.beginPath();
    d.hole.forEach((e, i) => { const a = i / d.hole.length * Math.PI * 2; c[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * R * e, cy + Math.sin(a) * R * e); });
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(245, 245, 240, .9)';
    c.lineWidth = 1;
    c.beginPath();
    for (const cr of d.cracks) { // straight cracks out to the frame
      c.moveTo(cx + Math.cos(cr.a) * R * 0.7, cy + Math.sin(cr.a) * R * 0.7);
      c.lineTo(cx + Math.cos(cr.a) * R * 5, cy + Math.sin(cr.a) * R * 5);
    }
    c.stroke();
    c.lineWidth = 0.7;
    [1.55, 2.5].forEach((ring, ri) => { // the web's rings
      c.beginPath();
      d.cracks.forEach((cr, i) => { const r = R * ring * cr.j[ri]; c[i ? 'lineTo' : 'moveTo'](cx + Math.cos(cr.a) * r, cy + Math.sin(cr.a) * r); });
      c.closePath();
      c.stroke();
    });
    c.restore();
  } else {
    c.fillStyle = 'rgba(255, 255, 255, .22)'; // a glint
    c.fillRect(x + t.w * 0.15, y + 2, t.w * 0.12, t.h * 0.4);
  }
  c.fillStyle = '#e6dcc2';
  c.fillRect(t.x - 1, y, 2, t.h);
  c.fillRect(x, y + t.h / 2 - 1, t.w, 2);
  c.restore();
  if (!d) return;
  const cx = t.x + d.at.x, cy = d.at.y;
  if (k < 0.2) { // the flash of the hit
    c.fillStyle = `rgba(255, 255, 240, ${0.85 * (1 - k / 0.2)})`;
    c.beginPath();
    c.arc(cx, cy, 5 + 70 * k, 0, Math.PI * 2);
    c.fill();
  }
  for (const s of d.shards) { // flying, then lying on the ground
    const sx0 = cx + s.ox * t.w, sy0 = cy + s.oy * t.h;
    const tl = (-s.vy + Math.sqrt(s.vy * s.vy + 2 * SL_FALL * Math.max(0, s.land - sy0))) / SL_FALL, tt = Math.min(k, tl);
    const px = sx0 + s.vx * tt, py = sy0 + s.vy * tt + SL_FALL / 2 * tt * tt, a = s.spin * tt;
    if (k < tl) {
      c.fillStyle = s.tone ? '#eef4f6' : '#9fb6c0';
      c.beginPath();
      c.moveTo(px + Math.cos(a) * s.r, py + Math.sin(a) * s.r);
      c.lineTo(px + Math.cos(a + 2.3) * s.r, py + Math.sin(a + 2.3) * s.r);
      c.lineTo(px + Math.cos(a + 4) * s.r * 0.6, py + Math.sin(a + 4) * s.r * 0.6);
      c.fill();
    } else { // a glint in the grass that catches the light now and then
      c.fillStyle = `rgba(225, 235, 240, ${0.45 + 0.35 * Math.sin(now / 300 + s.spin * 5)})`;
      c.fillRect(px - s.r * 0.5, py, s.r, 1.2);
    }
  }
}

// What a target stands on, with a shadow on the ground under it.
function slStand(c, t) {
  const s = t.s;
  let w = 0, h = 0;
  if (t.on === 'crate') {
    w = 36 * s; h = 30 * s;
    c.fillStyle = '#6b4f2e';
    c.fillRect(t.x - w / 2, t.y, w, h);
    c.strokeStyle = '#3e2d19';
    c.lineWidth = 1.5 * s;
    c.strokeRect(t.x - w / 2, t.y, w, h);
    slLine(c, { x: t.x - w / 2, y: t.y }, { x: t.x + w / 2, y: t.y + h });
  } else if (t.on === 'post') {
    w = 10 * s; h = 64 * s;
    c.fillStyle = '#4f3a22';
    c.fillRect(t.x - w / 2, t.y, w, h);
  } else return;
  c.fillStyle = 'rgba(0, 0, 0, .3)';
  c.beginPath();
  c.ellipse(t.x, t.y + h, w * 0.7, 3 * s, 0, 0, Math.PI * 2);
  c.fill();
}

// A tin can; once hit it tumbles off and fades.
function slCan(c, t, now) {
  const s = t.s, w = SL.kind.w * s, h = SL.kind.h * s;
  c.save();
  if (t.down) {
    const k = (now - t.down.t0) / 1000;
    if (k > 1.1) return c.restore();
    c.globalAlpha = 1 - clamp((k - 0.6) / 0.5, 0, 1);
    c.translate(t.x + t.down.dir * 40 * s * k, t.y - h / 2 - 60 * s * k + 260 * s * k * k);
    c.rotate(t.down.dir * k * 9);
  } else c.translate(t.x, t.y - h / 2);
  c.fillStyle = '#a9b0b2';
  c.fillRect(-w / 2, -h / 2, w, h);
  c.fillStyle = '#b8473a'; // the label
  c.fillRect(-w / 2, -h / 6, w, h / 3);
  c.fillStyle = 'rgba(255, 255, 255, .35)';
  c.fillRect(-w / 2 + w * 0.18, -h / 2, w * 0.12, h);
  c.fillStyle = '#d6dbdc'; // the lid
  c.beginPath();
  c.ellipse(0, -h / 2, w / 2, w * 0.18, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

// ---------- screens ----------

const app = $('#app');
const layer = cls => document.body.appendChild(Object.assign(document.createElement('div'), { className: `overlay ${cls}`, hidden: true }));
const sheet = layer('sheet');
const modal = layer('modal');

const list = items => `<div class="list">${items.join('')}</div>`;
const msg = text => `<p class="empty">${esc(text)}</p>`;
// Form lines with dotted leaders: [label, value, class of the value].
const facts = rows => `<dl class="facts">${rows.map(([k, v, cls = '']) => `<div><dt>${esc(k)}</dt><dd class="${cls}">${esc(v)}</dd></div>`).join('')}</dl>`;

// The six stats as form fields. d: what just changed, shown as a flash with the number in the corner,
// or rising out of the field (pop, on the main screen).
function statGrid(d = {}, cls = '', pop = false) {
  return `<div class="sgrid6 ${cls}">${STATS.map(([k, label]) => {
    const v = P[k], max = k === 'health' ? hpMax() : 0, dv = d[k] || 0, good = k === 'heat' ? dv < 0 : dv > 0;
    const warn = k === 'heat' ? v >= 50 : k === 'health' && v < max / 4;
    const bar = k === 'soul' ? `--l:${v < 0 ? 50 + v / 2 : 50}%;--w:${Math.abs(v) / 2}%` : `--l:0%;--w:${max ? Math.min(100, (v / max) * 100) : v}%`; // soul fills out from the middle
    const delta = dv ? `<em class="${pop ? 'pop ' : ''}${good ? 'c-up' : 'c-down'}">${signed(dv)}</em>` : '';
    return `<div class="stat ${k}${warn ? ' warn' : ''}">${dv ? `<i class="flash ${good ? 'g' : 'r'}"></i>` : ''}<span class="lb">${label}</span>
      <span class="vl"><b>${k === 'soul' && v > 0 ? '+' : ''}${num(v)}</b>${max ? `<small>/${max}</small>` : ''}${pop ? '' : delta}</span><span class="bar"><i style="${bar}"></i></span>${pop ? delta : ''}</div>`;
  }).join('')}</div>`;
}
// ---------- moves: the Activities and Crime menus are built from MOVES (02, 13 section 3) ----------

const TABS = { activities: [['school', 'School'], ['self', 'Self'], ['people', 'People'], ['money', 'Money'], ['inside', 'Inside']], crime: [['solo', 'Solo'], ['org', 'Organisation'], ['plans', 'Plans']] };
const TAB_OF = { school: 'school', self: 'self', people: 'people', money: 'money', solo: 'solo', org: 'org', inside: 'inside', plans: 'plans' };
const MENU_MAX = 6;
const bigSlots = () => (P.state === 'prison' ? 1 : tuned('bigSlots', 2) - (P.age >= 60 && standingNow(P) < 4 ? 1 : 0));
const priceOf = m => (typeof m.price === 'function' ? m.price(P) : m.price) || {};
const moveTab = m => TAB_OF[m.tab || m.group] || 'self';
const isPrisonMove = m => !!m.prison || /^p:|^serve$/.test(m.id);
let UI = { tab: {}, more: false, pick: null }; // sheet state, never saved

// Whether a move belongs in the menu now (hard unlocks only), and whether it can be done this moment (and why not).
function moveShown(m) {
  const [lo, hi] = m.ages || [0, 99];
  if (P.age < lo || P.age > hi || isPrisonMove(m) !== (P.state === 'prison')) return false;
  try { return !m.req || !!m.req(P); } catch (e) { return false; }
}
function moveStatus(m) {
  const used = P.done[m.id] || 0, count = m.count || 1, price = priceOf(m);
  if (used >= count) return { ok: false, why: 'Done this year' };
  if ((P.cool[m.id] || 0) > P.age) return { ok: false, why: 'Not again yet' };
  if (m.slot === 'big' && P.big >= bigSlots()) return { ok: false, why: 'No big job left this year' };
  if (price.money > P.money) return { ok: false, why: `Needs ${cash(price.money)}` };
  if (moveTab(m) === 'solo' && P.done.lielow) return { ok: false, why: 'Lying low this year' };
  return { ok: true, why: '' };
}
const movesOf = menu => MOVES.filter(m => m.menu === menu && moveShown(m));

// A move with a place asks which one; candidates come from the city (PLACES, city.js) the player knows, at most 6.
function placesFor(m) {
  if (!m.where || typeof PLACES === 'undefined') return null;
  const all = PLACES.filter(pl => pl.type === m.where || pl.id === m.where || (pl.moves || []).includes(m.where)), known = new Set((P.known && P.known.places) || []);
  const ours = all.filter(pl => known.has(pl.id));
  return (ours.length ? ours : all).slice(0, 6);
}

// Tap on a move: charge, count, run. Returns the outcome (headless callers use it; the UI plays it).
function startMove(id, placeId, personId) {
  const m = MOVES.find(x => x.id === id);
  if (!m || !moveShown(m) || !moveStatus(m).ok) return null;
  const c = makeCtx({ ctx: m.ctx });
  const cands = m.pick ? m.pick : m.person && typeof living === 'function' ? () => living(x => x.role === m.person) : null;
  if (cands && personId == null && !HEADLESS) { // a move that acts on a person asks which one
    const who = cands();
    if (who.length > 1) { UI.pick = id; UI.picker = 'person'; return openSheet('person'), null; }
    if (who.length === 1) c.person = who[0];
  }
  if (personId != null && typeof person === 'function') c.person = person(personId);
  const places = placesFor(m);
  if (places && placeId == null) {
    if (places.length > 1 && !HEADLESS) { UI.pick = id; return openSheet('place'), null; }
    placeId = places[0] && places[0].id;
  }
  if (placeId != null && typeof PLACES !== 'undefined') c.place = PLACES.find(pl => pl.id === placeId);
  const price = priceOf(m);
  if (price.money) P.money -= price.money;
  P.done[id] = (P.done[id] || 0) + 1;
  if (m.slot === 'big') P.big++;
  if (m.cool) P.cool[id] = P.age + m.cool;
  if (m.group === 'self' && /^(gym|spar|punchbag|streets)$/.test(id)) P.trained = (P.trained || 0) + 1;
  if (!HEADLESS) { closeSheet(); P.live = { mv: id, c }; save(); }
  EV = null;
  return { m, c, r: m.run(P, c) || meh('Nothing came of it.') };
}
function doMove(id, placeId, personId) {
  const go = startMove(id, placeId, personId);
  if (go) play(go.r, go.m.label);
}

// Menu list: the first 3 by relevance (a move not yet used and affordable), up to MENU_MAX, the rest behind "More".
function moveItems(list) {
  const rank = m => { const st = moveStatus(m); return st.ok ? 0 : (P.done[m.id] || 0) >= (m.count || 1) ? 2 : 1; };
  const sorted = list.map((m, i) => [m, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(x => x[0]);
  const shown = UI.more ? sorted : sorted.slice(0, MENU_MAX);
  const items = shown.map(m => {
    const st = moveStatus(m), price = priceOf(m), bits = [];
    if (price.money) bits.push(`<span class="pr">${cash(price.money)}</span>`);
    if (m.slot === 'big') bits.push('<i class="pip on" title="Big job"></i>');
    const side = [m.note, !st.ok && st.why].filter(Boolean).map(esc).join(' · ');
    return `<button class="item mv"${st.ok ? '' : ' disabled'} data-mv="${esc(m.id)}"><span class="nm">${esc(m.label)}</span><span class="rt">${bits.join('')}</span>
      <span class="ds">${esc(typeof m.desc === 'function' ? m.desc(P) : m.desc || '')}</span>${side ? `<span class="mt${st.ok ? ' red' : ''}">${side}</span>` : ''}</button>`;
  });
  if (!UI.more && sorted.length > MENU_MAX) items.push(`<button class="ghost more" data-more="1">More (${sorted.length - MENU_MAX})</button>`);
  return items;
}
const RUMOURS = ['The street is quiet. Quiet streets listen.', 'Nobody has a job for you today. Somebody will.', 'A shutter rattled down somewhere. You were not meant to hear it.'];

function menuSheet(menu, title) {
  UI.menu = menu;
  const all = movesOf(menu), tabs = TABS[menu].filter(([k]) => all.some(m => moveTab(m) === k));
  const cur = (tabs.find(([k]) => k === UI.tab[menu]) || tabs[0] || [])[0];
  const extra = menu === 'crime' && !P.fam && P.age >= 16 && !MOVES.some(m => m.id === 'seek') ? 'seek' : '';
  const strip = tabs.length + (extra ? 1 : 0) > 1 ? `<div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" class="${k === cur ? 'on' : ''}" data-tab="${menu}:${k}">${l}</button>`).join('')}</div>` : '';
  const items = cur ? moveItems(all.filter(m => moveTab(m) === cur)) : [];
  if (extra) items.push(`<button class="item seek" data-sheet="families"${P.done.seek ? ' disabled' : ''}><span class="nm">Seek Out a Family</span><span class="ds">Try to get in with one of the four families.</span>${P.done.seek ? '<span class="mt">Tried this year</span>' : ''}</button>`);
  if (P.fam && menu === 'crime' && !items.length) items.push(msg(`You answer to the ${clan(P.fam.name)} now.`));
  return [title, strip + (items.length ? list(items) : msg(RUMOURS[P.age % RUMOURS.length]))];
}

const SHEETS = {
  activities() { return menuSheet('activities', 'Activities'); },
  person() {
    const m = MOVES.find(x => x.id === UI.pick), who = (m && (m.pick ? m.pick() : m.person && typeof living === 'function' ? living(x => x.role === m.person) : [])) || [];
    return ['Who?', list(who.slice(0, 6).map(w => `<button class="item" data-pp="${esc(m.id)}|${esc(w.id)}"><span class="nm">${esc(w.name)}</span><span class="ds">${esc([w.role, typeof feel === 'function' ? feel(w) : ''].filter(Boolean).join(' · '))}</span></button>`))];
  },
  hall() {
    const h = hallRead(), b = h.best;
    const lives = h.lives.length ? h.lives.map(l => `<div><dt>${esc(l.name)} · ${esc(cap(l.title))}</dt><dd>${l.age} · ${esc((l.cause || '').slice(0, 24))}</dd></div>`).join('') : '<div><dt>No lives on file. A first one is overdue.</dt><dd></dd></div>';
    return ['Lives on file', `${facts([['Most cash', cash(b.peak)], ['Peak respect', b.peakRespect], ['Highest position', b.topN], ['Territory', b.places], ['People', b.crew], ['Longest life', b.years]])}<dl class="facts">${lives}</dl>`];
  },
  place() {
    const m = MOVES.find(x => x.id === UI.pick), places = (m && placesFor(m)) || [];
    return ['Where?', list(places.map(pl => `<button class="item" data-pl="${esc(m.id)}|${esc(pl.id)}"><span class="nm">${esc(pl.name)}</span><span class="ds">${esc(pl.district || '')}</span></button>`))];
  },
  families() {
    return ['Families', `<p class="hint">One try a year, and every family tests you differently each time. Here is what the street says:</p>` + list(FAMILIES.map(name =>
      `<button class="item" data-seek="${name}"${(P.cool['seek:' + name] || 0) > P.age ? ' disabled' : ''}><span class="nm">The ${name} family</span><span class="ds">${esc(FAMILY_INFO[name].rumor)}</span></button>`))];
  },
  crime() {
    if (P.age < 14) return ['Crime', msg('Too young for this life. For now.')];
    return menuSheet('crime', 'Crime');
  },
  life() { // the folder's cover, full screen, with tabs: File, Dossiers, Records
    const tab = UI.ptab || 'file', f = P.fam;
    const tabs = ['file', 'dossiers', 'records'].map(k => `<button role="tab" class="${k === tab ? 'on' : ''}" data-ptab="${k}">${{ file: 'File', dossiers: 'Dossiers', records: 'Records' }[k]}</button>`).join('');
    let body;
    if (tab === 'dossiers') body = dossierPage();
    else if (tab === 'records') body = recordsPage();
    else {
      const rows = [['Born', `${P.born} · ${P.district}`], ['Age', P.age, 'num'], ['Stage', stageOf(P)], ['Standing', standingTitle()], ['Family', f ? f.name : 'None', f ? '' : 'none'],
        ...(f ? [['Rank', FAM_RANKS[f.rank]]] : []), ['Cash', cash(P.money), `num${P.money > 0 ? ' c-up' : ''}`], ...(P.debt ? [['Owed', cash(P.debt), 'c-down']] : [])];
      body = `${facts(rows)}${goalLines()}<h3 class="rule-h">Record</h3>${statGrid({}, 'big')}${DEV ? `<h3 class="rule-h">Test rooms</h3>${TEST_ROOMS}` : ''}<div class="list" id="restart"><button class="item danger" data-do="askRestart"><span class="nm">Start a New Life</span><span class="ds">This life and its save end for good.</span></button></div>`;
    }
    return ['Profile', `<div class="cover-scr" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <div class="tabrow"><div class="tab"><span>${esc(P.last)}, ${esc(P.first)}</span></div><button class="ghost" data-close>Close</button></div>
      <div class="cover"><span class="clip" aria-hidden="true"></span><div class="cover-in">
      <div class="head"><div><p class="kicker">Personal file · ${CITY}</p><h2 class="name" id="sheet-title">${esc(P.first)} ${esc(P.last)}</h2></div>${f ? seal(f.name, true, 'xl') : ''}</div>
      <div class="tabs" role="tablist">${tabs}</div><hr class="dash">${body}<p class="ver">Mafiozo 0.4</p></div></div></div>`];
  },
};

// ---------- Profile pages (13 section 6) ----------
const TEST_ROOMS = `<div class="list"><button class="item seek" data-do="slingTest"><span class="nm">Slingshot Test Room</span><span class="ds">Try the new slingshot minigame. Nothing here affects your life.</span></button><button class="item seek" data-do="fightTest"><span class="nm">Fight Test Room</span><span class="ds">Try the new fight rules. Nothing here affects your life.</span></button><button class="item seek" data-do="memoryTest"><span class="nm">Memory Test Room</span><span class="ds">Try the new collecting minigame. Nothing here affects your life.</span></button><button class="item seek" data-do="safeTest"><span class="nm">Safe Test Room</span><span class="ds">Try the new safe-cracking minigame. Nothing here affects your life.</span></button><button class="item seek" data-do="sneakTest"><span class="nm">Sneak Test Room</span><span class="ds">Try the new sneaking minigame. Nothing here affects your life.</span></button></div><div class="list" id="restart"><button class="item danger" data-do="askRestart"><span class="nm">Start a New Life</span><span class="ds">This life and its save end for good.</span></button></div>`;
const standingTitle = () => {
  const n = standingNow(P);
  if (P.fam) return FAM_RANKS[P.fam.rank];
  if (!n) return 'Nobody';
  return (P.org ? OWN_NAMES : SOLO_NAMES)[n].replace(/^the /, '');
};
// "What the street is saying": one to three live lines from the state (13 section 10.1).
function goalLines() {
  const g = [];
  if (P.state === 'prison') g.push(`Inside for ${plural(P.prison.left, 'more year')}.`);
  else {
    if (P.age >= 16 && !P.fam && !P.org) g.push('The families are listening for new names.');
    if (P.fam && P.fam.rank < 4) g.push(`The ${clan(P.fam.name)} are watching who earns the next rank. ${P.fam.trust >= 70 ? 'You are trusted.' : P.fam.trust >= 40 ? 'Your word counts.' : 'Doubtful, for now.'}`);
    if (P.org) g.push(`${P.org.name}: ${plural(P.org.crew.length, 'person')}, ${plural(P.org.places.length, 'place')}. Take another street.`);
    if (P.heat >= 50) g.push('The law is close. Lie low.');
    if (P.fall) g.push('Something in the building has changed. It is not too late.');
    if (!g.length) g.push(P.age < 13 ? 'Growing up is a full-time job.' : 'Nothing urgent. The city is patient.');
  }
  return `<h3 class="rule-h">What the street is saying</h3><ul class="goals">${g.slice(0, 3).map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
}
function dossierPage() {
  const sect = (inst, title, label) => {
    const list = P.dossiers[inst] || [];
    const lines = list.length ? list.slice(-12).map(e => `<div><dt>${P.born + e.age} · ${esc(e.what)}</dt><dd>${['', 'Light', 'Heavy', 'Grave'][e.weight] || ''}</dd></div>`).join('') : `<div><dt>Nothing on file.</dt><dd></dd></div>`;
    return `<h3 class="rule-h">${title}</h3><dl class="facts">${lines}</dl>${label ? `<p class="hint">${esc(label)}</p>` : ''}`;
  };
  const crim = typeof recordScore === 'function' ? Math.round(recordScore()) : 0;
  const status = P.state === 'prison' ? `Serving: ${plural(P.prison.left, 'year')} left.` : P.flags.probation >= P.age ? 'On parole.' : `Law: ${lawLabel(P)}.`;
  return sect('criminal', 'Criminal file', `${status} Weight of the file: ${crim}.`) + sect('school', 'School file', '');
}
function recordsPage() {
  const h = hallRead(), b = h.best;
  const mine = recordRows(P.tally, {});
  const lives = h.lives.length ? h.lives.map(l => `<div><dt>${esc(l.name)} · ${esc(cap(l.title))}</dt><dd>${l.age} · ${esc((l.cause || '').slice(0, 24))}</dd></div>`).join('') : '<div><dt>No lives on file. A first one is overdue.</dt><dd></dd></div>';
  return `<h3 class="rule-h">This life so far</h3><table class="recs">${mine}</table>
    <h3 class="rule-h">Best of all lives</h3>${facts([['Most cash', cash(b.peak)], ['Peak respect', b.peakRespect], ['Highest position', b.topN], ['Territory', b.places], ['People', b.crew], ['Longest life', b.years]])}
    <h3 class="rule-h">Lives on file</h3><dl class="facts">${lives}</dl>`;
}

function openSheet(kind) {
  const [title, body] = SHEETS[kind]();
  sheet.className = `overlay sheet${kind === 'life' ? ' full' : ''}`;
  sheet.innerHTML = kind === 'life' ? body
    : `<div class="nsheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title"><header><h2 id="sheet-title">${title}</h2><button class="ghost" data-close>Close</button></header>${body}</div>`;
  sheet.hidden = false;
}

function closeSheet() { sheet.hidden = true; }

// Closing a menu by hand: a year's event that waited behind it opens now.
function dismissSheet() {
  closeSheet();
  if (P?.alive && P.pending.length && modal.hidden) nextEvent();
}

// cls: '' for the event sheet over the dossier, 'mgo' for a minigame that fills the screen.
function showModal(html, cls = '') {
  modal.className = `overlay modal${cls ? ` ${cls}` : ''}`;
  modal.innerHTML = html;
  modal.hidden = false;
  modal.querySelector('button')?.focus({ preventScroll: true });
}

function hideModal() { modal.hidden = true; }

// The dossier. opt.fresh: a new year (the age and year flip in, the year's heading types itself);
// opt.moved: stat changes to flash.
function render(opt = {}) {
  if (!P) return renderStart();
  if (!P.alive) return renderDeath();
  const n = P.log.length, flip = v => (opt.fresh ? `<span class="flip">${v}</span>` : v);
  const log = P.log.map((y, i) => {
    const dist = n - 1 - i, items = y.items.map(it => `<div class="it${it.tone === 'beat' ? ' beat' : ''}"><p>${esc(it.text)}</p>${it.tone || it.fx
      ? `<div class="meta">${stamp(it.tone)}${it.fx ? chips(it.fx) : ''}</div>` : ''}</div>`).join('');
    return `<section class="yr${dist ? '' : ' cur'}"${dist ? ` style="opacity:${[1, 0.84, 0.7, 0.6][Math.min(3, dist)]}"` : ''}>${dist ? '' : '<span class="clip" aria-hidden="true"></span>'}
      <h3><span>${y.age ? `Age ${y.age}` : 'Born'} · ${P.born + y.age}</span></h3>${items}</section>`;
  }).join('');
  app.innerHTML = `
    <header class="top">
      <div class="tabrow"><div class="tab"><span>${esc(P.last)}, ${esc(P.first)}</span></div>${P.state === 'prison' ? '<div class="tab inmate"><span>INMATE</span></div>' : ''}${P.fam ? `<div class="famid"><span>${esc(P.fam.name)}<small>${FAM_RANKS[P.fam.rank]}</small></span>${seal(P.fam.name, true)}</div>` : ''}</div>
      <div class="folder">
        <div class="fld age"><small>Age</small><b class="num">${flip(P.age)}</b></div>
        <div class="fld year"><small>Year</small><b class="num">${flip(P.born + P.age)}</b></div>
        <div class="fld cash"><small>Cash</small><b class="num">${cash(P.money)}</b></div>
      </div>
      <div class="strip2"><span><small>Stage</small>${esc(P.state === 'prison' && P.prison ? `Year ${(P.prison.term || 0) - (P.prison.left || 0) + 1} of ${P.prison.term}` : stageOf(P))}</span><span><small>Law</small>${esc(lawLabel(P))}</span>${bigPips()}</div>
    </header>
    <main class="log" id="log">${UI.recap ? `<p class="recap">${esc(recapLine())}</p>` : ''}${log}</main>
    ${(n => `<button class="goal" ${n.go ? `data-${n.go === 'age' ? 'do' : 'sheet'}="${n.go}"` : 'disabled'}>${esc(n.text)}</button>`)(nudge())}
    <section class="stats" aria-label="Stats">${statGrid(opt.moved, '', true)}</section>
    <nav class="nav">
      <button data-sheet="activities">Activities</button>
      <button data-sheet="crime">Crime</button>
      <button data-sheet="life">Profile</button>
      <button class="age" data-do="age">${P.pending.length ? 'Next' : 'Age +1'}</button>
    </nav>`;
  const el = $('#log');
  el.scrollTop = el.scrollHeight;
  if (opt.fresh && !matchMedia('(prefers-reduced-motion: reduce)').matches) typeIn(el.querySelector('.yr.cur h3 > span'));
}

// Types a heading out letter by letter, with a caret.
// One muted line when a save is resumed (13 section 2), and the line under the log: the one thing that matters now.
function recapLine() {
  const last = P.log.length ? P.log[P.log.length - 1].items.slice(-1)[0] : null;
  return [`Age ${P.age}`, finalTitleNow(), lawLabel(P), last ? `last: ${last.text.replace(/\.$/, '').slice(0, 60)}` : ''].filter(Boolean).join(' · ');
}
const finalTitleNow = () => (P.fam ? FAM_RANKS[P.fam.rank] : stageOf(P));
function nudge() {
  if (P.pending.length) {
    const ids = P.pending.map(e => e.id), has = k => ids.includes(k);
    const text = has('promote') ? 'A seat at the table is open.' : has('fjob') ? `The ${P.fam ? clan(P.fam.name) : 'family'} have work for you.` : ids.some(i => /^(notice|crossroads|protection|visit|old-|hit-)/.test(i)) ? 'An offer is on the table.' : has('arrest') ? 'The police are at the door.' : 'Something is waiting for you.';
    return { text, go: 'age' };
  }
  if (P.nudge) return { text: P.nudge, go: 'crime' };
  if (P.state === 'prison') return { text: `Inside, ${plural(P.prison.left, 'year')} to go. Keep your head down, or do not.`, go: 'activities' };
  if (P.age <= 12) return { text: 'Nothing urgent. Childhood is patient, too.', go: null };
  if (P.heat >= 50) return { text: 'The law is close. A quiet year would help.', go: 'activities' };
  if (P.debt > 0) return { text: `You owe ${cash(P.debt)}.`, go: 'life' };
  if (P.age >= 16 && !P.fam && P.age < 30) return { text: 'The families are listening for new names.', go: 'crime' };
  return { text: 'Nothing urgent. The city is patient.', go: 'life' };
}
const bigPips = () => { const n = bigSlots(); return `<span class="pips" aria-label="Big jobs left this year"><small>Big</small><span>${[0, 1].map(i => `<i class="pip${i >= n ? ' off' : i < P.big ? ' on' : ''}"></i>`).join('')}</span></span>`; };

function typeIn(el) {
  const text = el.textContent;
  let i = 0;
  const step = () => {
    if (!el.isConnected) return;
    i++;
    el.innerHTML = esc(text.slice(0, i)) + (i < text.length ? '<i class="caret"></i>' : '');
    if (i < text.length) setTimeout(step, 26);
  };
  el.innerHTML = '<i class="caret"></i>';
  setTimeout(step, 26);
}

function renderStart() {
  app.innerHTML = `
    <section class="start">
      <div class="tabrow"><div class="tab"><span>New file</span></div></div>
      <div class="cover"><span class="clip" aria-hidden="true"></span><div class="cover-in">
        <p class="kicker">${CITY}</p>
        <h1 class="logo">Mafiozo</h1>
        <p class="tag">Born with nothing. Leave a name the whole city whispers.</p>
        <hr class="dash">
        <form id="newlife" autocomplete="off">
          <div class="field"><label for="first">First name</label><input id="first" maxlength="16"></div>
          <div class="field"><label for="last">Last name</label><input id="last" maxlength="16"></div>
          <fieldset class="gender"><legend>Gender</legend>
            <label><input type="radio" name="gender" value="M" id="g-m"><span>Male</span></label>
            <label><input type="radio" name="gender" value="F" id="g-f"><span>Female</span></label>
          </fieldset>
          <div class="row"><button type="button" class="ghost" data-do="randomize">Randomize</button><button type="submit" class="stamp-btn">Begin Life</button></div>
        </form>
        ${hallRead().lives.length ? `<button type="button" class="ghost" data-sheet="hall">Past lives (${hallRead().lives.length})</button>` : ''}
      </div></div>
    </section>`;
  randomize();
}

function randomize() {
  const g = pick(['M', 'F']);
  $('#first').value = pick(g === 'M' ? FIRST_M : FIRST_F);
  $('#last').value = pick(LAST);
  $(`#g-${g.toLowerCase()}`).checked = true;
}

// Death: the certificate on manila paper, stamped DECEASED over the text.
// The records table on the certificate: [label, value, key in the hall's `best`] rows; `beat` marks a record this life set.
function recordRows(t, beat) {
  const top = t.top || { n: 0, dir: 'none' }, pos = top.n ? `${(TITLE_BASE[top.dir] || TITLE_BASE.solo)[top.n].replace(/^the /, '')} (${top.dir === 'inside' ? 'in a family' : top.dir === 'own' ? 'own organization' : 'solo'})` : 'None';
  const rows = [['Most cash', cash(t.peak), 'peak'], ['Peak respect', t.peakRespect, 'peakRespect'], ['Highest position', pos, 'topN'],
    ['Territory (places paying you)', t.places || 0, 'places'], ['People under you', t.crew || 0, 'crew'], ['Years inside', t.prison || 0], ['Big jobs', t.jobs || 0]];
  return rows.map(([k, v, key]) => `<tr><td>${esc(k)}${key && beat[key] ? '<span class="new">new</span>' : ''}</td><td>${esc(v)}</td></tr>`).join('');
}
const triedDirs = t => ['inside', 'solo', 'own'].filter(d => !(t.dirs || {})[d]).map(d => ({ inside: 'inside a family', solo: 'solo', own: 'an organization of your own' }[d]));

function renderDeath() {
  const t = P.tally, beat = P.flags.beat || {}, best = hallRead().best, tried = triedDirs(t);
  const field = (label, v) => `<div class="cf"><small>${label}</small><b>${esc(v)}</b></div>`;
  const caseNo = `${P.born + P.age}-${String(((P.born * 31 + P.age) * 7919 + (P.first + P.last).length * 104729) % 9000 + 1000)}`;
  const finals = STATS.map(([k, label]) => {
    const v = P[k], warn = k === 'heat' ? v >= 50 : k === 'health' && v < hpMax() / 4;
    return `<div><span>${label}</span><b${warn ? ' class="warn"' : ''}>${k === 'soul' && v > 0 ? '+' : ''}${num(v)}</b></div>`;
  }).join('');
  app.innerHTML = `
    <section class="dead-scr">
      <div class="cert-wrap"><article class="cert" aria-label="Certificate of death">
        <i class="hole a"></i><i class="hole b"></i><span class="pclip" aria-hidden="true"></span>
        <div class="cert-top"><span>Form VC-9</span><span>Case No. ${caseNo}</span></div>
        <div class="cert-title"><small>City of Velmora</small><b>Certificate of Death</b></div>
        <div class="cf-row two">${field('Name', `${P.first} ${P.last}`)}${field('Age', P.age)}</div>
        <div class="cf-row two">${field('Born', `${P.born} · ${P.district}`)}${field('Died', P.born + P.age)}</div>
        <div class="title">${esc(cap(finalTitle(P)))}</div>
        ${field('Cause of death', P.cause)}
        <div class="remarks"><small>Remarks</small><br>${verdictFor(P).map(esc).join(' ')}</div>
        ${field('Family', P.fam ? rank(P) : 'Independent')}
        <h3 class="rule-h">Records</h3>
        <table class="recs">${recordRows(t, beat)}</table>
        ${tried.length ? `<p class="notyet">Not yet tried: ${tried.join(', ')}.</p>` : ''}
        ${best.peak ? `<p class="best">Best so far: peak ${cash(best.peak)} · ${best.peakRespect} respect.</p>` : ''}
        <h3 class="rule-h">Final stats</h3>
        <div class="cstats">${finals}</div>
        <div class="cstamp" aria-hidden="true"><span class="deceased">Deceased</span></div>
      </article></div>
      <div class="row2"><button class="ghost" data-do="copySummary">Copy summary</button></div>
      <button class="newlife" data-do="restart">New Life</button>
    </section>`;
}

const DO = {
  age: ageUp,
  next() { hideModal(); if (P.alive) nextEvent(); else render(); },
  randomize,
  copySummary() {
    const text = `${P.first} ${P.last}, ${finalTitle(P)}. Died at ${P.age}: ${P.cause}. ${verdictFor(P)[0]} Most cash ${cash(P.tally.peak)}, peak respect ${P.tally.peakRespect}. Mafiozo`;
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => void 0, () => prompt('Copy this:', text));
  },
  fightNext,
  sneakTest() { closeSheet(); startSneak({ room: SNEAK_TEST }); },
  safeTest() { closeSheet(); startSafeTest(); },
  memoryTest() { closeSheet(); startMemoryTest(); },
  slingTest() { closeSheet(); startSlingTest(); },
  fightTest() { closeSheet(); fightTestMenu(); },
  flee,
  askRestart() {
    $('#restart').innerHTML = `<p class="hint">End ${esc(P.first)}'s life for good?</p><div class="row"><button class="danger" data-do="restart">Yes, start over</button><button class="ghost" data-close>Keep playing</button></div>`;
  },
  restart() {
    P = null;
    F = S = V = M = SL = EV = null; // a minigame left running stops with the life
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* nothing saved */ }
    closeSheet();
    hideModal();
    render();
  },
};

document.addEventListener('click', e => {
  if (e.target === sheet) return dismissSheet();
  if (e.target === modal) { if (modal.querySelector('[data-do=next]')) DO.next(); return; } // tap outside a result to continue
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.sheet) { UI.more = false; if (d.sheet === 'life') UI.ptab = 'file'; openSheet(d.sheet); }
  else if (d.move) strike(d.move);
  else if (d.seek) seekFamily(d.seek);
  else if (d.mv) doMove(d.mv);
  else if (d.pp) { const [mv, pp] = d.pp.split('|'); doMove(mv, undefined, pp); }
  else if (d.pl) { const [mv, pl] = d.pl.split('|'); doMove(mv, pl); }
  else if (d.ptab) { UI.ptab = d.ptab; openSheet('life'); }
  else if (d.tab) { const [menu, k] = d.tab.split(':'); UI.tab[menu] = k; UI.more = false; openSheet(menu); }
  else if (d.more) { UI.more = true; openSheet(UI.menu); }
  else if (d.tile) sneakTap(d.tile);
  else if (d.sn) sneakCmd(d.sn);
  else if (d.key) safeKey(d.key);
  else if (d.sf) safeCmd(d.sf);
  else if (d.card) memFlip(+d.card);
  else if (d.mm) memCmd(d.mm);
  else if (d.sl) slCmd(d.sl);
  else if (d.ft) ftCmd(d.ft);
  else if ('choice' in d) choose(+d.choice);
  else if ('close' in d) dismissSheet();
  else if (d.do) DO[d.do]();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !sheet.hidden) dismissSheet();
  if (V && V.phase === 'enter') safeKey(/^\d$/.test(e.key) ? e.key : { Backspace: 'del', Enter: 'ok' }[e.key]); // typing on a keyboard
});

document.addEventListener('submit', e => {
  e.preventDefault();
  newLife($('#first').value.trim() || 'Johnny', $('#last').value.trim() || 'Nobody', e.target.gender.value || 'M');
});

// A page reload during a minigame: the closures are gone, so rebuild the choice and end the game as a quit
// (fight: flee, sneak/safe/memory: 'quit', slingshot: a miss) and put the result into the life.
function settleLive() {
  const { id, c, i, mv } = P.live;
  P.live = null;
  const e = mv ? MOVES.find(x => x.id === mv) : EVENTS.find(x => x.id === id), ch = mv ? e : e && e.choices && e.choices[i];
  if (!ch) return;
  const r = (mv ? ch.run(P, c) : ch.run(P, c)) || {};
  const out = r.fight ? (r.flee ? r.flee({ ...r, foe: r.fight, taken: 0, youMax: 1 }) : meh('You ran. Your pride did not make it.', { respect: -2 }))
    : r.sneak ? r.sneak.end?.('quit', false) : r.safe ? r.safe.end?.('quit', 0) : r.memory ? r.memory.end?.('quit', 0)
    : r.sling ? r.sling.end?.('bad', 0) : r;
  EV = null;
  if (out) resolve(out, mv ? e.label : titleOf(e, c));
}

// ---------- #dev hooks (13 section 6; tools/smoke.js --report drives these) ----------
// DEBUG.setSeed(n)              seeds Math.random for everything (rnd, chance, pick, check, gain, minigames); setSeed(null) restores it
// DEBUG.newLife(first, last, g) a fresh life without the UI (g 'M' or 'F'); returns P
// DEBUG.setState(obj)           deep-merges obj into P (plain objects merge, everything else replaces); saves and re-renders; returns P
// DEBUG.runYears(n, bot)        plays up to n years of the current life without any UI and returns a summary
//   { years, alive, age, money, heat, standing, moves, events, minigames, cause, title }.
//   bot (all optional): { skill 0..1 (minigame odds, default 0.5),
//     choose(event, ctx, labels) -> index (default random),
//     moves(P, avail) -> [move ids to play this year] (default: one random affordable move, plus a Big one from 17,
//       and lielow when heat >= 40) }.
//   Minigames resolve at once through their own end closures (fight win/lose/flee, sneak, safe, memory, sling by `skill`).
//   Runs ~10k years a second. Stops at death.
const DEV = location.hash === '#dev';
let SEEDED = null;
function seedRandom(n) {
  if (n == null) { if (SEEDED) Math.random = SEEDED; return; }
  SEEDED = SEEDED || Math.random;
  let a = n >>> 0;
  Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function deepMerge(to, from) {
  for (const [k, v] of Object.entries(from)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && to[k] && typeof to[k] === 'object' && !Array.isArray(to[k])) deepMerge(to[k], v);
    else to[k] = v;
  }
  return to;
}

// Plays one outcome-with-a-minigame to its end without the UI; returns the outcome object to settle.
function autoPlay(r, bot, stats) {
  const sk = bot.skill == null ? 0.5 : bot.skill, roll = (a, b) => (Math.random() < sk ? a : b);
  if (!(r.fight || r.sneak || r.safe || r.memory || r.sling)) return r;
  stats.minigames++;
  if (r.fight) {
    const kind = Math.random() < 0.25 + sk * 0.5 ? 'win' : Math.random() < 0.7 ? 'lose' : 'flee', hp = Math.max(1, P.health);
    const f = { ...r, foe: r.fight, you: hp, youMax: hp, them: 0, taken: Math.round(hp * (kind === 'win' ? 0.3 : 0.8) * Math.random()), round: 3 };
    const out = f[kind] ? f[kind](f) : meh('You ran. Your pride did not make it.', { respect: -2 });
    if (!out.exact) out.fx = { ...out.fx, health: ((out.fx || {}).health || 0) - Math.round(f.taken * 0.35) };
    return out;
  }
  if (r.sneak) return r.sneak.end ? r.sneak.end(roll('win', pick(['loud', 'fled', 'caught', 'caught'])), chance(0.3)) : null;
  if (r.safe) return r.safe.end ? r.safe.end(roll('open', pick(['locked', 'late', 'found'])), rnd(1, 3)) : null;
  if (r.memory) { const owes = r.memory.owes || 1000; return r.memory.end ? r.memory.end(roll('all', pick(['late', 'quit'])), roll(owes, Math.round(owes * Math.random()))) : null; }
  const g = roll(pick(['great', 'ok']), pick(['ok', 'bad', 'bad']));
  return r.sling.end ? r.sling.end(g, g === 'great' ? 4 : g === 'ok' ? 2 : 0) : null;
}

// One pending event or move result into the life, headless.
function headlessEvent(bot, stats) {
  const { id, c } = P.pending.shift(), e = EVENTS.find(x => x.id === id);
  if (!eventOk(e)) return;
  stats.events++;
  let r;
  if (e.auto) r = e.auto(P, c);
  else {
    const labels = e.choices.map(ch => (typeof ch.label === 'function' ? ch.label(P, c) : ch.label));
    const i = bot.choose ? bot.choose(e, c, labels) : rnd(0, labels.length - 1);
    r = e.choices[i].run(P, c);
  }
  const out = autoPlay(r || meh('Nothing came of it.'), bot, stats);
  if (out) settle(out);
}

function defaultMoves(avail) {
  const pickOne = list => (list.length ? [pick(list).id] : []), ids = [];
  const small = avail.filter(m => m.slot !== 'big' && m.id !== 'lielow'), big = avail.filter(m => m.slot === 'big');
  if (P.heat >= 40 && avail.some(m => m.id === 'lielow')) ids.push('lielow');
  ids.push(...pickOne(small));
  if (P.age >= 17) ids.push(...pickOne(big));
  return ids;
}

function runYears(n, bot = {}) {
  const stats = { years: 0, moves: 0, events: 0, minigames: 0 };
  HEADLESS = true;
  try {
    for (let y = 0; y < n && P && P.alive; y++) {
      while (P.alive && P.pending.length) headlessEvent(bot, stats); // an event that waits for the player
      if (!P.alive) break;
      const ids = bot.moves ? bot.moves(P, MOVES.filter(m => moveShown(m) && moveStatus(m).ok)) : defaultMoves(MOVES.filter(m => moveShown(m) && moveStatus(m).ok));
      for (const id of ids) {
        const m = MOVES.find(x => x.id === id);
        if (!P.alive || !m || !moveStatus(m).ok) continue;
        const go = startMove(id);
        if (!go) continue;
        stats.moves++;
        const out = autoPlay(go.r, bot, stats);
        if (out) settle(out);
      }
      while (P.alive && P.pending.length) headlessEvent(bot, stats);
      if (!P.alive) break;
      runYear();
      stats.years++;
    }
    while (P && P.alive && P.pending.length) headlessEvent(bot, stats);
  } finally { HEADLESS = false; }
  if (P) P.live = null;
  return { ...stats, alive: !!(P && P.alive), age: P && P.age, money: P && P.money, heat: P && P.heat, standing: P && standingNow(P), cause: P && P.cause, title: P && !P.alive ? finalTitle(P) : '' };
}

if (DEV) { const sd = new URLSearchParams(location.search).get('seed'); if (sd != null && sd !== '') seedRandom(+sd); }
if (DEV || window.DEBUG_FORCE) {
  window.DEBUG = {
    setSeed: seedRandom,
    newLife(first = 'Test', last = 'Dummy', g = 'M') { HEADLESS = true; try { newLife(first, last, g); } finally { HEADLESS = false; } return P; },
    setState(obj) { if (!P) return null; deepMerge(P, obj); if (typeof ensureV2 === 'function') ensureV2(P); save(); render(); return P; },
    runYears,
    startMinigame(kind) { ({ sling: startSlingTest, memory: startMemoryTest, safe: typeof startSafeTest === 'function' ? startSafeTest : null, sneak: typeof startSneakTest === 'function' ? startSneakTest : null }[kind] || (() => null))(); },
    get P() { return P; },
  };
}

// Boot. In the Claude app viewer, keep the life across live updates of the page.
function start(data) {
  P = migrate(data && data.P) || load();
  if (P && P.alive && P.live) settleLive();
  UI.recap = !!(P && P.alive && !data?.P && P.log.length);
  render();
  if (P && P.alive && modal.hidden) nextEvent();
}
window.claude?.hot?.snapshot?.(() => ({ P }));
if (window.claude?.hot?.ready) window.claude.hot.ready(start);
else start(window.claude?.hot?.data ?? {});
