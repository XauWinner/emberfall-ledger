// art.js — every picture in Emberfall Ledger is drawn here as inline SVG:
// card illustrations, the keeper hero and the drowned bestiary. No image
// files, no network, and each card / enemy has its own silhouette and hue.

const CARD_SCENES = {
  jab:     '<path d="M20 55 L75 15 L62 52 L84 40 L45 66 Z" fill="#ffb35c"/><circle cx="30" cy="30" r="7" fill="#ffe27a"/>',
  tide:    '<path d="M5 45 Q25 25 45 45 T85 45 T105 45 V70 H5Z" fill="#3fa7d6"/><path d="M5 55 Q25 38 45 55 T85 55 T105 55" stroke="#bfe9ff" stroke-width="4" fill="none"/>',
  flare:   '<circle cx="50" cy="30" r="11" fill="#ffe27a"/><path d="M50 5 V16 M28 14 L36 22 M72 14 L64 22 M18 34 H30 M82 34 H70" stroke="#ffb35c" stroke-width="5" stroke-linecap="round"/><path d="M42 68 L50 44 L58 68Z" fill="#ff8a6b"/>',
  arc:     '<path d="M8 58 Q50 2 92 58" stroke="#ffb35c" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="50" cy="24" r="8" fill="#ffe27a"/><circle cx="24" cy="40" r="5" fill="#ff8a6b"/><circle cx="76" cy="40" r="5" fill="#ff8a6b"/>',
  wick:    '<rect x="30" y="34" width="12" height="30" rx="3" fill="#f4ead8"/><rect x="58" y="34" width="12" height="30" rx="3" fill="#f4ead8"/><path d="M36 18 Q44 28 36 34 Q28 28 36 18Z" fill="#ffb35c"/><path d="M64 18 Q72 28 64 34 Q56 28 64 18Z" fill="#ffe27a"/>',
  wall:    '<rect x="14" y="18" width="72" height="46" rx="5" fill="#7a5c3e"/><path d="M14 34 H86 M14 50 H86 M36 18 V34 M62 34 V50 M38 50 V64" stroke="#543d27" stroke-width="4"/><circle cx="50" cy="12" r="7" fill="#ffe27a"/>',
  chart:   '<rect x="18" y="10" width="58" height="48" rx="4" fill="#f4ead8" transform="rotate(-6 47 34)"/><path d="M26 24 H66 M26 36 H58 M26 48 H50" stroke="#8a6d4b" stroke-width="4"/><path d="M70 52 Q84 38 74 22 Q90 36 82 56 Q76 64 70 52Z" fill="#ff8a3c"/>',
  bell:    '<path d="M50 8 a20 20 0 0 1 20 20 c0 14 5 18 8 22 H22 c3-4 8-8 8-22 a20 20 0 0 1 20-20Z" fill="#f2c14e"/><circle cx="50" cy="60" r="7" fill="#c98f1f"/><path d="M18 26 q-8 12 0 24 M82 26 q8 12 0 24" stroke="#b7a6ff" stroke-width="4" fill="none"/>',
  sail:    '<path d="M50 6 L50 62 M50 10 L80 52 H50 M50 22 L26 52 H50" stroke="#f4ead8" stroke-width="5" fill="#bfe9ff"/><path d="M22 62 H82 L72 70 H32Z" fill="#7a5c3e"/>',
  compass: '<circle cx="50" cy="36" r="27" fill="#173a4d" stroke="#f2c14e" stroke-width="5"/><path d="M50 16 L57 36 L50 56 L43 36Z" fill="#ff8a6b"/><path d="M30 36 L50 30 L70 36 L50 42Z" fill="#bfe9ff"/>',
  salt:    '<circle cx="50" cy="36" r="26" fill="none" stroke="#f4ead8" stroke-width="5" stroke-dasharray="7 6"/><circle cx="50" cy="36" r="13" fill="none" stroke="#bfe9ff" stroke-width="4"/><path d="M50 22 v28 M36 36 h28" stroke="#ffe27a" stroke-width="4"/>',
  harpoon: '<path d="M14 62 L78 14" stroke="#bfe9ff" stroke-width="6" stroke-linecap="round"/><path d="M78 6 L88 20 L70 22Z" fill="#e8fbff"/><path d="M58 30 l12 2 M48 40 l12 2" stroke="#6bd5ff" stroke-width="5"/>',
  anchor:  '<circle cx="50" cy="13" r="7" fill="none" stroke="#cfd8ff" stroke-width="5"/><path d="M50 20 V58 M28 34 H72 M18 46 a32 22 0 0 0 64 0" stroke="#cfd8ff" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M14 40 l6 12 8-8 M86 40 l-6 12-8-8" fill="#cfd8ff"/>',
  spark:   '<path d="M54 4 L26 42 H46 L38 68 L76 28 H54Z" fill="#ffe27a"/><circle cx="78" cy="54" r="5" fill="#ffb35c"/><circle cx="20" cy="16" r="4" fill="#ffb35c"/>',
  rekindle:'<path d="M50 6 Q72 30 62 50 a14 14 0 0 1-24 0 Q28 30 50 6Z" fill="#ff8a3c"/><path d="M50 30 Q62 42 56 52 a7 7 0 0 1-12 0 Q40 42 50 30Z" fill="#ffe27a"/><path d="M24 66 H76" stroke="#7a5c3e" stroke-width="6" stroke-linecap="round"/>',
  bargain: '<circle cx="38" cy="30" r="15" fill="#2b2b3a"/><circle cx="33" cy="27" r="3.5" fill="#ffe27a"/><circle cx="44" cy="27" r="3.5" fill="#ffe27a"/><path d="M28 44 q10 7 20 0" stroke="#ffe27a" stroke-width="3" fill="none"/><circle cx="70" cy="48" r="13" fill="#f2c14e"/><text x="70" y="54" font-size="16" text-anchor="middle" fill="#7a5410" font-weight="bold">G</text>',
  mirror:  '<ellipse cx="50" cy="34" rx="24" ry="29" fill="#bfe9ff" stroke="#f2c14e" stroke-width="5"/><path d="M38 52 Q50 26 64 16" stroke="#ffffff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>',
  ledger:  '<rect x="24" y="8" width="52" height="56" rx="5" fill="#31456e"/><rect x="24" y="8" width="10" height="56" fill="#f2c14e"/><path d="M44 24 h22 M44 36 h22 M44 48 h14" stroke="#bfe9ff" stroke-width="4"/><path d="M66 8 L58 22 L72 18Z" fill="#ffe27a"/>',
  keel:    '<path d="M12 18 H88 L66 52 H34Z" fill="#8a5a3b"/><path d="M50 52 V68 M34 62 H66" stroke="#5b3a24" stroke-width="6"/><path d="M22 30 H78" stroke="#ffb35c" stroke-width="5"/>',
  keg:     '<rect x="28" y="16" width="44" height="48" rx="10" fill="#8a5a3b"/><path d="M28 30 H72 M28 50 H72" stroke="#543d27" stroke-width="5"/><path d="M50 16 Q58 4 70 8" stroke="#f4ead8" stroke-width="4" fill="none"/><circle cx="72" cy="9" r="5" fill="#ffe27a"/>',
  psalm:   '<path d="M36 64 V20 l30-8 v42" stroke="#cfd8ff" stroke-width="6" fill="none"/><circle cx="28" cy="64" r="9" fill="#cfd8ff"/><circle cx="58" cy="54" r="9" fill="#ffe27a"/><path d="M20 14 q6-8 12 0 M74 22 q6-8 12 0" stroke="#b7a6ff" stroke-width="4" fill="none"/>',
  dawn:    '<circle cx="50" cy="46" r="17" fill="#ffe27a"/><path d="M8 62 H92" stroke="#3fa7d6" stroke-width="6" stroke-linecap="round"/><path d="M50 12 V22 M24 22 l7 7 M76 22 l-7 7" stroke="#ffb35c" stroke-width="5" stroke-linecap="round"/>',
  heart:   '<path d="M50 64 C16 42 22 12 40 12 c7 0 10 4 10 8 0-4 3-8 10-8 18 0 24 30-10 52Z" fill="#ff5470"/><path d="M50 26 Q60 38 54 48 a6 6 0 0 1-9-2 Q42 38 50 26Z" fill="#ffe27a"/>',
  lens:    '<circle cx="44" cy="32" r="22" fill="#bfe9ff" opacity=".85"/><circle cx="44" cy="32" r="22" fill="none" stroke="#f2c14e" stroke-width="6"/><path d="M60 48 L82 66" stroke="#f2c14e" stroke-width="8" stroke-linecap="round"/>',
  feather: '<path d="M72 6 Q30 14 24 56 Q52 52 72 6Z" fill="#f4ead8"/><path d="M70 10 Q44 34 26 62" stroke="#c9b896" stroke-width="4" fill="none"/>',
  coil:    '<path d="M24 58 a13 13 0 0 1 26 0 a13 13 0 0 0 26 0" stroke="#6bd5ff" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M50 8 L36 32 H48 L42 50 L64 24 H52Z" fill="#ffe27a"/>',
  crown:   '<path d="M14 54 L22 24 L38 42 L50 16 L62 42 L78 24 L86 54Z" fill="#f2c14e"/><rect x="14" y="54" width="72" height="9" rx="3" fill="#c98f1f"/><circle cx="50" cy="46" r="5" fill="#ff5470"/>',
};

export function cardArt(key) {
  const scene = CARD_SCENES[key] || CARD_SCENES.flare;
  return `<svg viewBox="0 0 100 72" class="card-art-svg" aria-hidden="true">${scene}</svg>`;
}

export function relicArt(key) {
  return `<svg viewBox="0 0 100 72" class="relic-art-svg" aria-hidden="true">${CARD_SCENES[key] || CARD_SCENES.flare}</svg>`;
}

// ---- creatures: one silhouette each, glowing eyes, hue-tinted rim light ----
const CREATURES = {
  // The keeper: a hooded oilskin cloak, face in lantern-shadow, one warm
  // light carried against the flood. No face, no smile — just the light.
  hero: `<path d="M72 198 L80 112 Q82 92 92 84 L100 30 L108 84 Q118 92 120 112 L128 198 L112 190 L100 198 L88 190Z" fill="#1f3a4d"/>
    <path d="M80 112 L58 152 M120 112 L142 128" stroke="#1f3a4d" stroke-width="15" stroke-linecap="round"/>
    <path d="M100 30 Q76 44 78 76 Q79 96 100 100 Q121 96 122 76 Q124 44 100 30Z" fill="#2a4d63"/>
    <ellipse cx="100" cy="72" rx="16" ry="19" fill="#0b1c2a"/>
    <circle cx="93" cy="70" r="2.8" fill="#ffd76b"/><circle cx="107" cy="70" r="2.8" fill="#ffd76b"/>
    <path d="M82 96 q18 10 36 0 l-3 14 q-15 7-30 0Z" fill="#c9502e"/>
    <path d="M84 132 h32" stroke="#f2c14e" stroke-width="5"/>
    <circle cx="100" cy="132" r="5" fill="none" stroke="#ffe27a" stroke-width="3"/>
    <path d="M88 150 q-4 24 2 40 M112 150 q4 24-2 40" stroke="#16293a" stroke-width="5" fill="none"/>
    <circle cx="152" cy="142" r="30" fill="#ffe27a" opacity=".16"/>
    <path d="M142 128 q10-10 20 0" stroke="#8a6d4b" stroke-width="4" fill="none"/>
    <rect x="138" y="128" width="28" height="36" rx="6" fill="#22344d" stroke="#f2c14e" stroke-width="4"/>
    <path d="M152 136 Q160 146 155 154 a6 6 0 0 1-6 0 Q144 146 152 136Z" fill="#ffe27a"/>
    <path d="M80 198 h16 M104 198 h16" stroke="#101f2e" stroke-width="9" stroke-linecap="round"/>`,
  eel: `<path d="M18 150 Q60 96 96 128 Q132 160 168 92 Q182 64 162 52 Q142 42 132 66" fill="none" stroke="HUE" stroke-width="30" stroke-linecap="round"/>
    <circle cx="140" cy="58" r="5" fill="#10222b"/><path d="M128 76 q14 8 26 2" stroke="#10222b" stroke-width="4" fill="none"/>
    <path d="M52 118 l-12-20 M92 132 l-6-24 M132 126 l4-24" stroke="HUE" stroke-width="8" stroke-linecap="round" opacity=".7"/>`,
  kelp: `<path d="M100 196 Q84 130 100 84 Q114 44 96 16" fill="none" stroke="HUE" stroke-width="17" stroke-linecap="round"/>
    <path d="M100 120 Q58 104 40 70 M102 96 Q146 84 162 48" fill="none" stroke="HUE" stroke-width="13" stroke-linecap="round"/>
    <circle cx="96" cy="34" r="19" fill="#173a2a"/><circle cx="89" cy="32" r="4" fill="#d8ffb0"/><circle cx="103" cy="32" r="4" fill="#d8ffb0"/>
    <path d="M86 46 q10 6 20 0" stroke="#d8ffb0" stroke-width="3.4" fill="none"/>
    <path d="M66 150 q-18 10-8 26 M134 150 q18 10 8 26" stroke="HUE" stroke-width="10" fill="none" stroke-linecap="round" opacity=".75"/>`,
  gull: `<ellipse cx="100" cy="122" rx="46" ry="40" fill="#e8ecff"/>
    <path d="M62 104 Q14 70 8 30 Q52 40 76 82Z" fill="#aebaff"/><path d="M138 104 Q186 70 192 30 Q148 40 124 82Z" fill="#aebaff"/>
    <circle cx="100" cy="76" r="27" fill="#f4f6ff"/><path d="M100 84 L132 96 L100 104Z" fill="#f2c14e"/>
    <circle cx="90" cy="72" r="4.6" fill="#223"/><circle cx="112" cy="72" r="4.6" fill="#223"/>
    <path d="M80 62 l18 6 M120 62 l-18 6" stroke="#223" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M86 162 v22 M114 162 v22" stroke="#f2c14e" stroke-width="6" stroke-linecap="round"/>`,
  revenant: `<path d="M66 196 L74 104 Q76 78 100 78 Q124 78 126 104 L134 196Z" fill="#5b3a2e"/>
    <path d="M74 112 L40 148 M126 112 L162 140" stroke="#5b3a2e" stroke-width="16" stroke-linecap="round"/>
    <circle cx="100" cy="56" r="27" fill="#c96f4a"/><path d="M73 52 a27 24 0 0 1 54 0 l-8-22 H81Z" fill="#3a3f4d"/>
    <circle cx="90" cy="56" r="4.6" fill="#ffe27a"/><circle cx="110" cy="56" r="4.6" fill="#ffe27a"/>
    <path d="M86 72 h28 M92 72 v8 M100 72 v8 M108 72 v8" stroke="#2b1c14" stroke-width="3.6"/>
    <path d="M84 116 h32 M84 138 h32" stroke="HUE" stroke-width="6" opacity=".8"/>`,
  barnacle: `<path d="M34 196 Q26 110 66 76 Q100 48 134 76 Q174 110 166 196Z" fill="#6e5a33"/>
    <circle cx="72" cy="118" r="21" fill="#8a713f"/><circle cx="128" cy="104" r="17" fill="#8a713f"/><circle cx="104" cy="148" r="24" fill="#7d6536"/>
    <circle cx="72" cy="118" r="9" fill="#2b2110"/><circle cx="128" cy="104" r="7" fill="#2b2110"/><circle cx="104" cy="148" r="10" fill="#2b2110"/>
    <circle cx="72" cy="118" r="3.6" fill="#ffe27a"/><circle cx="128" cy="104" r="3" fill="#ffe27a"/>
    <path d="M40 84 Q100 40 160 84" stroke="HUE" stroke-width="9" fill="none" stroke-dasharray="12 9"/>`,
  cantor: `<path d="M70 196 L82 96 Q86 70 100 70 Q114 70 118 96 L130 196Z" fill="#3d3566"/>
    <circle cx="100" cy="50" r="24" fill="#d9d2ff"/><path d="M76 46 a24 24 0 0 1 48 0 l6-26 q-30-14-60 0Z" fill="#241f45"/>
    <ellipse cx="100" cy="60" rx="7" ry="10" fill="#241f45"/>
    <circle cx="90" cy="46" r="3.6" fill="#241f45"/><circle cx="110" cy="46" r="3.6" fill="#241f45"/>
    <path d="M82 110 L46 88 M118 110 L156 84" stroke="#3d3566" stroke-width="14" stroke-linecap="round"/>
    <circle cx="42" cy="82" r="8" fill="HUE" opacity=".85"/><circle cx="160" cy="78" r="8" fill="HUE" opacity=".85"/>
    <path d="M88 140 q12 8 24 0 M88 162 q12 8 24 0" stroke="HUE" stroke-width="5" fill="none"/>`,
  angler: `<ellipse cx="98" cy="128" rx="62" ry="46" fill="#1d4e63"/>
    <path d="M40 128 Q14 104 18 76 Q44 92 52 116Z" fill="#2a6b87"/><path d="M150 110 Q184 96 188 66 Q160 80 146 100Z" fill="#2a6b87"/>
    <path d="M96 84 Q104 44 138 34" stroke="#2a6b87" stroke-width="7" fill="none"/>
    <circle cx="142" cy="34" r="12" fill="#ffe27a"/><circle cx="142" cy="34" r="22" fill="#ffe27a" opacity=".2"/>
    <circle cx="78" cy="114" r="6" fill="#d8f6ff"/><circle cx="122" cy="114" r="6" fill="#d8f6ff"/>
    <path d="M62 148 q36 20 72 0 l-8 14-10-10-10 12-10-12-10 12-10-12-8 10Z" fill="#e8fbff"/>`,
  knight: `<path d="M64 196 L72 108 Q74 82 100 82 Q126 82 128 108 L136 196Z" fill="#4d2436"/>
    <path d="M72 114 L36 150 M128 114 L158 96" stroke="#4d2436" stroke-width="17" stroke-linecap="round"/>
    <path d="M158 96 L186 40" stroke="#cfd8ff" stroke-width="9" stroke-linecap="round"/>
    <path d="M146 108 l18-14" stroke="#f2c14e" stroke-width="7" stroke-linecap="round"/>
    <path d="M74 78 a26 30 0 0 1 52 0 v14 H74Z" fill="#6e7a99"/>
    <path d="M82 66 h36" stroke="#141a2a" stroke-width="8" stroke-linecap="round"/>
    <circle cx="91" cy="66" r="3.4" fill="#ff5470"/><circle cx="109" cy="66" r="3.4" fill="#ff5470"/>
    <path d="M100 40 q-4-24 18-32 q-2 20-18 32Z" fill="HUE"/>
    <circle cx="100" cy="126" r="13" fill="none" stroke="HUE" stroke-width="5"/>`,
  leviathan: `<path d="M16 168 Q30 92 92 74 Q160 56 182 116 Q192 156 160 182 Q90 204 16 168Z" fill="#6e4426"/>
    <path d="M60 84 Q66 48 92 40 Q90 70 76 86Z M104 74 Q118 42 142 40 Q132 66 118 78Z" fill="#ffb35c"/>
    <circle cx="88" cy="52" r="7" fill="#ffe27a"/><circle cx="130" cy="52" r="7" fill="#ffe27a"/>
    <circle cx="66" cy="118" r="7" fill="#ffe9c9"/><circle cx="140" cy="112" r="7" fill="#ffe9c9"/>
    <path d="M52 156 q50 24 100 0 l-10 16-12-12-12 14-12-14-12 14-12-14-12 12Z" fill="#fff3dd"/>
    <path d="M30 130 q-16 8-10 26 M172 140 q16 8 10 26" stroke="#8a5a3b" stroke-width="11" fill="none" stroke-linecap="round"/>`,
  // THE DROWNED KEEPER: not the hero grown tall — a coral-crowned revenant
  // in a torn robe, barnacled, dragging a cracked lantern that burns green.
  keeper: `<path d="M52 200 L62 108 Q64 80 84 72 L100 60 L116 72 Q136 80 138 108 L148 200 L132 186 L118 200 L104 184 L90 200 L76 186 L64 200Z" fill="#14263a"/>
    <path d="M64 112 Q34 128 26 164 M136 112 Q164 124 170 150" stroke="#14263a" stroke-width="17" stroke-linecap="round" fill="none"/>
    <path d="M26 164 q-8 14 4 22 M34 160 q-2 16 10 20" stroke="#1d4e63" stroke-width="7" fill="none" stroke-linecap="round"/>
    <ellipse cx="100" cy="58" rx="21" ry="25" fill="#0a1626"/>
    <path d="M78 44 Q70 18 52 10 M84 38 Q84 12 70 2 M100 34 Q102 8 92 0 M116 38 Q120 12 132 4 M122 44 Q132 20 148 14" stroke="#e07856" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M62 22 l-10-4 M76 16 l-6-10 M126 18 l8-8 M140 26 l11-2" stroke="#ffb35c" stroke-width="5" stroke-linecap="round"/>
    <circle cx="90" cy="56" r="4.4" fill="#7dffc4"/><circle cx="110" cy="56" r="4.4" fill="#7dffc4"/>
    <path d="M88 74 q12 8 24 0 l-4 10 h-16Z" fill="#0a1626"/>
    <path d="M92 76 v7 M100 78 v7 M108 76 v7" stroke="#b9c9d9" stroke-width="3"/>
    <circle cx="76" cy="130" r="8" fill="#2a4d63"/><circle cx="124" cy="148" r="9" fill="#2a4d63"/><circle cx="94" cy="166" r="7" fill="#2a4d63"/>
    <circle cx="76" cy="130" r="3" fill="#0a1626"/><circle cx="124" cy="148" r="3.4" fill="#0a1626"/>
    <path d="M82 104 q18 10 36 0" stroke="#7dffc4" stroke-width="4" fill="none" opacity=".7"/>
    <circle cx="172" cy="166" r="27" fill="#7dffc4" opacity=".13"/>
    <rect x="157" y="148" width="30" height="38" rx="6" fill="#0d1a2a" stroke="#5b7186" stroke-width="4" transform="rotate(9 172 167)"/>
    <circle cx="172" cy="167" r="9" fill="#7dffc4" opacity=".85"/>
    <path d="M162 150 l8 12 l-6 8 l10 14" stroke="#d8f6ff" stroke-width="2.6" fill="none"/>`,
};

export function creatureArt(key, hue = '#ffe27a') {
  const body = (CREATURES[key] || CREATURES.eel).split('HUE').join(hue);
  // A soft ground shadow under every figure so they stand IN the flood,
  // not pasted on it.
  const shadow = '<ellipse cx="100" cy="197" rx="64" ry="9" fill="#000" opacity=".38"/>';
  return `<svg viewBox="0 0 200 205" class="creature-svg" aria-hidden="true">${shadow}${body}</svg>`;
}

// The stage itself: the inverted lighthouse interior — arched windows, the
// spiral stair winding down, a broken light-beam and flood waves. Pure SVG
// silhouette, stretched behind the combatants so the middle band has depth.
export function stageBackdrop() {
  return `<svg class="stage-backdrop" viewBox="0 0 1280 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <polygon points="120,40 640,300 640,380 120,150" fill="#ffe27a" opacity=".05"/>
    <polygon points="1160,30 700,290 700,360 1160,130" fill="#7dffc4" opacity=".04"/>
    <g fill="#0a1e38" opacity=".85">
      <path d="M60 520 V180 a55 70 0 0 1 110 0 V520Z"/><path d="M1110 520 V180 a55 70 0 0 1 110 0 V520Z"/>
      <path d="M330 520 V240 a42 54 0 0 1 84 0 V520Z"/><path d="M866 520 V240 a42 54 0 0 1 84 0 V520Z"/>
    </g>
    <g fill="#bfe9ff" opacity=".10">
      <path d="M78 520 V196 a37 52 0 0 1 74 0 V520Z"/><path d="M1128 520 V196 a37 52 0 0 1 74 0 V520Z"/>
      <path d="M344 520 V252 a28 40 0 0 1 56 0 V520Z"/><path d="M880 520 V252 a28 40 0 0 1 56 0 V520Z"/>
    </g>
    <g stroke="#2c4d78" stroke-width="13" fill="none" opacity=".8" stroke-linecap="round">
      <path d="M180 470 Q420 400 640 448 Q880 500 1100 430"/>
      <path d="M240 396 Q460 332 660 374 Q860 416 1040 356"/>
      <path d="M310 326 Q500 272 670 306 Q840 340 980 290"/>
    </g>
    <g stroke="#57d9a3" stroke-width="5" fill="none" opacity=".35" stroke-linecap="round">
      <path d="M0 492 Q90 472 180 492 T360 492 T540 492 T720 492 T900 492 T1080 492 T1280 492"/>
      <path d="M0 514 Q110 496 220 514 T440 514 T660 514 T880 514 T1100 514 T1280 514"/>
    </g>
    <g fill="#ffe27a" opacity=".5">
      <circle cx="255" cy="120" r="3"/><circle cx="520" cy="80" r="2.4"/><circle cx="760" cy="110" r="3"/>
      <circle cx="1010" cy="86" r="2.4"/><circle cx="640" cy="160" r="2"/><circle cx="420" cy="190" r="2"/>
    </g>
  </svg>`;
}
