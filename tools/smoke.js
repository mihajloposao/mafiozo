// Headless smoke test and balance sampler: plays whole lives at random and fails on any page error.
//
// Usage: node tools/smoke.js [shot.png] [--lives N] [--full] [--report] [--seed N]
//   (uses the preinstalled Playwright Chromium)
//   default   fast mode: minigames (fight, sneak, safe, memory, sling) are replaced by stubs that end at once with a
//             random grade through the same end callbacks the real ones use; timers are shortened.
//   --full    real UI path: the minigames are played by tapping/dragging at random (very slow: ten minutes or more per life, unverified past age ~12).
//   --lives N lives to play (default 3; 50 with --report).
//   --report  after the lives, print a distribution summary (age at death, causes, money, respect, heat, families).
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
const LIVES = opt('lives', REPORT ? 50 : 3);
const SEED = opt('seed', null);
const SHOT = argv.find((a, i) => /\.png$/i.test(a) && argv[i - 1] !== '--lives');
const MAX_AGE = 100;

// Installed before the game scripts run.
const initScript = ({ seed, full }) => {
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

  const lives = [];
  let stuck = 0, shot = false;
  for (let life = 1; life <= LIVES; life++) {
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
  if (!FULL) console.log('stub calls: ' + JSON.stringify(await page.evaluate(() => __stubs)));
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
  }
  notes.forEach(n => console.log('NOTE ' + n));
  const bad = errors.length || stuck;
  console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : stuck ? 'stuck lives found (see NOTE)' : 'no page errors');
  process.exit(bad ? 1 : 0);
})();
