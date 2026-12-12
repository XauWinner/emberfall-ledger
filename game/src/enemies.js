// enemies.js — the drowned bestiary. Each enemy has a readable intent cycle:
// attack / multi / block / buff / debuff, shown above its head before it acts,
// so every turn is a planning decision, never a surprise.

export const ENEMY_LIBRARY = {
  gutterEel:     { name: 'Gutter Eel',      hp: 21, art: 'eel',     hue: '#57d9a3', tier: 1,
    intents: [ { kind: 'attack', amt: 7 }, { kind: 'attack', amt: 5 }, { kind: 'block', amt: 6 } ] },
  kelpMarionette:{ name: 'Kelp Marionette', hp: 26, art: 'kelp',    hue: '#8fe388', tier: 1,
    intents: [ { kind: 'debuff', amt: 1, what: 'weak' }, { kind: 'attack', amt: 8 }, { kind: 'attack', amt: 6 } ] },
  gloomGull:     { name: 'Gloom Gull',      hp: 19, art: 'gull',    hue: '#cfd8ff', tier: 1,
    intents: [ { kind: 'multi', amt: 3, hits: 2 }, { kind: 'attack', amt: 9 }, { kind: 'buff', amt: 2 } ] },
  rustRevenant:  { name: 'Rust Revenant',   hp: 42, art: 'revenant',hue: '#ff9d6b', tier: 2,
    intents: [ { kind: 'attack', amt: 11 }, { kind: 'block', amt: 10 }, { kind: 'attack', amt: 8 } ] },
  chainBarnacle: { name: 'Chain Barnacle',  hp: 48, art: 'barnacle',hue: '#f2c14e', tier: 2,
    intents: [ { kind: 'block', amt: 12 }, { kind: 'attack', amt: 10 }, { kind: 'debuff', amt: 1, what: 'vuln' } ] },
  fogCantor:     { name: 'Fog Cantor',      hp: 36, art: 'cantor',  hue: '#b7a6ff', tier: 2,
    intents: [ { kind: 'buff', amt: 2 }, { kind: 'multi', amt: 4, hits: 2 }, { kind: 'attack', amt: 10 } ] },
  mirrorAngler:  { name: 'Mirror Angler',   hp: 40, art: 'angler',  hue: '#6bd5ff', tier: 2,
    intents: [ { kind: 'attack', amt: 12 }, { kind: 'debuff', amt: 2, what: 'weak' }, { kind: 'block', amt: 8 } ] },
  undertowKnight:{ name: 'Undertow Knight', hp: 78, art: 'knight',  hue: '#ff6b8a', tier: 3, elite: true,
    intents: [ { kind: 'attack', amt: 14 }, { kind: 'block', amt: 14 }, { kind: 'multi', amt: 6, hits: 2 }, { kind: 'buff', amt: 2 } ] },
  candleLeviathan:{ name: 'Candle Leviathan', hp: 92, art: 'leviathan', hue: '#ffb35c', tier: 3, elite: true,
    intents: [ { kind: 'multi', amt: 5, hits: 3 }, { kind: 'attack', amt: 16 }, { kind: 'block', amt: 12 }, { kind: 'debuff', amt: 1, what: 'vuln' } ] },
  drownedKeeper: { name: 'THE DROWNED KEEPER', hp: 138, art: 'keeper', hue: '#ffe27a', tier: 4, boss: true,
    intents: [ { kind: 'attack', amt: 15 }, { kind: 'buff', amt: 1 }, { kind: 'multi', amt: 7, hits: 2 },
               { kind: 'block', amt: 16 }, { kind: 'debuff', amt: 2, what: 'weak' }, { kind: 'attack', amt: 18 } ] },
};

let enemyUid = 1;
export function spawnEnemy(id, floor, rng) {
  const base = ENEMY_LIBRARY[id];
  // Regulars toughen as you descend; elites and the boss are tuned as-is.
  const scale = base.elite || base.boss ? 1 : 1 + Math.min(7, Math.max(0, floor - 1)) * 0.045;
  const hp = Math.round(base.hp * scale * (0.92 + rng() * 0.16));
  return {
    uid: enemyUid++, id, name: base.name, art: base.art, hue: base.hue,
    elite: !!base.elite, boss: !!base.boss,
    hp, maxHp: hp, block: 0, str: 0, burn: 0, vuln: 0, weak: 0,
    intentIdx: Math.floor(rng() * base.intents.length),
    intents: base.intents,
  };
}

export function currentIntent(enemy) {
  return enemy.intents[enemy.intentIdx % enemy.intents.length];
}

// Human-readable intent, with the real incoming number after the enemy's
// Strength/Weak and the player's Vulnerable — the bubble never lies.
export function intentLabel(enemy, playerVuln = 0) {
  const it = currentIntent(enemy);
  const dmg = (n) => {
    let v = Math.max(0, Math.floor((n + enemy.str) * (enemy.weak > 0 ? 0.75 : 1)));
    if (playerVuln > 0) v = Math.floor(v * 1.5);
    return v;
  };
  switch (it.kind) {
    case 'attack': return { icon: '⚔', text: `ATTACK ${dmg(it.amt)}`, danger: dmg(it.amt) };
    case 'multi':  return { icon: '⚔⚔', text: `ATTACK ${dmg(it.amt)}×${it.hits}`, danger: dmg(it.amt) * it.hits };
    case 'block':  return { icon: '🛡', text: `BLOCK +${it.amt}`, danger: 0 };
    case 'buff':   return { icon: '▲', text: `STRENGTH +${it.amt}`, danger: 0 };
    case 'debuff': return { icon: '▼', text: it.what === 'weak' ? `WEAKEN ${it.amt}` : `VULNERABLE ${it.amt}`, danger: 0 };
    default:       return { icon: '?', text: '...', danger: 0 };
  }
}

const ENCOUNTERS = {
  battle: [
    ['gutterEel', 'gloomGull'], ['kelpMarionette', 'gutterEel'], ['gloomGull', 'gloomGull', 'gutterEel'],
    ['rustRevenant'], ['fogCantor', 'kelpMarionette'], ['mirrorAngler', 'gutterEel'],
    ['chainBarnacle', 'gloomGull'], ['rustRevenant', 'fogCantor'], ['mirrorAngler', 'mirrorAngler'],
  ],
  elite: [['undertowKnight'], ['candleLeviathan'], ['undertowKnight', 'gloomGull']],
  boss: [['drownedKeeper', 'gloomGull']],
};

export function encounterFor(kind, floor, rng) {
  const table = ENCOUNTERS[kind] || ENCOUNTERS.battle;
  // Battle table is ordered easy -> hard. The window slides one step per
  // floor (floor 1: rows 0-2 ... floor 7+: rows 6-8) so EVERY row, the
  // twin Mirror Anglers included, is reachable in a normal descent.
  const depth = kind === 'battle'
    ? Math.min(table.length - 3, Math.max(0, floor - 1)) + Math.floor(rng() * 3)
    : Math.floor(rng() * table.length);
  return table[Math.max(0, Math.min(table.length - 1, depth))].map((id) => spawnEnemy(id, floor, rng));
}
