// ============================================================
// Original cartoon artwork, drawn as inline SVG by code.
//
// One function draws the character everywhere (vasu / vasuHead), so his
// face, hair, beard and blazer stay identical across every scene.
// Colours come from CSS classes (see "art palette" in site.css), so the
// night workshop theme recolours the scenery without new assets.
//
// No inline style attributes (the CSP forbids them); everything animated
// is addressed by class and only transform/opacity/stroke-dashoffset move.
// ============================================================

const r1 = (n) => Math.round(n * 10) / 10;
const lerp = (a, b, t) => [r1(a[0] + (b[0] - a[0]) * t), r1(a[1] + (b[1] - a[1]) * t)];

// ---------------------------------------------------------------- hair
// Curly hair is a cloud of overlapping circles: draw every circle with a
// thick ink stroke, then the same circles filled on top. The result is one
// outlined silhouette with a bumpy, hand-drawn edge.
const HAIR = [
  [67, 66, 7], [66, 55, 9], [134, 52, 10], [135, 64, 7],
  [72, 40, 12], [84, 27, 13], [97, 20, 14], [111, 19, 14], [124, 26, 13], [134, 38, 11],
  [88, 36, 13], [103, 31, 14], [118, 34, 12], [77, 49, 8], [128, 46, 9],
  [86, 49, 7], [97, 46, 8], [109, 45, 8.5], [120, 48, 8], [129, 55, 6], [114, 54, 5]
];
const CURLS = [[73, 38], [85, 25], [98, 18], [112, 17], [125, 24], [91, 33], [106, 29], [120, 33], [80, 46], [96, 44], [109, 43], [121, 46], [133, 38], [66, 54]];

function hair() {
  const circles = (cls) => HAIR.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
  const curls = CURLS.map(([x, y]) => `<path d="M${x - 4} ${y + 2}q1-6 7-4"/>`).join('');
  return `<g class="hair-o">${circles()}</g><g class="hr">${circles()}</g><g class="hair-c">${curls}</g>`;
}

// ---------------------------------------------------------------- face
const MOUTHS = {
  smile: '<g class="v-m v-m--smile"><path class="mouth-f o2" d="M90 105.5q10 2.4 20 -.6q-3 8.6-10.4 8.8q-7.4-.2-9.6-8.2z"/><path class="tooth" d="M91.6 106.4q8.6 1.8 16.8-.4l-.8 2.6q-7.6 1.4-15 0z"/></g>',
  grin: '<g class="v-m v-m--grin"><path class="mouth-f o2" d="M88 103.5h24q-2 13-12 13.5q-10-.5-12-13.5z"/><path class="tooth" d="M90.5 104.5h19l-1 3.6h-17z"/></g>',
  o: '<ellipse class="v-m v-m--o mouth-f o2" cx="100" cy="109" rx="4.6" ry="5.8"/>',
  think: '<path class="v-m v-m--think mouth-l" d="M94 109q7-3.5 14-1"/>',
  sorry: '<path class="v-m v-m--sorry mouth-l" d="M92 111.5q8-6 16 0"/>'
};

/** The head, centred on (100, 75) in a 200 × 300 character box. The inner
 *  group carries a slight natural tilt (as in the photograph); .v-head stays
 *  free for the CSS bob. */
function head() {
  return `<g class="v-head"><g transform="rotate(-4 100 120)">
  <ellipse class="sk o" cx="67.5" cy="80" rx="6" ry="9.5"/><ellipse class="sk o" cx="132.5" cy="80" rx="6" ry="9.5"/>
  <path class="sk o" d="M69 64Q69 31 100 31Q131 31 131 64L131.5 88Q130 118 100 126Q70 118 68.5 88Z"/>
  
  <path class="bd o" d="M68.5 80L70 95Q75 116 92 122L100 124.5L108 122Q125 116 130 95L131.5 80Q129 92 124 96.5Q113 94.5 100 96.5Q87 94.5 76 96.5Q71 92 68.5 80Z"/>
  
  <ellipse class="sk" cx="100" cy="108.5" rx="11.5" ry="6"/>
  ${Object.values(MOUTHS).join('')}
  <path class="hr o2" d="M84.5 102.5Q91 96.5 100 99.5Q109 96.5 115.5 102.5Q108.5 101.6 100 102.2Q91.5 101.6 84.5 102.5Z"/>
  <path class="nose" d="M101.5 74q-4 9.5-2.8 14.2q3.2 2.6 8.2-.2"/>
  <g class="v-eyes">
    <g class="v-eye"><ellipse class="eye o2" cx="88" cy="74" rx="6.2" ry="6.8"/><g class="v-pupil"><circle class="ink" cx="89.2" cy="75" r="3.6"/><circle class="eye" cx="90.6" cy="73.4" r="1.4"/></g><path class="sk v-lid" d="M80 64h16v6q-8-2.6-16 0z"/><path class="lid" d="M81.4 70.4q6.6-3.2 13.2 0"/><path class="nose" d="M82 83.5q6 2.4 12 0"/></g>
    <g class="v-eye"><ellipse class="eye o2" cx="112" cy="74" rx="6.2" ry="6.8"/><g class="v-pupil"><circle class="ink" cx="111.2" cy="75" r="3.6"/><circle class="eye" cx="112.6" cy="73.4" r="1.4"/></g><path class="sk v-lid" d="M104 64h16v6q-8-2.6-16 0z"/><path class="lid" d="M105.4 70.4q6.6-3.2 13.2 0"/><path class="nose" d="M106 83.5q6 2.4 12 0"/></g>
  </g>
  <g class="v-brows"><path class="v-brow v-brow--l brow" d="M78.5 59.5q8-5.6 17.5-2.4"/><path class="v-brow v-brow--r brow" d="M104 56.6q9-3.6 17.5 1.8"/></g>
  ${hair()}
</g></g>`;
}

// ---------------------------------------------------------------- body + arms
// Arms are "rubber hose" tubes: shoulder → bend → hand, stroked twice
// (ink, then blazer) so a pose is just three points.
const POSES = {
  rest: { l: [[57, 158], [44, 198], [50, 236]], r: [[143, 158], [156, 198], [150, 236]] },
  wave: { l: [[57, 158], [44, 198], [50, 236]], r: [[143, 158], [182, 136], [180, 92]] },
  lever: { l: [[57, 158], [44, 198], [50, 236]], r: [[143, 158], [184, 182], [214, 166]] },
  type: { l: [[57, 158], [46, 200], [78, 214]], r: [[143, 158], [154, 200], [122, 214]] },
  point: { l: [[57, 158], [44, 198], [50, 236]], r: [[143, 158], [184, 150], [218, 126]] },
  letter: { l: [[57, 158], [40, 196], [76, 190]], r: [[143, 158], [182, 136], [180, 92]] },
  chin: { l: [[57, 158], [44, 198], [50, 236]], r: [[143, 158], [150, 196], [118, 138]] }
};

function arm(side, [s, e, h]) {
  const d = `M${s[0]} ${s[1]}Q${e[0]} ${e[1]} ${h[0]} ${h[1]}`;
  const cuff = lerp(e, h, 0.82);
  return `<g class="v-arm v-arm--${side}"><path class="arm-o" d="${d}"/><path class="arm-f" d="${d}"/><circle class="sh o2" cx="${cuff[0]}" cy="${cuff[1]}" r="8"/><circle class="sk o" cx="${h[0]}" cy="${h[1]}" r="9.5"/><ellipse class="sk o2" cx="${r1(h[0] + (side === 'l' ? 7 : -7))}" cy="${r1(h[1] - 5)}" rx="3.4" ry="5"/></g>`;
}

function body() {
  return `<g class="v-legs"><path class="pa o" d="M60 248L98 248L96 290L64 290Z"/><path class="pa o" d="M102 248L140 248L136 290L104 290Z"/><ellipse class="shoe o" cx="78" cy="293" rx="21" ry="7.5"/><ellipse class="shoe o" cx="122" cy="293" rx="21" ry="7.5"/></g>
  <g class="v-torso">
  <rect class="sk-sh o2" x="90" y="118" width="20" height="26"/>
  <path class="bz o" d="M58 150Q100 136 142 150Q158 158 156 182L150 252L50 252L44 182Q42 158 58 150Z"/>
  <path class="sh o2" d="M86 141L100 190L114 141Q100 147 86 141Z"/>
  <path class="sh o2" d="M87 139L80 153L97 157Z"/><path class="sh o2" d="M113 139L120 153L103 157Z"/>
  <path class="bz-sh o2" d="M85 143L100 197L85 179L74 153Z"/><path class="bz-sh o2" d="M115 143L100 197L115 179L126 153Z"/>
  <circle class="ink" cx="100" cy="214" r="3"/><circle class="ink" cx="100" cy="234" r="3"/>
  </g>`;
}

/**
 * Full cartoon Vasu in his own 200 × 300 coordinate box (nested <svg>), so
 * CSS transform origins are stable wherever a scene places him.
 * @param {{x:number,y:number,w?:number,pose?:keyof POSES,mood?:string,cls?:string,id?:string}} o
 */
export function vasuHuman({ x, y, w = 200, pose = 'rest', mood = 'smile', cls = '', id = '', prop = '' }) {
  const p = POSES[pose];
  const h = r1((w * 300) / 260);
  return `<svg class="vasu vasu--${pose} ${cls}" data-mood="${mood}"${id ? ` id="${id}"` : ''} x="${x}" y="${y}" width="${w}" height="${h}" viewBox="-30 0 260 300" overflow="visible" aria-hidden="true"><g class="v-all">${body()}${prop}${arm('l', p.l)}${arm('r', p.r)}${head()}</g></svg>`;
}

/** Head-and-shoulders mini Vasu (logo, assistant avatar). */
export function vasuHeadHuman({ size = 48, mood = 'smile', cls = '', label = '' } = {}) {
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="vasu vasu--mini ${cls}" data-mood="${mood}" width="${size}" height="${size}" viewBox="46 4 108 132" ${a11y}><g class="v-all">${head()}<g class="v-dots"><circle cx="138" cy="22" r="4"/><circle cx="148" cy="12" r="3"/><circle cx="154" cy="4" r="2"/></g></g></svg>`;
}

// ---------------------------------------------------------------- shared props
const gear = (cx, cy, r, teeth, cls = '') => {
  const pts = [];
  for (let i = 0; i < teeth * 2; i++) {
    const a = (Math.PI * i) / teeth;
    const rr = i % 2 ? r : r + r * 0.22;
    const a1 = a - Math.PI / (teeth * 2.6);
    const a2 = a + Math.PI / (teeth * 2.6);
    pts.push(`${r1(cx + rr * Math.cos(a1))} ${r1(cy + rr * Math.sin(a1))}`, `${r1(cx + rr * Math.cos(a2))} ${r1(cy + rr * Math.sin(a2))}`);
  }
  return `<g class="gear ${cls}"><path class="mu o" d="M${pts.join('L')}Z"/><circle class="cr o2" cx="${cx}" cy="${cy}" r="${r1(r * 0.38)}"/><circle class="ink" cx="${cx}" cy="${cy}" r="${r1(r * 0.12)}"/></g>`;
};
const doc = (x, y, cls = '') => `<g class="${cls}"><rect class="pp o2" x="${x}" y="${y}" width="34" height="42" rx="2"/><path class="rule-l" d="M${x + 6} ${y + 10}h22M${x + 6} ${y + 17}h22M${x + 6} ${y + 24}h14"/><path class="tick" d="M${x + 19} ${y + 33}l4 4l8-9"/></g>`;

// ---------------------------------------------------------------- hero: the workshop
// Layout (viewBox 1000 × 640): Vasu works a lever on the left, the machine
// sits on the bench in the middle with a tangle of yarn in its hopper, and
// tidy, checked documents leave on a conveyor to the right.
// ---------------------------------------------------------------- mascots
// Pip (a cheeky squirrel) and Bolt (an earnest dachshund). Both are drawn with
// their feet at (0, 0), facing right, so CSS can move, flip and squash them.
export const PIP = `<g class="pip"><path class="sq-tail o" d="M-8 -12q-46-6-40-52q6-30 34-22q-22 8-16 28q6 22 22 34z"/>
<ellipse class="sq o" cx="4" cy="-22" rx="14" ry="18"/><ellipse class="sq-lt" cx="9" cy="-18" rx="7" ry="11"/>
<path class="sq o2" d="M6 -56l2 -12l8 10z"/><circle class="sq o" cx="14" cy="-46" r="13"/>
<ellipse class="eye o2" cx="19" cy="-49" rx="5" ry="6"/><circle class="ink" cx="21" cy="-48" r="2.6"/>
<circle class="ink" cx="27" cy="-42" r="2.6"/><path class="lid" d="M14 -37q6 4 11 0"/>
<g class="run-legs"><ellipse class="sq-dk o2 leg-a" cx="-2" cy="-3" rx="7" ry="4"/><ellipse class="sq-dk o2 leg-b" cx="12" cy="-3" rx="7" ry="4"/></g></g>`;
export const BOLT = `<g class="bolt"><g class="a-dog-tail"><path class="dog o2" d="M-48 -34q-18-14-24-34q12 6 28 26z"/></g>
<g class="run-legs"><rect class="dog-dk o2 leg-a" x="-40" y="-16" width="10" height="16" rx="4"/><rect class="dog-dk o2 leg-b" x="-26" y="-16" width="10" height="16" rx="4"/>
<rect class="dog-dk o2 leg-a" x="24" y="-16" width="10" height="16" rx="4"/><rect class="dog-dk o2 leg-b" x="38" y="-16" width="10" height="16" rx="4"/></g>
<ellipse class="dog o" cx="0" cy="-28" rx="54" ry="17"/><ellipse class="dog-lt" cx="0" cy="-20" rx="36" ry="6"/>
<g class="bolt-head"><path class="dog o" d="M40 -40q4-26 30-24q20 2 30 18q6 10-4 14q-16 4-36 2q-18-2-20-10z"/>
<ellipse class="ink" cx="100" cy="-46" rx="6" ry="5"/>
<g class="bolt-eyes"><ellipse class="eye o2" cx="70" cy="-52" rx="6" ry="7"/><circle class="ink" cx="72" cy="-51" r="3"/></g>
<path class="dog-dk o" d="M56 -60q-16 0-16 26q8 8 14 0q6-12 2-26z"/></g>
<text class="bang" x="62" y="-78">!</text></g>`;
function chase() {
  return `<g class="chase">
  <g class="peek"><circle class="eye o2" cx="790" cy="506" r="5"/><circle class="eye o2" cx="803" cy="506" r="5"/><circle class="ink" cx="792" cy="507" r="2.4"/><circle class="ink" cx="805" cy="507" r="2.4"/></g>
  <g class="a-bolt">${BOLT}</g>
  <g class="a-pip">${PIP}</g>
  <g class="dust"><circle cx="0" cy="-4" r="9"/><circle cx="-14" cy="-8" r="6"/><circle cx="-24" cy="-3" r="4"/></g>
</g>`;
}
export function heroScene() {
  // A tangled scribble: out-of-phase loops, so it reads as a knot.
  let yarn = 'M540 300';
  for (let i = 1; i <= 52; i++) {
    const t = (i / 52) * Math.PI * 7;
    yarn += `L${r1(540 + 46 * Math.cos(t) * Math.sin(t * 0.7 + 1) + 14 * Math.sin(t * 3.1))} ${r1(262 + 26 * Math.sin(t * 1.3) + 12 * Math.cos(t * 2.3))}`;
  }
  const stars = [[120, 96], [180, 132], [226, 90], [276, 160], [150, 196]].map(([x, y]) => `<path class="star a-twinkle" d="M${x} ${y - 6}l1.6 4.4l4.4 1.6l-4.4 1.6l-1.6 4.4l-1.6-4.4l-4.4-1.6l4.4-1.6z"/>`).join('');
  const planks = Array.from({ length: 10 }, (_, i) => `<path d="M${i * 120 - 20} 600l-40 40"/>`).join('');
  const holes = Array.from({ length: 6 }, (_, r) => Array.from({ length: 11 }, (_, c) => `<circle cx="${662 + c * 26}" cy="${92 + r * 26}" r="2.4"/>`).join('')).join('');
  return `<svg class="scene__art" viewBox="0 0 1000 640" preserveAspectRatio="xMinYMax slice" role="group" aria-labelledby="hero-art-title">
<title id="hero-art-title">Cartoon Vasu in his workshop, working the lever of a machine that takes in a tangled ball of yarn and sends out neat, checked documents along a conveyor.</title>
<defs><pattern id="wallpaper" width="44" height="44" patternUnits="userSpaceOnUse"><rect class="wall" width="44" height="44"/><path class="wall-2" d="M0 0h10v44H0z"/><circle class="wall-dot" cx="27" cy="22" r="2.2"/></pattern><radialGradient id="wash" cx="45%" cy="40%" r="75%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#3a1f10" stop-opacity=".28"/></radialGradient><radialGradient id="lampglow" cx=".5" cy="0" r="1"><stop offset="0" class="glow-0"/><stop offset="1" class="glow-1"/></radialGradient></defs>
<rect width="1000" height="640" fill="url(#wallpaper)"/>
<g class="s-window">
  <rect class="wd o" x="84" y="58" width="236" height="200" rx="6"/>
  <rect class="sky" x="98" y="72" width="208" height="172"/>
  <g class="s-day"><circle class="sun" cx="248" cy="118" r="24"/><g class="a-cloud"><path class="cloud o2" d="M120 178q0-16 18-14q8-14 24-6q16-4 18 12q12 2 10 12h-70q-6-2 0-4z"/></g></g>
  <g class="s-night"><circle class="moon" cx="246" cy="112" r="22"/><circle class="sky" cx="258" cy="104" r="18"/>${stars}</g>
  <path class="wd o2" d="M202 72v172M98 158h208"/>
  <rect class="wd o" x="74" y="252" width="256" height="16" rx="3"/>
</g>
<g class="s-peg"><rect class="peg o" x="644" y="74" width="290" height="170" rx="6"/><g class="peg-h">${holes}</g>
  <path class="tool o2" d="M676 104h18v12h-5v70h-8v-70h-5z"/>
  <path class="tool-r o2" d="M732 100q-12 0-14 14l10 8v62q4 6 8 0v-62l10-8q-2-14-14-14l2 14h-4z"/>
  <path class="tool o2" d="M784 106h28v22h-10v58h-8v-58h-10z"/>
  <g class="a-gear-slow">${gear(866, 140, 26, 9)}</g>
  <path class="tool-r o2" d="M834 200h84q4 8 0 16h-84z"/>
</g>
<path class="s-glow" d="M500 144h120L780 600H340z" fill="url(#lampglow)"/>
<g class="s-lamp a-lamp"><path class="cord" d="M560 0v96"/><path class="shade o" d="M522 96h76l22 48H500z"/><ellipse class="bulb" cx="560" cy="146" rx="16" ry="8"/></g>
<rect class="floor" y="600" width="1000" height="40"/><g class="floor-l">${planks}<path d="M0 600h1000"/></g>
<g class="s-bench"><rect class="wd o" x="110" y="452" width="880" height="26" rx="4"/><path class="wd-dk o" d="M136 478h26v122h-26zM938 478h26v122h-26z"/><rect class="wd-dk o2" x="162" y="548" width="776" height="12"/><rect class="crate o2" x="760" y="512" width="84" height="36"/><rect class="crate o2" x="560" y="518" width="70" height="30"/></g>
<g class="s-machine">
  <path class="cr o" d="M486 292h108l-20 40h-68z"/>
  <rect class="rd o" x="440" y="328" width="262" height="124" rx="10"/>
  <rect class="plate o2" x="472" y="412" width="150" height="26" rx="3"/><text class="plate-t" x="547" y="430" text-anchor="middle">UNTANGLER</text>
  <g class="dial"><circle class="cr o2" cx="494" cy="370" r="22"/><path class="a-needle needle" d="M494 370l12-12"/></g>
  <g class="dial"><circle class="cr o2" cx="554" cy="370" r="22"/><path class="a-needle a-needle--2 needle" d="M554 370l-14-8"/></g>
  <circle class="rivet" cx="452" cy="340" r="3"/><circle class="rivet" cx="690" cy="340" r="3"/><circle class="rivet" cx="452" cy="440" r="3"/><circle class="rivet" cx="690" cy="440" r="3"/>
  <g class="a-gear">${gear(646, 382, 30, 10)}</g>
  <path class="metal o" d="M702 420h40l30 18v14h-70z"/>
  <g class="hot hot--lever" role="button" tabindex="0" aria-label="Pull the Untangler lever" data-lever><circle class="hit" cx="420" cy="428" r="40"/><g class="a-lever"><path class="lever-l" d="M446 432L399 425"/><circle class="rd o2" cx="399" cy="425" r="11"/></g><circle class="metal o2" cx="446" cy="432" r="9"/></g>
</g>
<g class="s-yarn a-yarn"><path class="yarn" d="${yarn}"/></g>
<g class="s-belt"><rect class="ink" x="772" y="440" width="218" height="12" rx="6"/><circle class="metal o2" cx="784" cy="446" r="5"/><circle class="metal o2" cx="978" cy="446" r="5"/>
  <g class="a-doc a-doc--1">${doc(776, 397)}</g><g class="a-doc a-doc--2">${doc(776, 397)}</g><g class="a-doc a-doc--3">${doc(776, 397)}</g></g>
<path class="s-wash" d="M0 0h1000v640H0z" fill="url(#wash)"/>
<g class="m-bird" transform="translate(586 96)">
  <g class="a-bird"><path class="tail-b o2" d="M-18 -8l-14 -2l4 10z"/><ellipse class="bird o" cx="0" cy="-14" rx="18" ry="15"/>
    <ellipse class="bird-lt" cx="4" cy="-9" rx="9" ry="7"/><path class="bird-dk o2" d="M-10 -16q8 10 18 2"/>
    <g class="a-bird-head"><circle class="bird o" cx="10" cy="-30" r="11"/><circle class="eye o2" cx="14" cy="-32" r="4"/><circle class="ink" cx="15.5" cy="-32" r="2"/>
    <path class="beak o2" d="M20 -30l10 3l-10 3z"/></g>
    <path class="leg" d="M-4 0v-2M6 0v-2"/></g>
</g>
<svg class="hero-agent hot" id="hero-vasu" role="button" tabindex="0" aria-label="Vasu: open the AI assistant" x="40" y="148" width="150" height="465" viewBox="0 -10 120 372" overflow="visible" aria-hidden="true">${agentFigure()}</svg>
${chase()}
</svg>`;
}

// ---------------------------------------------------------------- internship: workspace
export function internshipScene() {
  const nodes = [[392, 120], [452, 92], [452, 148], [512, 120]];
  return `<svg class="scene__art" viewBox="0 0 560 380" role="img" aria-labelledby="intern-art-title">
<title id="intern-art-title">Cartoon Vasu at a desk with a laptop showing a small automation flowchart, next to a locked filing cabinet marked confidential.</title>
<rect class="wall" width="560" height="380"/>
<g class="s-board"><rect class="cork o" x="330" y="44" width="200" height="140" rx="6"/>
  <path class="flow" d="${nodes.map(([x, y], i) => (i ? '' : `M${x} ${y}`)).join('')}M392 120L452 92M392 120L452 148M452 92L512 120M452 148L512 120"/>
  ${nodes.map(([x, y], i) => `<rect class="${i === 3 ? 'mu' : 'pp'} o2 a-node a-node--${i}" x="${x - 16}" y="${y - 12}" width="32" height="24" rx="4"/>`).join('')}
  <circle class="rd" cx="352" cy="62" r="5"/><circle class="tl" cx="508" cy="62" r="5"/></g>
<g class="s-cabinet"><rect class="metal o" x="22" y="170" width="112" height="190" rx="5"/><rect class="metal-2 o2" x="34" y="184" width="88" height="50" rx="3"/><rect class="metal-2 o2" x="34" y="244" width="88" height="50" rx="3"/><rect class="metal-2 o2" x="34" y="304" width="88" height="46" rx="3"/>
  <rect class="pp o2" x="56" y="196" width="44" height="14"/><text class="tag-t" x="78" y="206.5" text-anchor="middle">PRIVATE</text>
  <g class="a-lock"><path class="lock-s" d="M70 222v-8a8 8 0 0 1 16 0v8"/><rect class="mu o2" x="66" y="221" width="24" height="18" rx="3"/><circle class="ink" cx="78" cy="229" r="2.4"/></g></g>
<rect class="floor" y="360" width="560" height="20"/>
${vasu({ x: 160, y: 129, w: 200, pose: 'type', cls: 'intern-vasu' })}
<g class="s-desk"><rect class="wd o" x="140" y="286" width="380" height="18" rx="3"/><path class="wd-dk o2" d="M160 304h18v56h-18zM482 304h18v56h-18z"/>
  <path class="metal o" d="M206 284l12-56h96l-12 56z"/><path class="screen" d="M222 236h82l-8 40h-82z"/>
  <path class="scr-l a-code" d="M226 248h30M224 258h46M222 268h22"/><rect class="metal-2 o2" x="180" y="282" width="150" height="8" rx="3"/>
  <g class="s-mug"><rect class="rd o2" x="420" y="256" width="26" height="30" rx="4"/><path class="cup-h" d="M446 264q12 0 0 14"/><path class="steam a-steam" d="M428 246q-6-8 0-14M438 248q-6-8 0-14"/></g></g>
</svg>`;
}

// ---------------------------------------------------------------- stage icons (internship pipeline)
export const STAGE_ICON = {
  research: '<circle cx="14" cy="14" r="8"/><path d="M20 20l7 7"/>',
  exploration: '<circle cx="16" cy="16" r="11"/><path d="M20 11l-3 7l-6 3l3-7z"/>',
  proposal: '<path d="M8 5h14l4 4v18H8z"/><path d="M12 13h10M12 18h10M12 23h6"/>',
  poc: '<path d="M13 5h6M14 5v8l-7 13h18l-7-13V5"/><path d="M10 21h12"/>',
  implementation: '<path d="M7 25l11-11"/><path d="M18 14q-2-8 6-9l-3 4l2 3l3-1q0 8-8 6"/>',
  testing: '<path d="M7 7h18v20H7z"/><path d="M11 13l2 2l4-4M11 21l2 2l4-4M20 14h2M20 22h2"/>',
  production: '<path d="M5 27V14l7 4v-4l7 4V8h6v19z"/><path d="M3 30L29 4"/>'
};

// ---------------------------------------------------------------- project environments
export function projectBackdrop(id) {
  if (id === 'docsign') {
    return `<svg class="scene__bg" viewBox="0 0 1000 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<rect class="desk-top" width="1000" height="420"/><g class="desk-grain">${Array.from({ length: 7 }, (_, i) => `<path d="M0 ${40 + i * 60}q250 ${i % 2 ? 14 : -14} 500 0t500 0"/>`).join('')}</g>
<g class="s-inkwell"><ellipse class="ink" cx="900" cy="348" rx="42" ry="12"/><path class="glass o" d="M864 346v-40q0-10 12-10h48q12 0 12 10v40z"/><rect class="ink" x="880" y="282" width="40" height="16" rx="3"/></g>
</svg>`;
  }
  if (id === 'civilianshield') {
    const blocks = [[30, 40, 90, 70], [140, 30, 70, 110], [240, 60, 110, 60], [30, 140, 70, 120], [120, 170, 90, 80], [280, 150, 80, 110], [30, 290, 120, 90], [180, 280, 120, 100], [320, 290, 60, 80], [400, 30, 90, 90], [410, 140, 70, 120], [400, 290, 100, 100]];
    return `<svg class="scene__bg" viewBox="0 0 520 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<rect class="map" width="520" height="420"/>${blocks.map(([x, y, w, h]) => `<rect class="block" x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>`).join('')}
<path class="road" d="M0 128h520M0 272h520M120 0v420M380 0v420"/><path class="route" d="M60 380L60 272L250 272L250 128L450 128L450 60"/>
<g class="pulse-at"><circle class="pulse a-pulse" cx="450" cy="60" r="40"/><circle class="pulse a-pulse a-pulse--2" cx="450" cy="60" r="40"/><circle class="beacon" cx="450" cy="60" r="9"/></g>
</svg>`;
  }
  if (id === 'skillgap') {
    return `<svg class="scene__bg" viewBox="0 0 520 420" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
<g class="a-lens a-lens--l"><circle class="lens lens--a" cx="190" cy="210" r="150"/></g>
<g class="a-lens a-lens--r"><circle class="lens lens--b" cx="330" cy="210" r="150"/></g>
<text class="lens-t" x="70" y="50">you have</text><text class="lens-t" x="370" y="50">job asks</text>
<text class="lens-t lens-t--mid" x="260" y="400" text-anchor="middle">exact · close</text>
</svg>`;
  }
  // aicode: four inspectors working in parallel lanes
  const lanes = ['bugs', 'security', 'performance', 'quality'];
  return `<svg class="scene__bg scene__bg--lanes" viewBox="0 0 420 300" aria-hidden="true">
${lanes.map((l, i) => {
  const y = 24 + i * 70;
  return `<g class="lane lane--${i}"><rect class="lane-track o2" x="96" y="${y + 18}" width="300" height="16" rx="8"/><rect class="lane-fill a-fill a-fill--${i}" x="98" y="${y + 20}" width="296" height="12" rx="6"/>
  <g class="bot a-bot a-bot--${i}"><rect class="metal o" x="14" y="${y + 4}" width="44" height="40" rx="10"/><circle class="eye o2" cx="30" cy="${y + 22}" r="6"/><circle class="eye o2" cx="44" cy="${y + 22}" r="6"/><circle class="ink" cx="31" cy="${y + 23}" r="2.4"/><circle class="ink" cx="45" cy="${y + 23}" r="2.4"/><path class="metal-l" d="M36 ${y + 4}v-8"/><circle class="rd" cx="36" cy="${y - 6}" r="4"/><circle class="glass o2" cx="70" cy="${y + 30}" r="10"/><path class="metal-l" d="M77 ${y + 37}l8 8"/></g>
  <text class="lane-t" x="104" y="${y + 13}">${l}</text></g>`;
}).join('')}
</svg>`;
}

/** Animated props drawn over the project screenshot. */
export const SIGNATURE = '<svg class="sig" viewBox="0 0 220 50" width="220" height="50" aria-hidden="true"><path class="sig-path" pathLength="1" d="M4 38c18-30 30-30 26-6-3 18 10-24 22-18 9 5-4 22 6 20 12-3 16-26 28-20 8 4 0 16 8 16 14 0 24-22 40-16 10 4 4 14 14 12 14-3 24-12 40-10"/></svg>';
export const STAMP = '<svg class="stamp" viewBox="0 0 120 64" width="120" height="64" aria-hidden="true"><rect class="stamp-r" x="4" y="4" width="112" height="56" rx="8"/><text class="stamp-t" x="60" y="30" text-anchor="middle">AUDIT</text><text class="stamp-t stamp-t--s" x="60" y="48" text-anchor="middle">LOGGED</text></svg>';
export const PEN = '<svg class="pen" viewBox="0 0 60 200" width="30" height="100" aria-hidden="true"><path class="rd o" d="M22 10h16v130H22z"/><path class="mu o" d="M22 140h16l-8 46z"/><path class="ink" d="M28 168h4l-2 18z"/><rect class="metal o2" x="20" y="30" width="20" height="10"/></svg>';

// ---------------------------------------------------------------- story: travel map
export function journey() {
  const waves = Array.from({ length: 6 }, (_, i) => {
    const y = 60 + i * 26;
    let d = `M0 ${y}`;
    for (let x = 0; x <= 560; x += 40) d += ` Q${x + 20} ${y - 10 + (i % 2) * 4} ${x + 40} ${y}`;
    return `<path d="${d}"/>`;
  }).join('');
  const grid = Array.from({ length: 12 }, (_, i) => `<line x1="${640 + i * 30}" y1="30" x2="${640 + i * 30}" y2="230"/>`).join('') + Array.from({ length: 8 }, (_, i) => `<line x1="640" y1="${30 + i * 28}" x2="980" y2="${30 + i * 28}"/>`).join('');
  const route = 'M120 200 C 360 20, 640 20, 860 110';
  return `<svg viewBox="0 0 1000 260" role="img" aria-labelledby="coast-desc">
  <desc id="coast-desc">Sea waves on the left, standing for Kakinada on the Bay of Bengal, give way to a grid of notebook lines on the right, standing for study and engineering in Vadodara. A dashed line joins the two places, about 1,100 kilometres apart, and a small cartoon Vasu travels along it.</desc>
  <g class="interlude__waves" fill="none" stroke="currentColor" stroke-width="1.4">${waves}</g>
  <g class="interlude__grid" stroke="currentColor" stroke-width="1">${grid}</g>
  <path class="interlude__route" d="${route}" fill="none" stroke-width="2.5" stroke-dasharray="7 8"/>
  <circle class="interlude__pin" cx="120" cy="200" r="7"/><circle class="interlude__pin" cx="860" cy="110" r="7"/>
  <text x="60" y="240" class="interlude__label">Kakinada · 16.99° N, 82.25° E</text>
  <text x="760" y="148" class="interlude__label">Vadodara · 22.31° N, 73.18° E</text>
  <g class="traveller"><g transform="translate(-26 -40)">${vasuHead({ size: 52 }).replace('<svg ', '<svg x="0" y="0" ')}</g><animateMotion dur="7s" repeatCount="indefinite" begin="indefinite" path="${route}" keyPoints="0;1;1" keyTimes="0;.8;1" calcMode="linear"/></g>
</svg>`;
}

// ---------------------------------------------------------------- lab header: the laboratory
export function labScene() {
  return `<svg class="scene__art" viewBox="0 0 1000 300" preserveAspectRatio="xMidYMax slice" role="img" aria-labelledby="lab-art-title">
<title id="lab-art-title">A cartoon laboratory bench: bubbling flasks, a balance scale weighing options, and a pipe carrying envelopes past a guard checking signatures.</title>
<rect class="wall" width="1000" height="300"/>
<rect class="wd o" x="0" y="246" width="1000" height="24"/><rect class="floor" y="270" width="1000" height="30"/>
<g class="s-flasks"><path class="glass o" d="M90 120h20v40l30 66q4 10-8 10H68q-12 0-8-10l30-66z"/><path class="liq-g" d="M70 206h60l8 18q2 8-6 8H68q-8 0-6-8z"/>
  <g class="a-bubble"><circle class="bub" cx="96" cy="196" r="5"/><circle class="bub" cx="108" cy="184" r="3.5"/><circle class="bub" cx="100" cy="170" r="2.5"/></g>
  <path class="glass o" d="M180 150h14v30h18v66h-50v-66h18z"/><rect class="liq-r" x="164" y="206" width="46" height="38"/></g>
<g class="s-scale"><path class="metal o" d="M380 246h120l-16-14h-88z"/><path class="metal-l" d="M440 232V100"/><g class="a-beam"><path class="metal-l" d="M360 110h160"/><path class="cord" d="M360 110l-24 60M360 110l24 60M520 110l-24 60M520 110l24 60"/><path class="mu o2" d="M330 170h60q-4 16-30 16t-30-16z"/><path class="tl o2" d="M490 170h60q-4 16-30 16t-30-16z"/></g><circle class="rd o2" cx="440" cy="100" r="9"/></g>
<g class="s-pipe"><path class="pipe" d="M620 40v80q0 20 20 20h340"/><rect class="metal o" x="604" y="20" width="32" height="24" rx="4"/>
  <g class="a-env"><path class="pp o2" d="M700 124h40v28h-40z"/><path class="env-l" d="M700 124l20 16l20-16"/></g>
  <g class="s-guard"><rect class="bz o" x="860" y="150" width="56" height="70" rx="10"/><circle class="sk o" cx="888" cy="132" r="22"/><rect class="ink" x="866" y="104" width="44" height="12" rx="3"/><circle class="eye" cx="880" cy="132" r="3"/><circle class="eye" cx="896" cy="132" r="3"/><path class="mouth-l" d="M880 142h16"/><g class="a-sign"><rect class="mu o2" x="906" y="160" width="56" height="34" rx="4"/><text class="tag-t" x="934" y="181" text-anchor="middle">SIG ✓?</text></g></g></g>
</svg>`;
}

// ---------------------------------------------------------------- skills: the toolkit
export const TOOL_ICON = {
  programming: '<path d="M10 9l-6 7l6 7M22 9l6 7l-6 7M18 6l-4 20"/>',
  backend: '<rect x="5" y="5" width="22" height="8" rx="2"/><rect x="5" y="19" width="22" height="8" rx="2"/><path d="M9 9h2M9 23h2"/>',
  frontend: '<rect x="4" y="6" width="24" height="18" rx="2"/><path d="M4 11h24M12 28h8"/>',
  databases: '<ellipse cx="16" cy="8" rx="10" ry="4"/><path d="M6 8v16c0 2 4 4 10 4s10-2 10-4V8M6 16c0 2 4 4 10 4s10-2 10-4"/>',
  ai: '<rect x="7" y="9" width="18" height="16" rx="4"/><path d="M16 9V4M12 16h0M20 16h0M12 21h8M3 15v4M29 15v4"/>',
  apis: '<path d="M10 22a6 6 0 0 1 0-12h3M22 10a6 6 0 0 1 0 12h-3M12 16h8"/>',
  cloud: '<path d="M9 24h15a6 6 0 0 0 0-12a8 8 0 0 0-15 2a5 5 0 0 0 0 10z"/>',
  tools: '<path d="M6 26l11-11"/><path d="M17 15q-2-8 6-9l-3 4l2 3l3-1q0 8-8 6"/>'
};

export function toolboxScene() {
  return `<svg class="toolbox" viewBox="0 0 300 200" aria-hidden="true">
<g class="a-lid"><path class="rd o" d="M30 80h240l-14-34H44z"/><rect class="metal o2" x="126" y="38" width="48" height="12" rx="5"/></g>
<g class="tb-tools"><path class="tool o2" d="M80 84V40h10v44"/><path class="tool-r o2" d="M120 84V30q8-8 16 0v54"/>${gear(196, 60, 18, 8)}<path class="tool o2" d="M226 84l14-40l8 4l-10 36"/></g>
<rect class="rd o" x="30" y="80" width="240" height="100" rx="8"/><rect class="rd-dk o2" x="30" y="80" width="240" height="18"/><rect class="metal o2" x="132" y="112" width="36" height="20" rx="4"/>
</svg>`;
}

// ---------------------------------------------------------------- contact: curtain call
export function contactScene() {
  const folds = (x0, dir) => Array.from({ length: 5 }, (_, i) => `<path d="M${x0 + dir * i * 26} 0q${dir * 10} 200 ${dir * 4} 420"/>`).join('');
  return `<svg class="scene__art" viewBox="0 0 520 420" role="img" aria-labelledby="contact-art-title">
<title id="contact-art-title">Cartoon Vasu on a small stage between red curtains, waving and holding a letter.</title>
<rect class="stage-bg" width="520" height="420"/><path class="s-glow" d="M200 0h120l120 360H80z" fill="url(#lampglow-c)"/>
<defs><radialGradient id="lampglow-c" cx=".5" cy="0" r="1"><stop offset="0" class="glow-0"/><stop offset="1" class="glow-1"/></radialGradient></defs>
<rect class="wd o" x="0" y="356" width="520" height="64"/><path class="wd-dk" d="M0 356h520v10H0z"/>
${vasu({ x: 150, y: 120, w: 205, pose: 'letter', mood: 'grin', cls: 'contact-vasu', prop: '<g class="letter-prop"><rect class="pp o" x="52" y="172" width="50" height="34" rx="2"/><path class="env-l" d="M52 172l25 18l25-18"/><circle class="rd" cx="77" cy="192" r="4"/></g>' })}
<g class="curtain curtain--l"><path class="rd o" d="M0 0h150q-30 120 6 220q-40 110-30 200H0z"/><g class="fold">${folds(24, 1)}</g></g>
<g class="curtain curtain--r"><path class="rd o" d="M520 0H370q30 120-6 220q40 110 30 200h126z"/><g class="fold">${folds(496, -1)}</g></g>
<path class="rd-dk o" d="M0 0h520v28q-260 22-520 0z"/>
</svg>`;
}

// ---------------------------------------------------------------- the agent
// Human character, redesigned: natural proportions (head ~1/6 of height),
// tapered jaw, almond eyes, undercut with curls on top, trimmed stubble,
// fitted blazer, tablet. Feet at y = 360; drawn in a 120 × 372 box.
const AG_HEAD = `<g class="ag-head">
  <path class="ag-hair" d="M41 40Q38 22 44 16L46 40z M79 40Q82 22 76 16L74 40z"/>
  <ellipse class="ag-sk ag-o" cx="41.5" cy="45" rx="3.6" ry="6"/><ellipse class="ag-sk ag-o" cx="78.5" cy="45" rx="3.6" ry="6"/>
  <path class="ag-sk ag-o" d="M43 30Q43 15 60 14Q77 15 77 30L77 48Q76 62 67 70Q60 75 53 70Q44 62 43 48Z"/>
  <path class="ag-sk2" d="M44 50Q46 63 54 69Q60 73 66 69Q74 63 76 50Q73 59 66 60.5Q60 58.5 54 60.5Q47 59 44 50Z"/>
  <path class="ag-st" d="M44 50Q46 63 54 69Q60 73 66 69Q74 63 76 50Q73 59 66 60.5Q60 58.5 54 60.5Q47 59 44 50Z M53 56.5Q60 54 67 56.5Q60 55.6 53 56.5Z"/>
  <path class="ag-line" d="M60 41Q58.2 48 59.4 50.2Q61 51.2 62.6 50.4"/>
  <path class="ag-mouth" d="M54.5 60.2Q60 62.6 66 59.4"/>
  <g class="ag-eyes">
    <path class="ag-eye" d="M48 40.5Q52.5 36.6 57 40.2Q52.5 42.6 48 40.5Z"/><path class="ag-eye" d="M63 40.2Q67.5 36.6 72 40.5Q67.5 42.6 63 40.2Z"/>
    <g class="ag-pupils"><circle class="ag-iris" cx="52.6" cy="39.9" r="2.1"/><circle class="ag-iris" cx="67.4" cy="39.9" r="2.1"/></g>
    <path class="ag-lid" d="M47.6 40.4Q52.5 36 57.3 39.9M62.7 39.9Q67.5 36 72.4 40.4"/>
  </g>
  <path class="ag-brow" d="M46.5 34.6Q51.5 31.6 57 33.2M63 33Q68.5 31 73.6 33.8"/>
  <path class="ag-hair ag-o" d="M42 33Q38 18 46 11Q49 2 58 4Q64 -2 72 3Q82 4 82 14Q86 22 79 33Q77 24 72 22Q66 15 58 18Q50 15 47 23Q43 26 42 33Z"/>
  <path class="ag-curl" d="M47 14q3-4 6 0M55 8q3-4 6 0M64 7q3-4 6 0M72 11q3-4 6 1M51 19q3-3 6 0M61 15q3-3 6 0M70 18q3-3 5 1M77 22q2-3 4 1"/>
</g>`;
export function agentFigure() {
  return `<g class="ag"><g class="ag-body">
  <path class="ag-tr ag-o" d="M34 192L30 348L47 348L59 204Z"/><path class="ag-tr ag-o" d="M61 204L71 348L88 348L86 192Z"/>
  <path class="ag-shoe ag-o" d="M26 346Q28 340 48 342L52 352L24 353Z"/><path class="ag-shoe ag-o" d="M69 342Q88 340 92 346L94 353L67 352Z"/>
  <path class="ag-sk ag-o" d="M54 66L66 66L66 84L54 84Z"/>
  <path class="ag-jk ag-o" d="M21 100Q24 86 45 81L60 100L75 81Q96 86 99 100L93 150L91 198Q60 206 29 198L27 150Z"/>
  <path class="ag-sh ag-o" d="M45 81L60 100L75 81L68 78L60 86L52 78Z"/>
  <path class="ag-jk2 ag-o" d="M45 81L53 124L60 100ZM75 81L67 124L60 100Z"/>
  <path class="ag-line" d="M60 100L60 196M54 140h0M60 150"/><circle class="ag-btn" cx="60" cy="158" r="2.2"/>
  <path class="ag-sq" d="M78 112h10l-2 5h-7z"/>
  <path class="ag-jk ag-o" d="M23 100Q12 146 26 192L37 190Q30 150 35 110Z"/>
  <path class="ag-sk ag-o" d="M26 190Q24 200 30 204Q37 202 37 190Z"/>
  <path class="ag-jk ag-o" d="M97 100Q109 136 103 160Q93 168 76 158L80 148Q89 154 93 150Q95 130 87 110Z"/>
  <g class="ag-tablet"><rect class="ag-tab ag-o" x="56" y="122" width="28" height="38" rx="3" transform="rotate(-16 70 141)"/>
  <rect class="ag-scr" x="60" y="126" width="20" height="30" rx="1.5" transform="rotate(-16 70 141)"/>
  <path class="ag-ui" d="M63 133l12-3.4M64 139l9-2.6M65 145l12-3.4" /></g>
  <ellipse class="ag-sk ag-o" cx="77" cy="153" rx="6" ry="5"/>
</g>${AG_HEAD}</g>`;
}

/** The human character (redesigned) wherever the site shows Vasu. */
export function vasu({ x = 0, y = 0, w = 200, cls = '', id = '', mood = 'smile' } = {}) {
  const h = (w * 300) / 260;
  return `<svg class="vasu agent ${cls}" data-mood="${mood}"${id ? ` id="${id}"` : ''} x="${x}" y="${y}" width="${w}" height="${h}" viewBox="-60 -8 240 372" overflow="visible" aria-hidden="true">${agentFigure()}</svg>`;
}
export function vasuHead({ size = 40, cls = '', label = '', mood = 'smile' } = {}) {
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="vasu vasu--mini agent ${cls}" data-mood="${mood}" width="${size}" height="${size}" viewBox="30 0 60 78" ${a11y}><g class="v-all">${AG_HEAD}</g></svg>`;
}
