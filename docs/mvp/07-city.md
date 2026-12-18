# 07 - Velmora City: districts, places, the map

Summary: Velmora is a fixed map of 7 districts and 31 places (26 playable places and 5 schools), the same in every life; each life rolls who owns each place and who protects it (a family or nobody).
A place has a type, moves it offers (the moves themselves are priced in 02-moves), an owner (a living person, 08-people), a protector and a value tier 1-5. A family's territory is simply the set of places that pay it.
The map screen is an overview only (menus still do the playing), but it is the player's picture of the rise: whose colour is on which block, and which blocks are yours.

## 1. Districts (fixed)
`DISTRICTS` in data.js keeps its six names, plus `the Strip` (named in FAMILY_INFO) and `Downtown` is folded into Harbor Heights to keep seven. Final list `DISTRICTS = ['the Narrows','Old Quay','Southside','Harbor Heights','Crown Hill','Saltmarsh','the Strip']`.

| District | Look | Home turf at the start (a tendency, rolled per life, see 3) | Typical places |
|---|---|---|---|
| the Narrows | cramped tenements, laundromats, no cops after dark | nobody (poor, "free" ground: where a solo player starts) | corner shop, pawn shop, laundromat, Narrows Elementary |
| Old Quay | docks, cranes, cold storage | Volkov 60% / none 40% | dockyard office, bar, cold-storage warehouse, ferry kiosk |
| Southside | apartment blocks, auto yards, the precinct | police-heavy, mixed | Southside Precinct, auto yard, diner, Velmora Clinic |
| Harbor Heights | glass towers, marina, penthouses | Delacroix 60% / none | Grand Velmora Hotel, marina, Harbor Savings bank, penthouse row |
| Crown Hill | old money and old men, bakeries, a church | Moretti 60% / none | bakery, jeweler, Crown Hill High, St. Aurelio church |
| Saltmarsh | fish market, boxing gyms, prison across the water | Volkov 40% / none | Iron Bear gym, fish market, Saltmarsh Penitentiary |
| the Strip | neon, casinos, betting shops | Castellano 70% / none | casino, betting shop, nightclub, pawn |

Origin: `P.district` (the place of birth, today flavor only) becomes the district where the player's family lives and where the first school stands. It decides the elementary school (`school_<district>` exists only for Narrows, Southside, Old Quay, Crown Hill; Harbor Heights, Saltmarsh and the Strip children are assigned the nearest one). Birth district also biases the first family rumor (the home turf family is heard about first, 60%).

## 2. Places (fixed layout)
Data shape in `data.js`:
```js
const PLACES = [{ id, type, name, district, tier /*1-5 value*/, ownerRole, moves: [moveIds], tags: [] }, ...];
```
State per life, stored in `P.city[id] = { owner: personId|null, prot: 'Moretti'|'Volkov'|'Delacroix'|'Castellano'|'police'|'player'|null, pays: bool, state: 'open'|'burned'|'closed' }` (the shape fixed by 00-core 9.5; "value" there is `tier`). `pays` is true when a family protects the place and takes its cut. `state` other than open is set by 10-world (fire, closure) and the place offers no moves while it is not open.
Moves listed by id are defined in 02-moves.md (W-A); this file only says which place carries which kind. Where a move id is not yet in 02, the builders use the plain `type` and the name below as the key.

| id | Type | Name | District | Tier | Owner role | Carries (kinds of moves) |
|---|---|---|---|---|---|---|
| school_narrows | school | Narrows Elementary | the Narrows | - | principal | study, PE, skip class, locker theft, pupils (09) |
| school_southside | school | Southside Elementary | Southside | - | principal | same |
| school_quay | school | Old Quay Elementary | Old Quay | - | principal | same |
| school_crown | school | St. Aurelio Elementary | Crown Hill | - | principal | same |
| hs_crown | school | Crown Hill High | Crown Hill | - | principal | high school (09) |
| clinic | doctor | Velmora Clinic | Southside | 2 | doctor | treatment (pay, HP back), reports wounds to police if the doctor is honest |
| clinic_back | doctor | Dr. Pell's back room | Old Quay | 1 | doctor | second office, unlocked at age 18: dearer, never reports (08: doctor archetype). First version of the feature the owner described as "two offices". |
| corner_shop | shop | Marino's Corner Shop | the Narrows | 1 | shopkeeper | shoplift, pickpocket nearby, extort, buy |
| laundromat | shop | Sunrise Laundromat | the Narrows | 1 | shopkeeper | launder (small), extort |
| pawn | shop | Gold Standard Pawn | the Strip | 2 | fence | sell loot, buy tools, fence archetype |
| diner | shop | Nonna's Diner | Southside | 1 | shopkeeper | meet people, rumors, extort |
| bakery | shop | Rosa's Bakery | Crown Hill | 2 | shopkeeper | Moretti meeting place; extort |
| bar_quay | bar | The Rusty Anchor | Old Quay | 2 | bartender | meet people, rumors, extort, fights |
| bar_heights | bar | Skyline Lounge | Harbor Heights | 3 | bartender | meet powerful people, bribe |
| betting | betting | Lucky Seven Betting Shop | the Strip | 3 | bookie | the bookie of the collect test; bet, extort |
| club | nightclub | Club Velvet | the Strip | 4 | club owner | launder, extort, meet |
| casino | casino | The Gilded Ace | the Strip | 5 | casino boss | Castellano seat; rob (hard), launder |
| jeweler | shop | Kessler & Son Jewelers | Crown Hill | 4 | jeweler | rob, insurance job (Delacroix test job) |
| gallery | shop | Galerie Royale | Harbor Heights | 4 | gallery owner | Delacroix test job, launder (art) |
| hotel | hotel | Grand Velmora Hotel | Harbor Heights | 5 | hotelier | safe job, rob, meet |
| marina | dock | Harbor Marina | Harbor Heights | 4 | harbor master | smuggle, yacht safe job |
| dockyard | dock | Quay Freight Yard | Old Quay | 3 | foreman | smuggle, hijack, work |
| coldstore | warehouse | Arctic Cold Storage | Old Quay | 2 | foreman | Volkov fight night, hide goods |
| iron_bear | gym | The Iron Bear | Saltmarsh | 2 | Volkov house | Volkov seat; train strength, fight ring |
| fishmarket | shop | Saltmarsh Fish Market | Saltmarsh | 2 | stallholder | extort, work, smuggle front |
| bank | bank | Harbor Savings & Trust | Harbor Heights | 5 | bank manager | rob (big planned job), loan, launder, open an account |
| precinct | police | Southside Precinct | Southside | - | police captain | the law (03-law); bribe, report, records |
| prison | prison | Saltmarsh Penitentiary | Saltmarsh | - | warden | prison life (03-law); no moves outside prison |
| maison | restaurant | Maison Delacroix | Harbor Heights | 4 | the Delacroix house | Delacroix seat, dinner meetings |
| church | church | St. Aurelio's Church | Crown Hill | - | priest | confession (soul), funerals, meet old men |
| lawyer | office | Pryce & Dunn Attorneys | Harbor Heights | 3 | lawyer | hire lawyer (03-law) |

The Gym Mihajlo marked "maybe not in the first version": there is no public gym; Iron Bear (Volkov seat) doubles as the "work on yourself: strength" place, open to everyone at a higher price unless the player is a Volkov. This keeps the number of places stable.
Police station was only "proposed": included here because 03-law needs a place for the law to stand; if the owner rejects it, the precinct becomes a menu with no map spot.
Family seats (bakery, Iron Bear, Maison Delacroix, casino) exist now because the four family tests already name them (`FAMILY_INFO.meet`).

## 3. State rolled at birth (`rollCity()`)
1. Every place gets an owner Person (08-people) with role `ownerRole`, except schools (principal), precinct, prison, church which get a fixed office-holder.
2. Protector: for each shop/bar/etc. (tier >= 1), roll by district tendency (table in 1): 60-70% the home family, 10% another family, rest `null`. Tier 4-5 places: the biggest family nearby takes them 80%.
3. Seats are always protected by their own family and `pays: false` (they ARE the family).
4. Family strength (10-world, `P.world.fam[f].power` 1-10) starts as the count of places that pay it, so territory and strength are one thing.
5. Value: the tier maps to money only through 06-balance (`placePay(tier) = 1,500 x tier^2` a year to a protector, racket `500 x tier`, loot units per move in 02). 07 holds no money numbers of its own; tiers 1-5 only rank the places (a corner shop 1, the casino and bank 5).
6. Heat on robbery and its protector's anger: 02 (`heat 8 + 2 x tier` for a holdup) and 10 (deeds -> `anger`).
7. A place pays a family only if protected; "going to the protector for help" and "stop paying" are moves for owners (05-power).

## 4. Place states over time (hooks to 10-world)
Each year the world may flip a place: owner dies or retires (the heir or a new Person takes over), a family takes it from another (`prot` changes), burned (insurance job), closed (debts), opened (a new shop in a vacant lot: max 3 extra places per life, `kind` generated from the shop template list). Players see these through the log and the map colours; the player can cause most of them.

## 5. The map screen
Opened from Profile ("City Plan" button; the four nav buttons stay as the owner set them, 00-core 3.1), a full-screen sheet in the dossier style ("City Plan, Form VC-1").
- Portrait layout: seven district tiles in a fixed 2-3-2 grid on a dark paper plan (CSS grid; no canvas, no image). Water (Old Quay, Harbor Heights, Saltmarsh edge) drawn as hatching.
- Each tile: district name, a small seal letter of the dominant family (dashed unless the player knows it; gold if the player's own family or own crew), and a heat/watch icon for police attention (only once heat >= 25).
- Tap a tile: a list of its places (name, type icon, owner name, protector seal, a lock icon if the player has no business there). Tap a place: a card with facts, rumor, and "what you can do here" as a plain list of the moves that are open (the moves themselves are run from the Activities/Crime menus, not here: tapping a place starts nothing, as agreed).
- Knowledge: the player sees owner name and protector only for places they have visited, or heard about via a rumor, or are a family member (then all of that family's territory). Unknown owners read "Unknown". This adds the "street rumors" feel without hiding the game.
- Your own places (05-power, `prot: 'player'`) get a cream ring; places you extort a thin cream ring. No gold on places (owner: gold only for family membership and rank; a gold seal appears only on the player's own family or own-organization TITLE, not on map places).
- Player marker: none (the whole city is equally near), but the district of birth is underlined.

## 6. Flavor text per district (used for rumors, `{district}` fills)
- the Narrows: "In the Narrows the walls are thin and the secrets thinner."
- Old Quay: "At Old Quay a crate can leave the city without anyone having ever seen it."
- Southside: "Southside cops take lunch breaks that last exactly as long as a robbery."
- Harbor Heights: "Up in the Heights nobody has heard of the Narrows. The doormen have heard of you."
- Crown Hill: "On Crown Hill the old men play cards and settle other people's lives."
- Saltmarsh: "Saltmarsh smells of fish and bad decisions. The prison across the water is full of both."
- the Strip: "The Strip never closes. Neither do its debts."

## 7. Implementation notes
- `PLACES` constant in `js/data-city.js`; `rollCity()` in `js/city.js` (names per 14-build-plan). `P.city` is a plain object keyed by place id (save v2).
- A place's moves are looked up by `PLACES.find(x => x.id === id).moves`; the menus filter by `P.city[id].state === 'open'` and unlocks.
- Names of places are chosen to avoid real brands. "Gilded Ace", "Kessler & Son" etc. are invented.
- Test: smoke test asserts every `PLACES` entry has a district in `DISTRICTS` and every `ownerRole` has an archetype in 08.

Depends on: 08-people (owner Persons), 02-moves (move ids), 03-law (precinct, prison, lawyer), 04-families (seats, territory), 05-power (owning places), 10-world (state changes).
Open questions: whether the police precinct is accepted by the owner (proposed only in CLAUDE.md).

## 8. P-tags and cuts
Rule: a place is data, so all 31 stay in `PLACES` (P0), but moves attach only where 02 defines them.
| Item | Tag |
|---|---|
| `DISTRICTS` (7), `PLACES` table, `P.city` state, `rollCity()` (owners, protectors), `prot: 'player'` | P0 |
| Territory = paying places; family `power` from places | P0 |
| `clinic` + `treat` | P0. `clinic_back` second office and report rule | P2 (data row kept, hidden) |
| Precinct, prison, lawyer, church places | P0 (03 needs them); the church `confess` move P1 |
| Map screen (City Plan) as a Profile page: district tiles, place list, knowledge rule | P1 (a plain list "Places you know" by district is the P0 fallback in Profile) |
| Place states over time (fire, closure, new shop) | P1 (owner change only is P0) |
| District flavor lines for rumors | P0 (7 strings) |
Birth district decides the elementary school and the first rumor family: P0.
The `fightnight` venues of 02 (`bar_quay`, `iron_bear`) exist as place ids above; `P.city[id].owner` is a person id (08).
Depends on: 08, 02, 03, 04, 05, 10. Open questions: none.
