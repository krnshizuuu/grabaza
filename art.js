/* =========================================================
   絵（すべてSVGで描いています。外部画像は使いません）
   ========================================================= */
(function () {
  'use strict';
  const A = (window.ART = {});
  const hsl = (h, s, l) => `hsl(${Math.round(h)} ${Math.round(s)}% ${Math.round(l)}%)`;
  let uid = 0;

  /* ---------- もちもちキャラ ---------- */
  A.mochi = function (c, opt = {}) {
    const look = c.look || { hue: 340, hue2: 30, sat: 70, pattern: 'none' };
    const mood = opt.mood || 'normal', stage = opt.stage || 'adult', evo = c.evo || 'basic', lv = c.evoLv || 0, wear = c.wear || {};
    if (stage === 'egg') return A.egg(look, opt);
    const id = 'm' + (++uid);
    const H = look.hue, Sa = Math.min(look.sat, 75), H2 = look.hue2;
    const base = hsl(H, Sa, 86), shade = hsl(H, Sa, 74), deep = hsl(H, Sa * .8, 58), acc = hsl(H2, 70, 70);
    const small = stage === 'baby' || stage === 'toddler';
    const elder = stage === 'elder';
    // 体の形：小さいほど丸く、大人は少し横長
    const rx = small ? 30 : 34, ry = small ? 29 : 27, cy = 64;
    let back = '', front = '', top = '', pat = '';
    /* 進化の特徴（基本の丸い体は変えない） */
    if (evo === 'fluffy') { let d = ''; for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; d += `<circle cx="${50 + Math.cos(a) * (rx + 1)}" cy="${cy + Math.sin(a) * (ry + 1)}" r="${lv > 1 ? 7 : 5.5}" fill="${hsl(H, Sa * .5, 92)}"/>`; } back += d; }
    if (evo === 'animal') { back += `<path d="M${50 - rx + 8} ${cy - ry + 10} l-4 -18 l16 10z" fill="${shade}"/><path d="M${50 + rx - 8} ${cy - ry + 10} l4 -18 l-16 10z" fill="${shade}"/><path d="M${50 - rx + 9} ${cy - ry + 7} l-1.5 -9 l7 5z" fill="${hsl(H, 60, 80)}"/><path d="M${50 + rx - 9} ${cy - ry + 7} l1.5 -9 l-7 5z" fill="${hsl(H, 60, 80)}"/>`; if (lv > 1) back += `<path d="M${50 + rx - 2} ${cy + 8} q16 -6 14 -20 q-2 10 -14 12z" fill="${shade}"/>`; }
    if (evo === 'water') { back += `<path d="M${50 + rx - 4} ${cy + 6} q14 -2 16 -14 q2 14 -14 20z" fill="${hsl(195, 70, 78)}"/>`; top += `<path d="M50 ${cy - ry - 2} q-6 -10 0 -18 q6 8 0 18z" fill="${hsl(195, 75, 72)}"/>`; if (lv > 1) top += `<circle cx="30" cy="${cy - ry + 4}" r="3" fill="${hsl(195, 80, 85)}"/><circle cx="72" cy="${cy - ry}" r="2.2" fill="${hsl(195, 80, 85)}"/>`; }
    if (evo === 'plant') { top += `<path d="M50 ${cy - ry + 1} q-1 -8 0 -12" stroke="${hsl(110, 45, 40)}" stroke-width="2" fill="none"/><path d="M50 ${cy - ry - 9} q-12 -6 -14 2 q8 4 14 -2z" fill="${hsl(110, 50, 58)}"/><path d="M50 ${cy - ry - 9} q12 -8 15 0 q-9 5 -15 0z" fill="${hsl(110, 50, 52)}"/>`; if (lv > 1) top += `<circle cx="50" cy="${cy - ry - 12}" r="4" fill="${hsl(H2, 80, 75)}"/>`; }
    if (evo === 'star') { top += `<path d="M50 ${cy - ry + 1} q2 -8 6 -12" stroke="${deep}" stroke-width="1.6" fill="none"/>${star(57, cy - ry - 13, 6, hsl(48, 95, 66))}`; if (lv > 1) top += star(24, cy - ry + 6, 3, hsl(48, 95, 75)) + star(78, cy - ry + 2, 2.6, hsl(48, 95, 75)); }
    if (evo === 'flower') { const n = lv > 1 ? 7 : 5; for (let i = 0; i < n; i++) { const x = 30 + i * (40 / (n - 1)); top += `<circle cx="${x}" cy="${cy - ry + 4 - Math.sin((i / (n - 1)) * Math.PI) * 6}" r="${lv > 1 ? 4.5 : 4}" fill="${hsl(H2 + i * 25, 75, 80)}"/><circle cx="${x}" cy="${cy - ry + 4 - Math.sin((i / (n - 1)) * Math.PI) * 6}" r="1.4" fill="${hsl(48, 90, 65)}"/>`; } }
    if (evo === 'rare') { top += `<ellipse cx="50" cy="${cy - ry - 8}" rx="16" ry="4" fill="none" stroke="${hsl(50, 95, 70)}" stroke-width="2.4"/>`; front += `<path d="M50 ${cy - 16} l4 5 l-4 5 l-4 -5z" fill="${hsl(H2, 85, 72)}" stroke="#fff" stroke-width=".8"/>`; }
    /* 模様 */
    const p = look.pattern;
    if (p === 'spots') pat = [[34, cy - 8, 4], [64, cy - 12, 3.4], [70, cy + 6, 3], [30, cy + 8, 2.6], [52, cy - 18, 2.4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${acc}" opacity=".75"/>`).join('');
    if (p === 'stripe') pat = `<path d="M${50 - 14} ${cy - ry + 3} q14 6 28 0" stroke="${acc}" stroke-width="3.2" fill="none" opacity=".75" stroke-linecap="round"/><path d="M${50 - 19} ${cy - ry + 10} q19 7 38 0" stroke="${acc}" stroke-width="3" fill="none" opacity=".6" stroke-linecap="round"/>`;
    if (p === 'heart') pat = heart(68, cy + 6, 5, acc);
    if (p === 'star') pat = star(32, cy + 7, 5, acc);
    if (p === 'patch') pat = `<ellipse cx="${50 + rx - 14}" cy="${cy - 10}" rx="12" ry="9" fill="${acc}" opacity=".55"/>`;
    /* 顔 */
    const ey = cy - 4, ex = small ? 11 : 12;
    let eyes = '', mouth = '', extra = '';
    const eye = (x) => `<ellipse cx="${x}" cy="${ey}" rx="2.6" ry="3.4" fill="#3b2f2f"/><circle cx="${x + .9}" cy="${ey - 1.3}" r="1" fill="#fff"/>`;
    switch (mood) {
      case 'happy': eyes = eye(50 - ex) + eye(50 + ex); mouth = `<path d="M46 ${ey + 7} q4 4 8 0" stroke="#3b2f2f" stroke-width="1.6" fill="none" stroke-linecap="round"/>`; break;
      case 'laugh': eyes = arcEye(50 - ex, ey) + arcEye(50 + ex, ey); mouth = `<path d="M45 ${ey + 6} q5 7 10 0z" fill="#d9545e"/>`; break;
      case 'sleep': eyes = `<path d="M${50 - ex - 3} ${ey} q3 2 6 0M${50 + ex - 3} ${ey} q3 2 6 0" stroke="#3b2f2f" stroke-width="1.6" fill="none" stroke-linecap="round"/>`; mouth = `<ellipse cx="50" cy="${ey + 8}" rx="1.6" ry="1.2" fill="#3b2f2f"/>`; break;
      case 'cry': eyes = eye(50 - ex) + eye(50 + ex); mouth = `<path d="M46 ${ey + 9} q4 -3 8 0" stroke="#3b2f2f" stroke-width="1.6" fill="none" stroke-linecap="round"/>`; extra = `<path class="tear" d="M${50 - ex - 1} ${ey + 4} q-2 4 0 6 q2 -2 0 -6z" fill="#8fd0f2"/><path class="tear t2" d="M${50 + ex + 1} ${ey + 4} q-2 4 0 6 q2 -2 0 -6z" fill="#8fd0f2"/>`; break;
      case 'angry': eyes = eye(50 - ex) + eye(50 + ex) + `<path d="M${50 - ex - 4} ${ey - 7} l7 2.5M${50 + ex + 4} ${ey - 7} l-7 2.5" stroke="#3b2f2f" stroke-width="1.6" stroke-linecap="round"/>`; mouth = `<path d="M46 ${ey + 8} q4 -2 8 0" stroke="#3b2f2f" stroke-width="1.6" fill="none" stroke-linecap="round"/>`; extra = `<path d="M74 ${cy - 22} l3 3 m0 -3 l-3 3" stroke="#e86a6a" stroke-width="1.6"/>`; break;
      case 'sick': eyes = `<path d="M${50 - ex - 3} ${ey - 2} l5 2 l-5 2M${50 + ex + 3} ${ey - 2} l-5 2 l5 2" stroke="#3b2f2f" stroke-width="1.5" fill="none" stroke-linecap="round"/>`; mouth = `<path d="M46 ${ey + 8} q2 -2 4 0 q2 2 4 0" stroke="#3b2f2f" stroke-width="1.4" fill="none"/>`; extra = `<rect x="34" y="${cy - ry + 2}" width="32" height="6" rx="3" fill="#fff" opacity=".9"/>`; break;
      case 'talk': eyes = eye(50 - ex) + eye(50 + ex); mouth = `<ellipse cx="50" cy="${ey + 8}" rx="2.6" ry="2.2" fill="#d9545e"/>`; break;
      default: eyes = eye(50 - ex) + eye(50 + ex); mouth = `<path d="M47 ${ey + 7} q1.5 1.8 3 0 q1.5 1.8 3 0" stroke="#3b2f2f" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
    }
    const cheekC = p === 'cheek' ? acc : 'hsl(350 80% 80%)';
    const cheeks = `<ellipse cx="${50 - ex - 7}" cy="${ey + 5}" rx="${p === 'cheek' ? 5 : 4}" ry="2.6" fill="${mood === 'sick' ? 'hsl(210 50% 82%)' : cheekC}" opacity=".85"/><ellipse cx="${50 + ex + 7}" cy="${ey + 5}" rx="${p === 'cheek' ? 5 : 4}" ry="2.6" fill="${mood === 'sick' ? 'hsl(210 50% 82%)' : cheekC}" opacity=".85"/>`;
    if (elder) extra += `<circle cx="${50 - ex}" cy="${ey}" r="5" fill="none" stroke="#7a6a5a" stroke-width="1.1"/><circle cx="${50 + ex}" cy="${ey}" r="5" fill="none" stroke="#7a6a5a" stroke-width="1.1"/><path d="M${50 - ex + 5} ${ey} h${2 * ex - 10}" stroke="#7a6a5a" stroke-width="1.1"/>`;
    if (stage === 'baby') top += `<path d="M50 ${cy - ry + 1} q-5 -7 2 -9 q4 0 1 4" stroke="${deep}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
    /* 服 */
    let hat = '', accs = '', cape = '';
    const cl = (k) => (window.CFG.clothes[k] || {}).c || '#f27aa0';
    if (wear.acc === 'cape') cape = `<path d="M${50 - rx + 4} ${cy - 4} q-8 24 4 30 h${2 * rx - 16} q12 -6 4 -30z" fill="${cl('cape')}"/>`;
    if (wear.acc === 'scarf') accs = `<path d="M${50 - rx + 6} ${cy + 9} q${rx - 6} 8 ${2 * rx - 12} 0 v5 q-${rx - 6} 8 -${2 * rx - 12} 0z" fill="${cl('scarf')}"/><rect x="${50 + 10}" y="${cy + 12}" width="6" height="12" rx="2" fill="${cl('scarf')}"/>`;
    if (wear.acc === 'bowtie') accs = `<path d="M50 ${cy + 13} l-8 -5 v10z M50 ${cy + 13} l8 -5 v10z" fill="${cl('bowtie')}"/><circle cx="50" cy="${cy + 13}" r="2.2" fill="${cl('bowtie')}"/>`;
    if (wear.acc === 'bib') accs = `<path d="M38 ${cy + 9} q12 18 24 0z" fill="${cl('bib')}" stroke="#fff" stroke-width="1"/>`;
    if (wear.acc === 'apron') accs = `<path d="M36 ${cy + 8} h28 v14 q-14 6 -28 0z" fill="${cl('apron')}" opacity=".95"/>`;
    const hy = cy - ry + 2;
    if (wear.hat === 'ribbon') hat = `<path d="M60 ${hy} l-9 -6 v12z M60 ${hy} l9 -6 v12z" fill="${cl('ribbon')}"/><circle cx="60" cy="${hy}" r="2.6" fill="${cl('ribbon')}"/>`;
    if (wear.hat === 'strawhat') hat = `<ellipse cx="50" cy="${hy + 1}" rx="28" ry="6" fill="${cl('strawhat')}"/><path d="M36 ${hy + 1} q14 -18 28 0z" fill="${cl('strawhat')}"/><path d="M37 ${hy - 1} h26" stroke="#e8655a" stroke-width="2.4"/>`;
    if (wear.hat === 'beret') hat = `<ellipse cx="46" cy="${hy - 1}" rx="19" ry="7" fill="${cl('beret')}"/><circle cx="46" cy="${hy - 8}" r="2" fill="${cl('beret')}"/>`;
    if (wear.hat === 'knit') hat = `<path d="M33 ${hy + 3} q17 -26 34 0z" fill="${cl('knit')}"/><rect x="32" y="${hy}" width="36" height="6" rx="3" fill="${hsl(210, 50, 85)}"/><circle cx="50" cy="${hy - 12}" r="4" fill="#fff"/>`;
    if (wear.hat === 'flowercrown') hat = [0, 1, 2, 3, 4].map((i) => `<circle cx="${34 + i * 8}" cy="${hy - 1 - Math.sin(i / 4 * Math.PI) * 3}" r="3.6" fill="${hsl(330 + i * 30, 80, 78)}"/>`).join('');
    if (wear.hat === 'crown') hat = `<path d="M38 ${hy + 2} l2 -12 l5 6 l5 -9 l5 9 l5 -6 l2 12z" fill="${cl('crown')}" stroke="#e0a800" stroke-width=".8"/>`;
    const shine = look.shiny ? `<g class="sparkle">${star(22, cy - 16, 2.4, '#fff8c0')}${star(80, cy + 4, 2, '#fff8c0')}</g>` : '';
    return `<svg class="mochi mood-${mood}" viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="${id}" cx="40%" cy="32%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="${base}"/><stop offset="1" stop-color="${shade}"/></radialGradient></defs>
      <ellipse cx="50" cy="${cy + ry + 2}" rx="${rx * .8}" ry="4" fill="#000" opacity=".08"/>
      ${cape}${back}
      <g class="body-g"><ellipse class="foot" cx="${50 - 13}" cy="${cy + ry - 2}" rx="7" ry="4.5" fill="${shade}"/><ellipse class="foot f2" cx="${50 + 13}" cy="${cy + ry - 2}" rx="7" ry="4.5" fill="${shade}"/>
      <ellipse class="hand" cx="${50 - rx + 1}" cy="${cy + 6}" rx="5" ry="4" fill="${shade}"/><ellipse class="hand h2" cx="${50 + rx - 1}" cy="${cy + 6}" rx="5" ry="4" fill="${shade}"/>
      <ellipse cx="50" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>${pat}${accs}${front}${cheeks}${eyes}${mouth}${extra}</g>${top}${hat}${shine}</svg>`;
  };
  function arcEye(x, y) { return `<path d="M${x - 3} ${y + 1} q3 -4 6 0" stroke="#3b2f2f" stroke-width="1.8" fill="none" stroke-linecap="round"/>`; }
  function star(x, y, r, f) { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * rr).toFixed(1) + ' ' + (y + Math.sin(a) * rr).toFixed(1); } return `<path d="${d}z" fill="${f}"/>`; }
  function heart(x, y, r, f) { return `<path d="M${x} ${y + r * .9} C${x - r * 1.6} ${y - r * .2} ${x - r * .6} ${y - r * 1.3} ${x} ${y - r * .3} C${x + r * .6} ${y - r * 1.3} ${x + r * 1.6} ${y - r * .2} ${x} ${y + r * .9}z" fill="${f}"/>`; }
  A.star = star; A.heart = heart;

  A.egg = function (look) {
    const H = look ? look.hue : 340;
    return `<svg class="mochi egg" viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="92" rx="22" ry="4" fill="#000" opacity=".08"/><path d="M50 18 C72 18 80 52 78 66 C76 82 64 92 50 92 C36 92 24 82 22 66 C20 52 28 18 50 18z" fill="#fffaf2" stroke="${hsl(H, 50, 82)}" stroke-width="2"/><circle cx="40" cy="44" r="5" fill="${hsl(H, 70, 84)}"/><circle cx="60" cy="58" r="7" fill="${hsl(H + 40, 70, 86)}"/><circle cx="44" cy="72" r="4" fill="${hsl(H + 80, 70, 86)}"/><path d="M38 30 q4 -6 10 -7" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
  };

  /* ---------- 作物 ---------- */
  A.crop = function (id, prog, ready) {
    const col = (window.CFG.items[id] || {}).c || '#e86a6a', fl = (window.CFG.items[id] || {}).flower;
    if (prog < .34) return `<svg viewBox="0 0 40 40"><path d="M20 32 v-7" stroke="#5a9a4a" stroke-width="2.4"/><path d="M20 26 q-7 -3 -8 -8 q6 0 8 6z M20 26 q7 -3 8 -8 q-6 0 -8 6z" fill="#7cc46a"/></svg>`;
    if (!ready) return `<svg viewBox="0 0 40 40"><path d="M20 34 v-16" stroke="#4f8f45" stroke-width="2.6"/><path d="M20 24 q-11 -2 -12 -11 q9 1 12 9z M20 20 q11 -3 12 -12 q-9 1 -12 9z" fill="#6cb85a"/><circle cx="20" cy="15" r="3" fill="${col}" opacity=".5"/></svg>`;
    if (fl) return `<svg viewBox="0 0 40 40"><path d="M20 36 v-18" stroke="#4f8f45" stroke-width="2.6"/><path d="M20 30 q-8 -2 -9 -8 q7 1 9 6z" fill="#6cb85a"/>${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${20 + Math.cos(i) * 6}" cy="${13 + Math.sin(i) * 6}" r="4.4" fill="${col}"/>`).join('')}<circle cx="20" cy="13" r="3.4" fill="#f6c533"/></svg>`;
    return `<svg viewBox="0 0 40 40"><path d="M20 30 q-11 -2 -12 -10 q9 1 12 8z M20 30 q11 -3 12 -10 q-9 1 -12 8z" fill="#6cb85a"/><circle cx="20" cy="22" r="10" fill="${col}"/><circle cx="16" cy="18" r="3" fill="#fff" opacity=".55"/><path d="M20 12 q2 -5 6 -6" stroke="#4f8f45" stroke-width="2" fill="none"/></svg>`;
  };

  /* ---------- アイテムのアイコン ---------- */
  A.item = function (key) {
    const d = window.G.itemDef(key); const c = d.c || '#ccc'; const cat = d.cat;
    let g;
    if (cat === 'seed') g = `<rect x="10" y="8" width="20" height="25" rx="4" fill="#f3e2c2"/><rect x="10" y="8" width="20" height="7" rx="3" fill="#d9b98a"/><circle cx="20" cy="23" r="6" fill="${c}"/>`;
    else if (cat === 'dish') g = `<ellipse cx="20" cy="27" rx="15" ry="6" fill="#fff" stroke="#e6dccf"/><path d="M8 25 q12 -20 24 0z" fill="${c}"/><circle cx="15" cy="19" r="2" fill="#fff" opacity=".6"/>`;
    else if (cat === 'fish') g = `<path d="M7 20 q12 -11 22 0 q-10 11 -22 0z" fill="${c}"/><path d="M29 20 l6 -6 v12z" fill="${c}"/><circle cx="12" cy="18.5" r="1.6" fill="#333"/>`;
    else if (cat === 'bug') g = `<ellipse cx="20" cy="22" rx="8" ry="10" fill="${c}"/><circle cx="20" cy="11" r="4" fill="#5a4a3a"/><path d="M12 18 l-5 -3M12 24 l-6 1M28 18 l5 -3M28 24 l6 1M20 12 v20" stroke="#5a4a3a" stroke-width="1.2"/>`;
    else if (cat === 'med') g = `<rect x="13" y="12" width="14" height="22" rx="4" fill="${c}"/><rect x="15" y="7" width="10" height="6" rx="2" fill="#fff"/><path d="M20 18 v10 M15 23 h10" stroke="#fff" stroke-width="2.4"/>`;
    else if (cat === 'mat') g = `<path d="M10 28 l4 -14 l10 -4 l8 10 l-4 12z" fill="${c}"/><path d="M14 14 l10 -4 l-2 8z" fill="#fff" opacity=".35"/>`;
    else if (cat === 'prod') g = key.startsWith('egg') ? `<ellipse cx="20" cy="22" rx="9" ry="11" fill="${c}" stroke="#e8dcc6"/>` : key.startsWith('wool') ? `<circle cx="16" cy="22" r="7" fill="${c}"/><circle cx="24" cy="20" r="7" fill="${c}"/><circle cx="20" cy="26" r="7" fill="${c}"/>` : `<rect x="13" y="12" width="14" height="22" rx="3" fill="#fff" stroke="#d9d0c4"/><rect x="15" y="7" width="10" height="6" rx="1" fill="#8ab6e9"/>`;
    else if (cat === 'tool' || cat === 'feed') g = `<path d="M9 14 h22 l-3 20 h-16z" fill="${c}"/><rect x="9" y="11" width="22" height="5" rx="2" fill="#7a5a3a"/>`;
    else if (cat === 'gift') g = key.startsWith('ring') ? `<circle cx="20" cy="24" r="8" fill="none" stroke="${c}" stroke-width="3.4"/><path d="M16 14 l4 -5 l4 5 l-4 3z" fill="#bfe8ff"/>` : `<circle cx="20" cy="22" r="9" fill="${c}"/><path d="M14 18 l12 8M14 26 l12 -8" stroke="#fff" stroke-width="2" opacity=".6"/>`;
    else if (d.flower) g = `${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${20 + Math.cos(i) * 6}" cy="${19 + Math.sin(i) * 6}" r="4.6" fill="${c}"/>`).join('')}<circle cx="20" cy="19" r="3.6" fill="#f6c533"/><path d="M20 26 v10" stroke="#4f8f45" stroke-width="2"/>`;
    else g = `<circle cx="20" cy="22" r="11" fill="${c}"/><circle cx="16" cy="18" r="3" fill="#fff" opacity=".5"/><path d="M20 11 q2 -5 6 -5 q-1 5 -6 5z" fill="#6cb85a"/>`;
    const q = window.G.q(key); const qs = q ? `<text x="34" y="10" font-size="9" text-anchor="end" fill="#e0a800">${'★'.repeat(q)}</text>` : '';
    return `<svg class="ico" viewBox="0 0 40 40" aria-hidden="true">${g}${qs}</svg>`;
  };
  A.cloth = function (k) { const c = window.CFG.clothes[k]; return A.mochi({ look: { hue: 40, hue2: 0, sat: 20, pattern: 'none' }, wear: { [c.slot]: k } }, { stage: 'adult', mood: 'happy' }); };

  /* ---------- 家・家具・動物 ---------- */
  A.house = function (v) {
    const lv = v.houseLv || 0, w = 64 + lv * 10;
    return `<svg viewBox="0 0 ${w + 20} 90" aria-hidden="true"><rect x="10" y="38" width="${w}" height="44" rx="5" fill="${v.wall}" stroke="#e5d6c2" stroke-width="1.5"/><path d="M4 42 L${10 + w / 2} 8 L${w + 16} 42z" fill="${v.roof}"/><path d="M4 42 L${10 + w / 2} 8 L${w + 16} 42" stroke="#fff" stroke-opacity=".5" stroke-width="2" fill="none"/><rect x="${w - 8}" y="14" width="8" height="16" fill="${v.roof}" opacity=".85"/><rect x="${10 + w / 2 - 8}" y="56" width="16" height="26" rx="7" fill="#c9905e"/><circle cx="${10 + w / 2 + 4}" cy="70" r="1.6" fill="#7a5a3a"/><rect x="18" y="50" width="14" height="12" rx="3" fill="#cfe9ff" stroke="#fff" stroke-width="2"/>${lv ? `<rect x="${w - 16}" y="50" width="14" height="12" rx="3" fill="#cfe9ff" stroke="#fff" stroke-width="2"/>` : ''}${lv > 1 ? `<rect x="${10 + w / 2 - 6}" y="44" width="12" height="8" rx="3" fill="#cfe9ff" stroke="#fff" stroke-width="1.5"/>` : ''}</svg>`;
  };
  A.furn = function (f, who) {
    const d = window.CFG.furniture[f] || {}; const c = d.c || '#ccc';
    const m = {
      bench: `<rect x="4" y="18" width="32" height="5" rx="2" fill="${c}"/><rect x="4" y="10" width="32" height="5" rx="2" fill="${c}"/><rect x="7" y="22" width="3" height="10" fill="#8a5a33"/><rect x="30" y="22" width="3" height="10" fill="#8a5a33"/>`,
      flowerpot: `<path d="M10 22 h20 l-3 14 h-14z" fill="${c}"/>${[0, 1, 2, 3, 4].map((i) => `<circle cx="${20 + Math.cos(i * 1.25) * 5}" cy="${13 + Math.sin(i * 1.25) * 5}" r="3.6" fill="#f7a6c8"/>`).join('')}<circle cx="20" cy="13" r="2.6" fill="#f6c533"/>`,
      lamp: `<rect x="18" y="12" width="4" height="26" fill="#6a5a4a"/><circle cx="20" cy="10" r="7" fill="${c}"/><circle cx="20" cy="10" r="11" fill="${c}" opacity=".25"/>`,
      fence: `<rect x="2" y="18" width="36" height="3" fill="${c}"/><rect x="2" y="27" width="36" height="3" fill="${c}"/>${[4, 14, 24, 34].map((x) => `<path d="M${x - 2} 36 v-22 l2 -3 l2 3 v22z" fill="${c}"/>`).join('')}`,
      pond: `<ellipse cx="20" cy="26" rx="18" ry="9" fill="${c}"/><ellipse cx="14" cy="24" rx="5" ry="1.6" fill="#fff" opacity=".6"/><circle cx="28" cy="27" r="3" fill="#6cb85a"/>`,
      tree: `<rect x="17" y="22" width="6" height="16" fill="#8a5a33"/><circle cx="20" cy="16" r="13" fill="${c}"/><circle cx="14" cy="12" r="4" fill="#fff" opacity=".2"/>`,
      sakura: `<rect x="17" y="22" width="6" height="16" fill="#8a5a33"/><circle cx="20" cy="15" r="14" fill="${c}"/>${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${20 + Math.cos(i) * 8}" cy="${15 + Math.sin(i) * 8}" r="2.4" fill="#fff" opacity=".7"/>`).join('')}`,
      swing: `<path d="M6 38 L12 6 L28 6 L34 38" stroke="${c}" stroke-width="3" fill="none"/><path d="M16 6 v20 M24 6 v20" stroke="#8a5a33" stroke-width="1.2"/><rect x="14" y="26" width="12" height="3" rx="1" fill="#8a5a33"/>`,
      mailbox: `<rect x="18" y="20" width="4" height="18" fill="#8a5a33"/><rect x="10" y="8" width="20" height="14" rx="6" fill="${c}"/><rect x="26" y="6" width="2" height="8" fill="#ffd95a"/>`,
      path: `<ellipse cx="11" cy="28" rx="8" ry="4" fill="${c}"/><ellipse cx="27" cy="30" rx="8" ry="4" fill="${c}"/><ellipse cx="19" cy="22" rx="7" ry="3.4" fill="${c}"/>`,
      grave: `<path d="M10 38 v-20 q10 -14 20 0 v20z" fill="${c}"/><path d="M8 38 h24" stroke="#9aa0aa" stroke-width="3"/><circle cx="20" cy="22" r="3" fill="#f7b6cf"/>`,
      memtree: `<rect x="17" y="22" width="6" height="16" fill="#8a5a33"/><circle cx="20" cy="15" r="13" fill="${c}"/><path d="M20 10 l1.6 3 l3.4 .5 l-2.5 2.3 l.6 3.4 l-3.1 -1.6 l-3.1 1.6 l.6 -3.4 l-2.5 -2.3 l3.4 -.5z" fill="#ffd95a"/>`,
      photo: `<rect x="8" y="10" width="24" height="22" rx="2" fill="${c}"/><rect x="11" y="13" width="18" height="16" fill="#fff"/><circle cx="20" cy="21" r="5" fill="#f7c6d6"/><path d="M16 38 l4 -6 l4 6" stroke="#8a5a33" stroke-width="2" fill="none"/>`
    };
    return `<svg viewBox="0 0 40 40" aria-hidden="true">${m[f] || `<circle cx="20" cy="20" r="12" fill="${c}"/>`}</svg>`;
  };
  A.animal = function (kind) {
    const m = {
      chicken: `<ellipse cx="22" cy="26" rx="12" ry="10" fill="#fff7e8"/><circle cx="14" cy="16" r="7" fill="#fff7e8"/><path d="M11 9 q2 -4 5 0 q2 -3 4 1" fill="#e8504a"/><path d="M7 16 l-4 1.5 l4 1.5z" fill="#f2b53c"/><circle cx="12" cy="15" r="1.2" fill="#333"/><path d="M32 22 q6 -4 4 -10 q-2 6 -6 6z" fill="#f0e6d2"/>`,
      cow: `<ellipse cx="22" cy="24" rx="14" ry="10" fill="#fff"/><ellipse cx="26" cy="20" rx="5" ry="4" fill="#3b3b3b"/><ellipse cx="9" cy="20" rx="7" ry="6" fill="#fff"/><ellipse cx="7" cy="23" rx="4" ry="3" fill="#f7c6c6"/><path d="M5 14 l-3 -3 M13 14 l3 -3" stroke="#d9c6a5" stroke-width="2"/><circle cx="8" cy="18" r="1.2" fill="#333"/>`,
      sheep: `${[10, 18, 26, 32].map((x, i) => `<circle cx="${x}" cy="${22 + (i % 2) * 2}" r="7" fill="#f5efe6"/>`).join('')}<circle cx="22" cy="17" r="7" fill="#f5efe6"/><ellipse cx="7" cy="22" rx="5" ry="5" fill="#5a4a3a"/><circle cx="6" cy="21" r="1" fill="#fff"/>`,
      goat: `<ellipse cx="22" cy="24" rx="13" ry="9" fill="#efe4d2"/><ellipse cx="9" cy="19" rx="6" ry="6" fill="#efe4d2"/><path d="M6 13 q-2 -6 2 -8 M11 13 q1 -6 5 -7" stroke="#a98a6a" stroke-width="1.8" fill="none"/><path d="M8 25 v4" stroke="#d9c6a5" stroke-width="2"/><circle cx="8" cy="18" r="1.2" fill="#333"/>`
    };
    return `<svg viewBox="0 0 40 40" aria-hidden="true">${m[kind] || ''}<path d="M12 34 v4 M18 34 v4 M26 34 v4 M32 34 v4" stroke="#a98a6a" stroke-width="2"/></svg>`;
  };
  A.weatherIcon = function (w, night) {
    const sun = night ? `<circle cx="20" cy="20" r="9" fill="#ffe9a8"/><circle cx="24" cy="17" r="8" fill="var(--sky2,#2c3e6b)"/>` : `<circle cx="20" cy="20" r="8" fill="#ffc93c"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M${20 + Math.cos(i * .785) * 11} ${20 + Math.sin(i * .785) * 11} L${20 + Math.cos(i * .785) * 15} ${20 + Math.sin(i * .785) * 15}" stroke="#ffc93c" stroke-width="2.4" stroke-linecap="round"/>`).join('')}`;
    const cloud = (x, y, s, f = '#fff') => `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="0" r="7" fill="${f}"/><circle cx="8" cy="-3" r="8" fill="${f}"/><circle cx="16" cy="1" r="6" fill="${f}"/><rect x="0" y="0" width="16" height="6" fill="${f}"/></g>`;
    const m = {
      '晴れ': sun, '曇り': cloud(8, 22, 1, '#e8ecf3'), '雨': cloud(8, 16, 1, '#dfe6ee') + '<path d="M12 28 l-2 6 M20 28 l-2 6 M28 28 l-2 6" stroke="#6aa6d9" stroke-width="2.4" stroke-linecap="round"/>',
      '大雨': cloud(8, 14, 1, '#c9d3df') + '<path d="M10 25 l-3 9 M17 25 l-3 9 M24 25 l-3 9 M31 25 l-3 9" stroke="#4a86c0" stroke-width="2.4" stroke-linecap="round"/>',
      '雪': cloud(8, 16, 1, '#eef2f7') + '<circle cx="12" cy="31" r="2" fill="#bcd6ee"/><circle cx="21" cy="34" r="2" fill="#bcd6ee"/><circle cx="29" cy="30" r="2" fill="#bcd6ee"/>',
      '虹': `<path d="M4 32 a16 16 0 0 1 32 0" stroke="#f27a7a" stroke-width="3" fill="none"/><path d="M8 32 a12 12 0 0 1 24 0" stroke="#f6c533" stroke-width="3" fill="none"/><path d="M12 32 a8 8 0 0 1 16 0" stroke="#6ab4e0" stroke-width="3" fill="none"/>`
    };
    return `<svg viewBox="0 0 40 40" aria-hidden="true">${m[w] || sun}</svg>`;
  };
})();
