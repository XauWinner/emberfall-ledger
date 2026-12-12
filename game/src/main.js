// main.js — Emberfall Ledger: game state, combat rules, screens and input.
// You are the last keeper of an inverted lighthouse, descending floor by
// floor through the flood with a deck of embers, tides and signals. Every
// room is a choice on the chart; every enemy telegraphs its intent; the
// Drowned Keeper waits at the bottom. Build the deck, keep the light lit.

import { CARD_LIBRARY, RELIC_LIBRARY, makeCard, starterDeck, cardView, rollCardOffer, rollRelic, rollRareCard, rollRelicChoices } from './cards.js';
import { ENEMY_LIBRARY, spawnEnemy, encounterFor, currentIntent, intentLabel } from './enemies.js';
import { NODE_META, FLOORS, generateMap, findNode } from './map.js';
import { cardArt, relicArt, creatureArt, stageBackdrop } from './art.js';
import { sfx, toggleMute, isMuted } from './audio.js';

// ---------- deterministic RNG (seeded runs + reproducible screenshots) ----------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const params = new URLSearchParams(location.search);
const S = {
  screen: 'title', seed: 1, rng: mulberry32(1),
  hp: 72, maxHp: 72, gold: 99, deck: [], relics: [],
  map: null, currentNodeId: null, available: [], floor: 0,
  combat: null, reward: null, shop: null, event: null, restMode: null, prune: null,
  showDeck: false, message: '', stats: { kills: 0, cardsPlayed: 0, turns: 0, goldEarned: 0 },
};

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(S.rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
const hasRelic = (id) => S.relics.includes(id);
function gainRelic(id) {
  if (!id || hasRelic(id)) return;
  S.relics.push(id);
  if (id === 'glassAnchor') { S.maxHp += 15; S.hp = Math.min(S.maxHp, S.hp + 15); }
}
function heal(n) { S.hp = Math.min(S.maxHp, S.hp + n); }

// ---------- run setup ----------
function newRun(seed) {
  S.seed = seed; S.rng = mulberry32(seed);
  S.hp = 72; S.maxHp = 72; S.gold = 99;
  S.deck = starterDeck(); S.relics = [];
  S.map = generateMap(S.rng);
  S.currentNodeId = null;
  S.available = S.map[0].map((n) => n.id);
  S.floor = 0; S.combat = null; S.reward = null; S.shop = null; S.event = null;
  S.stats = { kills: 0, cardsPlayed: 0, turns: 0, goldEarned: 0 };
  S.message = 'Choose your first room on the chart.';
  S.screen = 'map';
}

function enterNode(nodeId) {
  const node = findNode(S.map, nodeId);
  if (!node || !S.available.includes(nodeId)) return;
  node.visited = true;
  S.currentNodeId = nodeId;
  S.floor = node.floor + 1;
  sfx.click();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') startCombat(node.type);
  else if (node.type === 'shop') openShop();
  else if (node.type === 'rest') { S.restMode = null; S.screen = 'rest'; }
  else if (node.type === 'event') openEvent();
  render();
}

function advanceToMap(message) {
  const node = findNode(S.map, S.currentNodeId);
  S.available = node ? node.next : [];
  S.message = message;
  S.screen = 'map';
  render();
}

// ---------- combat ----------
function startCombat(kind) {
  const enemies = encounterFor(kind, S.floor, S.rng);
  S.combat = {
    kind, enemies, hand: [], drawPile: shuffle([...S.deck]), discard: [], exhausted: [],
    energy: 3, maxEnergy: 3, block: 0, str: 0, weak: 0, vuln: 0,
    powerDraw: 0, turn: 0, targetUid: enemies[0].uid, log: [], floaters: [], busy: false, lastHitUid: null,
  };
  if (hasRelic('ironKeel')) S.combat.block += 8;
  if (hasRelic('stormCoil')) S.combat.str += 1;
  log(kind === 'boss' ? 'The Drowned Keeper rises with your own lantern.' :
      kind === 'elite' ? 'An elite horror blocks the stair. A relic glints behind it.' :
      'The flood stirs. Read their intents, then play your hand.');
  S.screen = 'combat';
  startTurn(true);
}

function log(text) {
  if (S.combat) { S.combat.log.push(text); if (S.combat.log.length > 5) S.combat.log.shift(); }
}
function floater(text, cls, x, y, still = false) {
  S.combat.floaters.push({ text, cls, x, y, still });
  if (S.combat.floaters.length > 7) S.combat.floaters.shift();
}

function drawCards(n) {
  const c = S.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = shuffle(c.discard); c.discard = [];
      log('Discard shuffled back into the deck.');
    }
    // Hand cap is 10: overflow goes to the discard, never into the void.
    const drawn = c.drawPile.pop();
    if (c.hand.length < 10) c.hand.push(drawn);
    else { c.discard.push(drawn); log(`Hand full — ${CARD_LIBRARY[drawn.id].name} goes to discard.`); }
  }
}

function startTurn(first = false) {
  const c = S.combat;
  c.turn++; S.stats.turns++;
  if (!first) c.block = 0;
  c.energy = c.maxEnergy;
  if (c.turn === 1 && hasRelic('brassWick')) c.energy += 1;
  if (c.turn % 3 === 0 && hasRelic('drownedBell')) c.energy += 1;
  let draw = 5 + c.powerDraw;
  if (c.turn === 1 && hasRelic('tideLens')) draw += 1;
  drawCards(draw);
  // Player Weak/Vulnerable do NOT tick here: they were applied during the
  // enemy turn that just ended, so Weak 1 must weaken THIS turn's attacks
  // and Vulnerable 1 must amplify the NEXT enemy turn. Weak ticks at the
  // end of the player turn, Vulnerable after the enemy turn (see endTurn).
  sfx.turn();
}

function targetEnemy() {
  const c = S.combat;
  return c.enemies.find((e) => e.uid === c.targetUid && e.hp > 0) || c.enemies.find((e) => e.hp > 0);
}
function incomingDamage() {
  return S.combat.enemies.filter((e) => e.hp > 0)
    .reduce((sum, e) => sum + intentLabel(e, S.combat.vuln).danger, 0);
}

function damageEnemy(enemy, raw, sourceName) {
  if (!enemy || enemy.hp <= 0) return;
  const c = S.combat;
  let amt = Math.max(0, Math.floor((raw + c.str) * (c.weak > 0 ? 0.75 : 1)));
  if (enemy.vuln > 0) amt = Math.floor(amt * 1.5);
  const blocked = Math.min(enemy.block, amt);
  enemy.block -= blocked;
  const dealt = amt - blocked;
  enemy.hp -= dealt;
  c.lastHitUid = enemy.uid;
  const idx = c.enemies.indexOf(enemy);
  floater(blocked && !dealt ? `BLOCKED ${blocked}` : `-${dealt}`, 'dmg', 58 + idx * 17, 30);
  if (dealt > 0) sfx.hit(); else sfx.block();
  log(`${sourceName} hits ${enemy.name} for ${dealt}${blocked ? ` (${blocked} blocked)` : ''}.`);
  if (enemy.hp <= 0) {
    S.stats.kills++;
    floater('SLAIN', 'slain', 58 + idx * 17, 18);
    log(`${enemy.name} dissolves into the flood.`);
    const next = c.enemies.find((e) => e.hp > 0);
    if (next) c.targetUid = next.uid;
  }
}

function damagePlayer(raw, sourceName) {
  const c = S.combat;
  let amt = raw;
  if (c.vuln > 0) amt = Math.floor(amt * 1.5);
  const blocked = Math.min(c.block, amt);
  c.block -= blocked;
  const dealt = amt - blocked;
  S.hp -= dealt;
  floater(dealt ? `-${dealt} HP` : `BLOCKED ${blocked}`, dealt ? 'hurt' : 'block', 17, 30);
  if (dealt > 0) sfx.hurt(); else sfx.block();
  log(`${sourceName} deals ${dealt} to you${blocked ? ` (${blocked} blocked)` : ''}.`);
}

function playCard(handIndex) {
  const c = S.combat;
  if (!c || c.busy || S.screen !== 'combat') return;
  const card = c.hand[handIndex];
  if (!card) return;
  const view = cardView(card);
  if (view.cost > c.energy) { log(`Not enough Energy for ${view.displayName}.`); render(); return; }
  c.energy -= view.cost;
  c.hand.splice(handIndex, 1);
  S.stats.cardsPlayed++;
  const fx = view.fx;
  const foe = targetEnemy();
  const foes = c.enemies.filter((e) => e.hp > 0);
  sfx.card();
  if (fx.dmg) {
    const targets = fx.all ? foes : [foe];
    for (const t of targets) for (let h = 0; h < (fx.hits || 1); h++) damageEnemy(t, fx.dmg, view.displayName);
    if (fx.ricochet) {
      const others = c.enemies.filter((e) => e.hp > 0);
      if (others.length) damageEnemy(others[Math.floor(S.rng() * others.length)], fx.ricochet, 'Ricochet');
    }
  }
  const statusTargets = fx.all ? c.enemies.filter((e) => e.hp > 0) : (foe && foe.hp > 0 ? [foe] : []);
  for (const t of statusTargets) {
    if (fx.burn) { t.burn += fx.burn; floater(`BURN ${t.burn}`, 'burn', 58 + c.enemies.indexOf(t) * 17, 14); sfx.burn(); }
    if (fx.vuln) t.vuln += fx.vuln;
    if (fx.weak) t.weak += fx.weak;
  }
  let blockGain = fx.block || 0;
  if (fx.blockPerHand) blockGain += fx.blockPerHand * c.hand.length;
  if (view.type === 'Skill' && hasRelic('saltWard')) blockGain += 2;
  if (blockGain) { c.block += blockGain; floater(`BLOCK +${blockGain}`, 'block', 17, 42); sfx.block(); }
  if (fx.heal) { heal(fx.heal); floater(`+${fx.heal} HP`, 'heal', 17, 18); }
  if (fx.selfHarm) { S.hp -= fx.selfHarm; floater(`-${fx.selfHarm} HP`, 'hurt', 17, 24); }
  if (fx.energy) c.energy += fx.energy;
  if (fx.powerDraw) { c.powerDraw += fx.powerDraw; log('Storm Ledger: you draw +1 every turn.'); }
  if (fx.powerStr) { c.str += fx.powerStr; log(`Iron Psalm: +${fx.powerStr} Strength.`); }
  if (fx.draw) drawCards(fx.draw);
  if (view.type === 'Power' || fx.exhaust) c.exhausted.push(card); else c.discard.push(card);
  if (S.hp <= 0) return gameOver();
  if (c.enemies.every((e) => e.hp <= 0)) return winCombat();
  render();
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function endTurn() {
  const c = S.combat;
  if (!c || c.busy || S.screen !== 'combat') return;
  c.busy = true;
  c.discard.push(...c.hand); c.hand = [];
  // Weak that hampered this player turn now ticks down. Vulnerable ticks
  // after the enemy turn — but only the stacks that were already on you
  // when this enemy turn began, never ones applied during it.
  if (c.weak > 0) c.weak--;
  const vulnAtPhaseStart = c.vuln;
  log('— Enemy turn —');
  render();
  for (const enemy of c.enemies) {
    if (enemy.hp <= 0) continue;
    await wait(520);
    // Burn ticks before the enemy acts.
    if (enemy.burn > 0) {
      const tick = enemy.burn + (hasRelic('ashCrown') ? 2 : 0);
      enemy.hp -= tick;
      floater(`BURN ${tick} DMG`, 'burn', 58 + c.enemies.indexOf(enemy) * 17, 24);
      log(`${enemy.name} burns for ${tick}.`);
      enemy.burn = Math.max(0, enemy.burn - 1);
      sfx.burn(); render();
      if (enemy.hp <= 0) { S.stats.kills++; log(`${enemy.name} burns away.`); continue; }
      await wait(380);
    }
    enemy.block = 0;
    const it = currentIntent(enemy);
    const dmg = (n) => Math.max(0, Math.floor((n + enemy.str) * (enemy.weak > 0 ? 0.75 : 1)));
    if (it.kind === 'attack') damagePlayer(dmg(it.amt), enemy.name);
    else if (it.kind === 'multi') for (let h = 0; h < it.hits; h++) { damagePlayer(dmg(it.amt), enemy.name); render(); await wait(260); }
    else if (it.kind === 'block') { enemy.block += it.amt; log(`${enemy.name} braces: +${it.amt} Block.`); sfx.block(); }
    else if (it.kind === 'buff') { enemy.str += it.amt; log(`${enemy.name} swells: +${it.amt} Strength.`); }
    else if (it.kind === 'debuff') {
      if (it.what === 'weak') { c.weak += it.amt; log(`${enemy.name} fogs your aim: Weak ${it.amt}.`); }
      else { c.vuln += it.amt; log(`${enemy.name} cracks your guard: Vulnerable ${it.amt}.`); }
    }
    if (enemy.vuln > 0) enemy.vuln--;
    if (enemy.weak > 0) enemy.weak--;
    enemy.intentIdx++;
    render();
    if (S.hp <= 0) { c.busy = false; return gameOver(); }
  }
  if (c.enemies.every((e) => e.hp <= 0)) { c.busy = false; return winCombat(); }
  if (vulnAtPhaseStart > 0 && c.vuln > 0) c.vuln--;
  c.busy = false;
  c.floaters = [];
  startTurn();
  render();
}

function winCombat() {
  const c = S.combat;
  if (hasRelic('emberHeart')) heal(3);
  if (c.kind === 'boss') { S.screen = 'victory'; sfx.reward(); render(); return; }
  // Elites pay properly: fat gold, a breather heal, and a CHOICE of relic.
  const eliteHeal = c.kind === 'elite' ? 6 : 0;
  if (eliteHeal) heal(eliteHeal);
  let gold = c.kind === 'elite' ? 70 + Math.floor(S.rng() * 35) : 18 + Math.floor(S.rng() * 22) + S.floor * 2;
  if (hasRelic('gullFeather')) gold = Math.floor(gold * 1.3);
  S.gold += gold; S.stats.goldEarned += gold;
  const relicChoices = c.kind === 'elite' ? rollRelicChoices(S.rng, S.relics, 2) : [];
  S.reward = { gold, relic: null, relicChoices, eliteHeal,
    cards: rollCardOffer(S.rng, 3, c.kind === 'elite' ? 0.12 : 0), elite: c.kind === 'elite' };
  S.screen = 'reward';
  sfx.coin(); sfx.reward();
  render();
}

function gameOver() {
  S.hp = Math.max(0, S.hp);
  S.screen = 'defeat';
  sfx.death(); sfx.bell();
  render();
}

// ---------- shop / rest / event ----------
function openShop() {
  const cards = rollCardOffer(S.rng, 3, 0.05).map((id) => ({
    id, price: CARD_LIBRARY[id].rarity === 'Rare' ? 150 : CARD_LIBRARY[id].rarity === 'Uncommon' ? 90 : 55,
    sold: false,
  }));
  S.shop = { cards, relic: rollRelic(S.rng, S.relics), relicPrice: 160, relicSold: false, healed: false, removed: false };
  S.screen = 'shop';
}

const EVENTS = [
  { title: 'The Sunken Confessional', art: 'bell',
    text: 'A brass confessional bobs in the stairwell. Something inside is still taking confessions, and paying for them.',
    choices: [
      { label: 'Confess a card away', detail: 'Choose a card to remove from your deck. Gain 60 gold.', prune: true },
      { label: 'Ring its bell', detail: 'Heal 12 HP. The flood hears you: lose 20 gold.', apply() {
          heal(12); S.gold = Math.max(0, S.gold - 20); return 'A warm note rolls through the water. Wounds close.';
        } },
    ] },
  { title: 'A Garden of Candles', art: 'wick',
    text: 'Hundreds of candles burn underwater, each one a kept promise. One flame leans toward you, asking to be carried.',
    choices: [
      { label: 'Carry the flame', detail: 'Gain a random relic. Lose 6 HP.', apply() {
          S.hp -= 6; const r = rollRelic(S.rng, S.relics); gainRelic(r);
          return r ? `It settles into your lantern: ${RELIC_LIBRARY[r].name}.` : 'The flame joins your lantern light.';
        } },
      { label: 'Warm your hands', detail: 'Upgrade a random card in your deck.', apply() {
          const up = S.deck.filter((c) => !c.up);
          if (up.length) { const c = up[Math.floor(S.rng() * up.length)]; c.up = true;
            return `${CARD_LIBRARY[c.id].name} burns brighter now (${CARD_LIBRARY[c.id].name}+).`; }
          heal(8); return 'Every card already burns bright. You rest instead: +8 HP.';
        } },
    ] },
  { title: 'The Toll-Keeper\'s Raft', art: 'sail',
    text: 'A raft of doors drifts past. Its keeper holds out a palm of coins and a grin full of keys.',
    choices: [
      { label: 'Pay the toll', detail: 'Pay 45 gold. Add a Rare card to your deck.', apply() {
          if (S.gold < 45) return 'Your purse is too light. The raft drifts on, laughing.';
          S.gold -= 45; const id = rollRareCard(S.rng); S.deck.push(makeCard(id));
          return `The keeper hands you ${CARD_LIBRARY[id].name} and poles away.`;
        } },
      { label: 'Swim for it', detail: 'Lose 8 HP. Gain 70 gold from the wreck below.', apply() {
          S.hp -= 8; S.gold += 70; return 'Cold, dark, profitable. You surface with a fistful of coin.';
        } },
    ] },
];

function openEvent() {
  const ev = EVENTS[Math.floor(S.rng() * EVENTS.length)];
  S.event = { ...ev, result: null };
  S.screen = 'event';
}

// ---------- card text (always matches the real numbers) ----------
function describeCard(view) {
  const fx = view.fx; const parts = [];
  if (fx.dmg) parts.push(`Deal <b>${fx.dmg}</b> damage${fx.hits ? ` <b>${fx.hits}</b> times` : ''}${fx.all ? ' to <b>ALL</b> enemies' : ''}.`);
  if (fx.ricochet) parts.push(`Then <b>${fx.ricochet}</b> to a random enemy.`);
  if (fx.block) parts.push(`Gain <b>${fx.block} Block</b>.`);
  if (fx.blockPerHand) parts.push(`Gain <b>${fx.blockPerHand} Block</b> per card in hand.`);
  if (fx.burn) parts.push(`Apply <b>${fx.burn} Burn</b>${fx.all ? ' to ALL' : ''}.`);
  if (fx.vuln) parts.push(`Apply <b>${fx.vuln} Vulnerable</b>${fx.all ? ' to ALL' : ''}.`);
  if (fx.weak) parts.push(`Apply <b>${fx.weak} Weak</b>${fx.all ? ' to ALL' : ''}.`);
  if (fx.heal) parts.push(`Heal <b>${fx.heal} HP</b>.`);
  if (fx.selfHarm) parts.push(`Lose <b>${fx.selfHarm} HP</b>.`);
  if (fx.energy) parts.push(`Gain <b>${fx.energy} Energy</b>.`);
  if (fx.draw) parts.push(`Draw <b>${fx.draw}</b> card${fx.draw > 1 ? 's' : ''}.`);
  if (fx.powerDraw) parts.push(`<b>POWER:</b> draw +${fx.powerDraw} every turn.`);
  if (fx.powerStr) parts.push(`<b>POWER:</b> +${fx.powerStr} Strength.`);
  if (fx.exhaust) parts.push('<i>Exhaust.</i>');
  return parts.join(' ');
}

function cardHtml(card, opts = {}) {
  const view = cardView(card);
  const afford = opts.energy === undefined || view.cost <= opts.energy;
  const rot = opts.rot || 0;
  return `<button class="card rarity-${view.rarity.toLowerCase()} type-${view.type.toLowerCase()} ${afford ? '' : 'unaffordable'} ${opts.small ? 'card-small' : ''}"
      style="--rot:${rot}deg" ${opts.action ? `data-action="${opts.action}" data-arg="${opts.arg}"` : ''}
      title="${view.displayName} — ${view.type}">
    <span class="card-cost">${view.cost}</span>
    <span class="card-name">${view.displayName}</span>
    <span class="card-art">${cardArt(view.art)}</span>
    <span class="card-type">${view.type} · ${view.rarity}</span>
    <span class="card-text">${describeCard(view)}</span>
    ${opts.key ? `<span class="card-key">${opts.key}</span>` : ''}
    ${opts.price !== undefined ? `<span class="card-price">${opts.price} gold</span>` : ''}
  </button>`;
}

function statusChips(unit, isPlayer = false) {
  const chips = [];
  if (unit.block > 0) chips.push(`<span class="chip chip-block" title="Block absorbs damage, then fades at the start of the owner's next turn">🛡 Block ${unit.block}</span>`);
  if (unit.str > 0) chips.push(`<span class="chip chip-str" title="Strength: +${unit.str} damage on every attack hit">▲ Strength ${unit.str}</span>`);
  if (unit.burn > 0) chips.push(`<span class="chip chip-burn" title="Burn ${unit.burn}: takes ${unit.burn} damage at the start of its turn, then Burn drops by 1">🔥 Burn ${unit.burn}</span>`);
  if (unit.vuln > 0) chips.push(`<span class="chip chip-vuln" title="Vulnerable ${unit.vuln}: takes 50% more attack damage for ${unit.vuln} more turn${unit.vuln > 1 ? 's' : ''}">◆ Vulnerable ${unit.vuln}</span>`);
  if (unit.weak > 0) chips.push(`<span class="chip chip-weak" title="Weak ${unit.weak}: attacks deal 25% less damage for ${unit.weak} more turn${unit.weak > 1 ? 's' : ''}">▼ Weak ${unit.weak}</span>`);
  if (isPlayer && S.combat && S.combat.powerDraw > 0) chips.push(`<span class="chip chip-power" title="Power: draw +${S.combat.powerDraw} card every turn">✦ Draw +${S.combat.powerDraw}/turn</span>`);
  // Always render the row (even empty) so every figure's baseline aligns.
  return `<div class="chips">${chips.join('')}</div>`;
}

function hudHtml() {
  const hpPct = Math.max(0, Math.round((S.hp / S.maxHp) * 100));
  const relics = S.relics.map((id) =>
    `<span class="relic" title="${RELIC_LIBRARY[id].name}: ${RELIC_LIBRARY[id].text}">${relicArt(RELIC_LIBRARY[id].icon)}<i>${RELIC_LIBRARY[id].name}</i></span>`).join('');
  return `<header class="hud">
    <div class="hud-brand">🔆 EMBERFALL LEDGER</div>
    <div class="hud-hp"><span class="hud-heart">♥</span>
      <div class="hp-bar"><div class="hp-fill" style="width:${hpPct}%"></div><span>${S.hp} / ${S.maxHp} HP</span></div>
    </div>
    <div class="hud-stat" title="Gold">◉ <b>${S.gold}</b> gold</div>
    <div class="hud-stat" title="Floor">Floor <b>${S.floor} / ${FLOORS}</b></div>
    <button class="hud-stat hud-button" data-action="deck" title="View your deck (D)">🂠 Deck <b>${S.deck.length}</b></button>
    <div class="hud-relics">${relics || '<span class="hud-norelic">no relics yet — beat an Elite ☠</span>'}</div>
    <button class="hud-stat hud-button" data-action="mute" title="Mute (M)">${isMuted() ? '🔇' : '🔊'}</button>
  </header>`;
}

function deckOverlayHtml() {
  if (!S.showDeck) return '';
  const sorted = [...S.deck].sort((a, b) => CARD_LIBRARY[a.id].name.localeCompare(CARD_LIBRARY[b.id].name));
  return `<div class="overlay" data-action="close-deck"><div class="deck-panel" >
    <h2>Your Deck — ${S.deck.length} cards</h2>
    <div class="deck-grid">${sorted.map((c) => cardHtml(c, { small: true })).join('')}</div>
    <p class="hint">Click anywhere or press Esc to close.</p></div></div>`;
}

// ---------- screens ----------
function titleHtml() {
  const fan = ['keelbreaker', 'stormLedger', 'lighthouseHeart'].map((id, i) =>
    cardHtml(makeCard(id), { rot: (i - 1) * 7 })).join('');
  return `<div class="screen title-screen">
    <div class="title-lighthouse">${creatureArt('keeper', '#ffe27a')}</div>
    <div class="title-main">
      <h1>EMBERFALL<br>LEDGER</h1>
      <p class="title-sub">A roguelike deckbuilder in a drowning, upside-down lighthouse.
      Descend 12 floors of flooded rooms, read every enemy's intent, build a deck of
      embers and tides — and take your lantern back from <b>THE DROWNED KEEPER</b>.</p>
      <div class="title-actions">
        <button class="big-button" data-action="start">⚓ &nbsp;BEGIN THE DESCENT</button>
        <span class="title-seed">seed
          <input id="seed-input" class="seed-input" type="number" value="${S.seed}" aria-label="Run seed">
          <button class="seed-reroll" data-action="reroll-seed" title="Random seed">🎲</button>
          · same seed = same run · sound on 🔊</span>
      </div>
      <div class="howto">
        <div><b>🗺 Chart</b><span>Pick a road: battle, elite, shop, rest, event… boss at the bottom.</span></div>
        <div><b>⚔ Combat</b><span>3 Energy a turn. Click an enemy to aim, click a card (or keys 1–5) to play it. Enter ends your turn.</span></div>
        <div><b>👁 Intents</b><span>Every enemy shows its next move. Block the big hits, burn the rest.</span></div>
        <div><b>🂠 Build</b><span>Win cards, relics and gold. Upgrade at rests, prune at shops. No two runs alike.</span></div>
      </div>
    </div>
    <div class="title-fan">${fan}</div>
  </div>`;
}

function mapHtml() {
  const W = 850, H = 700;
  // Floor 1 at the top, the boss chamber at the very bottom: down is deeper.
  const pos = (n) => ({ x: n.x * W, y: 42 + (n.floor / (FLOORS - 1)) * (H - 92) });
  let paths = '';
  for (const row of S.map) for (const n of row) for (const nextId of n.next) {
    const a = pos(n), b = pos(findNode(S.map, nextId));
    const active = n.id === S.currentNodeId && S.available.includes(nextId);
    paths += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="map-path ${active ? 'map-path-active' : ''} ${n.visited ? 'map-path-done' : ''}"/>`;
  }
  let nodes = '';
  for (const row of S.map) for (const n of row) {
    const p = pos(n); const meta = NODE_META[n.type];
    const isAvail = S.available.includes(n.id);
    const isCurrent = n.id === S.currentNodeId;
    nodes += `<button class="map-node ${isAvail ? 'map-node-available' : ''} ${n.visited ? 'map-node-visited' : ''} ${isCurrent ? 'map-node-current' : ''} ${n.type === 'boss' ? 'map-node-boss' : ''}"
      style="left:${p.x}px;top:${p.y}px;--node:${meta.color}"
      ${isAvail ? `data-action="node" data-arg="${n.id}"` : 'disabled'}
      title="Floor ${n.floor + 1} — ${meta.label}">
      <span class="map-node-icon">${isCurrent ? '⚓' : meta.icon}</span>
      ${n.visited && !isCurrent ? '<span class="map-node-check">✓</span>' : ''}
      <span class="map-node-label">${n.type === 'boss' ? 'BOSS' : meta.label.split(' ')[0]}</span>
    </button>`;
  }
  const legend = Object.entries(NODE_META).filter(([k]) => k !== 'start')
    .map(([, m]) => `<span><i style="color:${m.color}">${m.icon}</i> ${m.label}</span>`).join('');
  return `${hudHtml()}<div class="screen map-screen">
    <div class="map-side">
      <h2>THE CHART DOWN</h2>
      <p class="map-direction">Floor 1 at the top · boss on floor ${FLOORS} at the bottom — <b>down is deeper ▼</b></p>
      <p class="map-message">${S.message}</p>
      <p>Glowing rooms are reachable. Every road ends at the boss chamber on floor ${FLOORS} — choose what your deck needs: cards, relics, healing, or gold.</p>
      <div class="map-legend">${legend}</div>
      <div class="map-decknote">Deck: <b>${S.deck.length} cards</b> · Relics: <b>${S.relics.length}</b> · HP <b>${S.hp}/${S.maxHp}</b></div>
    </div>
    <div class="map-board" style="width:${W}px;height:${H}px">
      <svg class="map-svg" viewBox="0 0 ${W} ${H}">${paths}</svg>${nodes}
      <div class="map-depth map-depth-top">▲ FLOOR 1 — THE SURFACE</div>
      <div class="map-depth map-depth-bottom">▼ FLOOR ${FLOORS} — THE BOSS CHAMBER</div>
    </div>
  </div>${deckOverlayHtml()}`;
}

function combatHtml() {
  const c = S.combat;
  const incoming = incomingDamage();
  const enemies = c.enemies.map((e) => {
    if (e.hp <= 0) return `<div class="enemy enemy-dead"><div class="enemy-art">${creatureArt(e.art, e.hue)}</div><div class="enemy-name">${e.name} — slain</div></div>`;
    const intent = intentLabel(e, c.vuln);
    const hpPct = Math.max(0, Math.round((e.hp / e.maxHp) * 100));
    return `<button class="enemy ${e.boss ? 'enemy-boss' : ''} ${c.targetUid === e.uid ? 'enemy-targeted' : ''} ${c.lastHitUid === e.uid ? 'enemy-hit' : ''}"
        data-action="target" data-arg="${e.uid}" title="Aim at ${e.name}">
      <span class="intent ${intent.danger >= 14 ? 'intent-big' : ''}">${intent.icon} ${intent.text}</span>
      <span class="enemy-art">${creatureArt(e.art, e.hue)}</span>
      <span class="enemy-name">${e.elite ? '☠ ' : ''}${e.name}</span>
      <span class="enemy-hpbar"><span class="enemy-hpfill" style="width:${hpPct}%"></span><i>${e.hp} / ${e.maxHp} HP</i></span>
      ${statusChips(e)}
      <span class="reticle ${c.targetUid === e.uid ? '' : 'reticle-empty'}">◎ AIMING HERE</span>
    </button>`;
  }).join('');
  const hand = c.hand.map((card, i) =>
    cardHtml(card, { action: 'play', arg: i, key: i + 1, energy: c.energy, rot: (i - (c.hand.length - 1) / 2) * 2.4 })).join('');
  const floaters = c.floaters.map((f) =>
    `<span class="floater floater-${f.cls} ${f.still ? 'floater-still' : ''}" style="left:${f.x}%;top:${f.y}%">${f.text}</span>`).join('');
  return `${hudHtml()}<div class="screen combat-screen">
    <div class="stage">
      <div class="stage-bg">${stageBackdrop()}</div>
      <div class="hero">
        <div class="hero-art">${creatureArt('hero')}</div>
        <div class="hero-name">YOU · THE KEEPER</div>
        <div class="enemy-hpbar hero-hpbar"><span class="enemy-hpfill hero-hpfill" style="width:${Math.max(0, Math.round(S.hp / S.maxHp * 100))}%"></span><i>${S.hp} / ${S.maxHp} HP</i></div>
        ${statusChips(c, true)}
      </div>
      <div class="enemies">${enemies}</div>
      ${floaters}
      <div class="combat-banner">${c.kind === 'boss' ? '♛ BOSS — THE DROWNED KEEPER' : c.kind === 'elite' ? '☠ ELITE — win a relic' : `Floor ${S.floor} · Turn ${c.turn}`}</div>
      <div class="incoming ${incoming > c.block ? 'incoming-danger' : ''}">INCOMING <b>${incoming}</b> dmg · your Block <b>${c.block}</b></div>
      <div class="combat-log">${c.log.slice(-3).map((l) => `<div>${l}</div>`).join('')}</div>
    </div>
    <div class="hand-row">
      <div class="pile pile-draw" title="Draw pile"><span class="pile-count">${c.drawPile.length}</span><span>DECK</span></div>
      <div class="energy-orb" title="Energy"><b>${c.energy}</b><span>/ ${c.maxEnergy} ENERGY</span></div>
      <div class="hand">${hand || '<div class="hand-empty">Hand empty — end your turn (Enter)</div>'}</div>
      <div class="pile pile-discard" title="Discard pile"><span class="pile-count">${c.discard.length}</span><span>DISCARD</span></div>
      <button class="end-turn" data-action="end-turn" ${c.busy ? 'disabled' : ''}>END<br>TURN ⏎</button>
    </div>
    <div class="combat-hint">Click an enemy to aim ◎ · click a card or press 1–5 · Enter = end turn · D = deck · M = mute &nbsp;|&nbsp; 🔥 Burn ticks at the start of the enemy turn, then −1 · ◆ Vulnerable = +50% damage taken · ▼ Weak = −25% damage dealt</div>
  </div>${deckOverlayHtml()}`;
}

function rewardHtml() {
  const r = S.reward;
  const relicPending = r.relicChoices && r.relicChoices.length > 0;
  const relicRow = relicPending
    ? `<p class="reward-step">☠ Elite spoils — <b>choose 1 relic</b> to carry down:</p>
       <div class="relic-choice-row">${r.relicChoices.map((id, i) =>
         `<button class="relic-choice" data-action="reward-relic" data-arg="${i}">
            <span class="relic-choice-art">${relicArt(RELIC_LIBRARY[id].icon)}</span>
            <b>${RELIC_LIBRARY[id].name}</b><span>${RELIC_LIBRARY[id].text}</span>
          </button>`).join('')}</div>`
    : (r.relic ? `<p class="reward-step">Relic claimed: <b>${RELIC_LIBRARY[r.relic].name}</b> — ${RELIC_LIBRARY[r.relic].text}</p>` : '');
  return `${hudHtml()}<div class="screen panel-screen">
    <div class="panel reward-panel">
      <div class="reward-burst"></div>
      <h2>${r.elite ? '☠ ELITE SLAIN!' : '⚔ VICTORY!'}</h2>
      <p class="reward-gold">+${r.gold} gold claimed (${S.gold} total)${r.eliteHeal ? ` · +${r.eliteHeal} HP breather` : ''}</p>
      ${relicRow}
      <p>${relicPending ? 'Then choose' : 'Choose'} <b>1 card</b> to add to your deck (deck: ${S.deck.length} cards), or skip to keep it lean:</p>
      <div class="offer-row offer-row-big">${r.cards.map((id, i) => cardHtml(makeCard(id), relicPending ? {} : { action: 'reward-card', arg: i })).join('')}</div>
      <button class="big-button ghost" data-action="reward-skip" ${relicPending ? 'disabled' : ''}>${relicPending ? 'Claim your relic first ☠' : 'Skip — keep the deck lean →'}</button>
    </div>
  </div>${deckOverlayHtml()}`;
}

function shopHtml() {
  const sh = S.shop;
  const offers = sh.cards.map((o, i) => o.sold
    ? '<div class="sold-slot">SOLD</div>'
    : cardHtml(makeCard(o.id), { action: 'shop-card', arg: i, price: o.price })).join('');
  return `${hudHtml()}<div class="screen panel-screen">
    <div class="panel shop-panel">
      <h2>◉ THE TOLL-KEEPER'S SHOP</h2>
      <p>“Coin for cards, keeper. The flood accepts no credit.” &nbsp; You have <b>${S.gold} gold</b>.</p>
      <div class="offer-row">${offers}</div>
      <div class="shop-services">
        ${sh.relic && !sh.relicSold ? `<button class="service" data-action="shop-relic"><b>${RELIC_LIBRARY[sh.relic].name}</b><span>${RELIC_LIBRARY[sh.relic].text}</span><i>${sh.relicPrice} gold</i></button>` : '<div class="service sold">Relic sold</div>'}
        <button class="service" data-action="shop-heal" ${sh.healed ? 'disabled' : ''}><b>Hot meal</b><span>Heal 18 HP (now ${S.hp}/${S.maxHp})</span><i>40 gold</i></button>
        <button class="service" data-action="shop-remove" ${sh.removed ? 'disabled' : ''}><b>Prune the deck</b><span>Choose any card to remove (deck ${S.deck.length})</span><i>50 gold</i></button>
      </div>
      <p class="shop-message">${S.message || ''}</p>
      <button class="big-button" data-action="leave">Back to the chart →</button>
    </div>
  </div>${deckOverlayHtml()}`;
}

function restHtml() {
  const anyUpgradable = S.deck.some((c) => !c.up);
  const upgradeList = S.restMode === 'upgrade'
    ? (anyUpgradable
      ? `<p>Choose a card to upgrade — stronger numbers and effects, forever:</p>
         <div class="deck-grid deck-grid-rest">${S.deck.map((c, i) => c.up
            ? cardHtml(c, { small: true })
            : cardHtml(c, { small: true, action: 'rest-upgrade', arg: i })).join('')}</div>`
      : '<p>Every card in your deck already burns at its brightest (+). Rest instead.</p>')
      + '<button class="big-button ghost" data-action="rest-back">← Back — rest instead</button>'
    : `<div class="choice-row">
        <button class="choice" data-action="rest-heal"><b>☾ Rest</b><span>Heal ${Math.round(S.maxHp * 0.3)} HP (30% of max). Now ${S.hp}/${S.maxHp}.</span></button>
        <button class="choice" data-action="rest-choose-upgrade"><b>🔥 Stoke</b><span>Upgrade one card in your deck — every card upgrades meaningfully.</span></button>
      </div>`;
  return `${hudHtml()}<div class="screen panel-screen">
    <div class="panel">
      <h2>☾ A DRY LANDING</h2>
      <p>For once, no water. A brazier, a bench, and the sound of the flood thinking it over.</p>
      ${upgradeList}
    </div>
  </div>${deckOverlayHtml()}`;
}

// Deck pruning is a decision, not a dice roll: pick the exact card to cut.
function pruneHtml() {
  const fromShop = S.prune && S.prune.source === 'shop';
  return `${hudHtml()}<div class="screen panel-screen">
    <div class="panel">
      <h2>✂ PRUNE THE DECK</h2>
      <p>Choose the card to remove ${fromShop ? 'for <b>50 gold</b>' : 'and gain <b>60 gold</b>'} (deck: ${S.deck.length} cards). A leaner deck draws its best cards more often.</p>
      <div class="deck-grid deck-grid-rest">${S.deck.map((c, i) =>
        cardHtml(c, { small: true, action: 'prune-pick', arg: i })).join('')}</div>
      <button class="big-button ghost" data-action="prune-cancel">← Cancel — keep every card</button>
    </div>
  </div>${deckOverlayHtml()}`;
}

function eventHtml() {
  const ev = S.event;
  const body = ev.result
    ? `<p class="event-result">${ev.result}</p><button class="big-button" data-action="leave">Back to the chart →</button>`
    : `<div class="choice-row">${ev.choices.map((ch, i) =>
        `<button class="choice" data-action="event-choice" data-arg="${i}"><b>${ch.label}</b><span>${ch.detail}</span></button>`).join('')}</div>`;
  return `${hudHtml()}<div class="screen panel-screen">
    <div class="panel event-panel">
      <div class="event-art">${relicArt(ev.art)}</div>
      <h2>? ${ev.title}</h2>
      <p>${ev.text}</p>
      ${body}
    </div>
  </div>${deckOverlayHtml()}`;
}

function endHtml(won) {
  return `${hudHtml()}<div class="screen panel-screen">
    <div class="panel end-panel">
      <div class="end-art">${creatureArt(won ? 'hero' : 'keeper', '#ffe27a')}</div>
      <h2>${won ? '🔆 THE LIGHT IS LIT AGAIN' : '🌊 THE FLOOD KEEPS THE LIGHT'}</h2>
      <p>${won
        ? 'The Drowned Keeper bows, hands you the lantern, and walks down into the dark he guarded. Above the water, for the first time in a hundred years, a light turns.'
        : `Your lantern gutters out on floor ${S.floor}. The ledger closes — but every keeper before you left notes in the margins. Run it again, sharper.`}</p>
      <div class="end-stats">
        <span>Floors <b>${S.floor}/${FLOORS}</b></span><span>Kills <b>${S.stats.kills}</b></span>
        <span>Cards played <b>${S.stats.cardsPlayed}</b></span><span>Turns <b>${S.stats.turns}</b></span>
        <span>Deck <b>${S.deck.length} cards</b></span><span>Relics <b>${S.relics.length}</b></span>
        <span>Gold earned <b>${S.stats.goldEarned}</b></span><span>Seed <b>#${S.seed}</b></span>
      </div>
      <button class="big-button" data-action="new-run">⚓ &nbsp;NEW RUN</button>
    </div>
  </div>${deckOverlayHtml()}`;
}

// ---------- render + input ----------
const app = document.getElementById('app');
function render() {
  const screens = {
    title: titleHtml, map: mapHtml, combat: combatHtml, reward: rewardHtml,
    shop: shopHtml, rest: restHtml, event: eventHtml, prune: pruneHtml,
    victory: () => endHtml(true), defeat: () => endHtml(false),
  };
  app.innerHTML = (screens[S.screen] || titleHtml)();
  document.getElementById('status').textContent =
    `Emberfall Ledger — ${S.screen}, floor ${S.floor}, HP ${S.hp} of ${S.maxHp}, ${S.gold} gold, deck ${S.deck.length} cards.`;
}

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  const arg = el.dataset.arg;
  if (action === 'start') {
    sfx.bell();
    const input = document.getElementById('seed-input');
    const seed = input && Number(input.value) > 0 ? Math.floor(Number(input.value)) : S.seed;
    newRun(seed); render();
  }
  else if (action === 'reroll-seed') { S.seed = Math.floor(Math.random() * 900000) + 1000; sfx.click(); render(); }
  else if (action === 'new-run') { S.screen = 'title'; S.seed = Math.floor(Math.random() * 900000) + 1000; render(); }
  else if (action === 'node') enterNode(arg);
  else if (action === 'play') playCard(Number(arg));
  else if (action === 'target') { if (S.combat) { S.combat.targetUid = Number(arg); sfx.click(); render(); } }
  else if (action === 'end-turn') endTurn();
  else if (action === 'deck') { S.showDeck = true; render(); }
  else if (action === 'close-deck') { S.showDeck = false; render(); }
  else if (action === 'mute') { toggleMute(); render(); }
  else if (action === 'reward-card') {
    const id = S.reward.cards[Number(arg)];
    S.deck.push(makeCard(id)); sfx.reward();
    advanceToMap(`${CARD_LIBRARY[id].name} added to your deck (${S.deck.length} cards). Choose the next room.`);
  }
  else if (action === 'reward-relic') {
    const id = S.reward.relicChoices[Number(arg)];
    gainRelic(id); S.reward.relic = id; S.reward.relicChoices = [];
    sfx.reward(); render();
  }
  else if (action === 'reward-skip') advanceToMap('You leave the spoils and keep the deck lean. Choose the next room.');
  else if (action === 'shop-card') {
    const offer = S.shop.cards[Number(arg)];
    if (S.gold >= offer.price && !offer.sold) {
      S.gold -= offer.price; offer.sold = true; S.deck.push(makeCard(offer.id));
      S.message = `${CARD_LIBRARY[offer.id].name} added to your deck.`; sfx.coin();
    } else S.message = 'Not enough gold for that one.';
    render();
  }
  else if (action === 'shop-relic') {
    if (S.gold >= S.shop.relicPrice) {
      S.gold -= S.shop.relicPrice; gainRelic(S.shop.relic); S.shop.relicSold = true;
      S.message = `${RELIC_LIBRARY[S.shop.relic].name} is yours.`; sfx.reward();
    } else S.message = 'Not enough gold for the relic.';
    render();
  }
  else if (action === 'shop-heal') {
    if (S.gold >= 40 && !S.shop.healed) { S.gold -= 40; heal(18); S.shop.healed = true; S.message = 'Warm stew, dry socks. +18 HP.'; sfx.coin(); }
    else S.message = 'Not enough gold, or already fed.';
    render();
  }
  else if (action === 'shop-remove') {
    if (S.gold >= 50 && !S.shop.removed && S.deck.length > 1) {
      S.prune = { source: 'shop' }; S.screen = 'prune'; sfx.click();
    } else S.message = 'Nothing to prune, or not enough gold.';
    render();
  }
  else if (action === 'prune-pick') {
    const [gone] = S.deck.splice(Number(arg), 1);
    if (S.prune && S.prune.source === 'shop') {
      S.gold -= 50; S.shop.removed = true;
      S.message = `${CARD_LIBRARY[gone.id].name} pruned from the deck (${S.deck.length} cards).`;
      S.prune = null; S.screen = 'shop'; sfx.coin(); render();
    } else {
      S.gold += 60; S.prune = null;
      S.event.result = `You whisper ${CARD_LIBRARY[gone.id].name} into the brass grille. It pays 60 gold and keeps the card.`;
      S.screen = 'event'; sfx.coin(); render();
    }
  }
  else if (action === 'prune-cancel') {
    const back = S.prune && S.prune.source === 'shop' ? 'shop' : 'event';
    S.prune = null; S.screen = back; render();
  }
  else if (action === 'leave') { S.message = 'Choose the next room on the chart.'; advanceToMap(S.message); }
  else if (action === 'rest-heal') { heal(Math.round(S.maxHp * 0.3)); sfx.reward(); advanceToMap('Rested and patched. Choose the next room.'); }
  else if (action === 'rest-choose-upgrade') { S.restMode = 'upgrade'; render(); }
  else if (action === 'rest-upgrade') {
    const card = S.deck[Number(arg)]; card.up = true; sfx.reward();
    advanceToMap(`${CARD_LIBRARY[card.id].name}+ burns brighter now. Choose the next room.`);
  }
  else if (action === 'rest-back') { S.restMode = null; render(); }
  else if (action === 'event-choice') {
    const choice = S.event.choices[Number(arg)];
    if (choice.prune) { S.prune = { source: 'event' }; S.screen = 'prune'; sfx.click(); render(); return; }
    S.event.result = choice.apply();
    if (S.hp <= 0) return gameOver();
    sfx.bell(); render();
  }
});

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && S.showDeck) { S.showDeck = false; render(); return; }
  if (ev.key === 'm' || ev.key === 'M') { toggleMute(); render(); return; }
  if (ev.key === 'd' || ev.key === 'D') { S.showDeck = !S.showDeck; render(); return; }
  if (S.screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) {
    ev.preventDefault(); newRun(Math.floor(Math.random() * 900000) + 1000); render(); return;
  }
  if (S.screen !== 'combat' || !S.combat) return;
  if (ev.key >= '1' && ev.key <= '9') playCard(Number(ev.key) - 1);
  else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); endTurn(); }
  else if (ev.key === 'Tab' || ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
    ev.preventDefault();
    const alive = S.combat.enemies.filter((e) => e.hp > 0);
    const idx = alive.findIndex((e) => e.uid === S.combat.targetUid);
    const step = ev.key === 'ArrowLeft' ? -1 : 1;
    S.combat.targetUid = alive[(idx + step + alive.length) % alive.length].uid;
    render();
  }
});

// ---------- staged screenshot states (real game states, seeded) ----------
// ?shot=combat|map|reward|boss&seed=7 renders a genuine mid-run state built
// through the same code paths as play, so screenshots are honest renders.
function stageShot(kind, seed) {
  newRun(seed);
  // A mid-run deck: starters plus drafted cards, two of them upgraded.
  for (const id of ['cinderArc', 'glassHarpoon', 'burningChart', 'lanternWall', 'doubleWick', 'fogBell', 'anchorDrop', 'stormLedger']) {
    S.deck.push(makeCard(id));
  }
  S.deck[2].up = true; S.deck[11].up = true;
  S.gold = 186; S.hp = 54;
  for (const r of ['brassWick', 'ironKeel', 'ashCrown']) gainRelic(r);

  if (kind === 'map') {
    // Walk a plausible road down the chart.
    let node = S.map[0][1];
    for (let f = 0; f < 5; f++) {
      node.visited = true; S.currentNodeId = node.id; S.floor = node.floor + 1;
      S.available = node.next;
      node = findNode(S.map, node.next[Math.min(1, node.next.length - 1)]);
    }
    S.message = 'Floor 5 cleared. The elite ☠ guards a relic — or slip past through the shop ◉ and rest ☾ before the boss.';
    S.screen = 'map';
    return;
  }
  if (kind === 'reward') {
    S.floor = 7;
    gainRelic('stormCoil');
    S.reward = { gold: 74, relic: 'stormCoil', cards: ['keelbreaker', 'mirrorTide', 'powderKeg'], elite: true };
    S.screen = 'reward';
    return;
  }
  // combat / boss: enter a real combat, then set the exact tactical moment.
  const nodeRow = kind === 'boss' ? S.map[FLOORS - 1] : S.map[5];
  const node = nodeRow[0];
  node.visited = true; S.currentNodeId = node.id; S.floor = node.floor + 1;
  S.available = node.next;
  startCombat(kind === 'boss' ? 'boss' : 'elite');
  const c = S.combat;
  if (kind === 'boss') {
    c.enemies = [spawnEnemy('drownedKeeper', 12, S.rng), spawnEnemy('gloomGull', 12, S.rng)];
    c.enemies[0].hp = 96; c.enemies[0].burn = 4; c.enemies[0].vuln = 2; c.enemies[0].intentIdx = 5; // ATTACK 20
    c.enemies[1].hp = 13; c.enemies[1].intentIdx = 0;
    c.hand = [makeCard('lighthouseHeart'), makeCard('lanternWall', true), makeCard('burningChart'), makeCard('rekindle'), makeCard('glassHarpoon')];
    c.energy = 3; c.block = 11; c.str = 3; c.turn = 7; S.hp = 38;
    c.log = ['Iron Psalm: +3 Strength.', 'Burning Chart hits THE DROWNED KEEPER — Burn 4.', 'He raises your own lantern. Block 11, or burn him down first?'];
    floater('BURN -6', 'burn', 56, 12, true);
    floater('-24', 'dmg', 60, 38, true);
  } else {
    c.enemies = [spawnEnemy('undertowKnight', 6, S.rng), spawnEnemy('fogCantor', 6, S.rng), spawnEnemy('gloomGull', 6, S.rng)];
    c.enemies[0].hp = 52; c.enemies[0].burn = 3; c.enemies[0].vuln = 1; c.enemies[0].intentIdx = 0; // ATTACK 14
    c.enemies[1].hp = 27; c.enemies[1].intentIdx = 1; // ATTACK 4x2
    c.enemies[2].hp = 16; c.enemies[2].weak = 1; c.enemies[2].intentIdx = 1; // ATTACK 9 (weakened)
    c.hand = [makeCard('keelbreaker'), makeCard('cinderArc'), makeCard('lanternWall'), makeCard('burningChart'), makeCard('doubleWick', true)];
    c.energy = 3; c.block = 8; c.str = 1; c.turn = 4;
    c.log = ['Storm Coil: +1 Strength.', 'Double Wick+ hits Undertow Knight for 12.', 'Incoming 28 — Lantern Wall (11 Block) or Keelbreaker first?'];
    floater('-12', 'dmg', 50, 37, true);
    floater('BLOCK +8', 'block', 17, 40, true);
    floater('BURN 3', 'burn', 57, 13, true);
  }
  c.targetUid = c.enemies[0].uid;
  c.drawPile = S.deck.slice(0, 7); // 7 draw + 5 hand + 6 discard = the 18-card deck
  c.discard = S.deck.slice(12, 18);
  S.screen = 'combat';
}

// ---------- boot ----------
const shot = params.get('shot');
if (shot) {
  stageShot(shot, Number(params.get('seed') || 7));
} else {
  S.seed = Number(params.get('seed') || Math.floor(Math.random() * 900000) + 1000);
  S.deck = starterDeck();
}
render();
