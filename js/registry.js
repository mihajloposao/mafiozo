// Shared tables that the system files fill when they load (docs/mvp/14-build-plan.md section 1).
// Loaded right after data.js and before every system file; game.js, loaded last, reads them.
// EVENTS already lives in data.js (an array: system files push their events into it).

// Move definitions (02-moves): system files push { id, menu, tab, ... }.
const MOVES = [];

// Age +1 runs its yearly work as named steps in this fixed order (00-core 3.4).
// registerHook(name, fn) adds a function to a step; several files may add to the same step (run in load order).
const YEAR_ORDER = ['pendingGuard', 'ageStep', 'deathCheck', 'bodyTick', 'moneyTick', 'lawTick', 'worldTick', 'openYear', 'saveAndRender'];
const YEAR_HOOKS = {};
function registerHook(name, fn) {
  if (!YEAR_ORDER.includes(name)) throw new Error('Unknown year hook: ' + name);
  (YEAR_HOOKS[name] = YEAR_HOOKS[name] || []).push(fn);
}
