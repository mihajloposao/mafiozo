// Families: joining, fjob, trust, wage, ranks and promotions (docs/mvp/04).
// Owner: B-A. Defines data and functions only; registers into MOVES, EVENTS and YEAR_HOOKS at load.
// P.fam = { name, rank, trust, joined, cut, jobs, rankJobs, refused, paid, waited, wait, sent, lastKind, lastGame, streak }.
// joinFamily (game.js) only sets { name, rank: 0 }; famInit() fills the rest at the next hook (P.flags.offerJoin = joined by offer: trust 20).
// Needs at call time: P, FAMILIES_DATA, FOES, tierFoe, tierSneak, sneakRoom, safeJob, memoryJob, gradeOf, failed (moves.js),
// persuade, living, castCtx, diePerson, fillLeadership, computeStanding (power.js), hitCheck/onDeed (world.js, optional).

const FAM = f => FAMILIES_DATA[f] || { cut: 0.25, wageMul: 1, trustMul: 1 };
const famCut = () => (P.fam ? FAM(P.fam.name).cut - (P.fam.rank >= 3 ? 0.05 : 0) : 0);
const famTier = () => Math.min(2, P.fam ? P.fam.rank : 0);
const famBoss = () => living(x => x.fam === P.fam.name && x.role === 'don')[0];
const famGain = n => Math.max(1, Math.round(n * FAM(P.fam.name).trustMul)); // trust gains scale per family

function famInit() {
  const f = P.fam;
  if (!f || f.joined != null) return;
  Object.assign(f, { trust: P.flags.offerJoin ? 20 : 30, joined: P.age, cut: FAM(f.name).cut, jobs: 0, rankJobs: 0, refused: 0, paid: 0, waited: 0, wait: null, sent: -9, lastKind: '', lastGame: '', streak: 0 });
  delete P.flags.offerJoin;
  P.dir = 'inside'; P.standing = Math.max(P.standing || 0, f.rank + 1);
  if (typeof onDeed === 'function') onDeed({ kind: 'joined', fam: f.name, size: 1 });
}

// ---------- wage and territory income (3.2) ----------
registerHook('moneyTick', () => {
  famInit();
  const f = P.fam;
  if (!f || P.state === 'prison' || P.age <= f.joined) return;
  if (f.trust < 20) { note(`The ${clan(f.name)} skipped your envelope this year. Trust is thin.`, 'bad'); return; }
  let pay = wageFor(f.rank, f.name), land = 0;
  if (f.rank >= 2) {
    const mine = PLACES.filter(pl => { const s = cityOf(pl.id); return s && s.prot === f.name && !SEATS[pl.id]; }).sort((a, b) => (b.tier || 1) - (a.tier || 1)).slice(0, f.rank >= 3 ? 6 : 3);
    land = mine.reduce((s, pl) => s + Math.round(placePay(pl.tier || 1) / 4), 0);
  }
  pay += land;
  if (f.rank >= 3) pay = Math.round(pay * 1.5); // underboss income (3.4)
  P.money += Math.round(pay);
  note(`The ${clan(f.name)} paid you ${cash(Math.round(pay))}${land ? `, ${cash(land)} of it from your places` : ''}.`, '');
});

// ---------- trust rules, drop (3.3, 4.2) ----------
registerHook('worldTick', () => {
  const f = P.fam;
  if (!f || f.joined == null) return;
  if (P.heat >= 50 && f.trust > 0) f.trust = clamp(f.trust - 3);
  if (f.trust > 0 && f.trust <= 15 && chance(0.6)) note(`The ${clan(f.name)} have started reading you. Conversations stop when you walk in.`, 'bad');
  if (f.trust <= 0) dropFamily('Your name was struck from the list. Nobody said it to your face.');
});
function dropFamily(text) {
  const name = P.fam.name;
  P.fam = null; P.flags.dropped = true; P.dir = 'solo'; P.standing = 0;
  if (typeof computeStanding === 'function') computeStanding();
  applyFx({ respect: -5 });
  note(`${text} The ${clan(name)} are done with you.`, 'bad');
  if (typeof onDeed === 'function') onDeed({ kind: 'left', fam: name, size: 1 });
  if (typeof hitCheck === 'function' && chance(0.15)) hitCheck(name, 'drop');
}

// ---------- the yearly assignment (3.1) ----------
const FJ_BASE = { game: 1200, people: 600, errand: 300, story: 0 };
const FJ_TRUST = { game: 8, people: 4, errand: 2, story: 3 };
const GAMES_OF = { Volkov: ['fight', 'fight', 'sneak'], Moretti: ['sneak', 'sneak', 'safe'], Delacroix: ['safe', 'safe', 'memory'], Castellano: ['memory', 'memory', 'fight'] };
const GAME_TEXT = {
  fight: [
    { brief: 'A bar owner in Saltmarsh stopped paying. A man named {who} has been telling people the family is soft. Fix that.', foe: 'the loud one', win: 'The word on {who} is now very different.' },
    { brief: 'A card game ended with a debt and an insult. {who} refuses both. A lesson is wanted, not a funeral.', foe: 'the debtor', win: '{who} paid, apologised and bled a little on the carpet.' },
    { brief: 'A dock crew will not load the family\'s crates. {who} leads them. Persuade them with your hands.', foe: 'the dock boss', win: 'The crates were loaded before sundown.' },
  ],
  sneak: [
    { brief: 'A back office where someone keeps a second set of books. Get in, copy the pages and leave no trace.', room: 'safehouse', win: 'The pages were in the boss\'s drawer before breakfast.' },
    { brief: 'A rival\'s storeroom. The family wants to know what sits in it, nothing more.', room: 'container_yard', win: 'You counted the crates and left the lock exactly as sulky as you found it.' },
    { brief: 'A club\'s back office, a night shift and an envelope that belongs to the family.', room: 'club_back', win: 'The envelope came home with you.' },
  ],
  safe: [
    { brief: 'A lawyer\'s cabinet holds something the family would like to read first.', id: 'lawyer-files', win: 'The file was thinner than expected and twice as useful.' },
    { brief: 'A pawnbroker keeps what is not his in a lockbox. It is the family\'s.', id: 'pawn-lockbox', win: 'The lockbox opened and the family got its property back.' },
    { brief: 'A bank manager owes more than his salary can cover. His box can.', id: 'pawn-lockbox', win: 'The box held the manager\'s future and now it is yours to hold.' },
  ],
  memory: [
    { brief: 'A tavern owner swears the book was lost. Go through the place and find every tab that was.', theme: 'ledger', win: 'Every tab was back in the book by closing time.' },
    { brief: 'Collection night for a corner of the Strip. A dozen small debts, one tired hand.', theme: 'ledger', win: 'The night was long and the book was balanced.' },
    { brief: 'A card room claims to have been robbed. The tally will tell.', theme: 'cards', win: 'The tally told the truth and everybody went home quiet.' },
  ],
};
const PEOPLE_JOBS = [
  { brief: '{who}, a baker\'s son, owes money and has stopped answering the door. The family wants him to start.', talk: 'Talk to {who}', lean: 'Lean on {who}', win: '{who} came with the money and a pale face.', soft: '{who} paid in installments and thanked you twice.' },
  { brief: 'The family\'s witness, {who}, saw a thing last month. A reminder is needed that seeing is not telling.', talk: 'Explain the situation to {who}', lean: 'Make it a threat', win: '{who} now remembers nothing at all.', soft: '{who} went to the coast for a long visit.' },
  { brief: 'The boss\'s niece needs to reach the airport by midnight, unseen by her father. {who} is the only driver she trusts.', talk: 'Ask {who} to help quietly', lean: 'Order {who} to do it', win: 'The plane left at eleven and nobody ever asked.', soft: 'The car ran late and nobody said a word.' },
  { brief: '{who} wants to be a made man and has told half the street. The family wants {who} to stop saying so.', talk: 'Have a friendly word', lean: 'Break the news hard', win: '{who} went quiet and stayed that way.', soft: '{who} took it badly but took it.' },
];
const ERRANDS = [
  { brief: 'Take this envelope to the Strip. Do not open it.', peek: 'a short list of names, one of them yours' },
  { brief: 'Pick up a parcel from the harbour office and keep it dry.', peek: 'nothing you wanted to know' },
  { brief: 'Deliver a message to a man in Crown Hill. Say it exactly as given.', peek: 'a message that was not meant for you' },
  { brief: 'Count a cash drop at the Gilded Ace and carry the total back in your head.', peek: 'a figure three zeros too high' },
];
const STORIES = [
  { id: 'wedding', brief: 'The {boss} family\'s capo is marrying off a daughter. You are put on the door. A man you do not know is on the guest list twice.', a: 'Let him in and say nothing', b: 'Stop him and ask', ra: 'He drank quietly and left, and nothing happened. Nothing is a good result.', rb: 'He was a cousin from out of town. The capo laughed at the story for a week.' },
  { id: 'funeral', brief: 'A soldier is buried today and the family needs someone to stand at the back and watch who comes.', a: 'Watch the police', b: 'Watch the mourners', ra: 'Two plainclothes men, one bad hat. The family thanked you for the hat.', rb: 'One mourner cried a little too loudly. You told the capo. The capo said nothing, then something.' },
  { id: 'birthday', brief: 'It is the boss\'s birthday and nobody knows what to give an old man who owns everything.', a: 'Give a bottle of the good stuff', b: 'Give your time and a story', ra: 'The bottle went into the cabinet and the nod was real.', rb: 'The old man talked for an hour about his first year. You listened. He remembered.' },
];

const famJobOf = () => {
  const f = P.fam, order = ['game', 'people', 'errand', 'story'], w = [35, 25, 25, 15];
  let kind;
  for (let i = 0; i < 20; i++) { let x = rnd(1, 100), k = 0; while (k < 3 && x > w[k]) { x -= w[k]; k++; } kind = order[k]; if (kind !== f.lastKind) break; }
  if (kind === 'game' && P.big >= tuned('bigSlots', 2)) kind = 'errand';
  let game = null;
  if (kind === 'game') {
    const list = GAMES_OF[f.name] || ['fight'];
    game = pick(list);
    if (f.lastGame === game && f.streak >= 2) game = pick(['fight', 'sneak', 'safe', 'memory'].filter(g => g !== game));
  }
  return { kind, game };
};
const memberCtx = () => {
  const m = living(x => x.fam === P.fam.name && x.role !== 'don' && x.role !== 'underboss')[0] || null;
  return m ? castCtx(m) : { first: pick(FIRST_M), last: pick(LAST), full: '', pid: null };
};
const famFill = (s, c) => s.replace(/\{who\}/g, c.first).replace(/\{boss\}/g, c.boss || P.fam.name);
function queueFjob() {
  const f = P.fam;
  if (!f || f.joined == null || P.age <= f.joined || f.trust < 10 || P.state === 'prison') return false;
  if (P.pending.some(x => x.id === 'fjob' || x.id === 'promote')) return false;
  const e = EVENTS.find(x => x.id === 'fjob'), j = famJobOf(), who = memberCtx(), boss = famBoss();
  const c = makeCtx(e, { ...who, fam: f.name, kind: j.kind, game: j.game, tier: famTier(), boss: boss ? boss.last : f.name,
    v: j.kind === 'game' ? rnd(0, GAME_TEXT[j.game].length - 1) : j.kind === 'people' ? rnd(0, PEOPLE_JOBS.length - 1) : j.kind === 'errand' ? rnd(0, ERRANDS.length - 1) : rnd(0, STORIES.length - 1) });
  f.streak = j.kind === 'game' && f.lastGame === j.game ? f.streak + 1 : j.kind === 'game' ? 1 : f.streak;
  f.lastKind = j.kind; if (j.game) f.lastGame = j.game;
  P.pending.push({ id: 'fjob', c });
  return true;
}
const jobPay = (kind, bonus = 1) => Math.round(FJ_BASE[kind] * (P.fam.rank + 1) * FAM(P.fam.name).wageMul * rnd(90, 110) / 100 * bonus);
// A success pays and raises trust; a failure costs trust and may bring the law.
function jobWin(kind, text, { grade = 'ok', fx = {}, deed = null } = {}) {
  const f = P.fam; f.jobs++; f.rankJobs++; f.refused = 0;
  const trust = famGain(FJ_TRUST[kind] + (grade === 'great' ? 3 : 0)), pay = FJ_BASE[kind] ? jobPay(kind, grade === 'great' ? 1.25 : 1) : 0;
  const respect = kind === 'game' ? rnd(2, 5) : kind === 'story' ? 1 : 0;
  return ok(text, { money: pay, respect, ...fx }, null, { trust, ...(deed ? { deed } : {}) });
}
function jobLose(kind, text, { heat = 6, cause = null } = {}) {
  const r = kind === 'game' && typeof failed === 'function' ? failed('Family job', text, { heat, weight: 1, fx: { respect: -2 }, cause }) : bad(text, { respect: -1 }, cause);
  r.ex = { ...(r.ex || {}), trust: -5 };
  return r;
}

function playGame(c) {
  const f = P.fam, t = GAME_TEXT[c.game][c.v], tier = c.tier, who = c.first;
  const done = (grade, how) => (grade === 'bad' ? jobLose('game', how, { heat: 8, cause: null }) : jobWin('game', famFill(t.win, c), { grade, deed: { kind: grade === 'great' ? 'bigscore' : 'helped', fam: f.name, size: grade === 'great' ? 2 : 1 } }));
  if (P.big < tuned('bigSlots', 2)) P.big++;
  if (c.game === 'fight') return brawl(tierFoe({ ...FOES.thug }, tier), t.foe, st => done(gradeOf('fight', 'win', st), ''), () => jobLose('game', `${who} won and the family heard about it.`, { heat: 8, cause: `Beaten to death on a ${clan(f.name)} job` }), () => jobLose('game', 'You left before it finished. The family does not like loose ends.', { heat: 4 }));
  if (c.game === 'sneak') return { sneak: tierSneak({ room: sneakRoom(t.room), entry: 'front', label: 'Family job', end: how => (how === 'quit' ? meh('You backed off. The boss will hear.', {}, null, { trust: -3 }) : done(gradeOf('sneak', how), how === 'fled' ? 'You got out, empty-handed.' : 'They had you before you were done.')) }, tier) };
  if (c.game === 'safe') return { safe: safeJob(t.id, tier, (how, tries) => done(gradeOf('safe', how, tries), 'The safe stayed shut and the family stayed waiting.')) };
  return { memory: memoryJob(t.theme, tier, (how, taken) => done(gradeOf('memory', how, { goal: MEMORY_THEMES[t.theme].goal, taken }), 'The night ran out before the book did.'), { place: 'Family job' }) };
}
function playPeople(c, hard) {
  const t = PEOPLE_JOBS[c.v], kind = hard ? 'threaten' : 'favor';
  const r = c.pid ? persuade(c.pid, kind) : { ok: chance(clamp(P.smarts / 100 + 0.2, 0.2, 0.85)), grade: 'ok' };
  if (hard) { applyFx({ soul: -3 }); if (c.pid) shift(c.pid, -10); }
  if (r.ok) return jobWin('people', famFill(hard ? t.win : t.soft, c), { fx: hard ? { respect: 2, soul: -3 } : {} });
  return jobLose('people', `${c.first} was not moved. The family will hear that.`, { heat: 0 });
}
function playErrand(c, peek) {
  const t = ERRANDS[c.v];
  if (!peek) return check(P.smarts, 20) ? jobWin('errand', 'Delivered, dry and on time. Nobody said thank you, which is the compliment.') : jobLose('errand', 'The envelope arrived late and a little crumpled.');
  const caught = chance(0.4);
  const r = jobWin('errand', `You looked inside: ${t.peek}. ${caught ? 'The seal told the story anyway.' : 'The seal held. Barely.'}`, { fx: { smarts: 1 } });
  if (caught) r.ex.trust = -6;
  return r;
}
function playStory(c, b) {
  const t = STORIES[c.v];
  return jobWin('story', famFill(b ? t.rb : t.ra, c), { fx: { respect: 1 } });
}

EVENTS.push({ id: 'fjob', scene: true, kicker: 'Family business',
  title: (p, c) => `Work for the ${clan(c.fam)}`,
  when: p => !!p.fam,
  text: (p, c) => famFill(c.kind === 'game' ? GAME_TEXT[c.game][c.v].brief : c.kind === 'people' ? PEOPLE_JOBS[c.v].brief : c.kind === 'errand' ? ERRANDS[c.v].brief : STORIES[c.v].brief, c),
  hint: (p, c) => (c.kind === 'game' ? 'This one is a real job.' : ''),
  choices: [
    { label: (p, c) => (c.kind === 'people' ? famFill(PEOPLE_JOBS[c.v].talk, c) : c.kind === 'story' ? STORIES[c.v].a : c.kind === 'errand' ? 'Deliver it, sealed' : 'Do it'),
      run: (p, c) => (c.kind === 'game' ? playGame(c) : c.kind === 'people' ? playPeople(c, false) : c.kind === 'errand' ? playErrand(c, false) : playStory(c, false)) },
    { label: (p, c) => (c.kind === 'people' ? famFill(PEOPLE_JOBS[c.v].lean, c) : c.kind === 'story' ? STORIES[c.v].b : c.kind === 'errand' ? 'Take a look inside' : 'Send someone else'),
      run: (p, c) => {
        if (c.kind === 'people') return playPeople(c, true);
        if (c.kind === 'story') return playStory(c, true);
        if (c.kind === 'errand') return playErrand(c, true);
        const f = p.fam;
        if (f.rank < 1 || p.age - f.sent < 2) return meh('Nobody under you to send. Yet.', {}, null, { trust: -2 });
        f.sent = p.age; f.refused = 0;
        return meh('A soldier took the job and did it. No bonus, no trouble. The boss noticed who delegates.', {}, null, { trust: 1 });
      } },
    { label: 'Refuse', run: (p, c) => {
      const f = p.fam; f.refused++;
      if (f.refused >= 2) { if (f.rank === 0) { f.trust = 0; return bad('Twice you said no. The family does not ask a third time.', { respect: -3 }); } return bad('Twice in a row. The boss stopped asking why and started wondering who.', { respect: -2 }, null, { trust: -15 }); }
      return meh('The boss shrugged. It was not a shrug.', {}, null, { trust: -8 });
    } },
  ] });
registerHook('openYear', () => { famInit(); if (!P.fam) return; if (!queuePromotion()) queueFjob(); });

// ---------- ranks and promotions (3.4) ----------
const PROMO = [null, { jobs: 2, trust: 45, respect: 20, age: 18 }, { jobs: 6, trust: 65, respect: 40, age: 21 }, { jobs: 6, trust: 80, respect: 60, age: 28 }];
function promoReady(to) {
  const f = P.fam, r = PROMO[to];
  if (!r || f.rank !== to - 1 || f.rankJobs < r.jobs || f.trust < r.trust || P.respect < r.respect || P.age < r.age) return false;
  if (f.name === 'Delacroix' && to <= 2 && P.smarts < (to === 1 ? 50 : 65)) return false;
  if (f.name === 'Moretti' && to === 2 && P.age < 30) return false;
  if (f.name === 'Castellano' && f.paid < 3000 * to) return false;
  return true;
}
// Capo and Underboss seats are few (08): free when a holder is gone, or the family makes one after the wait (at most 6 years).
function seatFree(to) {
  const f = P.fam;
  if (to === 1) return true;
  const role = to === 2 ? 'capo' : 'underboss', held = living(x => x.fam === f.name && x.role === role);
  if (held.length < (to === 2 ? 2 : 1)) return true;
  if (f.wait == null) f.wait = rnd(0, 6);
  if (f.waited >= f.wait) { const weak = held.sort((a, b) => a.pow - b.pow)[0]; if (weak) diePerson(weak, 'natural'); return true; }
  f.waited++;
  if (chance(0.6)) note('The old man is not dying fast enough.', 'beat');
  return false;
}
function queuePromotion() {
  const f = P.fam, to = f.rank + 1;
  if (to > 3 || P.state === 'prison' || !promoReady(to) || !seatFree(to)) return false;
  f.waited = 0; f.wait = null;
  const e = EVENTS.find(x => x.id === 'promote');
  P.pending.push({ id: 'promote', c: makeCtx(e, { fam: f.name, to, boss: (famBoss() || {}).last || f.name }) });
  return true;
}
function promoteNow(text, fx = {}, trust = 8) {
  const f = P.fam, name = f.name;
  f.rank++; f.rankJobs = 0; f.jobs++; f.waited = 0; f.wait = null;
  if (typeof computeStanding === 'function') computeStanding();
  return ok(`${text} You are now a ${FAM_RANKS[f.rank]} of the ${clan(name)}.`, { respect: 4, ...fx }, null, { trust, deed: { kind: 'promoted', fam: name, size: f.rank } });
}
const proveFail = (text, cause) => bad(text, { respect: -2 }, cause, { trust: -5 });
const PROMO_TEXT = [
  null,
  { title: 'Made', text: (p, c) => `${c.boss} sits across from you at the back table. "Three years of good work. One more thing and you are a soldier. Somebody owes. You know how it goes."` },
  { title: 'A Round of the District', text: (p, c) => `A capo's chair is open. ${c.boss} slides a list across the table. "Collect where nobody wants to. And decide whose name you put forward after you."` },
  { title: 'The Sit-Down', text: (p, c) => `The old men are in the room. ${c.boss} has a rival's name on one side and a family secret on the other. "Pick which one lives in this room."` },
];
EVENTS.push({ id: 'promote', scene: true, kicker: 'A seat at the table', when: p => !!p.fam, title: (p, c) => PROMO_TEXT[c.to].title, text: (p, c) => PROMO_TEXT[c.to].text(p, c),
  choices: [
    { label: (p, c) => (c.to === 1 ? (c.fam === 'Volkov' ? 'Fight the champion' : 'Do the dark job') : c.to === 2 ? 'Collect in person' : 'Give up the rival'),
      run: (p, c) => {
        const name = c.fam;
        if (c.to === 1) return brawl(tierFoe({ ...FOES.thug }, c.fam === 'Volkov' ? 2 : 1), c.fam === 'Volkov' ? 'the champion' : 'the debtor', () => promoteNow('He went down. The family watched you stand.', { soul: c.fam === 'Volkov' ? 0 : -8 }, 10), () => proveFail('You lost. The family will remember that you tried.', `Killed in the ${clan(name)} initiation`), () => proveFail('You walked away. Not tonight, then.'));
        if (c.to === 2) return { sneak: tierSneak({ room: sneakRoom('club_back'), entry: 'front', label: 'The district round', end: how => (how === 'win' || how === 'loud' ? promoteNow('Every envelope came back. A rival owner watched you walk out and decided against his friends.', {}, 10) : how === 'quit' ? proveFail('You backed out of the room.') : proveFail('The round went wrong at the third door.')) }, 2) };
        applyFx({ soul: -10 }); return promoteNow('A name was said aloud in a room where names are never said. The room agreed, quickly.', { soul: 0 }, 12);
      } },
    { label: (p, c) => (c.to === 1 ? (c.fam === 'Volkov' ? 'Back out for now' : 'Prove it another way') : c.to === 2 ? 'Send word and let them pay' : 'Keep the family secret'),
      run: (p, c) => {
        if (c.to === 1 && c.fam === 'Volkov') return meh('Not tonight. The champion will be there next year.', {}, null, { trust: -2 });
        if (c.to === 1) return c.fam === 'Delacroix' ? { safe: safeJob('lawyer-files', 1, (how, tries) => (gradeOf('safe', how, tries) === 'bad' ? proveFail('The cabinet stayed shut.') : promoteNow('The file did what a gun would have, quietly.', {}, 8))) }
          : { sneak: tierSneak({ room: sneakRoom('safehouse'), entry: 'front', label: 'The proving job', end: how => (how === 'win' || how === 'loud' ? promoteNow('You did it the hard way and the family liked the way you did it.', {}, 8) : proveFail('It went wrong and the family noticed.')) }, 1) };
        if (c.to === 2) return persuade('threaten', c.pid || null).ok ? promoteNow('A phone call and a pause. The envelopes arrived by courier.', { soul: -3 }, 8) : proveFail('The call did not land and they know where you live.');
        return promoteNow('You kept it. The old men looked at you as if you had put something heavy down gently.', { soul: 5 }, 12);
      } },
  ] });

// ---------- moves for members (4.1) ----------
const FORG = { menu: 'crime', group: 'org', tab: 'org', slot: 'small', count: 1, ages: [16, 99], price: {} };
const memberReq = p => !!p.fam && p.fam.joined != null;
MOVES.push(
  { ...FORG, id: 'job:ask', label: 'Ask for more work', desc: 'An empty year is a bad year for a member.', slot: 'big', req: memberReq,
    run: p => { const f = p.fam; f.jobs++; f.rankJobs++; return ok('A small job, a smaller envelope, and the boss remembered you asked.', { money: Math.round(rnd(200, 500) * (f.rank + 1) * FAM(f.name).wageMul), respect: 1 }, null, { trust: famGain(2) }); } },
  { ...FORG, id: 'sitdown', label: 'Ask the boss for counsel', desc: 'Sit across from the old man and listen.', req: memberReq, note: 'Trust +1',
    run: p => {
      const r = rnd(1, 2), f = p.fam;
      if (r === 1) { const pl = learnRumourPlace('shop', 'betting', 'jeweler', 'bank'); return meh(`The old man talks about ${pl ? pl.name : 'a place in town'}: who guards it, when the door is soft.`, {}, null, { trust: 1 }); }
      return meh('The boss made a phone call. A cop on the Southside will look the other way for a while.', { heat: -5 }, null, { trust: 1 });
    } },
  { ...FORG, id: 'tribute', label: 'Pay tribute', desc: 'A gift to the boss, in an envelope.', req: p => memberReq(p) && p.money >= 2000 * (p.fam.rank + 1),
    get price() { return { money: P.fam ? 2000 * (P.fam.rank + 1) : 2000 }; }, note: 'Trust +3',
    run: p => { const f = p.fam; f.paid += 2000 * (f.rank + 1); return meh('The envelope went one way and the favour went the other. Worth it.', {}, null, { trust: f.name === 'Castellano' ? 6 : 3 }); } },
  { ...FORG, id: 'leave', label: 'Walk away from the family', desc: 'Trust 60 and below Capo, and the exit fee.', req: p => memberReq(p) && p.fam.trust >= 60 && p.fam.rank <= 1,
    get price() { return { money: P.fam ? 10000 * (P.fam.rank + 1) : 10000 }; }, note: 'The family remembers.',
    run: p => {
      const name = p.fam.name; living(x => x.fam === name && x.met).forEach(x => shift(x, -10));
      p.fam = null; p.dir = 'solo'; p.standing = 0; p.flags.left = true;
      if (typeof computeStanding === 'function') computeStanding();
      return meh(`You paid, shook hands and walked out. The ${clan(name)} did not follow. They never forget a face, though.`, { respect: -3 }, null, { deed: { kind: 'left', fam: name, size: 1 } });
    } },
);
