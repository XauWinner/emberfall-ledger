// cards.js — the card library and relic library for Emberfall Ledger.
// Every card is data: cost, type, rarity, art key, rules text and an effects
// bag that main.js interprets. Upgraded copies (+) get stronger numbers or
// effects, computed in cardView() so the library itself never mutates.

export const CARD_LIBRARY = {
  // ---- starter deck ----
  emberJab:      { name: 'Ember Jab',      cost: 1, type: 'Attack', rarity: 'Starter',  art: 'jab',     text: 'Deal 6 damage.', fx: { dmg: 6 } },
  tideGuard:     { name: 'Tide Guard',     cost: 1, type: 'Skill',  rarity: 'Starter',  art: 'tide',    text: 'Gain 5 Block.', fx: { block: 5 } },
  signalFlare:   { name: 'Signal Flare',   cost: 0, type: 'Skill',  rarity: 'Starter',  art: 'flare',   text: 'Draw 1 card. Apply 1 Weak.', fx: { draw: 1, weak: 1 } },
  // ---- common ----
  cinderArc:     { name: 'Cinder Arc',     cost: 1, type: 'Attack', rarity: 'Common',   art: 'arc',     text: 'Deal 4 damage to ALL enemies.', fx: { dmg: 4, all: true } },
  doubleWick:    { name: 'Double Wick',    cost: 1, type: 'Attack', rarity: 'Common',   art: 'wick',    text: 'Deal 3 damage twice.', fx: { dmg: 3, hits: 2 } },
  lanternWall:   { name: 'Lantern Wall',   cost: 2, type: 'Skill',  rarity: 'Common',   art: 'wall',    text: 'Gain 11 Block.', fx: { block: 11 } },
  burningChart:  { name: 'Burning Chart',  cost: 1, type: 'Skill',  rarity: 'Common',   art: 'chart',   text: 'Apply 3 Burn. Burn ticks each turn.', fx: { burn: 3 } },
  fogBell:       { name: 'Fog Bell',       cost: 1, type: 'Skill',  rarity: 'Common',   art: 'bell',    text: 'Apply 2 Weak to ALL. Draw 1.', fx: { weak: 2, all: true, draw: 1 } },
  mendedSail:    { name: 'Mended Sail',    cost: 1, type: 'Skill',  rarity: 'Common',   art: 'sail',    text: 'Heal 4 HP. Gain 4 Block.', fx: { heal: 4, block: 4 } },
  quietCompass:  { name: 'Quiet Compass',  cost: 0, type: 'Skill',  rarity: 'Common',   art: 'compass', text: 'Draw 2 cards. Exhaust.', fx: { draw: 2, exhaust: true } },
  saltCircle:    { name: 'Salt Circle',    cost: 1, type: 'Skill',  rarity: 'Common',   art: 'salt',    text: 'Gain 6 Block. Apply 1 Vulnerable to ALL.', fx: { block: 6, vuln: 1, all: true } },
  // ---- uncommon ----
  glassHarpoon:  { name: 'Glass Harpoon',  cost: 2, type: 'Attack', rarity: 'Uncommon', art: 'harpoon', text: 'Deal 14 damage.', fx: { dmg: 14 } },
  anchorDrop:    { name: 'Anchor Drop',    cost: 2, type: 'Attack', rarity: 'Uncommon', art: 'anchor',  text: 'Deal 10 damage. Gain 8 Block.', fx: { dmg: 10, block: 8 } },
  ricochetSpark: { name: 'Ricochet Spark', cost: 1, type: 'Attack', rarity: 'Uncommon', art: 'spark',   text: 'Deal 5 damage, then 5 to a random enemy.', fx: { dmg: 5, ricochet: 5 } },
  rekindle:      { name: 'Rekindle',       cost: 0, type: 'Skill',  rarity: 'Uncommon', art: 'rekindle',text: 'Gain 1 Energy. Draw 1. Exhaust.', fx: { energy: 1, draw: 1, exhaust: true } },
  ashenBargain:  { name: 'Ashen Bargain',  cost: 0, type: 'Skill',  rarity: 'Uncommon', art: 'bargain', text: 'Lose 3 HP. Gain 1 Energy. Draw 2. Exhaust.', fx: { selfHarm: 3, energy: 1, draw: 2, exhaust: true } },
  mirrorTide:    { name: 'Mirror Tide',    cost: 1, type: 'Skill',  rarity: 'Uncommon', art: 'mirror',  text: 'Gain 2 Block per card in hand. Draw 1.', fx: { blockPerHand: 2, draw: 1 } },
  stormLedger:   { name: 'Storm Ledger',   cost: 2, type: 'Power',  rarity: 'Uncommon', art: 'ledger',  text: 'POWER: draw +1 card every turn.', fx: { powerDraw: 1 } },
  // ---- rare ----
  keelbreaker:   { name: 'Keelbreaker',    cost: 3, type: 'Attack', rarity: 'Rare',     art: 'keel',    text: 'Deal 22 damage. Apply 2 Vulnerable.', fx: { dmg: 22, vuln: 2 } },
  powderKeg:     { name: 'Powder Keg',     cost: 2, type: 'Attack', rarity: 'Rare',     art: 'keg',     text: 'Deal 9 to ALL. Apply 2 Burn to ALL. Exhaust.', fx: { dmg: 9, burn: 2, all: true, exhaust: true } },
  ironPsalm:     { name: 'Iron Psalm',     cost: 2, type: 'Power',  rarity: 'Rare',     art: 'psalm',   text: 'POWER: gain 3 Strength. Attacks hit harder.', fx: { powerStr: 3 } },
  secondDawn:    { name: 'Second Dawn',    cost: 2, type: 'Skill',  rarity: 'Rare',     art: 'dawn',    text: 'Heal 9 HP. Gain 6 Block. Exhaust.', fx: { heal: 9, block: 6, exhaust: true } },
  lighthouseHeart:{ name: 'Lighthouse Heart', cost: 3, type: 'Attack', rarity: 'Rare',   art: 'heart',   text: 'Deal 8 damage 3 times. Gain 1 Energy.', fx: { dmg: 8, hits: 3, energy: 1 } },
};

export const RELIC_LIBRARY = {
  brassWick:   { name: 'Brass Wick',    icon: 'wick',    text: '+1 Energy on turn 1 of each combat.' },
  tideLens:    { name: 'Tide Lens',     icon: 'lens',    text: 'Draw +1 card on turn 1 of each combat.' },
  ironKeel:    { name: 'Iron Keel',     icon: 'anchor',  text: 'Start each combat with 8 Block.' },
  gullFeather: { name: 'Gull Feather',  icon: 'feather', text: 'Enemies drop 30% more gold.' },
  emberHeart:  { name: 'Ember Heart',   icon: 'heart',   text: 'Heal 3 HP after every combat.' },
  stormCoil:   { name: 'Storm Coil',    icon: 'coil',    text: 'Start each combat with +1 Strength.' },
  saltWard:    { name: 'Salt Ward',     icon: 'salt',    text: 'Skills also grant +2 Block.' },
  ashCrown:    { name: 'Ash Crown',     icon: 'crown',   text: 'Burn ticks deal +2 damage.' },
  drownedBell: { name: 'Drowned Bell',  icon: 'bell',    text: '+1 Energy every 3rd turn.' },
  glassAnchor: { name: 'Glass Anchor',  icon: 'anchor',  text: '+15 Max HP, heal 15, when found.' },
};

const STARTER_DECK = [
  'emberJab', 'emberJab', 'emberJab', 'emberJab', 'emberJab',
  'tideGuard', 'tideGuard', 'tideGuard', 'tideGuard',
  'signalFlare',
];

let uidCounter = 1;
export function makeCard(id, upgraded = false) {
  return { uid: uidCounter++, id, up: upgraded };
}
export function starterDeck() {
  return STARTER_DECK.map((id) => makeCard(id));
}

// The numbers a card actually plays with. EVERY card upgrades meaningfully:
// damage/Block/heal +3, Burn/Weak/Vulnerable +1, Block-per-hand +1,
// Strength power +1, a cheaper draw power, a gentler bargain — and pure
// draw/energy cards draw one more. No upgrade is ever a no-op.
export function cardView(card) {
  const base = CARD_LIBRARY[card.id];
  const fx = { ...base.fx };
  let cost = base.cost;
  if (card.up) {
    let boosted = false;
    if (fx.dmg) { fx.dmg += 3; boosted = true; }
    if (fx.ricochet) { fx.ricochet += 3; boosted = true; }
    if (fx.block) { fx.block += 3; boosted = true; }
    if (fx.heal) { fx.heal += 3; boosted = true; }
    if (fx.burn) { fx.burn += 1; boosted = true; }
    if (fx.weak) { fx.weak += 1; boosted = true; }
    if (fx.vuln) { fx.vuln += 1; boosted = true; }
    if (fx.blockPerHand) { fx.blockPerHand += 1; boosted = true; }
    if (fx.powerStr) { fx.powerStr += 1; boosted = true; }
    if (fx.selfHarm) { fx.selfHarm = Math.max(0, fx.selfHarm - 2); boosted = true; }
    if (fx.powerDraw) { cost = Math.max(0, cost - 1); boosted = true; }
    if (!boosted && fx.draw) fx.draw += 1;
  }
  return { ...base, cost, fx, up: card.up, uid: card.uid, id: card.id,
           displayName: base.name + (card.up ? '+' : '') };
}

export function rewardPool() {
  return Object.keys(CARD_LIBRARY).filter((id) => CARD_LIBRARY[id].rarity !== 'Starter');
}

// Weighted rarity roll for reward / shop offers.
export function rollCardOffer(rng, count, luck = 0) {
  const pool = rewardPool();
  const picks = [];
  let guard = 0;
  while (picks.length < count && guard++ < 200) {
    const roll = rng() + luck;
    const want = roll > 0.92 ? 'Rare' : roll > 0.55 ? 'Uncommon' : 'Common';
    const ofRarity = pool.filter((id) => CARD_LIBRARY[id].rarity === want && !picks.includes(id));
    const from = ofRarity.length ? ofRarity : pool.filter((id) => !picks.includes(id));
    picks.push(from[Math.floor(rng() * from.length)]);
  }
  return picks;
}

export function rollRelic(rng, owned) {
  const pool = Object.keys(RELIC_LIBRARY).filter((id) => !owned.includes(id));
  if (!pool.length) return null;
  return pool[Math.floor(rng() * pool.length)];
}

// A guaranteed Rare — for offers whose label promises one.
export function rollRareCard(rng) {
  const rares = Object.keys(CARD_LIBRARY).filter((id) => CARD_LIBRARY[id].rarity === 'Rare');
  return rares[Math.floor(rng() * rares.length)];
}

// Distinct relic options so elite spoils are a choice, not a dice roll.
export function rollRelicChoices(rng, owned, count = 2) {
  const pool = Object.keys(RELIC_LIBRARY).filter((id) => !owned.includes(id));
  const picks = [];
  while (picks.length < Math.min(count, pool.length)) {
    const id = pool[Math.floor(rng() * pool.length)];
    if (!picks.includes(id)) picks.push(id);
  }
  return picks;
}
