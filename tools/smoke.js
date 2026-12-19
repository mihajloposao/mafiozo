// Headless smoke test and balance sampler: plays whole lives at random and fails on any page error.
//
// Usage: node tools/smoke.js [shot.png] [--lives N] [--full] [--report] [--seed N]
//   (uses the preinstalled Playwright Chromium)
//   default   fast mode: minigames (fight, sneak, safe, memory, sling) are replaced by stubs that end at once with a
//             random grade through the same end callbacks the real ones use; timers are shortened.
//   --full    real UI path: the minigames are played by tapping/dragging at random (very slow: ten minutes or more per life, unverified past age ~12).
//   --lives N lives to play (default 3; 50 with --report).
//   --report  distribution summary (age at death, causes, money, respect, heat, families) plus the wave acceptance assertions
//             (exit 1 on a miss). With DEBUG available (the page exposes it) it plays headless through DEBUG.runYears with the
//             wave-1 bot: 300 lives in seconds; without DEBUG it falls back to the UI path (slow). Two sample life logs are printed.
//   --seed N  seeded Math.random, so a failing run can be repeated.
//   shot.png  screenshot of the first life at about age 12.
// A life: tap through events and choices at random; each year take 0-3 random actions from any nav menu
// (found generically: every enabled button with data-sheet, every enabled .item in a sheet), then Age +1.
// New menus, buttons and events are therefore exercised without editing this file. A life ends at death or at age 100
// (there is no old-age death yet). Exit code 1 on page errors (exceptions or console errors) or on a stuck life.
const { chromium } = require('playwright');
const path = require('path');

const argv = process.argv.slice(2);
const flag = n => argv.includes('--' + n);
const opt = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] ? +argv[i + 1] : d; };
const FULL = flag('full'), REPORT = flag('report');
const LIVES = opt('lives', REPORT ? 300 : 3);
const SEED = opt('seed', null);
const SHOT = argv.find((a, i) => /\.png$/i.test(a) && argv[i - 1] !== '--lives');
const MAX_AGE = 100;

// Installed before the game scripts run.
const initScript = ({ seed, full }) => {
  window.DEBUG_FORCE = true; // lets game.js expose window.DEBUG without the #dev hash
  if (seed != null) { // mulberry32
    let a = seed >>> 0;
    Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  if (!full) { const st = window.setTimeout.bind(window); window.setTimeout = (f, d, ...r) => st(f, Math.min(d || 0, 5), ...r); }
};

// Replaces the minigame entry points by instant stubs. Classic-script function declarations are globals, so
// reassigning them changes what play() and the menus call. Each stub feeds the real end path of its minigame.
const stubMinigames = () => {
  const R = () => Math.random();
  const choice = (list, w) => { let x = R() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < list.length; i++) { x -= w[i]; if (x < 0) return list[i]; } return list[0]; };
  window.__stubs = { fight: 0, sneak: 0, safe: 0, memory: 0, sling: 0 };
  startFight = (r, title) => { // F is what endFight reads
    __stubs.fight++;
    F = { ...r, title, foe: r.fight, taken: Math.round(R() * 60), round: 3 };
    endFight(choice(['win', 'lose', 'flee'], [5, 3, 2]));
  };
  startSneak = (job, title) => {
    if (!job.end) return; // a test room: nothing to hand back
    __stubs.sneak++;
    S = { job, title, over: choice(['win', 'loud', 'fled', 'caught', 'quit'], [4, 2, 2, 2, 1]), bonus: R() < 0.3 };
    sneakCmd('done');
  };
  startSafe = (job, title) => {
    if (!job.end) return;
    __stubs.safe++;
    V = { job, title, result: choice(['open', 'locked', 'caught', 'quit'], [4, 2, 2, 1]), tries: 1 + Math.floor(R() * 3) };
    safeCmd('done');
  };
  startMemory = (job, title) => {
    if (!job.end) return;
    __stubs.memory++;
    const owes = job.owes || 100;
    M = { job, title, result: choice(['all', 'late', 'quit'], [4, 3, 1]), taken: Math.round(R() * owes) };
    memCmd('done');
  };
  startSling = (job, title) => {
    if (!job.end) return;
    __stubs.sling++;
    const hits = Math.floor(R() * 6);
    SL = { job, title, result: hits >= 4 ? 'great' : hits >= 2 ? 'ok' : 'bad', hits };
    slCmd('done');
  };
};

const snapshot = () => {
  const p = P;
  return p && {
    first: p.first, last: p.last, age: p.age, alive: p.alive, cause: p.cause || '',
    money: p.money, health: p.health, str: p.str, smarts: p.smarts, respect: p.respect, heat: p.heat, soul: p.soul,
    fam: p.fam ? p.fam.name + ' (rank ' + p.fam.rank + ')' : '', peak: p.tally && p.tally.peak,
  };
};

const sel = {
  modalBtn: '.overlay.modal:not([hidden]) button:not([disabled])',
  modalOpen: '.overlay.modal:not([hidden])',
  sheetOpen: '.overlay.sheet:not([hidden])',
  sheetItem: '.overlay.sheet:not([hidden]) .item:not([disabled])',
  nav: 'button[data-sheet]:not([disabled])',
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [], notes = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.addInitScript(initScript, { seed: SEED, full: FULL });
  await page.goto('file://' + path.resolve(__dirname, '..', 'index.html'));
  // Until game.js calls drawYear() itself, route the yearly challenge through the data-driven draw (events-childhood.js).
  await page.evaluate(() => { if (typeof drawYear === 'function' && typeof queueChallenge === 'function' && !/drawYear/.test(queueChallenge.toString())) queueChallenge = () => { P.pending.unshift(...drawYear()); }; });
  if (!FULL) await page.evaluate(stubMinigames);

  const rand = n => Math.floor(Math.random() * n);
  const click = async el => { if (FULL) await el.click({ timeout: 2000 }).catch(() => {}); else await el.evaluate(e => e.click()); };
  const clickAny = async (s, filter) => {
    let els = await page.$$(s);
    if (filter) { const keep = []; for (const e of els) if (await e.evaluate(filter)) keep.push(e); if (keep.length) els = keep; }
    if (els.length) await click(els[rand(els.length)]);
    return els.length > 0;
  };
  const state = () => page.evaluate(() => (P ? { alive: P.alive, age: P.age } : { alive: false, age: -1 }));
  // keeps a random clicker from being trapped in a test room or a long minigame
  const preferLeave = e => !!e.closest('[data-ft="close"], [data-do=next], [data-choice], [data-sn=quit], [data-sf=quit], [data-mm=quit], [data-sl=quit]');


  // ---------- headless path: DEBUG.runYears (B-B) ----------
  const hasDebug = await page.evaluate(() => typeof DEBUG !== 'undefined' && !!DEBUG.runYears);
  const failures = [];
  const expect = (ok, msg) => { if (!ok) failures.push(msg); console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); };
  let samples = [], extras = {};
  const debugLives = n => page.evaluate(({ n, seed }) => {
    const flat = c => (c ? (Array.isArray(c) ? c : [].concat(c.free || [], c.prison || [])) : []);
    const natural = flat(typeof NATURAL_CAUSES !== 'undefined' ? NATURAL_CAUSES : null).concat(flat(typeof CORE_CAUSES !== 'undefined' ? CORE_CAUSES : null));
    const out = [], samples = [];
    for (let i = 0; i < n; i++) {
      DEBUG.setSeed(seed + i);
      DEBUG.newLife('Test', 'Dummy' + i, i % 2 ? 'F' : 'M');
      const r = DEBUG.runYears(120, {});
      const log = P.log || [];
      out.push({ first: P.first, last: P.last, age: P.age, alive: P.alive, cause: P.cause || '', money: P.money, health: P.health, str: P.str, smarts: P.smarts,
        respect: P.respect, heat: P.heat, soul: P.soul, fam: P.fam ? P.fam.name + ' (rank ' + P.fam.rank + ')' : '', peak: P.tally && P.tally.peak,
        title: typeof finalTitle === 'function' && !P.alive ? finalTitle(P) : '', natural: natural.includes(P.cause), moves: r.moves, minigames: r.minigames, events: r.events,
        arrests: ((P.dossiers || {}).criminal || []).length, prison: (P.tally && P.tally.prison) || 0, school: ((P.dossiers || {}).school || []).length, expelled: !!(P.school && P.school.expelled), pupils: Object.values(P.people || {}).filter(x => x.role === 'pupil' || (x.origin || '').includes('class of')).length,
        empty: log.filter(b => b.age >= 5 && b.age < P.age && !(b.items || []).length).length });
      if (i < 2) samples.push(log.map(b => `age ${b.age}: ${(b.items || []).map(x => x.text).join(' | ')}`));
    }
    DEBUG.setSeed(null);
    return { out, samples };
  }, { n, seed: SEED == null ? 1 : SEED });
  // A natural death through the real Age +1 button: the certificate (.dead) shows and the save says the life is over.
  const uiDeath = async () => {
    await page.evaluate(() => { DEBUG.newLife('Ui', 'Death', 'M'); DEBUG.setState({ age: 60, health: 100 }); P.pending = []; P.dieAt = 60; P.state = 'free'; save(); render(); });
    await page.evaluate(() => document.querySelector('[data-do=age]').click());
    await page.waitForTimeout(150);
    return page.evaluate(() => { const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return !!document.querySelector('.dead') && !P.alive && !!saved && saved.alive === false; });
  };
  // Scenario and structure checks (wave-1 acceptance 3-5); returns plain data for the assertions.
  const debugScenarios = () => page.evaluate(() => {
    const res = { debtOver: 0, brokeLeft: 0, big: { years: 0, started: 0 }, resolved: {}, save: null, events: [], schoolMoves: [], negMoney: 0, broke: 0, certs: 0, runs: 30, noTitle: 0, rooms: [], mgFor: {}, menuAt: {}, tabOver: 0 };
    const orig = headlessEvent;
    headlessEvent = (bot, stats) => { if (P.pending[0] && P.pending[0].id === 'broke') res.broke++; return orig(bot, stats); };
    for (let i = 0; i < res.runs; i++) {
      DEBUG.setSeed(9000 + i);
      DEBUG.newLife('Scen', 'Ario' + i, 'M');
      DEBUG.setState({ age: 25, money: 300, health: 100, str: 30, smarts: 50 });
      DEBUG.runYears(40, { moves: (p, avail) => { if (p.money < 0) res.negMoney++; if (p.debt > 10000) res.debtOver++; return avail.length ? [avail[Math.floor(Math.random() * avail.length)].id] : []; } });
      if (P.money < 0 || P.debt < 0) res.negMoney++;
      if (P.debt > 10000) res.debtOver++;
      if (!P.alive) { const t = finalTitle(P); if (!t) res.noTitle++; else res.certs++; try { render(); } catch (e) { res.noTitle++; } }
    }
    headlessEvent = orig;
    res.rooms = allRoomProblems();
    // A minigame counts when it resolves: autoPlay's end callback ran and returned an outcome that settle can apply.
    const origAuto = autoPlay; let startedN = 0, resolvedN = 0;
    autoPlay = (r, bot, stats) => { const mg = !!(r.fight || r.sneak || r.safe || r.memory || r.sling); const out = origAuto(r, bot, stats); if (mg) { startedN++; if (out && typeof out.text === 'string' && out.fx !== undefined) resolvedN++; } return out; };
    for (const id of ['fightnight', 'holdup', 'breakin']) {
      let moves = 0; startedN = 0; resolvedN = 0;
      for (let i = 0; i < 60; i++) {
        DEBUG.setSeed(500 + i);
        if (!P || !P.alive || P.age > 60) { DEBUG.newLife('Mg', 'Test', 'M'); }
        DEBUG.setState({ age: 20, money: 100000, health: 100, heat: 0, str: 40, smarts: 60 });
        P.done = {}; P.big = 0; P.pending = []; P.state = 'free';
        moves += DEBUG.runYears(1, { skill: 0.5, moves: () => [id] }).moves;
      }
      res.mgFor[id] = { games: startedN, resolved: resolvedN, moves };
    }
    // Big slots: two Big moves a year for five years must all start (P.big resets each year).
    DEBUG.newLife('Big', 'Slots', 'M');
    for (let y = 0; y < 5; y++) {
      DEBUG.setState({ age: 20 + y, money: 100000, health: 100, heat: 0, str: 40, smarts: 60 });
      P.pending = []; P.state = 'free';
      const r = DEBUG.runYears(1, { moves: () => ['fightnight', 'holdup'] });
      res.big.years++; res.big.started += r.moves;
      if (!P.alive) break;
    }
    autoPlay = origAuto;
    // Save round trip: what load() returns is what was saved, field for field.
    DEBUG.newLife('Save', 'Trip', 'F'); DEBUG.runYears(25, {});
    if (P.alive) { save(); const back = load(); res.save = JSON.stringify(back) === JSON.stringify(JSON.parse(JSON.stringify(P))); } else res.save = 'dead';
    // Every challenge, moral and school story instantiates: text without "undefined" or "{", every choice applies.
    const bad = [];
    const evIds = [...CHALLENGES.map(c => c.id), ...(typeof MORALS !== 'undefined' ? MORALS.map(m => m.id) : [])];
    for (const id of evIds) {
      const e = EVENTS.find(x => x.id === id);
      if (!e) { bad.push(id + ': missing'); continue; }
      for (let n = 0; n < 3; n++) {
        DEBUG.newLife('Ev', 'Test', 'M');
        const lo = (CHALLENGES.find(c => c.id === id) || MORALS.find(m => m.id === id)).min;
        DEBUG.setState({ age: lo, money: 500 }); P.pending = [];
        try {
          const c = makeCtx(e), t = typeof e.title === 'function' ? e.title(P, c) : e.title, tx = e.text(P, c);
          if (/undefined|\{|NaN/.test(t + ' ' + tx)) bad.push(`${id}: text leaks (${(t + ' ' + tx).slice(0, 80)})`);
          e.choices.forEach((ch, i) => {
            DEBUG.setState({ money: 500, health: 30 }); P.alive = true;
            const lab = typeof ch.label === 'function' ? ch.label(P, c) : ch.label;
            if (/undefined|\{/.test(lab)) bad.push(`${id}: label leaks`);
            const r = autoPlay(ch.run(P, c) || meh('x'), {}, { minigames: 0 });
            if (r) { const o = JSON.stringify(r.fx || {}); if (/undefined|\{|NaN/.test(r.text) || /null/.test(o)) bad.push(`${id}/${i}: outcome leaks ${(r.text + o).slice(0, 80)}`); settle(r); }
          });
        } catch (err) { bad.push(`${id}: ${err.message}`); }
      }
    }
    res.events = bad;
    // School moves run for a child with a class.
    res.classOk = true; for (let k = 0; k < 20; k++) { DEBUG.newLife('Cl', 'Ass', 'M'); if (classOf().length !== 7 || !teacherOf()) res.classOk = false; }
    DEBUG.newLife('Sch', 'Ool', 'M'); DEBUG.setState({ age: 11 });
    for (const m of MOVES.filter(x => x.group === 'school')) {
      for (let n = 0; n < 8; n++) { try { P.alive = true; P.health = 30; const r = autoPlay(m.run(P, {}) || meh('x'), {}, { minigames: 0 }); if (r) { if (/undefined|\{/.test(r.text)) res.schoolMoves.push(m.id + ' leaks'); settle(r); } } catch (err) { res.schoolMoves.push(m.id + ': ' + err.message); } }
    }
    for (const age of [14, 17, 20, 30, 45, 60]) {
      DEBUG.newLife('Menu', 'Test', 'M');
      DEBUG.setState({ age, money: 2000, health: 80, heat: 10 });
      const shown = menu => MOVES.filter(m => m.menu === menu && moveShown(m));
      res.menuAt[age] = { activities: shown('activities').length, crime: shown('crime').length };
      for (const menu of ['activities', 'crime']) {
        const tabs = {};
        shown(menu).forEach(m => { const t = moveTab(m); tabs[t] = (tabs[t] || 0) + 1; });
        // the menu itself caps a page at MENU_MAX and keeps the rest behind More; only count what the page can show
        for (const t in tabs) if (Math.min(tabs[t], MENU_MAX) > 6) res.tabOver++;
      }
    }
    // Family life (04): a member of each family plays 16 years; jobs run, wage is paid, ranks are earned.
    res.fam = { lives: 0, soldier: 0, capo: 0, dropped: 0, left: 0, jobs: 0, fjobs: 0, kinds: {}, bad: [] };
    for (let k = 0; k < 40; k++) {
      DEBUG.setSeed(900 + k);
      DEBUG.newLife('Fam', 'Test' + k, k % 2 ? 'F' : 'M'); DEBUG.setState({ age: 17, health: 100, money: 1000, respect: 30, smarts: 60, str: 50 });
      joinFamily(['Moretti', 'Volkov', 'Delacroix', 'Castellano'][k % 4], 'test');
      let fj = 0;
      const seen = new Set();
      try {
        for (let y = 0; y < 16 && P.alive; y++) {
          DEBUG.runYears(1, { skill: 0.7, choose: (e, c, labels) => { if (e.id === 'fjob') { fj++; seen.add(c.kind); } return 0; }, moves: (p, avail) => avail.filter(m => /^(job:ask|sitdown)$/.test(m.id)).map(m => m.id) });
          if (P.fam && (P.fam.trust < 0 || P.fam.trust > 100 || isNaN(P.fam.trust))) res.fam.bad.push('trust ' + P.fam.trust);
        }
      } catch (err) { res.fam.bad.push(err.message); }
      res.fam.lives++; res.fam.fjobs += fj; seen.forEach(x => { res.fam.kinds[x] = (res.fam.kinds[x] || 0) + 1; });
      if (P.fam && P.fam.rank >= 1 || P.flags.promoted) res.fam.soldier++;
      if (P.fam && P.fam.rank >= 2) res.fam.capo++;
      if (P.flags.fallen) res.fam.dropped++;
      if (P.fam && P.fam.joined == null) res.fam.bad.push('famInit never ran');
      for (const b of P.log || []) for (const it of b.items || []) if (/undefined|NaN|\{who\}|\{boss\}|\[object/.test(it.text)) res.fam.bad.push('text leak: ' + it.text.slice(0, 80));
    }
    // World (10): tick cost, deed expiry, offers firing over 200 lives, a refusal bot playing on to 40 (wave 3a).
    DEBUG.newLife('World', 'Tick', 'M'); DEBUG.setState({ age: 30 });
    { const hooks = YEAR_HOOKS.worldTick || [], t0 = performance.now(); for (let i = 0; i < 100; i++) hooks.forEach(f => f()); res.tickMs = (performance.now() - t0) / 100; }
    DEBUG.newLife('Deed', 'Expiry', 'M'); DEBUG.setState({ age: 20 }); onDeed({ kind: 'robbed', size: 2 }); DEBUG.runYears(8, {});
    res.deedOld = ((P.world && P.world.deeds) || []).filter(d => P.born + P.age - d.year > 6).length;
    const fired = {}; res.offerIds = (typeof OFFERS !== 'undefined' ? OFFERS : []).map(o => o.id);
    for (let k = 0; k < 200; k++) {
      DEBUG.setSeed(3000 + k); DEBUG.newLife('Off', 'Er' + k, 'M'); DEBUG.runYears(45, { choose: (e) => { fired[e.id] = (fired[e.id] || 0) + 1; return 0; } });
    }
    res.offersMissing = res.offerIds.filter(id => !fired[id]); res.offersFired = res.offerIds.length - res.offersMissing.length;
    let to40 = 0;
    for (let k = 0; k < 60; k++) {
      DEBUG.setSeed(4000 + k); DEBUG.newLife('Ref', 'Use' + k, 'M');
      DEBUG.runYears(45, { choose: (e, c, labels) => (OFFERS.some(o => o.id === e.id) ? labels.length - 1 : 0) });
      if (P.age >= 40) to40++;
    }
    res.refuseTo40 = to40 / 60;
    // Scripted bots per direction (K-2 F1/F2): written down once. Each plays for the top; we record the best standing reached.
    const BOTS = {
      familyBot: { setup: () => { DEBUG.setState({ age: 18, health: 100, money: 3000, respect: 30, smarts: 70, str: 55 }); joinFamily(['Moretti', 'Volkov', 'Delacroix', 'Castellano'][Math.floor(Math.random() * 4)], 'bot'); },
        moves: (p, avail) => avail.map(m => m.id).filter(id => ['job:ask', 'sitdown', 'tribute', 'coup', 'gym', 'treat'].includes(id)) },
      soloBot: { setup: () => DEBUG.setState({ age: 18, health: 100, money: 2000, respect: 20, smarts: 70, str: 55 }),
        moves: (p, avail) => avail.map(m => m.id).filter(id => ['holdup', 'breakin', 'fightnight', 'gym', 'treat', 'launder'].includes(id) || (id === 'lielow' && p.heat > 35)) },
      orgBot: { setup: () => { DEBUG.setState({ age: 22, health: 100, money: 60000, respect: 40, smarts: 70, str: 55 }); classOf().slice(0, 7).forEach(x => { x.op = 45; markMet(x, 'class of ' + (P.born + 10)); }); },
        moves: (p, avail) => avail.map(m => m.id).filter(id => ['meet', 'favor', 'recruit', 'found', 'claim', 'task:muscle', 'task:collect', 'extort', 'gym', 'treat'].includes(id)) },
    };
    res.bots = {};
    for (const name in BOTS) {
      const hist = [0, 0, 0, 0, 0, 0], B = BOTS[name], deaths = [];
      for (let k = 0; k < 40; k++) {
        DEBUG.setSeed(1200 + k); DEBUG.newLife('Bot', name + k, 'M'); B.setup();
        let top = 0;
        try {
          for (let y = 0; y < 80 && P.alive; y++) {
            DEBUG.runYears(1, { skill: 0.7, choose: () => 0, moves: B.moves });
            top = Math.max(top, P.standing || 0); if (name === 'orgBot' && y % 10 === 9 && k < 4) (res.dbg = res.dbg || []).push(JSON.stringify({ k, y, age: P.age, standing: P.standing, org: !!P.org, crew: P.org ? P.org.crew.length : -1, places: P.org ? P.org.places.length : -1, friends: knownFriends().filter(w => w.op >= 25).length, money: P.money }));
            if (P.alive && P.health < 40) P.health = 100; // the bot plays for the top, not for the grave
          }
        } catch (err) { (res.fam.bad = res.fam.bad || []).push(name + ': ' + err.message); }
        hist[top]++;
      }
      res.bots[name] = hist;
    }
    DEBUG.setSeed(null);
    return res;
  });

  const lives = [];
  let stuck = 0, shot = false;
  const useDebug = REPORT && hasDebug;
  if (useDebug) {
    const r = await debugLives(LIVES);
    lives.push(...r.out); samples = r.samples; extras = await debugScenarios();
    extras.uiDeath = await uiDeath();
    console.log(`headless: ${lives.length} lives via DEBUG.runYears`);
  }
  for (let life = 1; life <= (useDebug ? 0 : LIVES); life++) {
    await page.waitForSelector('button[type=submit]', { timeout: 5000 });
    await page.click('button[type=submit]');
    let lastAge = -1, sameAge = 0, actions = 0, budget = rand(4);
    for (let step = 0; step < 100000; step++) {
      const { alive, age } = await state();
      if (!alive || age >= MAX_AGE) break;
      if (age !== lastAge) { lastAge = age; sameAge = 0; actions = 0; budget = rand(4); } else sameAge++;
      if (sameAge > (FULL ? 400 : 150)) { // stuck in a year: note it and force the menus shut
        stuck++;
        const where = await page.evaluate(() => (document.querySelector('.overlay:not([hidden])') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 160));
        notes.push(`life ${life} age ${age}: stuck, screen: ${where}`);
        if (stuck > 3) break;
        await page.evaluate(() => { try { hideModal(); closeSheet(); } catch (e) { /* ignore */ } });
        sameAge = 0; actions = 99;
      }
      if (await page.$(sel.modalOpen)) {
        if (FULL) { // real minigames: drag in the slingshot, tap buttons elsewhere
          const sling = await page.$(sel.modalOpen + ' #sling');
          if (sling) {
            const b = await sling.boundingBox();
            if (b) {
              const x = b.x + b.width / 2, y = b.y + b.height / 2;
              await page.mouse.move(x, y); await page.mouse.down();
              await page.mouse.move(x + (Math.random() - 0.5) * 80, y + 20 + Math.random() * 100, { steps: 4 });
              await page.mouse.up(); await page.waitForTimeout(700);
            }
            continue;
          }
          if (!(await clickAny(sel.modalBtn, sameAge > 60 ? preferLeave : null))) await page.waitForTimeout(100);
        } else if (!(await clickAny(sel.modalBtn, sameAge > 10 ? preferLeave : null))) {
          await page.evaluate(() => { try { hideModal(); } catch (e) { /* ignore */ } });
        }
        continue;
      }
      if (await page.$(sel.sheetOpen)) {
        if (!(await clickAny(sel.sheetItem))) await clickAny('[data-close]');
        continue;
      }
      if (actions < budget) {
        actions++;
        if (await clickAny(sel.nav)) continue;
      }
      if (!shot && SHOT && age >= 12 && life === 1) { shot = true; await page.screenshot({ path: SHOT }); }
      const btn = await page.$('[data-do=age]');
      if (btn) await click(btn);
      if (!FULL) await page.waitForTimeout(8); // the shortened 520 ms timer opens the next event
    }
    const s = await page.evaluate(snapshot);
    if (s) {
      if (s.alive) s.cause = s.age >= MAX_AGE ? `alive at ${MAX_AGE} (no old-age death yet)` : 'unfinished (stuck)';
      lives.push(s);
      console.log(`life ${life}: ${s.first} ${s.last}, age ${s.age}, ${s.cause || 'unknown'} | $${s.money} HP${s.health} str${s.str} smarts${s.smarts} resp${s.respect} heat${s.heat} soul${s.soul} | family: ${s.fam || 'none'}`);
    }
    await page.evaluate(() => { try { hideModal(); } catch (e) { /* ignore */ } DO.restart(); });
  }
  if (!FULL && !useDebug) console.log('stub calls: ' + JSON.stringify(await page.evaluate(() => __stubs)));
  await browser.close();

  if (REPORT && lives.length) {
    const q = (a, p) => { const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(p * b.length))]; };
    const dist = (name, a) => console.log(`${name.padEnd(8)} min ${Math.min(...a)}  p25 ${q(a, 0.25)}  median ${q(a, 0.5)}  p75 ${q(a, 0.75)}  max ${Math.max(...a)}  mean ${Math.round(a.reduce((x, y) => x + y, 0) / a.length)}`);
    const count = list => { const m = {}; list.forEach(x => { m[x] = (m[x] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
    console.log(`\n== Report: ${lives.length} lives ==`);
    dist('age', lives.map(l => l.age));
    dist('money', lives.map(l => l.money));
    dist('peak $', lives.map(l => l.peak || 0));
    dist('respect', lives.map(l => l.respect));
    dist('heat', lives.map(l => l.heat));
    dist('soul', lives.map(l => l.soul));
    console.log('causes of death:');
    count(lives.map(l => l.cause)).forEach(([c, n]) => console.log(`  ${String(n).padStart(3)}  ${c}`));
    console.log('families joined:');
    count(lives.map(l => (l.fam ? l.fam.replace(/ \(rank.*/, '') : 'none'))).forEach(([c, n]) => console.log(`  ${String(n).padStart(3)}  ${c}`));
    console.log('highest family rank: ' + JSON.stringify(Object.fromEntries(count(lives.filter(l => l.fam).map(l => l.fam.match(/rank (\d)/)[1])))));

    if (samples.length) { // two sample lives: the first and last years, enough to read the shape
      samples.forEach((log, i) => {
        console.log(`\n-- sample life ${i + 1} (${log.length} years) --`);
        const cut = t => (t.length > 150 ? t.slice(0, 147) + '...' : t);
        log.slice(0, 10).forEach(l => console.log(cut(l)));
        if (log.length > 18) console.log('  ...');
        log.slice(-8).forEach(l => console.log(cut(l)));
      });
    }
    console.log('\n== Assertions ==');
    const dead = lives.filter(l => !l.alive), natural = lives.filter(l => l.natural);
    expect(lives.length > 0 && dead.length === lives.length, `all lives end in death (${dead.length}/${lives.length}; alive at the cap fails deathCheck)`);
    expect(natural.every(l => l.age >= 52 && l.age <= 92), `natural deaths at age 52-92 (${natural.length} natural, ${natural.filter(l => l.age < 52 || l.age > 92).length} outside${natural.some(l => l.age < 52 || l.age > 92) ? ': ages ' + natural.filter(l => l.age < 52 || l.age > 92).map(l => l.age).join(',') : ''})`);
    const to18 = lives.filter(l => l.age >= 18).length / lives.length;
    expect(to18 >= 0.8, `at least 80% of lives reach 18 (${Math.round(to18 * 100)}%)`);
    const med = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
    const early = lives.filter(l => l.age < 45).length / lives.length, nat = lives.filter(l => l.natural), natAge = med(nat.map(l => l.age));
    expect(early <= 0.4, `at most 40% of lives end before 45 (${Math.round(early * 100)}%)`);
    expect(nat.length / lives.length >= 0.5 && natAge >= 70, `natural deaths are the majority (${nat.length}) and the median is 70+ (${natAge})`);
    expect(med(lives.map(l => l.money)) >= 1000 && med(lives.map(l => l.money)) <= 500000, `median money at death is sane (${med(lives.map(l => l.money))})`);
    expect(med(lives.map(l => l.heat)) <= 60 && lives.every(l => l.heat >= 0 && l.heat <= 100), `heat stays 0-100, median at most 60 (${med(lives.map(l => l.heat))})`);
    if (useDebug) {
      expect(extras.negMoney === 0 && extras.debtOver === 0, `scenario age 25 x ${extras.runs} bots, 40 years: money and debt never negative and debt never above $10,000 (${extras.negMoney} negative, ${extras.debtOver} over the cap)`);
      expect(extras.broke > 0, `scenario: the broke event fires in some bots (${extras.broke} times)`);
      expect(extras.noTitle === 0 && extras.certs > 0, `scenario: a certificate title renders for every death (${extras.certs} deaths, ${extras.noTitle} without a title)`);
      const badTitles = lives.filter(l => !l.alive && !/^the /.test(l.title));
      expect(badTitles.length === 0, `every one of ${lives.length} deaths has a title matching /^the / (${badTitles.length} not: ${[...new Set(badTitles.map(l => l.title))].slice(0, 3).join(' | ')})`);
      expect(extras.rooms.length === 0, `every sneak room and its mirror passes the BFS test${extras.rooms.length ? ': ' + extras.rooms.join('; ') : ''}`);
      for (const [id, v] of Object.entries(extras.mgFor)) expect(v.moves > 0 && v.games > 0 && v.resolved === v.games, `P0 move ${id}: every minigame it starts resolves to an outcome (${v.moves} runs, ${v.games} started, ${v.resolved} resolved)`);
      expect(extras.big.started === extras.big.years * 2, `Big slots: two Big moves a year for ${extras.big.years} years all start (${extras.big.started} of ${extras.big.years * 2})`);
      expect(extras.save === true, `save round trip: load() returns what save() stored (${extras.save})`);
      expect(extras.events.length === 0, `every challenge and moral story instantiates cleanly and every choice applies${extras.events.length ? ': ' + extras.events.slice(0, 4).join('; ') : ''}`);
      expect(extras.schoolMoves.length === 0, `school moves run without leaks or errors${extras.schoolMoves.length ? ': ' + extras.schoolMoves.slice(0, 3).join('; ') : ''}`);
      expect(extras.uiDeath === true, `a death through the Age +1 button shows the certificate and is saved (${extras.uiDeath})`);
      const arrested = lives.filter(l => l.arrests > 0).length;
      expect(arrested > 0, `arrests happen: ${arrested} of ${lives.length} lives have a criminal file`);
      expect(extras.classOk, 'every life is born with a class of 7 pupils and a teacher');
      expect(extras.tabOver === 0, 'no tab shows more than 6 items');
      expect(extras.menuAt[14].activities + extras.menuAt[14].crime >= 4, `at age 14 at least 4 moves are visible (${extras.menuAt[14].activities + extras.menuAt[14].crime})`);
      const empties = Object.entries(extras.menuAt).filter(([a, v]) => +a >= 14 && (v.activities === 0 || v.crime === 0)).map(([a]) => a);
      expect(empties.length === 0, `no empty menu from 14 on${empties.length ? ' (empty at ages ' + empties.join(', ') + ')' : ''}`);
      (extras.dbg || []).forEach(x => console.log('ORG', x));
      if (extras.bots) for (const n in extras.bots) { const h = extras.bots[n]; console.log(`${n}: best standing histogram (0..5) ${JSON.stringify(h)}`); }
      if (extras.tickMs != null) {
        expect(extras.tickMs < 20, `world tick under 20 ms (${extras.tickMs.toFixed(2)} ms)`);
        expect(extras.deedOld === 0, `deeds expire after 6 years (${extras.deedOld} older left)`);
        expect(extras.offersMissing.length === 0, `every offer fires in 200 lives (${extras.offersFired}/${extras.offerIds.length}${extras.offersMissing.length ? ', missing ' + extras.offersMissing.join(', ') : ''})`);
        expect(extras.refuseTo40 >= 0.8, `a bot refusing every offer plays on to 40 (${Math.round(extras.refuseTo40 * 100)}%)`);
        const pr = lives.filter(l => l.prison > 0), mp = pr.length ? pr.reduce((a, l) => a + l.prison, 0) / pr.length : 0;
        expect(mp <= 9, `mean prison years for those jailed is at most 9 (${mp.toFixed(1)}, ${pr.length} lives)`);
      }
      if (extras.bots) {
        const share = (n, from) => extras.bots[n].slice(from).reduce((a, b) => a + b, 0) / 40;
        expect(share('familyBot', 5) >= 0.3, `the family bot reaches standing 5 in 30% of lives (${Math.round(share('familyBot', 5) * 100)}%)`);
        expect(share('soloBot', 4) >= 0.3, `the solo bot reaches rung 4 in 30% of lives (${Math.round(share('soloBot', 4) * 100)}%)`);
        console.log(`INFO  own-org bot: ${Math.round(share('orgBot', 3) * 100)}% reach tier 3`);
      }
      if (extras.fam) {
        const F = extras.fam;
        console.log(`family lives: ${F.lives}, fjob events ${F.fjobs}, kinds ${JSON.stringify(F.kinds)}, Soldier+ ${F.soldier}, Capo+ ${F.capo}, dropped ${F.dropped}`);
        expect(F.bad.length === 0, `family lives run clean (${F.bad.slice(0, 3).join('; ')})`);
        expect(F.fjobs >= F.lives * 8, `members get a yearly assignment (${F.fjobs} in ${F.lives} lives)`);
        expect(Object.keys(F.kinds).length >= 4, 'all four fjob kinds appear');
        expect(F.soldier >= F.lives / 3, `a third of members reach Soldier within 16 years (${F.soldier}/${F.lives})`);
      }
      const emptyYears = lives.reduce((n, l) => n + l.empty, 0);
      expect(emptyYears === 0, `every year has an opening event or a beat (${emptyYears} empty log years over ${lives.length} lives)`);
    } else console.log('NOTE DEBUG not available: scenario assertions skipped (UI path only)');
  }
  notes.forEach(n => console.log('NOTE ' + n));
  const bad = errors.length || stuck || failures.length;
  if (failures.length) console.log(`${failures.length} assertion(s) FAILED`);
  console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : stuck ? 'stuck lives found (see NOTE)' : 'no page errors');
  process.exit(bad ? 1 : 0);
})();
