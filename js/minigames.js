// Minigame data and helpers (docs/mvp/12): tier tables, FOES additions, rooms, safe jobs, memory themes, mirrorRoom, gradeOf, BFS test.
// Owner: B-A. Defines data and functions only. The five minigames themselves stay in game.js untouched.
// Everything here is additive: jobs carry job.tier (0-2) and job.id; the engine may ignore what it does not know yet.

// ---------- fight: more foes (12 section 3). Same shape as the existing FOES (hp/pow/spd/mix). ----------
Object.assign(FOES, {
  cop: { hp: 70, pow: 16, spd: 1.0, mix: { punch: 2, block: 2, grapple: 1 } },
  inmate: { hp: 65, pow: 15, spd: 1.1, mix: { punch: 2, block: 1, grapple: 2 } },
  bouncer: { hp: 80, pow: 17, spd: 1.0, mix: { punch: 1, block: 2, grapple: 2 } },
  nightfighter1: { hp: 60, pow: 14, spd: 1.0, mix: { punch: 2, block: 1, grapple: 1 } },
  nightfighter2: { hp: 85, pow: 18, spd: 1.2, mix: { punch: 2, block: 1, grapple: 1 } },
  nightfighter3: { hp: 110, pow: 22, spd: 1.4, mix: { punch: 2, block: 1, grapple: 1 } },
  defaulter: { hp: 55, pow: 13, spd: 0.9, mix: { punch: 1, block: 2, grapple: 1 } },
  hitman: { hp: 75, pow: 19, spd: 1.3, mix: { punch: 2, block: 1, grapple: 2 } },
});
const NIGHT_FIGHTER_NAMES = ['a dock hand with a grudge', 'a retired middleweight', 'the Saltmarsh Butcher', 'a nervous accountant who is not nervous', 'Big Teodor', 'a sailor on shore leave'];
const NIGHT_FIGHTER_NAMES_HI = ['Black Anton', 'the Hammer of Old Quay', 'a champion nobody has beaten since spring'];

// ---------- tiers (12 section 2) ----------
const TIERS = [0, 1, 2];
const tierFoe = (foe, tier) => {
  if (!tier || !foe.hp) return foe;
  const f = tier === 1 ? { hp: 1.25, pow: 1.1, spd: 1.1 } : { hp: 1.5, pow: 1.2, spd: 1.2 };
  return { ...foe, hp: Math.round(foe.hp * f.hp), pow: Math.round(foe.pow * f.pow), spd: +(foe.spd * f.spd).toFixed(2), tier };
};
function tierSafe(job, tier) {
  if (!tier) return { ...job, tier };
  const d = tier === 1 ? 1 : 2;
  return { ...job, digits: job.digits + d, time: Math.max(8, job.time - 2 * d), tries: tier === 2 ? 2 : undefined, tier };
}
const tierMemory = (job, tier) => (tier ? { ...job, time: Math.max(8, (job.time || 15) - (tier === 1 ? 3 : 5)), junk: tier === 1 ? 3 : 4, tier } : { ...job, tier });
const tierSling = (job, tier) => ({ ...job, tier, targetScale: [1, 0.85, 0.7][tier || 0] });
const FREE_TILE = (map, x, y) => map[y] && map[y][x] === '.';
function tierSneak(job, tier) { // returns a copy: extra guards on free floor tiles, tighter shifts
  if (!tier) return { ...job, tier };
  const room = { ...job.room, map: [...job.room.map], guards: job.room.guards.map(g => ({ ...g })) };
  const free = [];
  room.map.forEach((row, y) => { if (y > 1 && y < room.map.length - 3) [...row].forEach((t, x) => { if (t === '.') free.push([x, y]); }); });
  const place = () => free.splice(Math.floor(Math.random() * free.length), 1)[0];
  const add = (g) => { const at = place(); if (at) room.guards.push({ ...g, x: at[0], y: at[1] }); };
  const another = () => { const at = place(); return at ? [at[0], at[1]] : null; };
  const patrol = (g, n) => { const pts = []; for (let i = 0; i < n; i++) { const a = another(); if (a) pts.push(a); } if (pts.length < 2) return null; return { ...g, x: pts[0][0], y: pts[0][1], points: pts }; };
  if (tier === 1) { const c = patrol({ type: 'cop', face: 'left' }, 3); if (c) room.guards.push(c); }
  if (tier === 2) { add({ type: 'cam', turns: ['down', 'down-left', 'down', 'down-right'] }); add({ type: 'dog', zone: [0, 2, 6, room.map.length - 3] }); }
  if (room.shiftMoves) room.shiftMoves = Math.max(20, room.shiftMoves - 10);
  return { ...job, room, tier, entry: tier === 2 && job.entry === 'mask' ? 'front' : job.entry };
}

// Result -> grade for stories (12 section 1): 'great' | 'ok' | 'bad' (| 'flee' for a fight).
function gradeOf(game, result, extra) {
  switch (game) {
    case 'fight': return result === 'win' ? ((extra && extra.taken < extra.youMax / 3) ? 'great' : 'ok') : result === 'flee' ? 'flee' : 'bad';
    case 'sneak': return result === 'win' ? 'great' : result === 'loud' ? 'ok' : 'bad';
    case 'safe': return result === 'open' ? (extra === 3 ? 'great' : 'ok') : 'bad'; // tries 3 left = clean (as built: tries === 3)
    case 'memory': { const goal = extra && extra.goal, taken = extra && extra.taken != null ? extra.taken : extra; return result === 'all' ? 'great' : goal && taken >= 0.6 * goal ? 'ok' : 'bad'; }
    case 'sling': return result;
    case 'run': return result === 'first' ? 'great' : result === 'close' ? 'ok' : 'bad';
    default: return 'bad';
  }
}

// ---------- sneak rooms (12 section 4.2): 7 wide, doors S (front) and R (back), every room has a bonus ----------
const MORETTI_ROOMS = (typeof MORETTI_JOBS !== 'undefined' ? MORETTI_JOBS : []).reduce((o, j, i) => { o['moretti_' + i] = j.room; return o; }, {});
const SNEAK_ROOMS = {
  ...MORETTI_ROOMS,
  sneak_test: typeof SNEAK_TEST !== 'undefined' ? SNEAK_TEST : undefined,
  kid_yard: { target: '⚽', bonus: { icon: '🍐', text: 'You pocketed a pear from the old man\'s tree.', fx: {} }, shiftOff: 0, shiftMoves: 40,
    map: ['###R###', '*.B....', '.B...B.', '...B...', '.B...$.', '...B...', '.......', '###S###'],
    guards: [{ type: 'cop', icon: '👴', x: 6, y: 3, face: 'left', points: [[6, 3], [0, 3]] }, { type: 'dog', x: 4, y: 2, zone: [3, 1, 6, 3] }] },
  kid_shop: { target: '🍬', bonus: { icon: '🖊️', text: 'You swiped a pen too. It does not even write.', fx: {} }, shiftOff: 0, shiftMoves: 40,
    map: ['###R###', '.B...B*', '.....B.', '.B.B...', '...B.B.', '.B....$', '.B.....', '###S###'],
    guards: [{ type: 'cop', icon: '🧓', x: 0, y: 2, face: 'right', points: [[0, 2], [4, 2], [4, 4]] }, { type: 'cam', x: 0, y: 1, turns: ['down-right', 'right', 'right', 'down-right'] }] },
  school_roof: { target: '🚪', bonus: { icon: '🧃', text: 'You found a forgotten juice box.', fx: {} }, shiftOff: 0, shiftMoves: 40,
    map: ['###R###', '..B.B*.', '.B.....', '...B.B.', '.B...B.', '...B...', '.B...$.', '.......', '###S###'],
    guards: [{ type: 'cop', icon: '🧑‍🔧', x: 0, y: 3, face: 'right', points: [[0, 3], [6, 3]] }] },
  club_back: { target: '🎤', bonus: { icon: '💵', text: 'You lifted a tip jar: $200.', fx: { money: 200 } }, shiftOff: 1, shiftMoves: 40,
    map: ['###R###', '*.B...B', '.B...B.', '...B...', 'B.....B', '.B.B.B.', '...B..$', '.B...B.', '.......', '###S###'],
    guards: [{ type: 'cop', icon: '🕴️', x: 6, y: 3, face: 'left', points: [[6, 3], [1, 3]] }, { type: 'cop', icon: '🕴️', x: 0, y: 5, face: 'right', points: [[0, 5], [6, 5]] },
      { type: 'cam', x: 6, y: 2, turns: ['down-left', 'down', 'down', 'down-left'] }] },
  container_yard: { target: '📦', bonus: { icon: '💵', text: 'You pried open a crate of cash: $800.', fx: { money: 800 } }, shiftOff: 1, shiftMoves: 40,
    map: ['###R###', '.B...B*', '.B.B...', '...B.B.', 'B.....B', '.B.B.B.', '...B...', '.B...B$', '.B.B...', '.B...B.', '###S###'],
    guards: [{ type: 'cop', x: 6, y: 3, face: 'left', points: [[6, 3], [0, 3]] }, { type: 'cop', x: 0, y: 6, face: 'right', points: [[0, 6], [6, 6]] }, { type: 'dog', x: 4, y: 8, zone: [4, 7, 6, 9] }] },
  shop_quiet: { target: '💰', bonus: { icon: '🧾', text: 'You grabbed a stack of receipts. Useless, but heavy.', fx: {} }, shiftOff: 0, shiftMoves: 40,
    map: ['###R###', '.B..B..', '...B...', '.B...B.', '...B...', '*B...B$', '.......', '###S###'],
    guards: [{ type: 'cop', x: 6, y: 3, face: 'left', points: [[6, 3], [0, 3], [0, 6]] }, { type: 'cam', x: 0, y: 1, turns: ['down', 'down', 'down-right', 'down-right'] }] },
  vault_corridor: { target: '🔐', bonus: { icon: '🖊️', text: 'You took the manager\'s gold pen. Small, but gold.', fx: {} }, shiftOff: 0, shiftMoves: 40,
    map: ['###R###', '*.B....', '.B...B.', '...B...', '.B...B.', '...B...', 'B.....B', '.B.B.B.', '...B...', '.B...B$', '.......', '###S###'],
    guards: [{ type: 'cam', x: 0, y: 2, turns: ['right', 'down-right', 'down', 'down-right'] }, { type: 'cam', x: 6, y: 4, turns: ['left', 'down-left', 'down', 'down-left'] },
      { type: 'cop', x: 5, y: 6, face: 'left', points: [[5, 6], [1, 6]] }, { type: 'cop', x: 2, y: 8, face: 'right', points: [[2, 8], [6, 8]] }] },
  safehouse: { target: '🕵️', bonus: { icon: '🔫', text: 'You took a gun from a drawer. It is not loaded. Good.', fx: {} }, shiftOff: 2, shiftMoves: 40,
    map: ['###R###', '.B..B*.', '.B.B...', '...B.B.', 'B.....B', '.B.B.B.', '...B...', '.B...B.', '.B....$', '###S###'],
    guards: [{ type: 'cop', icon: '💂', x: 6, y: 2, face: 'left', points: [[6, 2], [4, 2], [6, 1]] }, { type: 'cop', icon: '💂', x: 0, y: 3, face: 'right', points: [[0, 3], [2, 3], [2, 5]] },
      { type: 'cop', icon: '💂', x: 6, y: 6, face: 'left', points: [[6, 6], [4, 6], [4, 8]] }] },
};
Object.keys(SNEAK_ROOMS).forEach(k => SNEAK_ROOMS[k] || delete SNEAK_ROOMS[k]);
const P0_ROOMS = ['kid_yard', 'kid_shop', 'school_roof', 'club_back', 'container_yard', 'shop_quiet', 'vault_corridor', 'safehouse'];
// Which room a place type uses for a quiet job (02 holdup/breakin).
const ROOM_FOR_TYPE = { shop: 'shop_quiet', betting: 'shop_quiet', nightclub: 'club_back', hotel: 'club_back', dock: 'container_yard', bank: 'vault_corridor', office: 'safehouse', warehouse: 'container_yard' };

const SWAP_H = { left: 'right', right: 'left', 'up-left': 'up-right', 'up-right': 'up-left', 'down-left': 'down-right', 'down-right': 'down-left' };
const swapH = d => SWAP_H[d] || d;
// Flip a room horizontally; the original is not touched. Doors and target keep their mirrored columns.
function mirrorRoom(room) {
  const W = room.map[0].length - 1;
  const g2 = g => {
    const o = { ...g, x: W - g.x };
    if (g.face) o.face = swapH(g.face);
    if (g.points) o.points = g.points.map(([x, y]) => [W - x, y]);
    if (g.turns) o.turns = g.turns.map(swapH);
    if (g.zone) o.zone = [W - g.zone[2], g.zone[1], W - g.zone[0], g.zone[3]];
    return o;
  };
  return { ...room, map: room.map.map(r => [...r].reverse().join('')), guards: room.guards.map(g2) };
}
const sneakRoom = (id, mirror = true) => { const r = SNEAK_ROOMS[id]; return r && mirror && Math.random() < 0.5 ? mirrorRoom(r) : r; };

// BFS test (12 section 4.1): from each door the target and the bonus are reachable over non-wall, non-blocker tiles,
// and every guard stands on a floor tile and patrols between floor tiles. Returns a list of problems (empty = fine).
function roomProblems(room, name = '?') {
  const out = [], map = room.map, H = map.length, W = map[0].length;
  if (map.some(r => r.length !== W)) out.push(`${name}: rows differ in width`);
  if (!room.bonus || !room.bonus.icon) out.push(`${name}: no bonus`);
  const find = ch => { for (let y = 0; y < H; y++) { const x = map[y].indexOf(ch); if (x >= 0) return [x, y]; } return null; };
  const open = (x, y) => map[y] && map[y][x] && !'#B'.includes(map[y][x]);
  const reach = from => {
    const seen = new Set([from.join()]), q = [from];
    while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (open(nx, ny) && !seen.has(nx + ',' + ny)) { seen.add(nx + ',' + ny); q.push([nx, ny]); } } }
    return seen;
  };
  const tgt = find('*'), bon = find('$'), S = find('S'), R = find('R');
  if (!tgt) out.push(`${name}: no target`);
  if (!S || (!R && P0_ROOMS.includes(name.split(' ')[0]))) out.push(`${name}: needs both doors S and R`);
  for (const [dn, d] of [['S', S], ['R', R]]) if (d && tgt) {
    const seen = reach(d);
    if (!seen.has(tgt.join())) out.push(`${name}: target unreachable from ${dn}`);
    if (bon && !seen.has(bon.join())) out.push(`${name}: bonus unreachable from ${dn}`);
  }
  const floor = (x, y) => map[y] && '.$'.includes(map[y][x]);
  room.guards.forEach((g, i) => {
    if (!floor(g.x, g.y) && !(g.type === 'cam' && map[g.y] && map[g.y][g.x])) out.push(`${name}: guard ${i} (${g.type}) not on floor at ${g.x},${g.y}`);
    (g.points || []).forEach(([x, y]) => { if (!floor(x, y)) out.push(`${name}: guard ${i} waypoint ${x},${y} not floor`); });
  });
  return out;
}
const allRoomProblems = () => Object.entries(SNEAK_ROOMS).flatMap(([id, r]) => [...roomProblems(r, id), ...roomProblems(mirrorRoom(r), id + ' (mirror)')]);

// ---------- safe jobs (12 section 5): { place, digits, time, insider, caughtBy, brief, win, tier } ----------
const SAFE_JOBS = {
  'grandma-tin': { place: 'a flat in the Narrows', digits: 4, time: 25, insider: 'the neighbor', caughtBy: 'family', tier: 0,
    brief: 'Grandma keeps her savings in a biscuit tin with a lock. The code is a date. You know it is a date.', win: 'The tin was full of old coins and older receipts.' },
  'school-office': { place: 'the principal\'s office', digits: 4, time: 20, insider: 'the janitor', caughtBy: 'school', tier: 0,
    brief: 'The principal keeps the exam answers in a small safe. Everybody knows. Nobody has tried.', win: 'You left with the answers and a funny feeling.' },
  'pawn-lockbox': { place: 'Gold Standard Pawn', digits: 5, time: 18, insider: 'the fence\'s nephew', caughtBy: 'police', tier: 0,
    brief: 'The pawnbroker holds a lockbox of things nobody was meant to pawn.', win: 'The lockbox was heavy and not entirely legal.' },
  'bank-vault': { place: 'Harbor Savings & Trust', digits: 6, time: 14, insider: 'a night guard', caughtBy: 'police', tier: 2, tries: 2,
    brief: 'The vault door. Six digits, fourteen seconds, two tries. The rest of the plan was the easy part.', win: 'The vault door swung open. Behind it, the rest of your life.' },
  'lawyer-files': { place: 'Pryce & Dunn Attorneys', digits: 5, time: 16, insider: 'a paralegal', caughtBy: 'police', tier: 1,
    brief: 'Pryce & Dunn keep every client\'s secrets in one steel cabinet. Somebody paid well to see one.', win: 'The files told you more than you wanted to know.' },
};
Object.keys(SAFE_JOBS).forEach(id => { SAFE_JOBS[id].id = id; });
// A safe job ready for play: a tiered copy, plus the end callback. method is chosen by the player in the minigame.
const safeJob = (id, tier, end) => ({ ...tierSafe(SAFE_JOBS[id], tier === undefined ? SAFE_JOBS[id].tier : tier), id, end });

// ---------- memory themes (12 section 6): { items (pairs), goal, time } ----------
const MEMORY_THEMES = {
  chess: { time: 25, goal: 15, unit: 'points', items: [{ icon: '♟️', name: 'Pawn', value: 2 }, { icon: '🐴', name: 'Knight', value: 3 }, { icon: '🏰', name: 'Rook', value: 5 }, { icon: '⛪', name: 'Bishop', value: 3 }, { icon: '👸', name: 'Queen', value: 9 }, { icon: '👑', name: 'King', value: 0 }] },
  quiz: { time: 25, goal: 5, unit: 'answers', items: [{ icon: '🌍', name: 'Globe', value: 1 }, { icon: '🔬', name: 'Microscope', value: 1 }, { icon: '📐', name: 'Ruler', value: 1 }, { icon: '🎨', name: 'Palette', value: 1 }, { icon: '🪐', name: 'Planet', value: 1 }, { icon: '❓', name: 'Trick question', value: 0 }] },
  cards: { time: 20, goal: 60, unit: 'chips', items: [{ icon: '🂡', name: 'Ace', value: 20 }, { icon: '🂮', name: 'King', value: 15 }, { icon: '🂭', name: 'Queen', value: 10 }, { icon: '🂫', name: 'Jack', value: 10 }, { icon: '🃊', name: 'Ten', value: 5 }, { icon: '🃉', name: 'Nine', value: 5 }] },
  ledger: { time: 20, goal: 30, unit: '$', items: [{ icon: '🧾', name: 'Tab: bread', value: 5 }, { icon: '🧾', name: 'Tab: wine', value: 5 }, { icon: '🧾', name: 'Tab: coal', value: 5 }, { icon: '🧾', name: 'Tab: rent', value: 5 }, { icon: '🧾', name: 'Tab: shoes', value: 5 }, { icon: '🧾', name: 'Tab: cigars', value: 5 }] },
  casino: { p1: true, time: 20, goal: 40, unit: '$', items: [{ icon: '🪙', name: 'Chips', value: 20 }, { icon: '🎲', name: 'Dice', value: 10 }, { icon: '🎰', name: 'Token', value: 10 }, { icon: '🃏', name: 'Marked card', value: 0, bust: true }, { icon: '🔴', name: 'Roulette ball', value: 5 }, { icon: '💵', name: 'Tip', value: 5 }] },
  evidence: { p1: true, time: 20, goal: 3, unit: 'files', items: [{ icon: '📁', name: 'File', value: 1 }, { icon: '📼', name: 'Tape', value: 1 }, { icon: '📷', name: 'Photo', value: 1 }, { icon: '🗂️', name: 'Clean file', value: 0 }, { icon: '🧾', name: 'Receipt', value: 1 }, { icon: '🗞️', name: 'Clipping', value: 0 }] },
};
// A memory job from a theme: DEBTORS-compatible shape (who, place, owes = the goal, items, time).
const memoryJob = (theme, tier, end, extra = {}) => { const t = MEMORY_THEMES[theme]; return tierMemory({ who: theme, place: extra.place || '', owes: t.goal, goal: t.goal, time: t.time, items: t.items, theme, ...extra, end }, tier || 0); };
