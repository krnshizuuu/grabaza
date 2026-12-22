/* =========================================================
   ゲームのしくみ（状態・セーブ・各システム）
   画面（ui.js）はここの関数を呼ぶだけ。数値は config.js から読む。
   ========================================================= */
(function () {
  'use strict';
  const C = window.CFG;
  const G = (window.G = {});
  let S = null; // ゲームの状態（セーブされる）

  /* ---------------- 小さな道具 ---------------- */
  const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ri = (a, b) => Math.floor(rnd(a, b + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const chance = (p) => Math.random() < p;
  const wpick = (obj) => { const tot = Object.values(obj).reduce((a, b) => a + b, 0); let r = Math.random() * tot; for (const [k, w] of Object.entries(obj)) { if ((r -= w) < 0) return k; } return Object.keys(obj)[0]; };
  const ok = (msg, extra) => Object.assign({ ok: true, msg }, extra || {});
  const ng = (msg) => ({ ok: false, msg });
  G.util = { clamp, rnd, ri, pick, chance };

  /* ---------------- 日付 ---------------- */
  const DPS = C.daysPerSeason, YEAR = DPS * 4;
  const mod = (a, n) => ((a % n) + n) % n;
  G.seasonOf = (d) => C.seasons[Math.floor(mod(d - 1, YEAR) / DPS)];
  G.dayOfSeason = (d) => mod(d - 1, DPS) + 1;
  G.yearOf = (d) => Math.floor((d - 1) / YEAR) + 1;
  G.dateLabel = (d) => `${G.yearOf(d)}年目 ${G.seasonOf(d)}の${G.dayOfSeason(d)}日`;
  G.timeLabel = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  G.isNight = () => S.time >= 19 * 60 || S.time < 6 * 60;

  /* ---------------- 状態の初期値とセーブ ---------------- */
  function blankState() {
    return {
      v: C.saveVersion, title: C.title, started: false,
      player: { name: '', stamina: C.playerStaminaMax }, village: { name: '', b: {}, land: 0, houseLv: 0, roof: '#e98a8a', wall: '#fff6ea', paper: '#fff3e6', floor: '#e6c9a5', decor: [], points: 0 },
      day: 1, time: C.dayStartMin, weather: '晴れ', star: false,
      money: C.startMoney, ledger: [], earned: 0,
      chars: {}, nextId: 1, activeId: null, needEgg: false,
      rel: {}, inv: {}, wardrobe: {}, furnInv: {},
      farm: { plots: [] }, can: 1, recipes: [],
      animals: [], dex: { look: {}, evo: {}, crops: {}, fish: {}, bugs: {}, dishes: {}, furn: {}, clothes: {}, mats: {} },
      album: [], requests: [], eventDone: {}, daily: {}, pendingNames: [], pendingMemorial: [],
      settings: { bgm: true, se: true, vib: true }, tut: { step: 0, done: {} }, lastReport: null, busy: false
    };
  }
  // 古いセーブにも新しい項目を足して壊れないようにする
  function migrate(o) {
    const base = blankState();
    const fill = (t, s) => { for (const k in s) { if (t[k] === undefined) t[k] = s[k]; else if (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) && t[k] && typeof t[k] === 'object' && !Array.isArray(t[k])) fill(t[k], s[k]); } };
    fill(o, base);
    Object.values(o.chars).forEach((c) => fill(c, blankChar()));
    o.v = C.saveVersion; o.busy = false;
    return o;
  }
  G.load = function () {
    try { const raw = localStorage.getItem(C.saveKey); if (raw) { S = migrate(JSON.parse(raw)); return true; } } catch (e) { console.warn(e); }
    S = blankState(); return false;
  };
  G.save = function () { try { localStorage.setItem(C.saveKey, JSON.stringify(S)); return true; } catch (e) { return false; } };
  G.state = () => S;
  G.exportData = () => { const s = JSON.stringify(S); return btoa(unescape(encodeURIComponent(s))); };
  G.importData = function (txt) {
    try {
      const o = JSON.parse(decodeURIComponent(escape(atob(txt.trim()))));
      if (!o || !o.chars || !o.player) return ng('データの形式が正しくありません');
      S = migrate(o); G.save(); return ok('データを復元しました');
    } catch (e) { return ng('データを読み込めませんでした'); }
  };
  G.resetAll = function () { S = blankState(); try { localStorage.removeItem(C.saveKey); } catch (e) {} };

  /* ---------------- キャラクター ---------------- */
  function blankChar() {
    return {
      id: 0, name: '', sex: 'f', born: null, egg: true, gen: 1, family: 'player', parents: [], spouse: null, marriedDay: null, children: [],
      alive: true, death: null, st: { full: 70, water: 70, stamina: 100, energy: 80, happy: 60, clean: 80, health: 85, stress: 10 },
      bond: 20, pers: 'nonbiri', likes: [], dislikes: [], hobby: 'お昼寝', abil: { farm: 5, cook: 5, fish: 5, body: 5, know: 5, comm: 5 },
      look: { hue: 340, hue2: 30, sat: 70, pattern: 'none' }, evo: 'basic', evoLv: 0, evoPts: { plant: 0, water: 0, animal: 0, star: 0, flower: 0, fluffy: 0 },
      ill: null, hist: [], traits: [], lifespan: 80, warnOld: null, lowDays: 0, preg: null, job: null, helper: true,
      wear: { hat: null, acc: null }, mem: [], nutr: 60, today: { veg: 0, fruit: 0, prot: 0, carb: 0 }, stage: 'egg', petCount: 0, lastWarn: {}
    };
  }
  const FOODS_FOR_LIKES = ['salad', 'soup', 'onigiri', 'curry', 'omelet', 'stew', 'cake', 'juice', 'cookie', 'grilledfish', 'pan', 'strawberry', 'apple', 'tomato', 'carrot', 'pumpkin', 'watermelon', 'mochi', 'pie', 'sushi', 'bakedpotato', 'grape', 'cucumber', 'onion'];
  function makeChar(o = {}) {
    const c = Object.assign(blankChar(), {
      id: S.nextId++, sex: o.sex || pick(['f', 'm']), pers: o.pers || pick(C.personalities).id, hobby: o.hobby || pick(C.hobbies),
      look: o.look || { hue: ri(0, 359), hue2: ri(0, 359), sat: ri(55, 80), pattern: pick(C.patterns) }
    }, o);
    if (!o.likes) { const f = FOODS_FOR_LIKES.slice().sort(() => Math.random() - .5); c.likes = f.slice(0, 2); c.dislikes = f.slice(2, 3); }
    if (!o.traits) { c.traits = []; if (chance(.1)) c.traits.push('weak'); else if (chance(.1)) c.traits.push('strong'); }
    if (!o.lifespan) c.lifespan = Math.max(C.lifespan.min, Math.round(C.lifespan.base + rnd(-C.lifespan.spread, C.lifespan.spread) + (c.traits.includes('strong') ? 3 : 0) - (c.traits.includes('weak') ? 3 : 0)));
    if (!o.abil) Object.keys(c.abil).forEach((k) => (c.abil[k] = ri(3, 10)));
    S.chars[c.id] = c;
    c.stage = stageOf(c);
    discoverLook(c);
    return c;
  }
  G.char = (id) => S.chars[id];
  G.ageYears = (c) => (c.egg || c.born == null ? -1 : (S.day - c.born) / C.daysPerYearOfAge);
  function stageOf(c) { if (c.egg) return 'egg'; const a = G.ageYears(c); let s = 'baby'; C.stages.forEach((st) => { if (st.id !== 'egg' && a >= st.from) s = st.id; }); return s; }
  G.stageOf = stageOf;
  G.stageName = (id) => (C.stages.find((s) => s.id === id) || {}).name || '';
  const STAGE_I = Object.fromEntries(C.stages.map((s, i) => [s.id, i]));
  G.stageAtLeast = (c, id) => STAGE_I[stageOf(c)] >= STAGE_I[id];
  const isAdult = (c) => c.alive && !c.egg && G.stageAtLeast(c, C.marriageStage);
  G.isAdult = isAdult;
  G.household = (all) => Object.values(S.chars).filter((c) => c.family === 'player' && (all || c.alive));
  G.residents = (all) => Object.values(S.chars).filter((c) => c.family === 'res' && (all || c.alive));
  G.active = () => { let c = S.chars[S.activeId]; if (!c || !c.alive) { c = G.household().find((x) => !x.egg) || G.household()[0]; S.activeId = c ? c.id : null; } return c || null; };
  G.setActive = (id) => { const c = S.chars[id]; if (c && c.alive && c.family === 'player') { S.activeId = id; G.save(); return ok(`${c.name}を中心にお世話します`); } return ng('選べません'); };
  G.persOf = (c) => C.personalities.find((p) => p.id === c.pers) || C.personalities[0];
  G.hueFamily = (h) => ['あか', 'だいだい', 'きいろ', 'みどり', 'あお', 'むらさき'][Math.floor(((h + 30) % 360) / 60)];
  function discoverLook(c) { if (c.egg) return; const k = c.look.pattern + '|' + G.hueFamily(c.look.hue); S.dex.look[k] = 1; if (c.evo) S.dex.evo[c.evo] = 1; }

  // 親から子へ：色・模様・性格・能力を受け継ぐ（ときどき突然変異）
  function inherit(a, b) {
    const pa = pick([a, b]), pb = pa === a ? b : a;
    let hue = ((a.look.hue + b.look.hue) / 2 + (Math.abs(a.look.hue - b.look.hue) > 180 ? 180 : 0) + rnd(-15, 15) + 360) % 360;
    let hue2 = pick([a.look.hue2, b.look.hue2]);
    let pattern = pick([a.look.pattern, b.look.pattern]);
    const traits = [];
    if ((a.traits.includes('weak') || b.traits.includes('weak')) && chance(.4)) traits.push('weak');
    else if ((a.traits.includes('strong') || b.traits.includes('strong')) && chance(.4)) traits.push('strong');
    let rare = false;
    if (chance(C.mutationChance)) { if (chance(.5)) hue = ri(0, 359); else pattern = pick(C.patterns); }
    if (chance(C.rareBirthChance)) { rare = true; pattern = pick(['star', 'heart']); hue2 = ri(0, 359); }
    const abil = {}; Object.keys(a.abil).forEach((k) => (abil[k] = clamp(Math.round((a.abil[k] + b.abil[k]) / 4 + rnd(0, 6)), 1, 40)));
    return {
      look: { hue: Math.round(hue), hue2, sat: Math.round((a.look.sat + b.look.sat) / 2), pattern, shiny: rare },
      pers: chance(.75) ? pick([a.pers, b.pers]) : pick(C.personalities).id,
      hobby: chance(.5) ? pick([pa.hobby, pb.hobby]) : pick(C.hobbies), abil, traits,
      lifespan: Math.max(C.lifespan.min, Math.round((a.lifespan + b.lifespan) / 2 + rnd(-4, 4))),
      likes: [pick(pa.likes), pick(FOODS_FOR_LIKES)], rare
    };
  }

  // 近い親せき（親・祖父母・兄弟・いとこ・親子）かどうか
  function ancestors(c, depth = 2) { const set = new Set([c.id]); let cur = [c]; for (let i = 0; i < depth; i++) { const nx = []; cur.forEach((x) => x.parents.forEach((p) => { set.add(p); if (S.chars[p]) nx.push(S.chars[p]); })); cur = nx; } return set; }
  G.isKin = (a, b) => { const A = ancestors(a), B = ancestors(b); for (const x of A) if (B.has(x)) return true; return false; };

  /* ---------------- 関係（なかよし度） ---------------- */
  const rkey = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  G.rel = (a, b) => S.rel[rkey(a, b)] || { aff: 0, st: 'none' };
  function relSet(a, b, d) { const k = rkey(a, b); const r = S.rel[k] || (S.rel[k] = { aff: 0, st: 'none' }); r.aff = clamp(r.aff + d, 0, C.rel.max); if (r.st === 'none' || r.st === 'acq' || r.st === 'friend' || r.st === 'close') r.st = r.aff >= C.rel.close ? 'close' : r.aff >= C.rel.friend ? 'friend' : 'acq'; return r; }
  G.relLabel = (r) => ({ none: 'はじめまして', acq: '知り合い', friend: '友達', close: '仲良し', lover: '恋人', engaged: '婚約中', married: '夫婦', family: '家族' }[r.st] || '');

  /* ---------------- 持ち物 ---------------- */
  G.itemDef = function (key) {
    const [id] = key.split('#');
    if (id.startsWith('seed_')) { const cid = id.slice(5); const it = C.items[cid] || {}; return { n: (it.n || cid) + 'の種', cat: 'seed', buy: C.crops[cid] ? C.crops[cid].seed : 0, sell: Math.round((C.crops[cid] ? C.crops[cid].seed : 20) / 2), c: it.c, crop: cid }; }
    if (id.startsWith('fish_')) { const f = C.fish.find((x) => 'fish_' + x.id === id); return f ? { n: f.n, cat: 'fish', sell: f.sell, nut: { prot: 3 }, full: 6, c: '#8fb7d9', fish: true } : { n: id, cat: 'fish', sell: 1 }; }
    if (id.startsWith('bug_')) { const b = C.bugs.find((x) => 'bug_' + x.id === id); return b ? { n: b.n, cat: 'bug', sell: b.sell, c: '#a8c96a' } : { n: id, cat: 'bug', sell: 1 }; }
    return C.items[id] || { n: id, cat: 'mat', sell: 1 };
  };
  G.q = (key) => +(key.split('#')[1] || 0);
  G.has = (key, n = 1) => (S.inv[key] || 0) >= n;
  G.count = (id) => Object.entries(S.inv).filter(([k]) => k.split('#')[0] === id || (id === 'fish' && k.startsWith('fish_'))).reduce((a, [, v]) => a + v, 0);
  function addItem(key, n = 1) { S.inv[key] = (S.inv[key] || 0) + n; const id = key.split('#')[0]; const d = G.itemDef(id); if (d.cat === 'dish') S.dex.dishes[id] = 1; if (d.cat === 'mat') S.dex.mats[id] = 1; if (d.cat === 'crop') S.dex.crops[id] = 1; if (id.startsWith('fish_')) S.dex.fish[id.slice(5)] = 1; if (id.startsWith('bug_')) S.dex.bugs[id.slice(4)] = 1; }
  function removeItem(key, n = 1) { if (!S.inv[key] || S.inv[key] < n) return false; S.inv[key] -= n; if (S.inv[key] <= 0) delete S.inv[key]; return true; }
  // idで指定（品質は低いものから使う）。'fish' はどの魚でも
  function takeById(id) { const keys = Object.keys(S.inv).filter((k) => k.split('#')[0] === id || (id === 'fish' && k.startsWith('fish_'))).sort((a, b) => G.q(a) - G.q(b)); if (!keys.length) return null; removeItem(keys[0]); return keys[0]; }
  G.addItem = addItem; G.removeItem = removeItem;
  G.invList = (filter) => Object.entries(S.inv).filter(([k, n]) => n > 0 && (!filter || filter(G.itemDef(k), k))).map(([k, n]) => ({ key: k, n, def: G.itemDef(k), q: G.q(k) }));
  G.edible = (d) => !!(d.full || d.drink) && d.cat !== 'feed';

  /* ---------------- お金 ---------------- */
  function pay(amt, desc) { if (S.money < amt) return false; S.money -= amt; S.ledger.unshift({ d: S.day, t: desc, a: -amt, b: S.money }); S.ledger.length = Math.min(S.ledger.length, 300); return true; }
  function earn(amt, desc) { amt = Math.round(amt); S.money += amt; S.earned += amt; S.ledger.unshift({ d: S.day, t: desc, a: amt, b: S.money }); S.ledger.length = Math.min(S.ledger.length, 300); }
  G.pay = pay; G.earn = earn;

  /* ---------------- 時間を進める（行動ごと） ---------------- */
  function canAct(key) {
    const [min, sta] = C.act[key] || [0, 0];
    if (S.time + min > C.dayEndMin) return ng('もう夜おそいので、今日はこれ以上できません。「寝る」で次の日へ');
    if (S.player.stamina < sta) return ng('プレイヤーの体力が足りません。昼寝をするか、寝て回復しましょう');
    return null;
  }
  G.canAct = canAct;
  function spend(key, mult = 1) { const [min, sta] = C.act[key] || [0, 0]; S.player.stamina = clamp(S.player.stamina - Math.round(sta * mult), 0, C.playerStaminaMax); passTime(Math.round(min * mult)); }
  function passTime(min) {
    const before = S.time; S.time = Math.min(C.dayEndMin, S.time + min); const h = (S.time - before) / 60;
    G.household().forEach((c) => {
      if (c.egg) return; const p = G.persOf(c); const st = c.st;
      st.full = clamp(st.full - C.decayPerHour.full * h * (p.hunger || 1));
      st.water = clamp(st.water - C.decayPerHour.water * h);
      st.clean = clamp(st.clean - C.decayPerHour.clean * h);
      st.energy = clamp(st.energy - C.decayPerHour.energy * h);
      if (st.full < 15 || st.water < 15) { st.happy = clamp(st.happy - 2 * h); st.stress = clamp(st.stress + 2 * h); }
    });
    // 自分でできる子は、お昼・夕方・夜に自分で食べたりお風呂に入ったりする
    [[12 * 60, 'meal'], [18 * 60, 'meal'], [20 * 60, 'bath']].forEach(([t, k]) => { if (before < t && S.time >= t) autoCare(k); });
  }
  G.passTime = passTime;
  function autoCare(kind) {
    // 大きくなった家族は、小さい子の子育てを手伝う
    const carers = G.household().filter((c) => !c.egg && c.helper && G.stageAtLeast(c, 'youth') && !(c.ill && c.ill.stage >= 1));
    if (carers.length) G.household().forEach((k) => {
      if (k.egg || G.stageAtLeast(k, 'youth')) return;
      if (kind === 'meal' && k.st.full < 50) { const it = G.invList((d) => G.edible(d) && d.cat !== 'med').sort((a, b) => (a.def.sell || 0) - (b.def.sell || 0))[0]; if (it) { removeItem(it.key); eatEffect(k, it.key); note(`${carers[0].name}が${k.name}に${it.def.n}を食べさせてくれました`); } }
      if (kind === 'meal' && k.st.water < 50) k.st.water = clamp(k.st.water + 35);
      if (kind === 'bath' && k.st.clean < 40) { k.st.clean = 100; note(`${carers[0].name}が${k.name}をお風呂に入れてくれました`); }
    });
    G.household().forEach((c) => {
      if (c.egg || !G.stageAtLeast(c, 'child')) return;
      const self = G.stageAtLeast(c, 'youth') || G.persOf(c).auto;
      if (!self) return;
      if (kind === 'meal' && c.st.full < 45) {
        const it = G.invList((d) => G.edible(d) && d.cat !== 'dish' && d.cat !== 'med').sort((a, b) => (a.def.sell || 0) - (b.def.sell || 0))[0] || G.invList((d) => d.cat === 'dish').sort((a, b) => (a.def.sell || 0) - (b.def.sell || 0))[0];
        if (it) { removeItem(it.key); eatEffect(c, it.key); note(`${c.name}は自分で${it.def.n}を食べました`); }
      }
      if (kind === 'meal' && c.st.water < 40) { c.st.water = clamp(c.st.water + 30); }
      if (kind === 'bath' && c.st.clean < 35) { c.st.clean = 100; note(`${c.name}は自分でお風呂に入りました`); }
    });
  }
  let notes = []; function note(t) { notes.push(t); }
  G.takeNotes = () => { const n = notes; notes = []; return n; };

  /* ---------------- 思い出・アルバム・図鑑 ---------------- */
  function album(kind, text, ids) { S.album.unshift({ d: S.day, kind, text, ids: ids || [], looks: (ids || []).map((i) => snap(S.chars[i])).filter(Boolean) }); (ids || []).forEach((i) => { const c = S.chars[i]; if (c) c.mem.unshift({ d: S.day, t: text }); }); }
  function snap(c) { if (!c) return null; return { id: c.id, look: c.look, evo: c.evo, evoLv: c.evoLv, stage: stageOf(c), wear: Object.assign({}, c.wear), sex: c.sex }; }
  G.album = album;

  /* ---------------- はじめる ---------------- */
  G.newGame = function (player, village) {
    S = blankState(); S.started = true; S.player.name = player; S.village.name = village; S.title = C.title;
    S.farm.plots = Array.from({ length: C.plotsStart }, () => ({ till: false, crop: null, water: false }));
    S.recipes = Object.keys(C.recipes).filter((k) => C.recipes[k].start);
    S.weather = rollWeather(); S.inv = { dango: 3, seed_turnip: 4 };
    const egg = makeChar({ egg: true, family: 'player', gen: 1 });
    S.activeId = egg.id;
    for (let i = 0; i < C.residentMin; i++) newResident(i < 2 ? 'adult' : null);
    // 住民のうち1組は最初から夫婦で、子供が1人
    const ad = G.residents().filter(isAdult); const a = ad.find((x) => x.sex === 'f'), b = ad.find((x) => x.sex === 'm');
    if (a && b) { marry(a, b, true); const k = makeChar(Object.assign(inherit(a, b), { family: 'res', egg: false, born: S.day - ri(10, 25), parents: [a.id, b.id], gen: Math.max(a.gen, b.gen) + 1 })); k.name = uniqueName(); a.children.push(k.id); b.children.push(k.id); k.stage = stageOf(k); }
    genRequests();
    G.save(); return egg;
  };
  function uniqueName() { const used = new Set(Object.values(S.chars).map((c) => c.name)); const free = C.names.filter((n) => !used.has(n)); return free.length ? pick(free) : pick(C.names) + ri(2, 9); }
  G.suggestName = uniqueName;
  function newResident(stage) {
    const years = stage === 'adult' ? ri(20, 34) : pick([ri(19, 35), ri(19, 35), ri(36, 60), ri(66, 74), ri(8, 16)]);
    const c = makeChar({ egg: false, family: 'res', born: S.day - Math.round(years * C.daysPerYearOfAge), gen: 1 });
    c.name = uniqueName(); c.stage = stageOf(c); c.job = isAdult(c) ? pick(C.jobs).id : null;
    c.st = { full: 80, water: 80, stamina: 90, energy: 80, happy: 70, clean: 80, health: 85, stress: 15 };
    return c;
  }
  G.hatch = function (id, name) {
    const c = S.chars[id]; if (!c || !c.egg) return ng('');
    c.egg = false; c.born = S.day; c.name = (name || '').trim() || uniqueName(); c.stage = 'baby';
    c.st = { full: 60, water: 60, stamina: 100, energy: 80, happy: 70, clean: 90, health: 90, stress: 0 };
    discoverLook(c); S.dex.evo.basic = 1;
    album('birth', `${c.name}が生まれました`, [c.id]);
    S.pendingNames = S.pendingNames.filter((x) => x !== id);
    if (!S.activeId || !S.chars[S.activeId] || S.chars[S.activeId].egg) S.activeId = c.id;
    G.save(); return ok(`${c.name}が生まれました！`);
  };
  G.newEgg = function () { const egg = makeChar({ egg: true, family: 'player', gen: 1 }); S.needEgg = false; S.activeId = egg.id; album('egg', '新しい不思議な卵がやってきました', []); G.save(); return egg; };

  /* ---------------- お世話 ---------------- */
  function eatEffect(c, key) {
    const id = key.split('#')[0], d = G.itemDef(id), q = G.q(key), p = G.persOf(c);
    c.st.full = clamp(c.st.full + (d.full || 0) * (1 + q * .15));
    if (d.drink) c.st.water = clamp(c.st.water + d.drink);
    let hap = (d.hap || 2) * (p.food || 1) + q * 2;
    const liked = c.likes.includes(id), disliked = c.dislikes.includes(id);
    if (liked) hap += 15; if (disliked) hap -= 12;
    c.st.happy = clamp(c.st.happy + hap);
    if (d.heal) c.st.health = clamp(c.st.health + d.heal);
    const n = d.nut || {}; const baby = !G.stageAtLeast(c, 'child') && (id === 'milk' || id === 'goatmilk');
    Object.keys(c.today).forEach((k) => (c.today[k] += baby ? 1 : n[k] || 0));
    if (n.veg) c.evoPts.plant += n.veg * .3; if (n.prot && !d.fish && id !== 'grilledfish' && id !== 'sushi') c.evoPts.animal += n.prot * .3;
    if (d.fish || id === 'grilledfish' || id === 'sushi') c.evoPts.water += 1;
    if (c.ill && c.ill.id === 'malnutrition') c.ill.treated = (c.ill.treated || 0) + .5;
    // 食中毒：古い・生の魚で夏はまれに
    return liked ? 'like' : disliked ? 'dislike' : 'ok';
  }
  G.care = function (id, kind, arg) {
    const c = S.chars[id]; if (!c || !c.alive) return ng('');
    if (c.egg) return ng('まだ卵です。やさしく見守りましょう');
    const map = { feed: 'feed', drink: 'drink', bath: 'bath', play: 'play', pet: 'pet', talk: 'talk', gift: 'gift', dress: 'dress', rest: 'rest', medicine: 'medicine', hospital: 'hospital' };
    const k = map[kind]; const e = canAct(k); if (e) return e;
    const p = G.persOf(c), st = c.st, baby = !G.stageAtLeast(c, 'child');
    let msg = '', mood = 'happy';
    switch (kind) {
      case 'feed': {
        if (!arg || !G.has(arg)) return ng('食べ物を選んでください');
        if (st.full >= 95) return ng(`${c.name}はおなかいっぱいみたい`);
        removeItem(arg); const r = eatEffect(c, arg); spend('feed');
        msg = r === 'like' ? `${c.name}は大好きな${G.itemDef(arg).n}に大喜び！` : r === 'dislike' ? `${c.name}は${G.itemDef(arg).n}がちょっと苦手みたい…` : `${c.name}は${G.itemDef(arg).n}を食べました`;
        mood = r === 'dislike' ? 'angry' : 'laugh'; c.bond = clamp(c.bond + 1); markTut('feed'); break;
      }
      case 'drink': st.water = clamp(st.water + 40); c.evoPts.water += .3; spend('drink'); msg = `${c.name}はお水をごくごく飲みました`; break;
      case 'bath': st.clean = 100; st.happy = clamp(st.happy + (baby ? 2 : 6)); st.stress = clamp(st.stress - 6); c.evoPts.fluffy += .7; spend('bath'); msg = `${c.name}はぴかぴかになりました`; markTut('care'); break;
      case 'play': {
        if (st.energy < 10 || st.stamina < 10) return ng(`${c.name}は疲れていて遊べません。休ませてあげましょう`);
        const hb = ['歌', 'お絵かき', '散歩', '虫とり'].includes(c.hobby) ? 1.2 : 1;
        st.happy = clamp(st.happy + 16 * (p.play || 1) * hb); st.stress = clamp(st.stress - 15); st.energy = clamp(st.energy - 14); st.stamina = clamp(st.stamina - 12); st.full = clamp(st.full - 5); c.bond = clamp(c.bond + 3 * (p.bond || 1));
        c.abil.body = clamp(c.abil.body + .4, 0, 100);
        if (S.time >= 19 * 60 || S.star) c.evoPts.star += S.star ? 2 : 1;
        if (C.rainyWeather.includes(S.weather)) c.evoPts.water += 1;
        if (S.weather === '雪') c.evoPts.fluffy += .5;
        spend('play'); msg = `${c.name}と${S.time >= 19 * 60 ? '夜空の下で' : ''}いっぱい遊びました`; mood = 'laugh'; markTut('care'); break;
      }
      case 'pet': {
        c.petCount = (c.petCount || 0) + 1; const eff = c.petCount <= 3 ? 1 : .3;
        st.happy = clamp(st.happy + 6 * eff); st.stress = clamp(st.stress - 5 * eff); c.bond = clamp(c.bond + 2 * (p.bond || 1) * eff); c.evoPts.fluffy += .5 * eff;
        spend('pet'); msg = eff < 1 ? `${c.name}はちょっとなでられ疲れたみたい` : `${c.name}はうれしそうに目を細めました`; markTut('care'); break;
      }
      case 'talk': {
        c.bond = clamp(c.bond + 2 * (p.bond || 1)); st.happy = clamp(st.happy + 3); st.stress = clamp(st.stress - 4); if (!baby) c.abil.comm = clamp(c.abil.comm + .3, 0, 100);
        spend('talk'); msg = `「${G.line(c)}」`; mood = 'talk'; break;
      }
      case 'gift': {
        if (!arg || !G.has(arg)) return ng('プレゼントを選んでください');
        const d = G.itemDef(arg); removeItem(arg);
        const id0 = arg.split('#')[0]; let h = 6; if (c.likes.includes(id0)) h = 20; else if (c.dislikes.includes(id0)) h = -8;
        if (d.flower) { h += 4; c.evoPts.flower += 2; }
        st.happy = clamp(st.happy + h); c.bond = clamp(c.bond + (h > 0 ? 4 : -2));
        spend('gift'); msg = h >= 20 ? `${c.name}は大喜び！` : h < 0 ? `${c.name}はあまりうれしくなさそう…` : `${c.name}は${d.n}を受け取りました`; mood = h < 0 ? 'angry' : 'laugh'; break;
      }
      case 'dress': {
        const [slot, cid] = arg || [];
        if (cid && !(S.wardrobe[cid] > 0)) return ng('その服を持っていません');
        c.wear[slot] = cid || null; st.happy = clamp(st.happy + 2); spend('dress'); msg = cid ? `${c.name}に${C.clothes[cid].n}を着せました` : 'はずしました'; break;
      }
      case 'rest': st.energy = clamp(st.energy + 25); st.stamina = clamp(st.stamina + 25); st.stress = clamp(st.stress - 10); if (c.ill) c.ill.rested = true; spend('rest'); msg = `${c.name}はゆっくり休みました`; mood = 'sleep'; break;
      case 'medicine': {
        if (!arg || !G.has(arg)) return ng('お薬を選んでください');
        const mid = arg.split('#')[0]; removeItem(arg); spend('medicine');
        if (mid === 'vitamin') { st.health = clamp(st.health + 10); st.energy = clamp(st.energy + 15); msg = `${c.name}は元気が出ました`; break; }
        if (c.ill) { c.ill.treated = (c.ill.treated || 0) + (mid === 'strongmed' ? 2 : 1); c.ill.med = true; msg = `${c.name}にお薬を飲ませました。休ませると早く治ります`; }
        else { st.health = clamp(st.health + 2); msg = `${c.name}は病気ではないみたい`; }
        break;
      }
      case 'hospital': {
        const fee = C.hospitalFee; let aid = false;
        if (!pay(fee, `${c.name}の診察・治療`)) { aid = true; S.ledger.unshift({ d: S.day, t: `${c.name}の治療（助け合い基金が負担）`, a: 0, b: S.money }); }
        spend('hospital');
        const big = S.village.b.hospital2 ? 1 : 0; const doc = G.household().some((x) => x.job === 'doctor') ? 1 : 0;
        if (c.ill) {
          const I = illDef(c.ill.id); const was = c.ill.hidden;
          c.ill.hidden = false; c.ill.treated = (c.ill.treated || 0) + 3 + big + doc; c.ill.hosp = true;
          if (c.ill.stage > 0 && chance(.7 + big * .2)) c.ill.stage--;
          c.ill.sevNights = 0; st.health = clamp(st.health + 8);
          msg = (was ? `検査で${I.name}が早めに見つかりました。` : `${I.name}の治療を受けました。`) + (aid ? '（治療費は村の助け合い基金が出してくれました）' : '');
        } else { st.health = clamp(st.health + 4); msg = '健康診断の結果、異常はありませんでした' + (aid ? '（助け合い基金）' : ''); }
        mood = 'normal'; break;
      }
    }
    G.save(); return ok(msg, { mood });
  };
  G.line = function (c) {
    const st = stageOf(c);
    if (st === 'baby') return pick(C.talk.baby); if (st === 'toddler') return pick(C.talk.toddler);
    if (c.ill && !c.ill.hidden) return pick(C.talk.sick);
    if (c.st.full < 30) return pick(C.talk.hungry); if (c.st.water < 30) return pick(C.talk.thirsty); if (c.st.clean < 30) return pick(C.talk.dirty);
    if (c.st.energy < 20) return pick(C.talk.tired);
    if (st === 'elder' && chance(.5)) return pick(C.talk.elder);
    const lover = Object.entries(S.rel).find(([k, r]) => k.split('|').includes(String(c.id)) && (r.st === 'lover' || r.st === 'engaged'));
    if (lover && chance(.3)) return pick(C.talk.love);
    if (c.warnOld && chance(.4)) return '最近、少し疲れやすくなったなあ…';
    if (c.st.happy > 75 && chance(.5)) return pick(C.talk.happy);
    return pick(C.talk[c.pers] || C.talk.happy);
  };
  G.mood = function (c) {
    if (c.egg) return 'egg';
    if (c.ill && !c.ill.hidden && c.ill.stage >= 1) return 'sick';
    if (G.isNight() && S.time >= 21 * 60 && !G.stageAtLeast(c, 'youth')) return 'sleep';
    if (c.st.energy < 12) return 'sleep';
    if (c.st.full < 18 || c.st.water < 18) return 'cry';
    if (c.st.stress > 75) return 'angry';
    if (c.st.happy > 80) return 'laugh';
    if (c.st.happy > 55) return 'happy';
    return 'normal';
  };

  /* ---------------- 農業 ---------------- */
  G.plotSeason = (i) => (S.village.b.greenhouse && i < C.greenhousePlots ? 'all' : G.seasonOf(S.day));
  G.farmAct = function (i, kind, arg) {
    const pl = S.farm.plots[i]; if (!pl) return ng('');
    const e = canAct(kind === 'fert' ? 'fertilize' : kind); if (e) return e;
    const helper = G.active(); const gain = (k, v) => { if (helper && G.stageAtLeast(helper, 'child')) helper.abil[k] = clamp(helper.abil[k] + v, 0, 100); };
    if (kind === 'till') { if (pl.till) return ng('もう耕してあります'); pl.till = true; spend('till'); gain('farm', .2); markTut('till'); return ok('畑を耕しました'); }
    if (kind === 'plant') {
      if (!pl.till) return ng('先に耕しましょう'); if (pl.crop) return ng('もう植えてあります');
      const key = arg; if (!key || !G.has(key)) return ng('種を選んでください');
      const cid = G.itemDef(key).crop; const cr = C.crops[cid]; const se = G.plotSeason(i);
      if (se !== 'all' && !cr.seasons.includes(se)) return ng(`${C.items[cid].n}は${cr.seasons.join('・')}に育ちます（今は${se}）`);
      removeItem(key); pl.crop = { id: cid, age: 0, q: 0, fert: 0, regrown: false }; pl.water = C.rainyWeather.includes(S.weather) || pl.water; spend('plant'); gain('farm', .2); markTut('plant'); return ok(`${C.items[cid].n}の種をまきました`);
    }
    if (kind === 'water') {
      if (!pl.crop) return ng('何も植わっていません'); if (pl.water) return ng('もう水やりしてあります');
      // じょうろのレベルで一度に何マス水やりできるか
      const n = S.can; let done = 0; const idxs = [i, ...S.farm.plots.map((_, j) => j).filter((j) => j !== i)];
      for (const j of idxs) { const p = S.farm.plots[j]; if (p.crop && !p.water && done < n) { p.water = true; done++; } }
      spend('water'); gain('farm', .1); markTut('water'); return ok(done > 1 ? `${done}マスに水をあげました` : '水をあげました');
    }
    if (kind === 'fert') {
      if (!pl.crop) return ng('何も植わっていません'); const key = arg; if (!key || !G.has(key)) return ng('肥料がありません');
      removeItem(key); pl.crop.fert = Math.max(pl.crop.fert, key === 'goodfert' ? 2 : 1); spend('fertilize'); return ok('肥料をあげました。品質と収穫量が上がりやすくなります');
    }
    if (kind === 'harvest') {
      const cr = pl.crop; if (!cr) return ng(''); const def = C.crops[cr.id];
      if (cr.age < def.days) return ng(`あと${def.days - cr.age}日で収穫できます`);
      const farmer = Math.max(...G.household().filter((c) => !c.egg).map((c) => c.abil.farm), 0);
      let n = ri(def.yield[0], def.yield[1]) + (cr.fert >= 2 && chance(.5) ? 1 : 0);
      const qp = cr.q / Math.max(1, def.days) + cr.fert * .25 + farmer / 200; const q = qp > .9 ? 2 : qp > .55 ? 1 : 0;
      addItem(q ? `${cr.id}#${q}` : cr.id, n); S.dex.crops[cr.id] = 1;
      if (def.regrow) { cr.age = def.days - def.regrow; cr.regrown = true; } else { pl.crop = null; pl.till = false; }
      spend('harvest'); gain('farm', .3); markTut('harvest');
      return ok(`${C.items[cr.id].n}を${n}個収穫しました${q ? '（' + '★'.repeat(q) + '）' : ''}`);
    }
    return ng('');
  };
  G.waterAll = function () {
    const targets = S.farm.plots.filter((p) => p.crop && !p.water).length; if (!targets) return ng('水やりが必要なマスはありません');
    let msgs = 0; let i = 0;
    while (S.farm.plots.some((p) => p.crop && !p.water) && i++ < 50) { const j = S.farm.plots.findIndex((p) => p.crop && !p.water); const r = G.farmAct(j, 'water'); if (!r.ok) return msgs ? ok(`途中まで水やりしました。${r.msg}`) : r; msgs++; }
    return ok('全部のマスに水をあげました');
  };

  /* ---------------- 料理 ---------------- */
  function findIngredient(need, used) {
    const opts = Array.isArray(need) ? need : [need];
    for (const id of opts) { const keys = Object.keys(S.inv).filter((k) => (k.split('#')[0] === id || (id === 'fish' && k.startsWith('fish_'))) && S.inv[k] - (used[k] || 0) > 0).sort((a, b) => G.q(a) - G.q(b)); if (keys.length) return keys[0]; }
    return null;
  }
  G.canCook = function (rid) { const r = C.recipes[rid]; const used = {}; const out = []; for (const n of r.need) { const k = findIngredient(n, used); if (!k) return null; used[k] = (used[k] || 0) + 1; out.push(k); } return out; };
  G.cook = function (rid) {
    if (!S.recipes.includes(rid)) return ng('まだレシピを知りません');
    const e = canAct('cook'); if (e) return e;
    const keys = G.canCook(rid); if (!keys) return ng('材料が足りません');
    const avgQ = keys.reduce((a, k) => a + G.q(k), 0) / keys.length; keys.forEach((k) => removeItem(k));
    const chef = Math.max(...G.household().filter((c) => !c.egg && G.stageAtLeast(c, 'child')).map((c) => c.abil.cook), 0);
    const q = avgQ + chef / 40 > 1.6 ? 2 : avgQ + chef / 40 > .8 ? 1 : 0;
    addItem(q ? rid + '#' + q : rid); spend('cook');
    const a = G.active(); if (a && G.stageAtLeast(a, 'child')) a.abil.cook = clamp(a.abil.cook + .5, 0, 100);
    markTut('cook'); G.save(); return ok(`${C.items[rid].n}ができました${q ? '（' + '★'.repeat(q) + '）' : ''}`);
  };
  G.buyRecipe = function (rid) { const r = C.recipes[rid]; if (S.recipes.includes(rid)) return ng('もう知っています'); if (!r.price) return ng('お店では売っていません'); if (!pay(r.price, `レシピ「${C.items[rid].n}」`)) return ng('お金が足りません'); S.recipes.push(rid); G.save(); return ok(`レシピ「${C.items[rid].n}」を覚えました`); };
  G.familyMeal = function () {
    const fam = G.household().filter((c) => !c.egg); const dishes = G.invList((d) => d.cat === 'dish').reduce((a, x) => a + x.n, 0);
    if (fam.length < 2) return ng('家族が2人以上いるときにできます'); if (dishes < fam.length) return ng(`料理が${fam.length}皿必要です（今${dishes}皿）`);
    const e = canAct('familyMeal'); if (e) return e;
    fam.forEach((c) => { const it = G.invList((d) => d.cat === 'dish').sort((a, b) => (c.likes.includes(b.key.split('#')[0]) ? 1 : 0) - (c.likes.includes(a.key.split('#')[0]) ? 1 : 0))[0]; removeItem(it.key); eatEffect(c, it.key); c.st.happy = clamp(c.st.happy + 10); c.st.stress = clamp(c.st.stress - 10); });
    spend('familyMeal'); album('meal', `家族みんなで食卓をかこみました`, fam.map((c) => c.id)); G.save(); return ok('家族みんなでごはん。にぎやかで楽しい時間でした');
  };

  /* ---------------- お店・売り買い ---------------- */
  G.shopList = function (tab) {
    const sh2 = !!S.village.b.shop2, se = G.seasonOf(S.day);
    if (tab === 'seed') return Object.keys(C.crops).filter((k) => C.crops[k].seed > 0).map((k) => ({ key: 'seed_' + k, price: C.crops[k].seed, inSeason: C.crops[k].seasons.includes(se) })).sort((a, b) => b.inSeason - a.inSeason);
    if (tab === 'food') return ['bread', 'dango', 'ricebag', 'flour', 'egg', 'milk', 'butter', 'sugar', 'fishfillet', 'meat', 'juicebox', 'feed', 'fertilizer', 'goodfert', 'ring'].map((k) => ({ key: k, price: C.items[k].buy }));
    if (tab === 'med') return ['medicine', 'strongmed', 'vitamin'].map((k) => ({ key: k, price: C.items[k].buy }));
    if (tab === 'cloth') return Object.keys(C.clothes).filter((k) => !C.clothes[k].shop2 || sh2).map((k) => ({ cloth: k, price: C.clothes[k].buy }));
    if (tab === 'furn') return Object.keys(C.furniture).filter((k) => !C.furniture[k].memorial && (!C.furniture[k].shop2 || sh2)).map((k) => ({ furn: k, price: C.furniture[k].buy }));
    if (tab === 'recipe') return Object.keys(C.recipes).filter((k) => C.recipes[k].price && !S.recipes.includes(k)).map((k) => ({ recipe: k, price: C.recipes[k].price }));
    return [];
  };
  G.buy = function (o, n = 1) {
    const total = o.price * n;
    if (!pay(total, (o.key ? G.itemDef(o.key).n : o.cloth ? C.clothes[o.cloth].n : C.furniture[o.furn].n) + (n > 1 ? `×${n}` : '') + 'を購入')) return ng('お金が足りません');
    if (o.key) addItem(o.key, n); if (o.cloth) { S.wardrobe[o.cloth] = (S.wardrobe[o.cloth] || 0) + n; S.dex.clothes[o.cloth] = 1; } if (o.furn) { S.furnInv[o.furn] = (S.furnInv[o.furn] || 0) + n; S.dex.furn[o.furn] = 1; }
    if (o.key && o.key.startsWith('seed_')) markTut('buy');
    G.save(); return ok('買いました');
  };
  G.sellPrice = function (key) {
    const d = G.itemDef(key); let p = (d.sell || 0) * C.qualityMult[G.q(key)];
    if (d.cat === 'dish' && S.village.b.restaurant) p *= C.restaurantDishBonus;
    if (d.flower && G.household().some((c) => c.job === 'florist')) p *= 1.3;
    return Math.round(p);
  };
  G.sell = function (key, n = 1) { n = Math.min(n, S.inv[key] || 0); if (n <= 0) return ng(''); const p = G.sellPrice(key) * n; removeItem(key, n); earn(p, `${G.itemDef(key).n}${n > 1 ? '×' + n : ''}を売却`); markTut('sell'); G.save(); return ok(`${p.toLocaleString()}Gで売りました`); };
  G.upgradeCan = function () { const cost = [0, 800, 2500, 6000][S.can]; if (!cost) return ng('これ以上強化できません'); if (!pay(cost, 'じょうろの強化')) return ng('お金が足りません'); S.can++; G.save(); return ok(`じょうろが一度に${S.can}マス水やりできるようになりました`); };
  G.canCost = () => [0, 800, 2500, 6000][S.can] || 0;

  /* ---------------- 家畜 ---------------- */
  G.buyAnimal = function (kind, name) {
    const a = C.animals.find((x) => x.id === kind); if (!S.village.b[a.house]) return ng(`先に${C.buildings.find((b) => b.id === a.house).name}を建てましょう`);
    if (S.animals.filter((x) => C.animals.find((y) => y.id === x.kind).house === a.house).length >= C.animalCap) return ng('小屋がいっぱいです');
    if (!pay(a.price, `${a.name}を購入`)) return ng('お金が足りません');
    S.animals.push({ id: Date.now() + ri(0, 999), kind, name: (name || '').trim() || a.name + (S.animals.length + 1), aff: 10, fed: false, brushed: false, health: 90, days: 0 }); G.save(); return ok(`${a.name}がやってきました`);
  };
  G.animalAct = function (aid, kind) {
    const an = S.animals.find((x) => x.id === aid); if (!an) return ng('');
    const e = canAct(kind === 'feed' ? 'feedAnimal' : 'brushAnimal'); if (e) return e;
    if (kind === 'feed') { if (an.fed) return ng('今日はもうエサをあげました'); if (!takeById('feed')) return ng('家畜のエサがありません（お店で買えます）'); an.fed = true; an.aff = clamp(an.aff + 2); spend('feedAnimal'); }
    else { if (an.brushed) return ng('今日はもうブラッシングしました'); an.brushed = true; an.aff = clamp(an.aff + 4); an.health = clamp(an.health + 3); spend('brushAnimal'); }
    G.save(); return ok(kind === 'feed' ? `${an.name}にエサをあげました` : `${an.name}をブラッシングしました`);
  };

  /* ---------------- 村・住民との交流 ---------------- */
  G.compat = function (a, b) { let s = 0; if (a.hobby === b.hobby) s += .15; if (a.pers === b.pers) s += .05; if (['yasashii', 'nonbiri'].includes(b.pers)) s += .05; return s; };
  G.canRomance = function (a, b) {
    if (!isAdult(a) || !isAdult(b)) return '大人どうしでないと恋愛はできません';
    if (G.isKin(a, b)) return '家族・親せきとは恋愛できません';
    if (a.spouse || b.spouse) return 'すでに結婚しています';
    if (G.stageAtLeast(a, 'elder') || G.stageAtLeast(b, 'elder')) return '高齢の方とは恋愛ではなく、友達として仲良くしましょう';
    return null;
  };
  G.village = function (aid, rid, kind, arg) {
    const a = S.chars[aid], r = S.chars[rid]; if (!a || !r || !a.alive || !r.alive || a.egg) return ng('');
    if (!G.stageAtLeast(a, 'toddler')) return ng(`${a.name}はまだ小さいので、村の人と遊ぶのはもう少し大きくなってから`);
    const k = { talk: 'vTalk', gift: 'vGift', play: 'vPlay', help: 'vHelp', meal: 'vMeal', confess: 'confess', propose: 'propose', wedding: 'build' }[kind];
    const e = canAct(k); if (e) return e;
    S.daily.v = S.daily.v || {}; const dk = kind + rid + '-' + aid;
    const soc = (G.persOf(a).social || 1) * (G.persOf(a).romance || 1);
    const rel = G.rel(aid, rid);
    const birthday = isBirthday(r) ? 2 : 1;
    let msg = '';
    if (kind === 'talk') { const first = !S.daily.v[dk]; relSet(aid, rid, (first ? 4 : 1) * soc); S.daily.v[dk] = 1; a.abil.comm = clamp(a.abil.comm + .4, 0, 100); spend('vTalk'); msg = `${r.name}「${G.line(r)}」`; }
    else if (kind === 'gift') {
      if (!arg || !G.has(arg)) return ng('プレゼントを選んでください'); if (S.daily.v[dk]) return ng(`${r.name}には今日もうプレゼントを渡しました`);
      const id0 = arg.split('#')[0]; removeItem(arg); let d = 5; if (r.likes.includes(id0)) d = 12; else if (r.dislikes.includes(id0)) d = -4; if (G.itemDef(id0).flower) d += 2; if (id0 === 'cake' && birthday > 1) d += 6;
      relSet(aid, rid, d * soc * birthday); S.daily.v[dk] = 1; spend('vGift'); msg = d >= 12 ? `${r.name}は大喜び！${birthday > 1 ? '誕生日のお祝いになりました' : ''}` : d < 0 ? `${r.name}はちょっと困った顔…` : `${r.name}は喜んでくれました${birthday > 1 ? '（誕生日なのでいつもより喜んでいます）' : ''}`;
    }
    else if (kind === 'play') { if (S.daily.v[dk]) return ng('今日はもう一緒に遊びました'); relSet(aid, rid, 7 * soc); a.st.happy = clamp(a.st.happy + 8); a.st.energy = clamp(a.st.energy - 10); S.daily.v[dk] = 1; spend('vPlay'); msg = `${a.name}と${r.name}は一緒に遊びました`; }
    else if (kind === 'help') {
      if (!G.stageAtLeast(a, 'youth')) return ng('お手伝いは青年になってから'); if (S.daily.v['help' + rid]) return ng(`${r.name}のお手伝いは今日はもう終わりました`);
      const pay0 = ri(120, 260) + Math.round(a.abil.body * 2); earn(pay0, `${r.name}のお手伝い`); relSet(aid, rid, 5 * soc); a.abil.body = clamp(a.abil.body + .5, 0, 100); S.daily.v['help' + rid] = 1; spend('vHelp'); msg = `${r.name}のお手伝いをして${pay0}Gもらいました`;
    }
    else if (kind === 'meal') { const it = G.invList((d) => d.cat === 'dish')[0]; if (!it) return ng('料理を1皿持っているとできます'); if (S.daily.v[dk]) return ng('今日はもう一緒に食べました'); removeItem(it.key); eatEffect(a, it.key); relSet(aid, rid, 9 * soc); S.daily.v[dk] = 1; spend('vMeal'); msg = `${r.name}と${it.def.n}を食べました`; }
    else if (kind === 'confess') {
      const why = G.canRomance(a, r); if (why) return ng(why); if (rel.aff < C.rel.confessAt) return ng(`なかよし度が${C.rel.confessAt}以上になったら告白できます（今${Math.floor(rel.aff)}）`);
      if (Object.entries(S.rel).some(([kk, x]) => kk.split('|').includes(String(aid)) && (x.st === 'lover' || x.st === 'engaged') && kk !== rkey(aid, rid))) return ng(`${a.name}にはもう恋人がいます`);
      spend('confess'); const p = clamp(.45 + (rel.aff - C.rel.confessAt) / 60 + G.compat(a, r), 0, .95);
      if (chance(p)) { S.rel[rkey(aid, rid)].st = 'lover'; album('love', `${a.name}と${r.name}が恋人になりました`, [aid, rid]); msg = `${r.name}「…うれしい。わたしも好きです」 恋人になりました！`; }
      else { relSet(aid, rid, -5); msg = `${r.name}「ごめんね、もう少しお友達でいたいな」 また仲良くなってから挑戦しよう`; }
    }
    else if (kind === 'propose') {
      if (rel.st !== 'lover') return ng('恋人になってからプロポーズできます'); if (rel.aff < C.rel.proposeAt) return ng(`なかよし度が${C.rel.proposeAt}以上になったらプロポーズできます（今${Math.floor(rel.aff)}）`);
      if (!G.has('ring')) return ng('約束の指輪が必要です（食料品・雑貨のお店で買えます）');
      removeItem('ring'); spend('propose'); S.rel[rkey(aid, rid)].st = 'engaged'; album('love', `${a.name}が${r.name}にプロポーズしました`, [aid, rid]); msg = `${r.name}「はい、よろこんで！」 結婚式の準備をしましょう`;
    }
    else if (kind === 'wedding') {
      if (rel.st !== 'engaged') return ng('婚約してから結婚式を挙げられます');
      const fee = S.village.b.chapel ? C.weddingHallFee : C.weddingFee; if (!pay(fee, `${a.name}と${r.name}の結婚式`)) return ng(`結婚式には${fee.toLocaleString()}G必要です`);
      spend('build'); marry(a, r); msg = `${a.name}と${r.name}が結婚しました！${r.family === 'player' ? '' : r.name + 'が家族になりました'}`;
    }
    G.save(); return ok(msg);
  };
  function marry(a, b, quiet) {
    a.spouse = b.id; b.spouse = a.id; a.marriedDay = b.marriedDay = S.day; S.rel[rkey(a.id, b.id)] = { aff: Math.max(G.rel(a.id, b.id).aff, 90), st: 'married' };
    if (a.family === 'player' || b.family === 'player') { const ins = a.family === 'player' ? a : b; [a, b].forEach((x) => { if (x.family !== 'player') { x.family = 'player'; x.job = null; x.gen = ins.gen; } }); if (!quiet) { album('wedding', `${a.name}と${b.name}の結婚式${S.village.b.chapel ? '。村じゅうが祝福に来てくれました' : ''}`, [a.id, b.id]); G.household().forEach((c) => { c.st.happy = clamp(c.st.happy + 15); }); } }
    else if (!quiet) album('village', `村の${a.name}と${b.name}が結婚しました`, []);
  }
  const isBirthday = (c) => c.born != null && !c.egg && (S.day - c.born) > 0 && G.dayOfSeason(S.day) === G.dayOfSeason(c.born) && G.seasonOf(S.day) === G.seasonOf(c.born);
  G.isBirthday = isBirthday;

  /* ---------------- 子供を迎える ---------------- */
  G.canHaveChild = function (c) {
    const sp = S.chars[c.spouse]; if (!sp || !sp.alive) return '結婚相手がいないと迎えられません';
    if (!isAdult(c) || !isAdult(sp)) return '大人の夫婦のときに迎えられます';
    if (c.preg || sp.preg) return 'もうすぐ赤ちゃんがやってきます';
    const mother = c.sex === 'f' ? c : sp.sex === 'f' ? sp : null;
    if (mother && G.ageYears(mother) >= 46) return 'この夫婦はもう子供を授かるのは難しいようです';
    return null;
  };
  G.wantChild = function (id) {
    const c = S.chars[id]; const why = G.canHaveChild(c); if (why) return ng(why || '');
    const sp = S.chars[c.spouse];
    if (c.sex !== sp.sex) { const m = c.sex === 'f' ? c : sp; m.preg = { start: S.day, partner: m === c ? sp.id : c.id }; album('preg', `${m.name}のおなかに赤ちゃんがいるとわかりました`, [c.id, sp.id]); G.save(); return ok(`${m.name}のおなかに赤ちゃんがやってきました！${C.pregnancyDays}日ほどで生まれます`); }
    // 同性の夫婦には、コウノトリが卵を運んでくる
    c.preg = { start: S.day, partner: sp.id, stork: true }; G.save(); return ok(`コウノトリに手紙を出しました。${C.pregnancyDays}日ほどで卵が届きます`);
  };
  function birth(m) {
    const p = S.chars[m.preg.partner]; const stork = m.preg.stork; m.preg = null;
    const twins = chance(C.twinChance) ? 2 : 1; const kids = [];
    for (let i = 0; i < twins; i++) {
      const inh = inherit(m, p);
      const k = makeChar(Object.assign(inh, { family: m.family, egg: !!stork, born: stork ? null : S.day, parents: [m.id, p.id], gen: Math.max(m.gen, p.gen) + 1 }));
      if (!stork) { k.name = ''; k.stage = 'baby'; k.st = { full: 60, water: 60, stamina: 100, energy: 80, happy: 70, clean: 90, health: 90, stress: 0 }; }
      m.children.push(k.id); p.children.push(k.id); kids.push(k);
      if (m.family === 'player') S.pendingNames.push(k.id);
      else k.name = uniqueName();
      if (inh.rare) k.traits.push('rare');
    }
    if (m.family === 'player') { const txt = stork ? `コウノトリが${twins > 1 ? 'ふたつの' : ''}卵を運んできました` : `${m.name}と${p.name}に${twins > 1 ? '双子の' : ''}赤ちゃんが生まれました`; note(txt); }
    return kids;
  }
  G.nameChild = function (id, name) { const c = S.chars[id]; if (!c) return ng(''); if (c.egg) { return G.hatch(id, name); } c.name = (name || '').trim() || uniqueName(); S.pendingNames = S.pendingNames.filter((x) => x !== id); discoverLook(c); const ps = c.parents.map((x) => S.chars[x]); const gp = ps.flatMap((x) => (x ? x.parents : [])).length; album('birth', `${c.name}が生まれました${gp ? '（' + (c.gen >= 3 ? '孫' : '子') + 'の誕生）' : ''}${c.traits.includes('rare') ? '。めずらしい姿をしています' : ''}`, [c.id, ...c.parents]); G.save(); return ok(`${c.name}と名付けました`); };

  /* ---------------- 病気 ---------------- */
  const illDef = (id) => C.illnesses.find((x) => x.id === id);
  G.illDef = illDef;
  function illMods(c) {
    const M = C.illnessModifiers; let m = 1;
    if (c.nutr < 35) m *= M.lowNutrition; if (c.st.clean < 30) m *= M.dirty; if (c.st.stamina < 20 || c.st.energy < 15) m *= M.tired; if (c.st.stress > 70) m *= M.stressed;
    if (c.st.health >= 80) m *= M.goodHealth; if (c.traits.includes('weak')) m *= M.weakGene; if (c.traits.includes('strong')) m *= .8; if (c.hist.length > 3) m *= M.history;
    return Math.min(m, M.max);
  }
  function rollIllness(c) {
    if (c.ill || c.egg) return;
    const st = stageOf(c), se = G.seasonOf(S.day), mods = illMods(c);
    const sickOthers = G.household().filter((x) => x.ill && illDef(x.ill.id).contagious && x.id !== c.id).map((x) => x.ill.id);
    // 条件で起きる不調
    if (c.nutr < 25 && chance(.35)) return startIll(c, 'malnutrition');
    if ((c.st.stress > 85 || c.st.stamina < 8) && chance(.3)) return startIll(c, 'fatigue');
    for (const I of C.illnesses.slice().sort(() => Math.random() - .5)) {
      if (I.kind === 'cond') continue;
      const age = I.ageMult[st] != null ? I.ageMult[st] : (I.kind === 'age' ? 0 : 1); if (!age) continue;
      let p = I.kind === 'acute' ? I.rate / YEAR : I.rate / C.daysPerYearOfAge;
      p *= age * ((I.season && I.season[se]) || 1) * mods * (sickOthers.includes(I.id) ? 3 : 1);
      if (chance(p)) return startIll(c, I.id);
    }
  }
  function startIll(c, id) { const I = illDef(id); c.ill = { id, stage: I.sev >= 3 ? 0 : I.sev >= 2 ? 1 : 0, prog: 0, sevNights: 0, hidden: I.sev >= 3, started: S.day }; if (!c.ill.hidden) note(`${c.name}が${I.name}になりました`); }
  function progressIll(c, rep) {
    const ill = c.ill, I = illDef(ill.id); const treat = (ill.treated || 0) + (ill.rested ? 1 : 0) + (I.cure === 'rest' && ill.rested ? 1 : 0) + (I.cure === 'meal' && c.nutr >= 50 ? 1.5 : 0);
    const needH = I.cure === 'hospital';
    ill.prog += needH ? (ill.hosp ? treat : treat * .25) + (ill.stage === 0 && !needH ? .5 : 0) : treat + .5;
    // 治療しないと悪くなることがある
    if (!ill.hosp && !ill.med && !ill.rested) { const p = I.sev >= 3 ? .3 : I.sev === 2 ? .2 : .12; if (chance(p) && ill.stage < 2) { ill.stage++; if (ill.stage === 2) { c.lifespan -= I.lifespanPenalty || 0; } if (ill.hidden && ill.stage >= 1) { ill.hidden = false; rep.push(`${c.name}の体調不良は${I.name}だとわかりました。病院で治療を受けましょう`); } else rep.push(`${c.name}の${I.name}が${C.illnessStages[ill.stage]}になりました`); } }
    c.st.health = clamp(c.st.health - (ill.hidden ? 3 : 3 + ill.stage * 4) * (I.sev >= 3 ? 1.3 : 1)); c.st.energy = clamp(c.st.energy - 10 * (ill.stage + 1)); c.st.happy = clamp(c.st.happy - 4);
    if (ill.stage === 2) { ill.sevNights = ill.hosp ? 0 : ill.sevNights + 1; } else ill.sevNights = 0;
    if (ill.prog >= I.days * (1 + ill.stage * .5)) { c.hist.unshift({ id: ill.id, d: S.day }); rep.push(`${c.name}の${I.name}が治りました`); c.ill = null; c.st.health = clamp(c.st.health + 10); return; }
    ill.treated = 0; ill.rested = false; ill.hosp = false; ill.med = false;
  }

  /* ---------------- 亡くなるとき ---------------- */
  function die(c, cause) {
    c.alive = false; c.death = { day: S.day, cause, age: Math.floor(G.ageYears(c)) }; c.preg = null;
    album('farewell', `${c.name}が${c.death.age}歳で旅立ちました（${cause}）`, [c.id]);
    if (c.family === 'player') { S.pendingMemorial.push(c.id); G.household().forEach((x) => { x.st.happy = clamp(x.st.happy - 20); x.st.stress = clamp(x.st.stress + 15); }); }
    if (S.activeId === c.id) { const n = G.household().find((x) => !x.egg) || G.household()[0]; S.activeId = n ? n.id : null; }
    if (!G.household().length) S.needEgg = true;
  }
  G.placeMemorial = function (cid, kind) { const c = S.chars[cid]; S.pendingMemorial = S.pendingMemorial.filter((x) => x !== cid); if (kind) { S.village.decor.push({ f: kind, x: ri(8, 88), y: ri(55, 82), who: cid }); S.dex.furn[kind] = 1; album('memorial', `${c.name}の${C.furniture[kind].n}を庭に置きました`, [cid]); } G.save(); return ok(''); };

  /* ---------------- 寝る前のチェック ---------------- */
  G.sleepWarnings = function () {
    const w = [];
    G.household().forEach((c) => {
      if (c.egg) return;
      if (c.st.full < 30) w.push(`${c.name}はおなかがすいています`);
      if (c.st.water < 30) w.push(`${c.name}はのどがかわいています`);
      if (c.ill && !c.ill.hidden) { const I = illDef(c.ill.id); w.push(`${c.name}は${I.name}（${C.illnessStages[c.ill.stage]}）。${I.cure === 'hospital' ? '病院での治療が必要です' : 'お薬か休養を'}`); }
      if (c.ill && c.ill.stage === 2 && c.ill.sevNights >= C.severeDeathNights - 2) w.push(`⚠ ${c.name}は命の危険があります。今すぐ病院へ`);
      if (c.lowDays >= C.extremeHealthDays - 2) w.push(`⚠ ${c.name}の体がとても弱っています。食事・休養・病院を`);
      if (c.st.health < 30) w.push(`${c.name}の健康状態が悪いです`);
      if (c.warnOld && G.ageYears(c) >= c.lifespan - 1) w.push(`${c.name}は最近とても弱っています。そばにいてあげてください`);
    });
    const dry = S.farm.plots.filter((p) => p.crop && !p.water && C.crops[p.crop.id].water).length; if (dry) w.push(`水やりしていない畑が${dry}マスあります（育ちません）`);
    const hungry = S.animals.filter((a) => !a.fed).length; if (hungry) w.push(`エサをあげていない家畜が${hungry}頭います`);
    if (S.pendingNames.length) w.push('名前をまだ決めていない赤ちゃんがいます');
    return w;
  };

  /* ---------------- 天気 ---------------- */
  function rollWeather(d) { const se = G.seasonOf(d || S.day); let w = wpick(C.weather[se]); return w; }

  /* =========================================================
     次の日へ（寝る）。二重に実行されないようにロックする
     ========================================================= */
  G.sleep = function (expectDay) {
    if (S.busy) return ng('処理中です'); if (expectDay != null && expectDay !== S.day) return ng('');
    S.busy = true;
    try { const rep = advanceDay(); S.lastReport = { day: S.day, lines: rep }; return ok('', { report: rep }); }
    finally { S.busy = false; G.save(); }
  };
  G.nap = function () { if (S.time + C.napMin > C.dayEndMin) return ng('もう夜です。寝ましょう'); passTime(C.napMin); S.player.stamina = clamp(S.player.stamina + C.napStamina, 0, C.playerStaminaMax); G.save(); return ok('ひと休みして体力が回復しました'); };

  function advanceDay() {
    const rep = []; const prevSeason = G.seasonOf(S.day); const sleptAt = S.time;
    const wasRain = C.rainyWeather.includes(S.weather) || S.weather === '雪';
    S.day += 1; S.time = C.dayStartMin; S.daily = {}; S.star = false;
    const season = G.seasonOf(S.day);
    S.weather = rollWeather(); if (S.weather === '晴れ' && chance(C.shootingStarChance)) S.star = true;
    S.player.stamina = clamp(C.playerStaminaMax - Math.max(0, (sleptAt - 23 * 60) / 60) * 10, 40, C.playerStaminaMax);
    if (season !== prevSeason) rep.push(`${season}になりました`);

    /* 農作物 */
    S.farm.plots.forEach((pl, i) => {
      const cr = pl.crop; if (!cr) { pl.water = false; return; }
      const def = C.crops[cr.id];
      if ((pl.water || !def.water || wasRain) && cr.age < def.days) { cr.age++; cr.q += pl.water ? 1 + cr.fert * .2 : .5; }
      pl.water = false;
      const se = G.plotSeason(i);
      if (season !== prevSeason && se !== 'all' && !def.seasons.includes(season)) {
        if (S.village.b.storage && cr.age < def.days) { addItem('seed_' + cr.id); rep.push(`季節外れの${C.items[cr.id].n}の種を倉庫に回収しました`); }
        else rep.push(`季節が変わり、${C.items[cr.id].n}が枯れてしまいました`);
        pl.crop = null; pl.till = false;
      }
    });
    if (C.rainyWeather.includes(S.weather) || S.weather === '雪') S.farm.plots.forEach((p, i) => { if (p.crop && (S.weather !== '雪' || G.plotSeason(i) === 'all')) p.water = true; });

    /* 家畜 */
    S.animals.forEach((an) => {
      const def = C.animals.find((x) => x.id === an.kind); an.days++;
      if (an.fed) { an.health = clamp(an.health + 2); if (!def.every || an.days % def.every === 0) { const q = an.aff > 80 ? 2 : an.aff > 45 ? 1 : 0; addItem(q ? def.product + '#' + q : def.product); } }
      else { an.health = clamp(an.health - 8); an.aff = clamp(an.aff - 3); }
      an.fed = false; an.brushed = false;
    });

    /* 家族 */
    const fam = G.household();
    fam.forEach((c) => {
      if (c.egg) return;
      const st = c.st, prevStage = c.stage;
      // 栄養
      const t = c.today; const cats = Object.values(t).filter((v) => v >= 2).length; const any = Object.values(t).some((v) => v > 0);
      const todayScore = !G.stageAtLeast(c, 'child') ? (any ? 80 : 20) : cats * 25;
      c.nutr = Math.round(c.nutr * .6 + todayScore * .4); c.today = { veg: 0, fruit: 0, prot: 0, carb: 0 };
      // 健康は「寝る前の状態」で決まる
      let dh = 0; if (c.nutr >= 70) dh += 3; else if (c.nutr < 35) dh -= 4; if (st.clean > 50) dh += 1; else if (st.clean < 20) dh -= 3;
      if (st.full < 15) dh -= 6; if (st.water < 15) dh -= 6; if (st.stress > 75) dh -= 2; if (st.happy > 70) dh += 1; if (st.happy < 15) dh -= 1; if (!c.ill && st.health < 80) dh += 2;
      if (G.stageAtLeast(c, 'elder')) dh -= 1;
      // 一晩の変化
      st.full = clamp(st.full + C.overnight.full * (G.persOf(c).hunger || 1)); st.water = clamp(st.water + C.overnight.water); st.clean = clamp(st.clean + C.overnight.clean);
      const lateSleep = Math.max(0, (sleptAt - 22 * 60) / 60);
      st.stamina = clamp(100 - lateSleep * 6 - (c.ill ? 20 : 0)); st.energy = clamp(st.energy + C.overnight.energy - lateSleep * 5);
      st.stress = clamp(st.stress + C.overnight.stress * (G.persOf(c).stress ? 1.4 : 1) + (fam.length > C.houseCapacity[S.village.houseLv] ? 6 : 0));
      st.health = clamp(st.health + dh);
      st.happy = clamp(st.happy + (st.happy > 60 ? -4 : st.happy < 45 ? 4 : 0) + (S.village.b.park ? 2 : 0));
      c.petCount = 0;
      // 学校・図書館
      if (S.village.b.school && (stageOf(c) === 'child' || stageOf(c) === 'youth')) Object.keys(c.abil).forEach((k) => (c.abil[k] = clamp(c.abil[k] + .3 * (G.persOf(c).work || 1), 0, 100)));
      if (S.village.b.library && c.hobby === '読書') c.abil.know = clamp(c.abil.know + .5, 0, 100);
      if (c.hobby === '園芸' || S.village.decor.some((d) => C.furniture[d.f] && C.furniture[d.f].flower)) c.evoPts.flower += .3;
      if (S.star) c.evoPts.star += 1.5;
      // 病気
      if (c.ill) progressIll(c, rep); else rollIllness(c);
      // とても弱った状態が続く
      if (st.health <= 10) c.lowDays++; else c.lowDays = Math.max(0, c.lowDays - 1);
      // 成長
      c.stage = stageOf(c);
      if (c.stage !== prevStage) {
        rep.push(`${c.name}が${G.stageName(c.stage)}になりました`);
        if (c.stage === 'youth' || c.stage === 'adult') evolve(c, rep);
        album('grow', `${c.name}が${G.stageName(c.stage)}になりました`, [c.id]);
      }
      if (isBirthday(c)) { rep.push(`今日は${c.name}の${Math.round(G.ageYears(c))}歳の誕生日です`); st.happy = clamp(st.happy + 10); album('bday', `${c.name}の${Math.round(G.ageYears(c))}歳の誕生日`, [c.id]); }
      if (c.spouse && c.marriedDay && S.day > c.marriedDay && (S.day - c.marriedDay) % YEAR === 0 && c.id < c.spouse) { const sp = S.chars[c.spouse]; if (sp && sp.alive) { rep.push(`${c.name}と${sp.name}の結婚記念日です`); album('anniv', `${c.name}と${sp.name}の結婚${(S.day - c.marriedDay) / YEAR}周年`, [c.id, sp.id]); } }
    });
    // 妊娠・出産
    G.household().forEach((c) => { if (c.preg && S.day - c.preg.start >= C.pregnancyDays) { const kids = birth(c); kids.forEach((k) => rep.push(k.egg ? `卵が届きました。名前を決めてあげましょう` : `赤ちゃんが生まれました！名前を決めてあげましょう`)); } });
    // 寿命と命の危険（必ず前もって警告してから）
    G.household().forEach((c) => {
      if (c.egg || !c.alive) return;
      const age = G.ageYears(c);
      if (!c.warnOld && age >= c.lifespan - C.oldAgeWarnYears) { c.warnOld = S.day; rep.push(`${c.name}は年をとって、少し弱ってきました`); }
      let died = false;
      if (c.warnOld && age >= c.lifespan && S.day - c.warnOld >= 2 && chance(C.oldAgeDeathPerDay * (c.st.health < 50 ? 1.5 : 1))) { die(c, '老衰'); died = true; }
      if (!died && c.ill && c.ill.stage === 2) {
        if (c.ill.sevNights === C.severeDeathNights - 1) rep.push(`⚠ ${c.name}の${illDef(c.ill.id).name}がとても悪化しています。すぐに病院へ連れて行ってください`);
        if (c.ill.sevNights >= C.severeDeathNights && chance(C.severeDeathChance)) { die(c, illDef(c.ill.id).name + 'の悪化'); died = true; }
      }
      if (!died && c.lowDays === C.extremeHealthDays - 2) rep.push(`⚠ ${c.name}の体がとても弱っています。食事と休養、必要なら病院へ`);
      if (!died && c.lowDays >= C.extremeHealthDays && chance(.3)) { die(c, '体の衰弱'); died = true; }
      if (died) rep.push(`${c.name}が旅立ちました`);
    });

    /* 仕事・お手伝い・自分でできること */
    let helpWater = 0;
    G.household().forEach((c) => {
      if (c.egg || !c.alive) return;
      if (c.job && isAdult(c) && !G.stageAtLeast(c, 'elder') && !(c.ill && c.ill.stage >= 1) && c.st.energy > 15) {
        const J = C.jobs.find((j) => j.id === c.job); const inc = Math.round(J.base + c.abil[J.abil] * 3); earn(inc, `${c.name}の仕事（${J.name}）`);
        c.abil[J.abil] = clamp(c.abil[J.abil] + .4 * (G.persOf(c).work || 1), 0, 100); c.st.energy = clamp(c.st.energy - 8);
        if (J.id === 'fisher' && chance(.35)) { const f = pick(C.fish.filter((x) => x.seasons.includes(season) && x.w > 5)); if (f) addItem('fish_' + f.id); }
        if (J.id === 'explorer' && chance(.4)) addItem(pick(['wood', 'stone', 'ore', 'herb', 'mushroom']), ri(1, 3));
        if (J.id === 'farmer') helpWater += 6;
      }
      if (c.helper && G.stageAtLeast(c, 'child') && !(c.ill && c.ill.stage >= 1)) helpWater += G.stageAtLeast(c, 'youth') ? 2 + Math.floor(c.abil.farm / 10) : 1;
    });
    if (helpWater) { let n = 0; S.farm.plots.forEach((p) => { if (p.crop && !p.water && n < helpWater) { p.water = true; n++; } }); if (n) rep.push(`家族が畑${n}マスに水やりしてくれました`); }
    const feeders = G.household().filter((c) => c.helper && G.stageAtLeast(c, 'youth') && !c.egg);
    if (feeders.length) { let n = 0; S.animals.forEach((a) => { if (!a.fed && G.count('feed') > 0) { takeById('feed'); a.fed = true; n++; } }); if (n) rep.push(`家族が家畜${n}頭にエサをあげてくれました`); }
    autoCare('meal');

    /* 卵がかえる（見つけた卵・コウノトリの卵） */
    G.household().forEach((c) => { if (c.egg && c.id !== S.activeId && !S.pendingNames.includes(c.id) && c.parents.length === 0 && S.started && c.foundDay && S.day > c.foundDay) S.pendingNames.push(c.id); });

    /* 村の住民 */
    simulateResidents(rep);

    /* 依頼 */
    genRequests();
    // 一文なし対策：お金も作物も種もないとき
    if (S.money < 30 && !G.invList((d) => d.cat === 'seed' || d.cat === 'crop').length && !S.farm.plots.some((p) => p.crop)) { addItem('seed_' + C.freeSeedsWhenBroke, 4); rep.push('種屋さんが「困ったときはお互いさま」と種をわけてくれました'); }
    const ev = G.todayEvent(); if (ev) rep.push(`今日は${ev.name}です`);
    if (S.star) rep.push('今夜は流れ星が見られそうです');
    if (S.pendingNames.length) rep.push('名前を決めてあげましょう');
    notes.forEach((n) => rep.push(n)); notes = [];
    S.village.points = villagePoints();
    return rep;
  }

  function evolve(c, rep) {
    const pts = c.evoPts; let type = 'basic';
    if (chance(C.rareEvoChance) || (c.traits.includes('rare') && chance(.3))) type = 'rare';
    else { const best = Object.entries(pts).sort((a, b) => b[1] - a[1])[0]; if (best && best[1] >= C.evoThreshold * (c.stage === 'adult' ? 1.6 : 1)) type = best[0]; else if (c.evo !== 'basic') type = c.evo; }
    const before = c.evo; c.evo = type; c.evoLv = c.stage === 'adult' ? 2 : 1; S.dex.evo[type] = 1; discoverLook(c);
    const nm = C.evolutions.find((e) => e.id === type).name;
    if (type !== before) { rep.push(`${c.name}の姿が変わりました！${nm}になりました`); album('evolve', `${c.name}が${nm}に進化しました`, [c.id]); }
  }

  function simulateResidents(rep) {
    const res = G.residents();
    res.forEach((c) => {
      const prev = c.stage; c.stage = stageOf(c);
      const st = c.st; st.full = 80; st.water = 80; st.clean = 80; st.happy = clamp(st.happy + rnd(-3, 3) + (S.village.b.park ? 1 : 0)); st.health = clamp(st.health + rnd(-1, 2));
      if (prev !== c.stage && (c.stage === 'youth' || c.stage === 'adult')) evolve(c, []);
      if (c.stage === 'adult' && !c.job && chance(.1)) c.job = pick(C.jobs).id;
      const age = G.ageYears(c);
      if (age >= c.lifespan && chance(C.oldAgeDeathPerDay)) { die(c, '老衰'); rep.push(`村の${c.name}が天寿をまっとうしました`); }
      if (c.preg && S.day - c.preg.start >= C.pregnancyDays) { const kids = birth(c); kids.forEach((k) => { k.egg = false; k.born = k.born || S.day; k.stage = 'baby'; }); rep.push(`村の${c.name}の家に赤ちゃんが生まれました`); }
    });
    // 住民どうしの結婚と子供
    const single = G.residents().filter((c) => isAdult(c) && !c.spouse && G.ageYears(c) < 50);
    if (single.length >= 2 && chance(C.residentMarryChancePerDay)) { const a = pick(single); const b = single.find((x) => x !== a && !G.isKin(a, x) && x.sex !== a.sex) || single.find((x) => x !== a && !G.isKin(a, x)); if (b && !G.rel(a.id, b.id).st.match(/lover|engaged/)) { const lockedA = G.household().some((h) => ['lover', 'engaged'].includes(G.rel(h.id, a.id).st)); const lockedB = G.household().some((h) => ['lover', 'engaged'].includes(G.rel(h.id, b.id).st)); if (!lockedA && !lockedB) { marry(a, b); rep.push(`村の${a.name}と${b.name}が結婚しました`); } } }
    G.residents().filter((c) => c.spouse && c.sex === 'f' && isAdult(c) && G.ageYears(c) < 42 && !c.preg).forEach((m) => { const p = S.chars[m.spouse]; if (p && p.alive && p.sex !== m.sex && chance(C.residentBabyChancePerDay)) m.preg = { start: S.day, partner: p.id }; });
    // 引っ越してくる人
    if (G.residents().filter(isAdult).length < C.residentMin - 2) { const n = newResident('adult'); rep.push(`${n.name}が村に引っ越してきました`); album('village', `${n.name}が村に引っ越してきました`, [n.id]); }
  }

  /* ---------------- 村の発展 ---------------- */
  function villagePoints() { return Object.keys(S.village.b).length * 2 + S.village.land + S.village.houseLv * 2 + Math.floor(S.earned / 4000) + Math.floor(G.household().length / 2); }
  G.villageLevel = () => { const p = villagePoints(); let lv = 1; C.villageLevels.forEach((t, i) => { if (p >= t) lv = i + 1; }); return lv; };
  G.villagePoints = villagePoints;
  G.build = function (bid) {
    const b = C.buildings.find((x) => x.id === bid); if (S.village.b[bid]) return ng('もう建っています'); if (G.villageLevel() < b.lv) return ng(`村の発展レベル${b.lv}で建てられます`);
    for (const [m, n] of Object.entries(b.mats)) if (G.count(m) < n) return ng(`${C.items[m].n}が${n}個必要です（今${G.count(m)}個）`);
    const cost = Math.round(b.cost * (G.household().some((c) => c.job === 'carpenter') ? .9 : 1));
    const e = canAct('build'); if (e) return e;
    if (!pay(cost, `${b.name}の建築`)) return ng(`${cost.toLocaleString()}G必要です`);
    for (const [m, n] of Object.entries(b.mats)) for (let i = 0; i < n; i++) takeById(m);
    S.village.b[bid] = S.day; spend('build');
    if (bid === 'library') ['pie', 'sushi', 'hotpot', 'honeytea'].forEach((r) => { if (!S.recipes.includes(r)) S.recipes.push(r); });
    album('build', `${b.name}が完成しました`, []); G.save(); return ok(`${b.name}が完成しました！${bid === 'library' ? '新しいレシピを4つ覚えました' : ''}`);
  };
  G.expandLand = function () { const cost = C.landExpandCost[S.village.land]; if (cost == null) return ng('これ以上広げられません'); if (!pay(cost, '土地の拡張')) return ng(`${cost.toLocaleString()}G必要です`); S.village.land++; for (let i = 0; i < C.plotsPerExpand; i++) S.farm.plots.push({ till: false, crop: null, water: false }); album('build', '畑の土地を広げました', []); G.save(); return ok(`畑が${C.plotsPerExpand}マス増えました`); };
  G.upgradeHouse = function () { const cost = C.houseUpgradeCost[S.village.houseLv]; if (cost == null) return ng('これ以上増築できません'); if (!pay(cost, '家の増築')) return ng(`${cost.toLocaleString()}G必要です`); S.village.houseLv++; album('build', '家を増築しました', G.household().map((c) => c.id)); G.save(); return ok(`家が広くなりました（${C.houseCapacity[S.village.houseLv]}人までゆったり暮らせます）`); };
  G.setHouse = function (k, v) { S.village[k] = v; G.save(); return ok('模様替えしました'); };
  G.placeFurn = function (f, x, y) { if (!(S.furnInv[f] > 0)) return ng('持っていません'); S.furnInv[f]--; S.village.decor.push({ f, x: clamp(x, 4, 94), y: clamp(y, 50, 88) }); G.save(); return ok(`${C.furniture[f].n}を置きました`); };
  G.removeFurn = function (i) { const d = S.village.decor[i]; if (!d) return ng(''); if (C.furniture[d.f].memorial) return ng('思い出の品はしまえません'); S.village.decor.splice(i, 1); S.furnInv[d.f] = (S.furnInv[d.f] || 0) + 1; G.save(); return ok('しまいました'); };
  G.setJob = function (id, job) { const c = S.chars[id]; if (!isAdult(c)) return ng('仕事は大人になってから'); if (job) { const J = C.jobs.find((j) => j.id === job); if (J.need && !S.village.b[J.need]) return ng(`${C.buildings.find((b) => b.id === J.need).name}が必要です`); } c.job = job || null; G.save(); return ok(job ? `${c.name}は${C.jobs.find((j) => j.id === job).name}になりました` : `${c.name}は仕事をお休みします`); };
  G.setHelper = function (id, on) { const c = S.chars[id]; c.helper = !!on; G.save(); return ok(''); };

  /* ---------------- 探索 ---------------- */
  G.areaOpen = (a) => G.villageLevel() >= a.lv;
  G.explore = function (aid, mode) {
    const A = C.areas.find((x) => x.id === aid); if (!G.areaOpen(A)) return ng(`村の発展レベル${A.lv}で行けるようになります`);
    const key = mode === 'fish' ? 'fish' : mode === 'bug' ? 'bug' : 'explore'; const e = canAct(key); if (e) return e;
    if (mode === 'fish' && !A.fish) return ng('ここでは釣りができません'); if (mode === 'bug' && !A.bugs) return ng('ここには虫がいないようです');
    const se = G.seasonOf(S.day); const comp = G.active(); const cur = comp && G.persOf(comp).explore || 1; const got = [];
    if (mode === 'fish') {
      const pool = C.fish.filter((f) => f.where.includes(A.fish) && f.seasons.includes(se)); const n = ri(1, 2) + (S.village.b.pier ? 1 : 0) + (comp && comp.abil.fish > 30 ? 1 : 0);
      for (let i = 0; i < n; i++) { if (chance(.25)) continue; const f = pool[wIndex(pool)]; if (f) { addItem('fish_' + f.id); got.push(f.n); } }
      if (comp && G.stageAtLeast(comp, 'child')) comp.abil.fish = clamp(comp.abil.fish + .6, 0, 100); if (comp) comp.evoPts.water += 1;
    } else if (mode === 'bug') {
      const pool = C.bugs.filter((b) => b.seasons.includes(se)); const n = ri(1, 3);
      for (let i = 0; i < n; i++) { if (chance(.3)) continue; const b = pool[wIndex(pool)]; if (b) { addItem('bug_' + b.id); got.push(b.n); } }
    } else {
      const n = Math.round(ri(C.exploreFinds[0], C.exploreFinds[1]) * cur);
      for (let i = 0; i < n; i++) { const m = pick(A.mats); addItem(m); got.push(C.items[m].n); }
      if (chance(C.rareSeedChance * cur)) { addItem('seed_starfruit'); got.push('ふしぎな種（ほしのみ）'); }
      if (chance(C.eggFindChance * cur)) { const egg = makeChar({ egg: true, family: 'player', gen: 1 }); egg.foundDay = S.day; got.push('不思議な卵！'); album('egg', `${A.name}で不思議な卵を見つけました`, []); }
      if (chance(C.meetChance)) { const n2 = newResident('adult'); got.push(`旅の${n2.name}と出会い、村に引っ越してくることに`); album('village', `${A.name}で${n2.name}と出会いました`, [n2.id]); }
      if (comp && G.stageAtLeast(comp, 'child')) { comp.abil.body = clamp(comp.abil.body + .5, 0, 100); comp.abil.know = clamp(comp.abil.know + .3, 0, 100); }
    }
    spend(key); if (comp) { comp.st.happy = clamp(comp.st.happy + 6); comp.st.energy = clamp(comp.st.energy - 10); }
    G.save(); return ok(got.length ? got.join('、') + ' を手に入れました' : '今日は何も見つかりませんでした', { got });
  };
  function wIndex(pool) { const tot = pool.reduce((a, x) => a + x.w, 0); let r = Math.random() * tot; for (let i = 0; i < pool.length; i++) if ((r -= pool[i].w) < 0) return i; return 0; }

  /* ---------------- 依頼 ---------------- */
  function genRequests() {
    S.requests = (S.requests || []).filter((r) => r.until >= S.day);
    const want = ri(C.requestsPerDay[0], C.requestsPerDay[1]); const res = G.residents().filter((c) => G.stageAtLeast(c, 'child'));
    const pool = ['carrot', 'potato', 'tomato', 'cabbage', 'turnip', 'cucumber', 'corn', 'pumpkin', 'strawberry', 'onion', 'wood', 'stone', 'herb', 'mushroom', 'egg', 'milk', 'salad', 'soup', 'onigiri', 'fish', 'pebble', 'petal', 'spinach', 'wheat', 'rice'];
    while (S.requests.length < want && res.length) {
      const who = pick(res), item = pick(pool), n = item === 'fish' ? 1 : ri(1, 3); const base = item === 'fish' ? 80 : (C.items[item].sell || 30);
      S.requests.push({ id: S.day * 100 + ri(0, 99), who: who.id, item, n, reward: Math.round(base * n * 1.6 + 50), until: S.day + 2 });
    }
  }
  G.fulfill = function (rid) {
    const r = S.requests.find((x) => x.id === rid); if (!r) return ng(''); if (G.count(r.item) < r.n) return ng('品物が足りません');
    for (let i = 0; i < r.n; i++) takeById(r.item); earn(r.reward, `${S.chars[r.who].name}の依頼`); const a = G.active(); if (a && !a.egg) relSet(a.id, r.who, 6);
    S.requests = S.requests.filter((x) => x !== r); G.save(); return ok(`${S.chars[r.who].name}に届けて${r.reward}Gもらいました`);
  };

  /* ---------------- イベント ---------------- */
  G.todayEvent = () => C.events.find((e) => e.season === G.seasonOf(S.day) && e.day === G.dayOfSeason(S.day));
  G.joinEvent = function (cropKey) {
    const ev = G.todayEvent(); if (!ev) return ng(''); if (S.eventDone[S.day]) return ng('今日のイベントにはもう参加しました');
    const e = canAct('event'); if (e) return e;
    const fam = G.household().filter((c) => !c.egg);
    fam.forEach((c) => { c.st.happy = clamp(c.st.happy + ev.mood); c.st.stress = clamp(c.st.stress - 10); });
    let extra = '';
    if (ev.gift) { addItem(ev.gift); extra += `${C.items[ev.gift].n}をもらいました。`; }
    if (ev.social) { const a = G.active(); G.residents().forEach((r) => a && relSet(a.id, r.id, ev.social)); }
    if (ev.romance) fam.forEach((c) => { Object.keys(S.rel).forEach((k) => { if (k.split('|').includes(String(c.id)) && ['lover', 'engaged', 'married'].includes(S.rel[k].st)) S.rel[k].aff = clamp(S.rel[k].aff + ev.romance); }); });
    if (ev.contest && cropKey && G.has(cropKey)) { const q = G.q(cropKey); const prize = Math.round(G.sellPrice(cropKey) * (2 + q * 2)); removeItem(cropKey); earn(prize, `${ev.name}の賞金`); extra += `${G.itemDef(cropKey).n}を出品して${q >= 2 ? '優勝' : q ? '入賞' : '参加賞'}！賞金${prize}G。`; }
    S.eventDone[S.day] = 1; spend('event'); album('event', `${ev.name}に家族で参加しました`, fam.map((c) => c.id)); G.save();
    return ok(`${ev.name}を楽しみました。${extra}`);
  };

  /* ---------------- チュートリアル ---------------- */
  function markTut(k) { if (!S.tut.done[k]) { S.tut.done[k] = S.day; } }
  G.markTut = markTut;

  /* ---------------- 開発用：日を早送り（画面には出しません） ---------------- */
  G._debugFast = function (n, autoplay) {
    for (let i = 0; i < n; i++) {
      if (autoplay) autoplay(G, S);
      S.time = 22 * 60; G.sleep(S.day);
      S.pendingNames.slice().forEach((id) => G.nameChild(id, ''));
      S.pendingMemorial.slice().forEach((id) => G.placeMemorial(id, 'memtree'));
      if (S.needEgg) { const e = G.newEgg(); G.hatch(e.id, ''); }
    }
  };
})();
