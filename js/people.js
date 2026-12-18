// Living people: makePerson, npc, recall, shift, archetypes, persuade(), ageing (docs/mvp/08).
// Owner: B-A. Defines data and functions only; registers into MOVES, EVENTS or YEAR_HOOKS at load.

// ---- Wave 1 stubs (14-build-plan section 2): fixed answers so the code that calls them compiles. Wave 2 replaces them. ----
function npc(role, opts = {}) { // a nameless stand-in until 08 exists; ids are stable per role and place
  const id = `person:${role}${opts.place ? ':' + opts.place : ''}`.replace(/\s+/g, '-');
  return { id, name: role, role, op: 0, alive: true, place: opts.place || null };
}
const shift = (person, d) => { if (person) person.op = clampN((person.op || 0) + d, -100, 100); return person; };
const persuade = () => (typeof check === 'function' ? check(50, 50) : Math.random() < 0.5); // 50% check
