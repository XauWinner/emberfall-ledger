// map.js — the branching chart of the inverted lighthouse. Twelve floors of
// rooms (battle / elite / shop / rest / event) wired into paths that all end
// at the boss chamber: the map is the run, and choosing a road is a decision.

export const NODE_META = {
  battle: { icon: '⚔', label: 'Battle', color: '#ff8a6b' },
  elite:  { icon: '☠', label: 'Elite — relic!', color: '#ff5470' },
  shop:   { icon: '◉', label: 'Shop', color: '#f2c14e' },
  rest:   { icon: '☾', label: 'Rest / Upgrade', color: '#6bd5ff' },
  event:  { icon: '?', label: 'Strange Event', color: '#b7a6ff' },
  boss:   { icon: '♛', label: 'THE DROWNED KEEPER', color: '#ffe27a' },
  start:  { icon: '⚓', label: 'You are here', color: '#57d9a3' },
};

export const FLOORS = 12; // 12 floors; floor 12 (index 11) is the boss chamber

function nodeTypeFor(floor, rng) {
  if (floor === 0) return 'battle';
  if (floor === FLOORS - 1) return 'boss';
  if (floor === FLOORS - 2) return rng() < 0.6 ? 'rest' : 'shop';
  const roll = rng();
  if (floor >= 3 && roll < 0.16) return 'elite';
  if (roll < 0.30) return 'shop';
  if (roll < 0.44) return 'rest';
  if (roll < 0.60) return 'event';
  return 'battle';
}

export function generateMap(rng) {
  const floors = [];
  for (let f = 0; f < FLOORS; f++) {
    const count = f === FLOORS - 1 ? 1 : 3 + Math.floor(rng() * 2); // 3–4 rooms
    const row = [];
    for (let i = 0; i < count; i++) {
      row.push({
        id: `f${f}n${i}`, floor: f, col: i, cols: count,
        type: nodeTypeFor(f, rng), next: [], visited: false,
        // Small jitter for an organic chart, clamped so nodes never collide
        // with the board edge or each other.
        x: count === 1 ? 0.5 : Math.min(0.91, Math.max(0.09,
          0.14 + (0.72 * i) / (count - 1) + (rng() - 0.5) * 0.03)),
      });
    }
    floors.push(row);
  }
  // Guarantee at least one shop and one elite on the chart.
  const flat = floors.flat();
  if (!flat.some((n) => n.type === 'shop')) floors[4][1].type = 'shop';
  if (!flat.some((n) => n.type === 'elite')) floors[6][0].type = 'elite';
  // Wire each room to the nearest rooms on the floor above (paths branch and merge).
  for (let f = 0; f < FLOORS - 1; f++) {
    for (const node of floors[f]) {
      const above = [...floors[f + 1]].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next = [above[0].id];
      if (above[1] && rng() < 0.55) node.next.push(above[1].id);
    }
    // Every room above must be reachable from somewhere below.
    for (const up of floors[f + 1]) {
      if (!floors[f].some((n) => n.next.includes(up.id))) {
        const nearest = [...floors[f]].sort((a, b) => Math.abs(a.x - up.x) - Math.abs(b.x - up.x))[0];
        nearest.next.push(up.id);
      }
    }
  }
  return floors;
}

export function findNode(floors, id) {
  for (const row of floors) for (const n of row) if (n.id === id) return n;
  return null;
}
