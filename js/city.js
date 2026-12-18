// Velmora: DISTRICTS (data.js), PLACES, rollCity(), P.known helpers (docs/mvp/07).
// Owner: B-A. Defines data and functions only; registers into MOVES, EVENTS or YEAR_HOOKS at load.
// Needs from game.js at call time: P, pick, chance, rnd. Needs people.js (npc) when it is present.

// Static layout (07 section 2). tier 1-5 ranks the value of a place; 0 means "no value" (schools, law, church).
// ownerRole is the role of the living person who holds it; moves lists move ids from moves.js that open here.
const PLACES = [
  { id: 'school_narrows', type: 'school', name: 'Narrows Elementary', district: 'the Narrows', tier: 0, ownerRole: 'principal', moves: [], tags: ['school'] },
  { id: 'school_southside', type: 'school', name: 'Southside Elementary', district: 'Southside', tier: 0, ownerRole: 'principal', moves: [], tags: ['school'] },
  { id: 'school_quay', type: 'school', name: 'Old Quay Elementary', district: 'Old Quay', tier: 0, ownerRole: 'principal', moves: [], tags: ['school'] },
  { id: 'school_crown', type: 'school', name: 'St. Aurelio Elementary', district: 'Crown Hill', tier: 0, ownerRole: 'principal', moves: [], tags: ['school'] },
  { id: 'hs_crown', type: 'school', name: 'Crown Hill High', district: 'Crown Hill', tier: 0, ownerRole: 'principal', moves: [], tags: ['school', 'high'] },
  { id: 'clinic', type: 'doctor', name: 'Velmora Clinic', district: 'Southside', tier: 2, ownerRole: 'doctor', moves: ['treat', 'checkup'], tags: ['honest'] },
  { id: 'clinic_back', type: 'doctor', name: 'Dr. Pell\'s back room', district: 'Old Quay', tier: 1, ownerRole: 'doctor', moves: ['treat'], tags: ['hidden', 'p2'] },
  { id: 'corner_shop', type: 'shop', name: 'Marino\'s Corner Shop', district: 'the Narrows', tier: 1, ownerRole: 'shopkeeper', moves: ['shoplift', 'pickpocket', 'extort', 'holdup'], tags: ['shop'] },
  { id: 'laundromat', type: 'shop', name: 'Sunrise Laundromat', district: 'the Narrows', tier: 1, ownerRole: 'shopkeeper', moves: ['extort', 'launder'], tags: ['shop'] },
  { id: 'pawn', type: 'shop', name: 'Gold Standard Pawn', district: 'the Strip', tier: 2, ownerRole: 'fence', moves: ['shoplift', 'extort', 'holdup'], tags: ['shop', 'fence'] },
  { id: 'diner', type: 'shop', name: 'Nonna\'s Diner', district: 'Southside', tier: 1, ownerRole: 'shopkeeper', moves: ['meet', 'extort'], tags: ['shop', 'people'] },
  { id: 'bakery', type: 'shop', name: 'Rosa\'s Bakery', district: 'Crown Hill', tier: 2, ownerRole: 'shopkeeper', moves: ['meet', 'extort'], tags: ['shop', 'seat'] },
  { id: 'bar_quay', type: 'bar', name: 'The Rusty Anchor', district: 'Old Quay', tier: 2, ownerRole: 'bartender', moves: ['meet', 'extort', 'fightnight'], tags: ['people'] },
  { id: 'bar_heights', type: 'bar', name: 'Skyline Lounge', district: 'Harbor Heights', tier: 3, ownerRole: 'bartender', moves: ['meet', 'bribe'], tags: ['people'] },
  { id: 'betting', type: 'betting', name: 'Lucky Seven Betting Shop', district: 'the Strip', tier: 3, ownerRole: 'bookie', moves: ['extort', 'holdup', 'gamble'], tags: ['shop'] },
  { id: 'club', type: 'nightclub', name: 'Club Velvet', district: 'the Strip', tier: 4, ownerRole: 'club owner', moves: ['holdup', 'extort', 'meet', 'launder'], tags: ['people'] },
  { id: 'casino', type: 'casino', name: 'The Gilded Ace', district: 'the Strip', tier: 5, ownerRole: 'casino boss', moves: ['gamble', 'launder'], tags: ['seat'] },
  { id: 'jeweler', type: 'shop', name: 'Kessler & Son Jewelers', district: 'Crown Hill', tier: 4, ownerRole: 'jeweler', moves: ['holdup', 'breakin'], tags: ['shop', 'rich'] },
  { id: 'gallery', type: 'shop', name: 'Galerie Royale', district: 'Harbor Heights', tier: 4, ownerRole: 'gallery owner', moves: ['breakin', 'launder'], tags: ['shop', 'rich'] },
  { id: 'hotel', type: 'hotel', name: 'Grand Velmora Hotel', district: 'Harbor Heights', tier: 5, ownerRole: 'hotelier', moves: ['breakin', 'meet'], tags: ['rich'] },
  { id: 'marina', type: 'dock', name: 'Harbor Marina', district: 'Harbor Heights', tier: 4, ownerRole: 'harbor master', moves: ['breakin', 'smuggle'], tags: ['rich', 'dock'] },
  { id: 'dockyard', type: 'dock', name: 'Quay Freight Yard', district: 'Old Quay', tier: 3, ownerRole: 'foreman', moves: ['smuggle'], tags: ['dock'] },
  { id: 'coldstore', type: 'warehouse', name: 'Arctic Cold Storage', district: 'Old Quay', tier: 2, ownerRole: 'foreman', moves: ['fightnight'], tags: ['dock'] },
  { id: 'iron_bear', type: 'gym', name: 'The Iron Bear', district: 'Saltmarsh', tier: 2, ownerRole: 'Volkov house', moves: ['gym', 'fightnight'], tags: ['seat'] },
  { id: 'fishmarket', type: 'shop', name: 'Saltmarsh Fish Market', district: 'Saltmarsh', tier: 2, ownerRole: 'stallholder', moves: ['extort'], tags: ['shop'] },
  { id: 'bank', type: 'bank', name: 'Harbor Savings & Trust', district: 'Harbor Heights', tier: 5, ownerRole: 'bank manager', moves: ['bank', 'launder'], tags: ['rich'] },
  { id: 'precinct', type: 'police', name: 'Southside Precinct', district: 'Southside', tier: 0, ownerRole: 'police captain', moves: ['bribe'], tags: ['law'] },
  { id: 'prison', type: 'prison', name: 'Saltmarsh Penitentiary', district: 'Saltmarsh', tier: 0, ownerRole: 'warden', moves: [], tags: ['law'] },
  { id: 'maison', type: 'restaurant', name: 'Maison Delacroix', district: 'Harbor Heights', tier: 4, ownerRole: 'the Delacroix house', moves: ['meet'], tags: ['seat'] },
  { id: 'church', type: 'church', name: 'St. Aurelio\'s Church', district: 'Crown Hill', tier: 0, ownerRole: 'priest', moves: ['candle', 'confess'], tags: ['church'] },
  { id: 'lawyer', type: 'office', name: 'Pryce & Dunn Attorneys', district: 'Harbor Heights', tier: 3, ownerRole: 'lawyer', moves: ['lawyer'], tags: ['law'] },
];

// Home family tendency by district (07 section 1): [family, chance]. Others are free ground.
const DISTRICT_HOME = {
  'the Narrows': null, 'Old Quay': ['Volkov', 0.6], Southside: null, 'Harbor Heights': ['Delacroix', 0.6],
  'Crown Hill': ['Moretti', 0.6], Saltmarsh: ['Volkov', 0.4], 'the Strip': ['Castellano', 0.7],
};
const SEATS = { bakery: 'Moretti', iron_bear: 'Volkov', maison: 'Delacroix', casino: 'Castellano' }; // 07: seats pay no one
const SCHOOL_OF = { 'the Narrows': 'school_narrows', Southside: 'school_southside', 'Old Quay': 'school_quay', 'Crown Hill': 'school_crown',
  'Harbor Heights': 'school_crown', Saltmarsh: 'school_quay', 'the Strip': 'school_southside' }; // nearest elementary for districts without one
const DISTRICT_LINES = {
  'the Narrows': 'In the Narrows the walls are thin and the secrets thinner.',
  'Old Quay': 'At Old Quay a crate can leave the city without anyone having ever seen it.',
  Southside: 'Southside cops take lunch breaks that last exactly as long as a robbery.',
  'Harbor Heights': 'Up in the Heights nobody has heard of the Narrows. The doormen have heard of you.',
  'Crown Hill': 'On Crown Hill the old men play cards and settle other people\'s lives.',
  Saltmarsh: 'Saltmarsh smells of fish and bad decisions. The prison across the water is full of both.',
  'the Strip': 'The Strip never closes. Neither do its debts.',
};

const placeById = id => PLACES.find(x => x.id === id);
const placesOfType = (...types) => PLACES.filter(x => types.includes(x.type) || types.includes(x.id) || x.tags.some(t => types.includes(t)));
const isRichPlace = pl => !!pl && (pl.tags.includes('rich') || pl.tier >= 4);

// State per life (07 section 3): P.city[id] = { owner, prot, pays, state }. Owners are people (people.js npc) when available.
// Call once from newLife (and from migration when P.city is empty); cityOf() rolls lazily too, so callers cannot miss it.
function rollCity() {
  P.city = {};
  const homeOf = d => { const h = DISTRICT_HOME[d]; return h && chance(h[1]) ? h[0] : null; };
  const families = typeof FAMILIES !== 'undefined' ? FAMILIES : ['Moretti', 'Volkov', 'Delacroix', 'Castellano'];
  for (const pl of PLACES) {
    const own = typeof npc === 'function' && !pl.tags.includes('p2') ? npc(pl.ownerRole, { place: pl.id }) : null;
    const st = { owner: own ? own.id : null, prot: null, pays: false, state: 'open' };
    if (SEATS[pl.id]) st.prot = SEATS[pl.id]; // seats are the family itself
    else if (['police', 'prison'].includes(pl.type)) st.prot = 'police';
    else if (pl.tier >= 1 && pl.tier <= 3) {
      const r = Math.random(), home = homeOf(pl.district);
      st.prot = home || (r < 0.1 ? pick(families) : null);
      st.pays = !!st.prot;
    } else if (pl.tier >= 4) { // the biggest family nearby takes them 80%
      const home = (DISTRICT_HOME[pl.district] || [pick(families)])[0];
      st.prot = chance(0.8) ? home : null;
      st.pays = !!st.prot;
    }
    P.city[pl.id] = st;
  }
  P.known = P.known || { places: [], people: [] };
  const home = SCHOOL_OF[P.district];
  ['corner_shop', 'diner', home].forEach(id => id && learnPlace(id)); // a child knows the block
  return P.city;
}
const cityOf = id => { if (!P.city || !Object.keys(P.city).length) rollCity(); return P.city[id]; };
const placeOpen = id => { const s = cityOf(id); return !!s && s.state === 'open'; };
// Family strength from territory (07 section 3.4): how many places pay it.
const territoryOf = fam => PLACES.filter(pl => { const s = cityOf(pl.id); return s && s.pays && s.prot === fam; });

// What the player knows (07 section 5): visited, heard of, or met.
function learnPlace(id) {
  P.known = P.known || { places: [], people: [] };
  if (id && !P.known.places.includes(id)) P.known.places.push(id);
}
const knowsPlace = id => !!(P.known && P.known.places.includes(id));
const knownPlaces = (...types) => (P.known ? P.known.places : []).map(placeById).filter(pl => pl && (!types.length || types.includes(pl.type) || types.includes(pl.id) || pl.tags.some(t => types.includes(t))) && placeOpen(pl.id));
// A rumour pulls one unknown place (of a type if given) into the player's knowledge and returns it, or null.
function learnRumourPlace(...types) {
  const pool = PLACES.filter(pl => pl.tier > 0 && !pl.tags.includes('p2') && !knowsPlace(pl.id) && (!types.length || types.includes(pl.type) || types.some(t => pl.tags.includes(t))));
  if (!pool.length) return null;
  const pl = pick(pool);
  learnPlace(pl.id);
  return pl;
}
