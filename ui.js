/* =========================================================
   画面（表示と操作）。ゲームの処理は game.js の G.* を呼ぶ
   ========================================================= */
(function () {
  'use strict';
  const C = window.CFG, A = window.ART;
  const S = () => G.state();
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const yen = (n) => Math.round(n).toLocaleString('ja-JP') + 'G';
  let tab = 'home';
  let sheet = null; // {kind, arg}
  let busy = false;

  /* ---------------- 音と振動 ---------------- */
  const SND = { ctx: null, bgmT: null, rain: null };
  function actx() { if (!SND.ctx) { try { SND.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (SND.ctx.state === 'suspended') SND.ctx.resume(); return SND.ctx; }
  function tone(f, t0, d, v = .05, type = 'sine') { const a = actx(); if (!a) return; const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, a.currentTime + t0); g.gain.linearRampToValueAtTime(v, a.currentTime + t0 + .02); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + t0 + d); o.connect(g); g.connect(a.destination); o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + d + .05); }
  function se(kind) {
    if (!S().settings.se) return;
    ({ ok: () => { tone(880, 0, .12); tone(1175, .07, .16); }, ng: () => { tone(330, 0, .18, .04, 'triangle'); }, pop: () => tone(660, 0, .08, .04), coin: () => { tone(1319, 0, .08, .04); tone(1760, .06, .14, .04); }, sleep: () => { [523, 440, 392, 330].forEach((f, i) => tone(f, i * .18, .4, .04, 'triangle')); }, fanfare: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .12, .3, .05, 'triangle')); } }[kind] || (() => {}))();
  }
  function vib(ms) { if (S().settings.vib && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} }
  const SCALE = [523, 587, 659, 784, 880, 1047, 1175];
  function bgm(on) {
    clearInterval(SND.bgmT); SND.bgmT = null; if (!on || !S().started) return;
    let i = 0; const seq = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 6, 5, 4, 2, 4];
    SND.bgmT = setInterval(() => { if (document.hidden) return; const n = seq[i++ % seq.length]; tone(SCALE[n] / 2, 0, .9, .018, 'triangle'); if (i % 4 === 1) tone(SCALE[0] / 4, 0, 1.6, .02, 'sine'); }, 520);
  }
  function ambient() {
    const s = S(); const want = s.started && s.settings.env !== false && ['雨', '大雨'].includes(s.weather);
    if (want && !SND.rain) { const a = actx(); if (!a) return; const len = a.sampleRate * 2, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * .5; const src = a.createBufferSource(); src.buffer = buf; src.loop = true; const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = s.weather === '大雨' ? 1600 : 900; const g = a.createGain(); g.gain.value = s.weather === '大雨' ? .05 : .025; src.connect(f); f.connect(g); g.connect(a.destination); src.start(); SND.rain = src; }
    if (!want && SND.rain) { try { SND.rain.stop(); } catch (e) {} SND.rain = null; }
  }
  setInterval(() => { const s = S(); if (!s || !s.started || document.hidden || s.settings.env === false || !SND.ctx) return; if (!['雨', '大雨', '雪'].includes(s.weather) && s.time < 17 * 60 && Math.random() < .35) { const b = 2200 + Math.random() * 800; tone(b, 0, .07, .012); tone(b * 1.2, .09, .06, .01); } }, 7000);
  let audioStarted = false;
  document.addEventListener('pointerdown', () => { if (audioStarted) return; audioStarted = true; actx(); bgm(S().settings.bgm); ambient(); }, { once: false, capture: true });

  /* ---------------- 共通の部品 ---------------- */
  let toastT;
  function toast(msg) { if (!msg) return; const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
  function run(fn) {
    if (busy) return; busy = true;
    try {
      const r = fn() || {}; if (r.msg) toast(r.msg); se(r.ok === false ? 'ng' : 'ok'); vib(r.ok === false ? [30, 40, 30] : 15);
      const n = G.takeNotes(); if (n.length) setTimeout(() => toast(n.join('\n')), 1400);
      if (r.mood && sheet && sheet.kind === 'char') { flashMood = r.mood; }
      return r;
    } finally { busy = false; renderAll(); }
  }
  let flashMood = null;
  const gauge = (label, v, col) => `<div class="gauge"><span>${label}</span><div class="bar"><i style="width:${Math.round(v)}%;background:${col}"></i></div><span class="v">${Math.round(v)}</span></div>`;
  const gcol = (k, v) => (k === 'stress' ? (v > 70 ? 'var(--red)' : v > 40 ? 'var(--sun)' : 'var(--mint)') : v < 25 ? 'var(--red)' : v < 50 ? 'var(--sun)' : { full: '#f2a65a', water: '#7cb7e8', stamina: '#5fb79a', energy: '#f6c533', happy: '#f28aa6', clean: '#8fd0f2', health: '#5fb79a' }[k] || 'var(--mint)');
  const face = (c, mood) => A.mochi(c, { stage: G.stageOf(c), mood: mood || (c.alive ? G.mood(c) : 'sleep') });
  const ageText = (c) => (c.egg ? '卵' : `${Math.floor(G.ageYears(c))}歳・${G.stageName(G.stageOf(c))}`);
  const bday = (c) => (c.born == null ? '—' : `${G.seasonOf(c.born)}の${G.dayOfSeason(c.born)}日`);
  const moodWord = { laugh: 'ごきげん', happy: 'うれしそう', normal: 'ふつう', sleep: 'ねむそう', cry: '泣きそう', angry: 'ぷんぷん', sick: '具合が悪い', egg: 'ころころ' };
  const ICON = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/></svg>',
    farm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 21v-9"/><path d="M12 13c-4 0-6-3-6-6 4 0 6 2 6 6zM12 11c0-4 2-7 6-7 0 4-2 7-6 7z"/><path d="M4 21h16"/></svg>',
    village: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M2 12l5-4 5 4v8H2zM12 10l5-5 5 5v10h-10z"/></svg>',
    explore: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M3 20l6-12 4 7 3-4 5 9z"/><circle cx="17" cy="5" r="2"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg>'
  };

  /* ---------------- 全体の描画 ---------------- */
  function renderAll() {
    const s = S(); document.title = s.title || C.title;
    if (s.started && !onb.egg && G.household().length === 1 && G.household()[0].egg && !G.household(true).some((c) => !c.alive) && !s.album.length) { onb.egg = G.household()[0].id; onb.step = 4; }
    const onTitle = !s.started || onb.step === 4;
    $('#title').hidden = !onTitle; $('#top').hidden = onTitle; $('#main').hidden = onTitle; $('#tabs').hidden = onTitle;
    if (onTitle) { $('#title').innerHTML = titleView(); return; }
    $('#title').innerHTML = '';
    $('#top').innerHTML = topView();
    $('#main').innerHTML = { home: homeView, farm: farmView, village: villageView, explore: exploreView, menu: menuView }[tab]();
    $('#tabs').innerHTML = `<div class="in">${[['home', 'ホーム'], ['farm', '農場'], ['village', '村'], ['explore', '探索'], ['menu', 'メニュー']].map(([k, l]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${ICON[k]}${l}</button>`).join('')}</div>`;
    if (sheet) renderSheet();
    if (tab === 'home') placeChars();
    prompts(); ambient();
  }
  function topView() {
    const s = S();
    return `<div class="date"><b>${esc(G.dateLabel(s.day))}</b><span>${G.timeLabel(s.time)} ・ ${esc(s.weather)}${s.star ? '・流れ星' : ''}</span><div class="pstam" title="プレイヤーの体力"><i style="width:${s.player.stamina}%"></i></div></div>
      <div class="wx">${A.weatherIcon(s.weather, G.isNight())}</div><div class="money">${yen(s.money)}</div><button class="sleepbtn" data-a="sleepAsk">寝る</button>`;
  }

  /* ---------------- タイトルとはじめ方 ---------------- */
  let onb = { step: 0, p: '', v: '', egg: null };
  function titleView() {
    const s = S();
    if (onb.step === 0) return `<div class="title"><div class="hero">${A.mochi({ look: { hue: 340, hue2: 30, sat: 70, pattern: 'cheek' } }, { stage: 'child', mood: 'laugh' })}</div><h1>${esc(s.title || C.title)}</h1><p class="mute">ふしぎな卵から生まれた子を育てて、<br>畑をたがやし、家族と村を大きくしていこう</p><button class="btn" data-a="onbNext" style="min-width:220px;margin-top:12px">はじめる</button></div>`;
    if (onb.step === 1) return `<div class="title"><h1 style="font-size:28px">あなたのお名前は？</h1><form data-form="onbP"><input id="pname" maxlength="10" placeholder="例：ゆう" value="${esc(onb.p)}" required><button class="btn">つぎへ</button></form></div>`;
    if (onb.step === 2) return `<div class="title"><h1 style="font-size:28px">村の名前をつけよう</h1><p class="mute">小さな土地と、かんたんな家と、少しのお金からスタートします</p><form data-form="onbV"><input id="vname" maxlength="12" placeholder="例：もちもち村" value="${esc(onb.v)}" required><button class="btn">つぎへ</button></form></div>`;
    if (onb.step === 3) return `<div class="title"><p class="mute">家の前に、ふしぎな卵がひとつ置いてありました…</p><button class="hero" data-a="hatchEgg" aria-label="卵をタップ" style="width:180px;height:180px">${A.egg({ hue: onb.hue || 340 })}</button><p><b>卵をやさしくタップしてみよう</b></p></div>`;
    if (onb.step === 4) { const c = G.char(onb.egg); return `<div class="title"><div class="hero">${A.mochi(c, { stage: 'baby', mood: 'laugh' })}</div><h1 style="font-size:28px">生まれた！</h1><p class="mute">この子に名前をつけてあげよう</p><form data-form="onbName"><input id="cname" maxlength="8" placeholder="${esc(G.suggestName())}" required><button class="btn">名前をつける</button></form></div>`; }
    return '';
  }

  /* ---------------- ホーム（箱庭） ---------------- */
  function sceneColors() {
    const s = S(), t = s.time, se = G.seasonOf(s.day), w = s.weather;
    let sky1 = '#bfe3ff', sky2 = '#f2f9ff';
    if (t < 8 * 60) { sky1 = '#ffd9c2'; sky2 = '#fff3e4'; } else if (t >= 17 * 60 && t < 19 * 60) { sky1 = '#ffb8a6'; sky2 = '#ffe1c9'; } else if (t >= 19 * 60) { sky1 = '#2c3e6b'; sky2 = '#5a6aa0'; }
    if (['曇り', '雨', '大雨', '雪'].includes(w) && t < 19 * 60) { sky1 = '#c9d3df'; sky2 = '#eef2f6'; }
    const g = { 春: ['#c8ecb0', '#a6d98d'], 夏: ['#a9df8a', '#86c96c'], 秋: ['#e8d49a', '#d6b679'], 冬: ['#f4f7fb', '#dfe7f1'] }[se];
    return { sky1, sky2, g1: g[0], g2: g[1] };
  }
  const pos = {}; // キャラの位置（画面上）
  function homeView() {
    const s = S(); const col = sceneColors(); const night = s.time >= 19 * 60;
    const plots = s.farm.plots.slice(0, 9).map((p) => `<i class="${p.water ? 'w' : ''}">${p.crop ? A.crop(p.crop.id, p.crop.age / C.crops[p.crop.id].days, p.crop.age >= C.crops[p.crop.id].days) : ''}</i>`).join('');
    const deco = s.village.decor.map((d) => `<div class="deco" style="left:${d.x}%;top:${d.y}%">${A.furn(d.f)}</div>`).join('');
    const sunLeft = Math.min(85, Math.max(5, ((s.time - 360) / (19 * 60 - 360)) * 80 + 5));
    const fx = ['雨', '大雨'].includes(s.weather) ? `<div class="rain">${Array.from({ length: s.weather === '大雨' ? 40 : 22 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 7) * .1}s"></i>`).join('')}</div>` : s.weather === '雪' ? `<div class="snow">${Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 41) % 100}%;animation-delay:${(i % 9) * .5}s"></i>`).join('')}</div>` : '';
    const chars = G.household().map((c) => charEl(c)).join('');
    const a = G.active();
    const ev = G.todayEvent();
    const sick = G.household().filter((c) => c.ill && !c.ill.hidden);
    const off = G.household().filter((c) => c.ill && c.ill.hidden);
    return `
    ${ev ? `<div class="banner ev">🎪<div style="flex:1"><b>今日は${esc(ev.name)}</b><div class="small" style="color:inherit">${esc(ev.desc)}</div></div>${s.eventDone[s.day] ? '<span class="pill m">参加済み</span>' : `<button class="btn sm" data-a="eventAsk">参加</button>`}</div>` : ''}
    ${sick.length ? `<div class="banner warn">🩹<div style="flex:1">${sick.map((c) => `${esc(c.name)}：${esc(G.illDef(c.ill.id).name)}（${C.illnessStages[c.ill.stage]}）`).join('<br>')}</div></div>` : ''}
    ${off.length ? `<div class="banner warn" style="background:var(--suns);color:#8a5a00">🌡️<div style="flex:1">${off.map((c) => esc(c.name)).join('・')}は、なんだか元気がないみたい。病院で診てもらうと安心です</div></div>` : ''}
    <div class="scene" style="--sky1:${col.sky1};--sky2:${col.sky2};--g1:${col.g1};--g2:${col.g2}">
      ${!night ? `<div class="cloud" style="top:10%;width:70px">${A.weatherIcon('曇り')}</div>` : ''}
      <div class="sunmoon" style="left:${night ? 78 : sunLeft}%">${A.weatherIcon(night ? '晴れ' : ['曇り', '雨', '大雨', '雪'].includes(s.weather) ? '曇り' : '晴れ', night)}</div>
      ${s.weather === '虹' ? '<div class="rainbow"></div>' : ''}${s.star && night ? '<div class="shooting"></div>' : ''}
      <div class="ground"></div>
      <div class="house">${A.house(s.village)}</div>
      <div class="farmmini">${plots}</div>
      ${deco}${chars}${fx}${night ? '<div class="night"></div>' : ''}
    </div>
    ${a ? activeCard(a) : `<div class="card"><p>家族がいません。</p><button class="btn" data-a="newEgg">新しい卵を迎える</button></div>`}
    ${tutCard()}
    <div class="grid2" style="margin-top:12px">
      <button class="btn sub" data-a="familyMeal">家族でごはん</button>
      <button class="btn sub" data-a="nap">昼寝（日付は進まない）</button>
    </div>`;
  }
  function charEl(c) {
    const p = pos[c.id] || (pos[c.id] = { x: 30 + Math.random() * 55, y: 68 + Math.random() * 22, l: Math.random() < .5 });
    const st = G.stageOf(c); const sc = C.stageScale[st] || 1; const m = G.mood(c);
    return `<button class="chr ${p.l ? 'l' : ''} ${c.id === S().activeId ? 'act' : ''}" data-chr="${c.id}" data-a="openChar" data-id="${c.id}" style="left:${p.x}%;top:${p.y}%;width:${76 * sc}px;height:${76 * sc}px" aria-label="${esc(c.name || '卵')}"><div class="flip">${face(c, m)}</div>${m === 'sleep' ? '<span class="zzz">z</span>' : ''}<span class="nm">${esc(c.name || '卵')}</span></button>`;
  }
  // キャラが自分で歩いたり、休んだり、他の子と話したりする
  setInterval(() => {
    if (tab !== 'home' || !S().started || document.hidden) return;
    const els = [...document.querySelectorAll('.chr')];
    els.forEach((el) => {
      const id = +el.dataset.chr, c = G.char(id); if (!c || c.egg) return; const m = G.mood(c); const st = G.stageOf(c);
      if (m === 'sleep' || m === 'sick' || Math.random() < .35) return;
      const range = st === 'baby' ? 4 : st === 'toddler' ? 10 : 22; const p = pos[id];
      const nx = Math.max(8, Math.min(92, p.x + (Math.random() * 2 - 1) * range)), ny = Math.max(62, Math.min(94, p.y + (Math.random() * 2 - 1) * range / 2.4));
      p.l = nx < p.x; p.x = nx; p.y = ny;
      el.classList.toggle('l', p.l); el.classList.add('walking'); el.style.left = nx + '%'; el.style.top = ny + '%';
      setTimeout(() => el.classList.remove('walking'), 2400);
    });
    // 近くにいる子どうしの交流
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
      const a = +els[i].dataset.chr, b = +els[j].dataset.chr, pa = pos[a], pb = pos[b]; if (!pa || !pb) continue;
      if (Math.abs(pa.x - pb.x) < 12 && Math.abs(pa.y - pb.y) < 8 && Math.random() < .4) {
        const ca = G.char(a), cb = G.char(b); if (!ca || !cb || ca.egg || cb.egg) continue;
        const love = ca.spouse === b || ['lover', 'engaged'].includes(G.rel(a, b).st);
        bubble(els[i], love ? '♥' : pickOne(['♪', 'えへへ', 'なにしてるの？', 'あそぼ！'])); bubble(els[j], love ? '♥' : '♪');
      }
    }
    if (Math.random() < .25 && els.length) { const el = els[Math.floor(Math.random() * els.length)]; const c = G.char(+el.dataset.chr); if (c && !c.egg) bubble(el, G.line(c)); }
  }, 2800);
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
  function bubble(el, txt) { const old = el.querySelector('.bub'); if (old) old.remove(); const b = document.createElement('span'); b.className = 'bub'; b.textContent = txt.length > 14 ? txt.slice(0, 13) + '…' : txt; el.appendChild(b); setTimeout(() => b.remove(), 2600); }
  function placeChars() {}

  function activeCard(c) {
    const st = c.st; const m = G.mood(c);
    if (c.egg) return `<div class="card status"><div class="face">${face(c)}</div><div><b style="font-size:18px">ふしぎな卵</b><p class="small">あたたかく見守りましょう。</p>${S().pendingNames.includes(c.id) ? '<button class="btn sm" data-a="namePrompt">かえす</button>' : ''}</div></div>`;
    return `<div class="card"><div class="status"><button class="face" data-a="openChar" data-id="${c.id}">${face(c, m)}</button><div>
      <div class="row" style="justify-content:space-between"><b style="font-size:19px">${esc(c.name)}</b><span class="pill p">${esc(ageText(c))}</span></div>
      <div class="small">${moodWord[m]} ・ ${G.gen(c)}代目 ・ ${esc(G.persOf(c).name)}${c.preg ? ' ・ <b style="color:var(--pink)">赤ちゃんを待っています</b>' : ''}</div>
      ${gauge('満腹度', st.full, gcol('full', st.full))}${gauge('水分', st.water, gcol('water', st.water))}${gauge('幸福度', st.happy, gcol('happy', st.happy))}${gauge('健康', st.health, gcol('health', st.health))}
    </div></div><div class="grid3" style="margin-top:10px">
      <button class="btn sm" data-a="pick" data-mode="feed" data-id="${c.id}">ごはん</button><button class="btn sm sky" data-a="care" data-k="drink" data-id="${c.id}">お水</button><button class="btn sm mint" data-a="openChar" data-id="${c.id}">お世話</button>
    </div></div>`;
  }
  G.gen = (c) => c.gen || 1;
  function tutCard() {
    const s = S(), d = s.tut.done; if (s.tut.closed) return '';
    const steps = [['feed', 'ごはんをあげる'], ['care', 'お風呂・遊ぶ・なでるでお世話する'], ['buy', 'メニューのショップで種を買う（最初にカブの種4つを持っています）'], ['till', '農場で畑を耕す'], ['plant', '種をまく'], ['water', '水をあげる'], ['sleep', '「寝る」で次の日へ。作物が育ちます'], ['harvest', '育った作物を収穫する']];
    const left = steps.filter(([k]) => !d[k]).length;
    if (!left) return `<div class="tut"><b>はじめの一歩、ぜんぶできました！</b><p class="small" style="color:inherit">これからは自由に暮らしましょう。料理を作ったり、村の人と仲良くなったり、探索に出かけたり。</p><button class="btn sm mint" data-a="tutClose">とじる</button></div>`;
    return `<div class="tut"><b>はじめの一歩</b>（あと${left}つ）<ol>${steps.map(([k, l]) => `<li class="${d[k] ? 'done' : ''}">${l}</li>`).join('')}</ol></div>`;
  }

  /* ---------------- 農場 ---------------- */
  function farmView() {
    const s = S(); const se = G.seasonOf(s.day); const rainy = C.rainyWeather.includes(s.weather);
    const plots = s.farm.plots.map((p, i) => { const cr = p.crop; const def = cr && C.crops[cr.id]; const ready = cr && cr.age >= def.days; return `<button class="plot ${p.till ? 'till' : ''} ${p.water ? 'wet' : ''} ${ready ? 'ready' : ''} ${G.plotSeason(i) === 'all' ? 'gh' : ''}" data-a="plot" data-i="${i}" aria-label="畑${i + 1}">${cr ? A.crop(cr.id, cr.age / def.days, ready) : ''}${cr ? `<span class="tg">${ready ? '' : def.days - cr.age + '日'}</span>` : ''}</button>`; }).join('');
    const animals = s.animals.map((an) => { const d = C.animals.find((x) => x.id === an.kind); return `<div class="li"><div class="ic">${A.animal(an.kind)}</div><div class="t"><b>${esc(an.name)}</b><span>${d.name} ・ なかよし${Math.round(an.aff)} ・ ${an.fed ? 'エサ済み' : 'おなかすいた'}</span></div><button class="btn sm" data-a="animal" data-k="feed" data-id="${an.id}" ${an.fed ? 'disabled' : ''}>エサ</button><button class="btn sm sub" data-a="animal" data-k="brush" data-id="${an.id}" ${an.brushed ? 'disabled' : ''}>ブラシ</button></div>`; }).join('');
    const dry = s.farm.plots.filter((p) => p.crop && !p.water).length;
    return `<h2>農場 <span class="small">${se}・${esc(s.weather)}${rainy ? '（雨なので水やり不要）' : ''}</span></h2>
      <div class="plots">${plots}</div>
      <div class="grid2" style="margin-top:12px"><button class="btn sky" data-a="waterAll" ${dry ? '' : 'disabled'}>全部に水やり${dry ? `（${dry}）` : ''}</button><button class="btn sub" data-a="shop" data-t="seed">種を買う</button></div>
      <p class="small">マスをタップすると、耕す・種まき・水やり・肥料・収穫ができます。じょうろはレベル${s.can}（一度に${s.can}マス）。${s.village.b.greenhouse ? '水色のふちの4マスは温室で、どの季節でも育ちます。' : ''}</p>
      <h2>家畜</h2>${s.animals.length ? `<div class="card">${animals}</div>` : `<div class="empty">${s.village.b.coop || s.village.b.barn ? 'ショップの「家畜」で動物を迎えられます' : '村の発展に合わせて、ニワトリ小屋や家畜小屋を建てると動物を飼えます（メニュー → 建築）'}</div>`}
      ${s.village.b.coop || s.village.b.barn ? '<button class="btn sub wide" data-a="shop" data-t="animal">家畜を迎える</button>' : ''}
      <p class="small">エサをあげた次の朝に、卵・牛乳・羊毛などが持ち物に入ります。</p>`;
  }

  /* ---------------- 村 ---------------- */
  function villageView() {
    const s = S(); const a = G.active(); const lv = G.villageLevel();
    const res = G.residents().sort((x, y) => (a ? G.rel(a.id, y.id).aff - G.rel(a.id, x.id).aff : 0));
    return `<h2>${esc(s.village.name)} <span class="pill y">発展レベル${lv}</span></h2>
      <p class="small">住民 ${G.residents().length}人 ・ 家族 ${G.household().length}人 ・ 建物 ${Object.keys(s.village.b).length}つ。交流するのは<b>${a ? esc(a.name) : '—'}</b>です（ホームで切り替え）。</p>
      <div class="grid3"><button class="tile" data-a="shop" data-t="seed">${A.item('seed_carrot')}ショップ</button><button class="tile" data-a="sheet" data-k="hospital">${A.item('medicine')}病院</button><button class="tile" data-a="sheet" data-k="build">${A.furn('bench')}建築</button></div>
      <h2>依頼の掲示板</h2><div class="card">${s.requests.length ? s.requests.map((r) => { const w = G.char(r.who); const nm = r.item === 'fish' ? '魚（どれでも）' : C.items[r.item].n; const have = G.count(r.item); return `<div class="li"><div class="ic">${r.item === 'fish' ? A.item('fish_funa') : A.item(r.item)}</div><div class="t"><b>${esc(nm)} ×${r.n}</b><span>${esc(w ? w.name : '')}より ・ お礼 ${yen(r.reward)} ・ ${G.dayOfSeason(r.until)}日まで（持っている数 ${have}）</span></div><button class="btn sm" data-a="fulfill" data-id="${r.id}" ${have >= r.n ? '' : 'disabled'}>届ける</button></div>`; }).join('') : '<div class="empty">今日の依頼はありません</div>'}</div>
      <h2>住民</h2><div class="card">${res.map((r) => { const rel = a ? G.rel(a.id, r.id) : { aff: 0, st: 'none' }; return `<button class="li" data-a="sheet" data-k="resident" data-id="${r.id}"><div class="face">${face(r)}</div><div class="t"><b>${esc(r.name)} ${G.isBirthday(r) ? '<span class="pill p">誕生日</span>' : ''}</b><span>${esc(ageText(r))} ・ ${esc(G.persOf(r).name)}${r.job ? ' ・ ' + C.jobs.find((j) => j.id === r.job).name : ''}${r.spouse ? ' ・ 既婚' : ''}</span></div><span class="pill ${rel.st === 'lover' || rel.st === 'engaged' ? 'p' : 'm'}">${esc(G.relLabel(rel))} ${Math.floor(rel.aff)}</span></button>`; }).join('')}</div>`;
  }

  /* ---------------- 探索 ---------------- */
  function exploreView() {
    const s = S(), lv = G.villageLevel();
    return `<h2>探索 <span class="small">発展レベル${lv}</span></h2><p class="small">出かけると時間と体力を使います。いっしょに行くのは${G.active() && !G.active().egg ? esc(G.active().name) : 'あなただけ'}。木材・石・鉱石・魚・虫・キノコ・珍しい種、ときには不思議な卵や新しい住民との出会いも。</p>
      ${C.areas.map((ar) => { const open = G.areaOpen(ar); return `<div class="card" style="${open ? '' : 'opacity:.55'}"><div class="row" style="justify-content:space-between"><b style="font-size:17px">${ar.name}</b>${open ? '' : `<span class="pill">発展レベル${ar.lv}で解放</span>`}</div>
        <p class="small">${[...new Set(ar.mats)].map((m) => C.items[m].n).join('・')}${ar.fish ? '・魚' : ''}${ar.bugs ? '・虫' : ''}</p>
        ${open ? `<div class="grid3"><button class="btn sm" data-a="explore" data-id="${ar.id}" data-m="">探索</button><button class="btn sm sky" data-a="explore" data-id="${ar.id}" data-m="fish" ${ar.fish ? '' : 'disabled'}>釣り</button><button class="btn sm mint" data-a="explore" data-id="${ar.id}" data-m="bug" ${ar.bugs ? '' : 'disabled'}>虫とり</button></div>` : ''}</div>`; }).join('')}
      <p class="small">村の発展レベルは、建物・土地の拡張・家の増築・家族の人数・これまでの収入で上がります。</p>`;
  }

  /* ---------------- メニュー ---------------- */
  function menuView() {
    const items = [['family', '家族一覧', A.mochi({ look: { hue: 200, hue2: 40, sat: 60, pattern: 'none' } }, { stage: 'child', mood: 'happy' })], ['tree', '家系図', A.furn('memtree')], ['inv', '持ち物', A.item('carrot')], ['cook', '料理', A.item('curry')], ['build', '建築・模様替え', A.furn('bench')], ['dex', '図鑑', A.item('fish_tai')], ['album', 'アルバム', A.furn('photo')], ['cal', 'カレンダー', A.weatherIcon('晴れ')], ['shop', 'ショップ', A.item('seed_tomato')], ['ledger', '収支の記録', A.item('ring')], ['settings', '設定', A.furn('lamp')]];
    return `<h2>メニュー</h2><div class="grid3">${items.map(([k, l, ic]) => `<button class="tile" data-a="${k === 'shop' ? 'shop' : 'sheet'}" data-k="${k}" data-t="seed">${ic}${l}</button>`).join('')}</div>`;
  }

  /* =========================================================
     シート
     ========================================================= */
  function openSheet(kind, arg) { sheet = { kind, arg }; $('#sheetbg').classList.add('on'); renderSheet(); $('#sheet').classList.add('on'); $('#sheet').scrollTop = 0; }
  function closeSheet() { sheet = null; $('#sheet').classList.remove('on'); $('#sheetbg').classList.remove('on'); }
  function renderSheet() {
    const f = SHEETS[sheet.kind]; if (!f) return; const r = f(sheet.arg); if (r == null) { closeSheet(); return; }
    const y = $('#sheet').scrollTop;
    $('#sheet').innerHTML = `<div class="grab"></div><div class="hd"><b>${esc(r.t)}</b>${r.back ? `<button data-a="sheet" data-k="${r.back[0]}" data-id="${r.back[1] ?? ''}" aria-label="もどる">‹</button>` : ''}<button data-a="close" aria-label="とじる">×</button></div>${r.h}`;
    $('#sheet').scrollTop = y;
  }
  const SHEETS = {};

  /* ---- キャラクター ---- */
  SHEETS.char = (id) => {
    const c = G.char(+id); if (!c) return null; const s = S();
    const m = flashMood || (c.alive ? G.mood(c) : 'sleep'); flashMood = null;
    const sp = c.spouse && G.char(c.spouse), ps = c.parents.map(G.char).filter(Boolean), ks = c.children.map(G.char).filter(Boolean);
    if (!c.alive) return { t: c.name, h: `<div class="bigface" style="filter:grayscale(.5)">${face(c, 'sleep')}</div><p style="text-align:center"><b>${esc(c.name)}</b><br><span class="small">${G.dateLabel(c.death.day)}に${c.death.age}歳で旅立ちました（${esc(c.death.cause)}）</span></p>${familyKv(c, sp, ps, ks)}<h3>生前の思い出</h3><div class="card">${c.mem.slice(0, 30).map((x) => `<div class="li"><div class="t"><b>${esc(x.t)}</b><span>${G.dateLabel(x.d)}</span></div></div>`).join('') || '<div class="empty">記録がありません</div>'}</div>` };
    if (c.egg) return { t: 'ふしぎな卵', h: `<div class="bigface">${face(c)}</div><p class="small" style="text-align:center">あたたかく見守りましょう。${s.pendingNames.includes(c.id) ? '' : '次の朝にかえります。'}</p>${s.pendingNames.includes(c.id) ? '<button class="btn wide" data-a="namePrompt">名前をつけてかえす</button>' : ''}` };
    const st = c.st; const ill = c.ill; const I = ill && G.illDef(ill.id);
    const fam = c.family === 'player';
    const care = [['feed', 'ごはん', 'pick'], ['drink', 'お水'], ['bath', 'お風呂'], ['play', '遊ぶ'], ['pet', 'なでる'], ['talk', '話す'], ['gift', 'プレゼント', 'pick'], ['dress', '着せ替え', 'dress'], ['rest', '休ませる'], ['medicine', 'お薬', 'pick'], ['hospital', '病院へ', 'hosp']];
    const childWhy = fam && c.spouse ? G.canHaveChild(c) : 'x';
    return { t: c.name, h: `
      <div class="bigface ${m === 'laugh' ? 'pet-anim' : ''}">${face(c, m)}</div>
      <p style="text-align:center;margin:4px 0 0"><b style="font-size:20px">${esc(c.name)}</b> <span class="pill p">${esc(ageText(c))}</span><br><span class="small">${moodWord[m] || ''}${c.id === s.activeId ? ' ・ お世話の中心' : ''}${c.preg ? ' ・ 赤ちゃんを待っています（あと' + Math.max(0, C.pregnancyDays - (s.day - c.preg.start)) + '日）' : ''}${c.warnOld ? ' ・ 年をとって弱ってきました' : ''}</span></p>
      ${ill ? `<div class="banner warn">🩹<div>${ill.hidden ? 'なんだか元気がないみたい。病院で検査を受けると早く見つかります' : `${esc(I.name)}（${C.illnessStages[ill.stage]}）。${I.cure === 'hospital' ? '病院での治療が必要です' : I.cure === 'rest' ? 'ゆっくり休ませましょう' : I.cure === 'meal' ? '栄養のある食事を' : 'お薬を飲ませて休ませましょう'}`}${ill.stage === 2 && ill.sevNights >= 2 ? '<br><b>命にかかわる状態です。すぐ病院へ</b>' : ''}</div></div>` : ''}
      ${fam ? `<div class="grid4" style="margin:12px 0">${care.map(([k, l, t]) => `<button class="tile" style="min-height:60px" data-a="${t === 'pick' ? 'pick' : t === 'dress' ? 'sheet' : 'care'}" data-k="${t === 'dress' ? 'dress' : k}" data-mode="${k}" data-id="${c.id}">${l}</button>`).join('')}</div>` : ''}
      <div class="card">${Object.keys(C.statNames).map((k) => gauge(C.statNames[k], st[k], gcol(k, st[k]))).join('')}${gauge('親密度', c.bond, '#f28aa6')}${gauge('栄養', c.nutr, c.nutr < 35 ? 'var(--red)' : '#9bcf6a')}<p class="small">プレイヤー（あなた）の体力：${Math.round(s.player.stamina)}</p></div>
      ${fam ? `<div class="grid2">${c.id !== s.activeId ? `<button class="btn sub" data-a="setActive" data-id="${c.id}">お世話の中心にする</button>` : '<span></span>'}${G.isAdult(c) ? `<button class="btn sub" data-a="sheet" data-k="job" data-id="${c.id}">仕事：${c.job ? C.jobs.find((j) => j.id === c.job).name : 'なし'}</button>` : '<span></span>'}</div>
        ${G.stageAtLeast(c, 'child') ? `<label class="row" style="margin:12px 0"><input type="checkbox" data-a="helper" data-id="${c.id}" ${c.helper ? 'checked' : ''} style="width:24px;height:24px"> 毎朝、畑の水やりや家畜のエサやりを手伝う</label>` : ''}
        ${c.spouse && childWhy !== 'x' ? (childWhy ? `<p class="small">${esc(childWhy)}</p>` : `<button class="btn wide mint" data-a="wantChild" data-id="${c.id}">子供を迎える</button>`) : ''}` : ''}
      <h3>プロフィール</h3><dl class="kv">
        <dt>誕生日</dt><dd>${bday(c)}</dd><dt>性別</dt><dd>${c.sex === 'f' ? '女の子' : '男の子'}</dd><dt>世代</dt><dd>${G.gen(c)}代目</dd>
        <dt>性格</dt><dd>${esc(G.persOf(c).name)}<span class="small">（${esc(G.persOf(c).desc)}）</span></dd><dt>趣味</dt><dd>${esc(c.hobby)}</dd>
        <dt>好きな食べ物</dt><dd>${c.likes.map((x) => esc(G.itemDef(x).n)).join('・')}</dd><dt>苦手な食べ物</dt><dd>${c.dislikes.map((x) => esc(G.itemDef(x).n)).join('・')}</dd>
        <dt>見た目</dt><dd>${esc(C.evolutions.find((e) => e.id === c.evo).name)} ・ ${esc(C.patternNames[c.look.pattern])}${c.traits.includes('rare') || c.look.shiny ? ' ・ めずらしい色' : ''}</dd>
        <dt>体質</dt><dd>${c.traits.includes('weak') ? '少し体が弱い' : c.traits.includes('strong') ? 'とてもじょうぶ' : 'ふつう'}</dd>
        <dt>病歴</dt><dd>${c.hist.length ? c.hist.slice(0, 6).map((h) => `${esc(G.illDef(h.id).name)}（${G.seasonOf(h.d)}${G.dayOfSeason(h.d)}日）`).join('、') : 'なし'}</dd>
      </dl>
      <h3>能力</h3>${Object.entries(C.abilities).map(([k, l]) => gauge(l, c.abil[k], '#a58ad8')).join('')}
      ${familyKv(c, sp, ps, ks)}
      <h3>思い出</h3><div class="card">${c.mem.slice(0, 8).map((x) => `<div class="li"><div class="t"><b>${esc(x.t)}</b><span>${G.dateLabel(x.d)}</span></div></div>`).join('') || '<div class="empty">これから作っていこう</div>'}</div>` };
  };
  function familyKv(c, sp, ps, ks) {
    const nm = (x) => `<button class="pill ${x.alive ? 'p' : ''}" data-a="sheet" data-k="char" data-id="${x.id}">${esc(x.name || '卵')}${x.alive ? '' : '（故人）'}</button>`;
    return `<h3>家族</h3><dl class="kv"><dt>両親</dt><dd>${ps.map(nm).join('') || '—'}</dd><dt>配偶者</dt><dd>${sp ? nm(sp) : '—'}</dd><dt>子供</dt><dd>${ks.map(nm).join('') || '—'}</dd><dt>孫</dt><dd>${ks.flatMap((k) => k.children.map(G.char)).filter(Boolean).map(nm).join('') || '—'}</dd></dl>`;
  }

  /* ---- 食べ物・プレゼント・お薬を選ぶ ---- */
  SHEETS.pick = ({ id, mode }) => {
    const c = G.char(+id); if (!c) return null;
    const filt = { feed: (d) => G.edible(d) && d.cat !== 'med', gift: (d) => d.cat !== 'seed' && d.cat !== 'feed' && d.cat !== 'med' && d.cat !== 'tool', medicine: (d) => d.cat === 'med' }[mode];
    const list = G.invList(filt).sort((a, b) => (b.def.full || 0) - (a.def.full || 0));
    const label = { feed: 'ごはんを選ぶ', gift: 'プレゼントを選ぶ', medicine: 'お薬を選ぶ' }[mode];
    return { t: `${c.name}に${label.replace('を選ぶ', '')}`, back: ['char', c.id], h: list.length ? `<div class="card">${list.map((x) => { const id0 = x.key.split('#')[0]; const like = c.likes.includes(id0), dis = c.dislikes.includes(id0); return `<button class="li" data-a="care" data-k="${mode}" data-id="${c.id}" data-item="${esc(x.key)}"><div class="ic">${A.item(x.key)}</div><div class="t"><b>${esc(x.def.n)} ×${x.n}</b><span>${mode === 'feed' ? `満腹+${x.def.full || 0}${x.def.drink ? '・水分+' + x.def.drink : ''}${x.def.nut ? '・' + Object.keys(x.def.nut).map((k) => C.nutrients[k]).join('/') : ''}` : mode === 'medicine' ? (id0 === 'vitamin' ? '元気と健康を回復' : '病気の回復を早める') : ''}</span></div>${like ? '<span class="pill p">大好き</span>' : dis ? '<span class="pill">苦手</span>' : ''}</button>`; }).join('')}</div>` : `<div class="empty">${mode === 'medicine' ? 'お薬を持っていません。ショップの「お薬」で買えます' : '持っていません。ショップや畑、料理で手に入れましょう'}</div><button class="btn wide" data-a="shop" data-t="${mode === 'medicine' ? 'med' : 'food'}">ショップへ</button>` };
  };
  SHEETS.dress = (id) => {
    const c = G.char(+id); const s = S(); const own = Object.keys(s.wardrobe).filter((k) => s.wardrobe[k] > 0);
    const row = (slot, l) => `<h3>${l}</h3><div class="grid3"><button class="tile" data-a="dress" data-id="${c.id}" data-slot="${slot}" data-c="">なし</button>${own.filter((k) => C.clothes[k].slot === slot).map((k) => `<button class="tile" data-a="dress" data-id="${c.id}" data-slot="${slot}" data-c="${k}" style="${c.wear[slot] === k ? 'outline:3px solid var(--pink)' : ''}">${A.cloth(k)}${C.clothes[k].n}</button>`).join('')}</div>`;
    return { t: `${c.name}の着せ替え`, back: ['char', c.id], h: `<div class="bigface">${face(c)}</div>${row('hat', 'ぼうし・頭')}${row('acc', 'アクセサリー')}${own.length ? '' : '<p class="small">服はショップの「服」で買えます。</p>'}` };
  };
  SHEETS.job = (id) => {
    const c = G.char(+id); const s = S();
    return { t: `${c.name}の仕事`, back: ['char', c.id], h: `<p class="small">仕事は自由です。毎朝お金をかせぎ、能力が伸びます。高齢になると引退します。</p><div class="card"><button class="li" data-a="setJob" data-id="${c.id}" data-j=""><div class="t"><b>仕事をしない</b><span>家でのんびり</span></div></button>${C.jobs.map((j) => { const lock = j.need && !s.village.b[j.need]; return `<button class="li" data-a="setJob" data-id="${c.id}" data-j="${j.id}" ${lock ? 'disabled style="opacity:.5"' : ''}><div class="t"><b>${j.name}${c.job === j.id ? ' ✓' : ''}</b><span>${C.abilities[j.abil]}が大事 ・ 1日 約${yen(j.base + c.abil[j.abil] * 3)}${j.desc ? ' ・ ' + j.desc : ''}${lock ? ' ・ ' + C.buildings.find((b) => b.id === j.need).name + 'が必要' : ''}</span></div></button>`; }).join('')}</div>` };
  };

  /* ---- 家族一覧 ---- */
  SHEETS.family = () => {
    const s = S(); const fam = G.household();
    return { t: '家族一覧', h: `<p class="small">タップでくわしく。「お世話の中心」はホームに表示され、村で交流したり探索についてきます。家は${C.houseCapacity[s.village.houseLv]}人までゆったり暮らせます（今${fam.length}人）。</p><div class="card">${fam.map((c) => `<button class="li" data-a="sheet" data-k="char" data-id="${c.id}"><div class="face">${face(c)}</div><div class="t"><b>${esc(c.name || 'ふしぎな卵')} ${c.id === s.activeId ? '<span class="pill p">中心</span>' : ''}</b><span>${esc(ageText(c))}${c.egg ? '' : ' ・ ' + G.gen(c) + '代目 ・ ' + moodWord[G.mood(c)]}${c.ill && !c.ill.hidden ? ' ・ ' + G.illDef(c.ill.id).name : ''}${c.job ? ' ・ ' + C.jobs.find((j) => j.id === c.job).name : ''}</span></div></button>`).join('')}</div>${G.household(true).some((c) => !c.alive) ? '<button class="btn sub wide" data-a="sheet" data-k="tree">旅立った家族は家系図で見られます</button>' : ''}` };
  };

  /* ---- 家系図 ---- */
  SHEETS.tree = () => {
    const all = G.household(true); if (!all.length) return { t: '家系図', h: '<div class="empty">まだ誰もいません</div>' };
    const gens = {}; all.forEach((c) => { (gens[G.gen(c)] = gens[G.gen(c)] || []).push(c); });
    const person = (c) => `<button class="person ${c.alive ? '' : 'dead'}" data-a="sheet" data-k="char" data-id="${c.id}"><div class="face">${face(c)}</div><b>${esc(c.name || '卵')}</b>${c.egg ? '' : `${c.alive ? Math.floor(G.ageYears(c)) + '歳' : '享年' + c.death.age}<br>${bday(c)}生まれ`}${c.alive ? '' : `<br>${G.seasonOf(c.death.day)}${G.dayOfSeason(c.death.day)}日 旅立ち`}${c.parents.length ? `<br><span class="mute">親：${c.parents.map((p) => esc((G.char(p) || {}).name || '')).join('・')}</span>` : ''}</button>`;
    const done = new Set();
    const html = Object.keys(gens).sort((a, b) => a - b).map((g) => {
      const units = [];
      gens[g].forEach((c) => { if (done.has(c.id)) return; done.add(c.id); const sp = c.spouse && G.char(c.spouse); if (sp && sp.family === 'player') { done.add(sp.id); units.push(`<div class="couple">${person(c)}<span class="heart">♥</span>${person(sp)}</div>`); } else units.push(`<div class="couple">${person(c)}</div>`); });
      return units.length ? `<div class="gen"><b>${g}代目</b><div class="genrow">${units.join('')}</div></div>` : '';
    }).join('');
    return { t: '家系図', h: `<p class="small">同じ世代を横に並べています。♥は夫婦。タップすると生前の思い出も見られます。</p>${html}` };
  };

  /* ---- 持ち物 ---- */
  let invTab = 'all';
  SHEETS.inv = () => {
    const s = S(); const cats = [['all', 'すべて'], ['crop', '作物'], ['dish', '料理'], ['food', '食材'], ['prod', '畜産物'], ['fish', '魚'], ['bug', '虫'], ['mat', '素材'], ['seed', '種'], ['med', '薬'], ['tool', '道具'], ['furn', '家具'], ['cloth', '服']];
    let body = '';
    if (invTab === 'furn') { const f = Object.keys(s.furnInv).filter((k) => s.furnInv[k] > 0); body = f.length ? `<div class="card">${f.map((k) => `<div class="li"><div class="ic">${A.furn(k)}</div><div class="t"><b>${C.furniture[k].n} ×${s.furnInv[k]}</b><span>建築・模様替えで庭に置けます</span></div><button class="btn sm" data-a="sheet" data-k="build">置く</button></div>`).join('')}</div>` : '<div class="empty">家具を持っていません</div>'; }
    else if (invTab === 'cloth') { const f = Object.keys(s.wardrobe).filter((k) => s.wardrobe[k] > 0); body = f.length ? `<div class="card">${f.map((k) => `<div class="li"><div class="ic">${A.cloth(k)}</div><div class="t"><b>${C.clothes[k].n}</b><span>キャラクターの「着せ替え」から着られます</span></div></div>`).join('')}</div>` : '<div class="empty">服を持っていません</div>'; }
    else {
      const list = G.invList((d) => invTab === 'all' || d.cat === invTab || (invTab === 'food' && d.cat === 'feed') || (invTab === 'dish' && d.cat === 'gift')).sort((a, b) => a.def.cat.localeCompare(b.def.cat) || a.def.n.localeCompare(b.def.n, 'ja'));
      body = list.length ? `<div class="card">${list.map((x) => `<div class="li"><div class="ic">${A.item(x.key)}</div><div class="t"><b>${esc(x.def.n)} ×${x.n}</b><span>売値 ${yen(G.sellPrice(x.key))}${G.edible(x.def) ? ` ・ 満腹+${x.def.full || 0}` : ''}</span></div><button class="btn sm sub" data-a="sell" data-key="${esc(x.key)}" data-n="1">1つ売る</button>${x.n > 1 ? `<button class="btn sm sub" data-a="sell" data-key="${esc(x.key)}" data-n="${x.n}">全部</button>` : ''}</div>`).join('')}</div>` : '<div class="empty">持っていません</div>';
    }
    return { t: '持ち物', h: `<div class="tabsrow">${cats.map(([k, l]) => `<button class="${invTab === k ? 'on' : ''}" data-a="invTab" data-k="${k}">${l}</button>`).join('')}</div>${body}<p class="small">食べさせたりプレゼントしたりするときは、キャラクターをタップして「ごはん」「プレゼント」から選びます。</p>` };
  };

  /* ---- 料理 ---- */
  SHEETS.cook = () => {
    const s = S(); const fam = G.household().filter((c) => !c.egg).length;
    const known = s.recipes.map((rid) => { const r = C.recipes[rid]; const can = G.canCook(rid); const it = C.items[rid];
      const need = r.need.map((n) => Array.isArray(n) ? n.map((x) => x === 'fish' ? '魚' : G.itemDef(x).n).slice(0, 3).join('か') + (n.length > 3 ? 'など' : '') : (n === 'fish' ? '魚' : G.itemDef(n).n)).join(' ＋ ');
      return `<div class="li"><div class="ic">${A.item(rid)}</div><div class="t"><b>${it.n}</b><span>${esc(need)}<br>満腹+${it.full}・幸福+${it.hap}・${Object.keys(it.nut || {}).map((k) => C.nutrients[k]).join('/')}・売値${yen(it.sell)}</span></div><button class="btn sm" data-a="cook" data-r="${rid}" ${can ? '' : 'disabled'}>作る</button></div>`; }).join('');
    const unknown = Object.keys(C.recipes).filter((k) => !s.recipes.includes(k));
    return { t: '料理', h: `<p class="small">料理は売値が高く、栄養のバランスもとれます。家族の料理の能力が高いほど品質（★）が上がります。</p><div class="card">${known}</div>
      <button class="btn mint wide" data-a="familyMeal">家族みんなでごはん（料理${fam}皿）</button>
      ${unknown.length ? `<h3>まだ知らないレシピ ${unknown.length}つ</h3><p class="small">${unknown.filter((k) => C.recipes[k].price).length ? 'ショップの「レシピ」で買えるものと、' : ''}図書館を建てると覚えられるものがあります。</p>` : ''}` };
  };

  /* ---- ショップ ---- */
  let shopTab = 'seed';
  SHEETS.shop = () => {
    const s = S(); const tabs = [['seed', '種屋'], ['food', '食料品・雑貨'], ['med', 'お薬'], ['cloth', '服'], ['furn', '家具'], ['recipe', 'レシピ'], ['animal', '家畜'], ['tool', '道具'], ['sell', '売る']];
    let body = '';
    if (shopTab === 'animal') body = `<div class="card">${C.animals.map((a) => { const has = s.village.b[a.house]; return `<div class="li"><div class="ic">${A.animal(a.id)}</div><div class="t"><b>${a.name}</b><span>${yen(a.price)} ・ ${G.itemDef(a.product).n}がとれる${has ? '' : ' ・ ' + C.buildings.find((b) => b.id === a.house).name + 'が必要'}</span></div><button class="btn sm" data-a="buyAnimal" data-k="${a.id}" ${has ? '' : 'disabled'}>迎える</button></div>`; }).join('')}</div>`;
    else if (shopTab === 'tool') body = `<div class="card"><div class="li"><div class="ic">${A.item('fertilizer')}</div><div class="t"><b>じょうろの強化</b><span>今：一度に${s.can}マス${G.canCost() ? ' → ' + (s.can + 1) + 'マス（' + yen(G.canCost()) + '）' : '（最大）'}</span></div><button class="btn sm" data-a="upgradeCan" ${G.canCost() ? '' : 'disabled'}>強化</button></div></div><p class="small">肥料は「食料品・雑貨」で買えます。</p>`;
    else if (shopTab === 'sell') { invTab = 'all'; return SHEETS.inv(); }
    else {
      const list = G.shopList(shopTab);
      body = list.length ? `<div class="card">${list.map((o) => {
        const nm = o.key ? G.itemDef(o.key).n : o.cloth ? C.clothes[o.cloth].n : o.furn ? C.furniture[o.furn].n : C.items[o.recipe].n + 'のレシピ';
        const ic = o.key ? A.item(o.key) : o.cloth ? A.cloth(o.cloth) : o.furn ? A.furn(o.furn) : A.item(o.recipe);
        let sub = yen(o.price); if (o.key && o.key.startsWith('seed_')) { const cr = C.crops[o.key.slice(5)]; sub += ` ・ ${cr.seasons.join('/')} ・ ${cr.days}日${cr.regrow ? ' ・ くり返し実る' : ''}${cr.water ? '' : ' ・ 水やり少なめでOK'}`; if (!o.inSeason) sub += ' ・ 今は季節外'; }
        if (o.key && C.items[o.key] && C.items[o.key].nut) sub += ' ・ ' + Object.keys(C.items[o.key].nut).map((k) => C.nutrients[k]).join('/');
        const enc = esc(JSON.stringify(o));
        return `<div class="li" style="${o.inSeason === false ? 'opacity:.6' : ''}"><div class="ic">${ic}</div><div class="t"><b>${esc(nm)}</b><span>${sub}</span></div>${o.recipe ? `<button class="btn sm" data-a="buyRecipe" data-r="${o.recipe}">買う</button>` : `<button class="btn sm" data-a="buy" data-o="${enc}" data-n="1">1</button>${o.key && !o.key.startsWith('ring') ? `<button class="btn sm sub" data-a="buy" data-o="${enc}" data-n="5">5</button>` : ''}`}</div>`; }).join('')}</div>` : '<div class="empty">今は売っているものがありません</div>';
    }
    return { t: 'ショップ', h: `<div class="tabsrow">${tabs.map(([k, l]) => `<button class="${shopTab === k ? 'on' : ''}" data-a="shopTab" data-k="${k}">${l}</button>`).join('')}</div><p class="small">所持金 ${yen(s.money)}${S().village.b.shop2 ? '' : ' ・ 雑貨屋を拡張すると品ぞろえが増えます'}</p>${body}` };
  };

  /* ---- 病院 ---- */
  SHEETS.hospital = () => {
    const fam = G.household().filter((c) => !c.egg);
    return { t: '病院', h: `<p class="small">診察と治療は${yen(C.hospitalFee)}。${C.hospitalAidNote}。軽い風邪などはお薬と休養でも治ります。${S().village.b.hospital2 ? '大きな病院があるので治りやすくなっています。' : ''}</p><div class="card">${fam.map((c) => `<div class="li"><div class="face">${face(c)}</div><div class="t"><b>${esc(c.name)}</b><span>${c.ill ? (c.ill.hidden ? 'なんだか元気がない' : `${esc(G.illDef(c.ill.id).name)}（${C.illnessStages[c.ill.stage]}）`) : '元気'} ・ 健康${Math.round(c.st.health)}</span></div><button class="btn sm ${c.ill ? '' : 'sub'}" data-a="care" data-k="hospital" data-id="${c.id}">${c.ill ? '治療' : '健康診断'}</button></div>`).join('')}</div><p class="small">※病気やお薬はゲームの中だけの架空の設定です。現実の体調や治療の判断には使えません。</p>` };
  };

  /* ---- 住民 ---- */
  SHEETS.resident = (id) => {
    const r = G.char(+id); const a = G.active(); if (!r || !r.alive) return null; const rel = a ? G.rel(a.id, r.id) : { aff: 0, st: 'none' };
    const why = a && G.canRomance(a, r);
    const btn = (k, l, cls = '') => `<button class="btn sm ${cls}" data-a="village" data-k="${k}" data-id="${r.id}">${l}</button>`;
    return { t: r.name, h: `<div class="bigface">${face(r)}</div><p style="text-align:center"><b>${esc(r.name)}</b> <span class="pill">${esc(ageText(r))}</span><br><span class="small">${esc(G.persOf(r).name)} ・ 趣味：${esc(r.hobby)}${r.job ? ' ・ ' + C.jobs.find((j) => j.id === r.job).name : ''}${r.spouse ? ' ・ ' + esc((G.char(r.spouse) || {}).name || '') + 'と結婚' : ''}</span></p>
      ${a && !a.egg ? `<div class="card"><div class="row" style="justify-content:space-between"><b>${esc(a.name)}との関係</b><span class="pill p">${esc(G.relLabel(rel))}</span></div>${gauge('なかよし', rel.aff, '#f28aa6')}
        <div class="grid3" style="margin-top:8px">${btn('talk', '話す')}${btn('play', '遊ぶ', 'mint')}<button class="btn sm sky" data-a="pickV" data-id="${r.id}">プレゼント</button>${btn('help', 'お手伝い', 'sub')}${btn('meal', '一緒に食事', 'sub')}</div>
        ${!why ? `<div class="grid3" style="margin-top:8px">${rel.st !== 'lover' && rel.st !== 'engaged' && rel.st !== 'married' ? btn('confess', '告白する', 'sub') : ''}${rel.st === 'lover' ? btn('propose', 'プロポーズ', 'sub') : ''}${rel.st === 'engaged' ? btn('wedding', '結婚式を挙げる') : ''}</div><p class="small">なかよし${C.rel.confessAt}で告白、恋人になってなかよし${C.rel.proposeAt}と約束の指輪でプロポーズできます。結婚式は${yen(S().village.b.chapel ? C.weddingHallFee : C.weddingFee)}。</p>` : `<p class="small">${esc(why)}</p>`}</div>` : ''}
      <dl class="kv"><dt>誕生日</dt><dd>${bday(r)}${G.isBirthday(r) ? '（今日！）' : ''}</dd><dt>好きなもの</dt><dd>${r.likes.map((x) => esc(G.itemDef(x).n)).join('・')}</dd><dt>苦手なもの</dt><dd>${r.dislikes.map((x) => esc(G.itemDef(x).n)).join('・')}</dd><dt>家族</dt><dd>${[r.spouse, ...r.children, ...r.parents].map(G.char).filter(Boolean).map((x) => esc(x.name) + (x.alive ? '' : '（故人）')).join('・') || '—'}</dd></dl>` };
  };
  SHEETS.pickV = (id) => {
    const r = G.char(+id); const a = G.active(); const list = G.invList((d) => !['seed', 'feed', 'med', 'tool'].includes(d.cat));
    return { t: `${r.name}へのプレゼント`, back: ['resident', r.id], h: list.length ? `<div class="card">${list.map((x) => { const id0 = x.key.split('#')[0]; return `<button class="li" data-a="village" data-k="gift" data-id="${r.id}" data-item="${esc(x.key)}"><div class="ic">${A.item(x.key)}</div><div class="t"><b>${esc(x.def.n)} ×${x.n}</b></div>${r.likes.includes(id0) ? '<span class="pill p">好き</span>' : r.dislikes.includes(id0) ? '<span class="pill">苦手</span>' : ''}</button>`; }).join('')}</div>` : '<div class="empty">渡せるものがありません</div>' };
  };

  /* ---- 畑のマス ---- */
  SHEETS.plot = (i) => {
    const s = S(); const p = s.farm.plots[+i]; const cr = p.crop; const def = cr && C.crops[cr.id]; const se = G.plotSeason(+i);
    let h = '';
    if (!p.till) h = `<p>まだ耕していない土です。</p><button class="btn wide" data-a="farm" data-i="${i}" data-k="till">耕す</button>`;
    else if (!cr) {
      const seeds = G.invList((d) => d.cat === 'seed');
      h = `<p class="small">${se === 'all' ? '温室なので、どの季節の種もまけます。' : `今は${se}。${se}に育つ種をまきましょう。`}</p>` + (seeds.length ? `<div class="card">${seeds.map((x) => { const c2 = C.crops[x.def.crop]; const okS = se === 'all' || c2.seasons.includes(se); return `<button class="li" data-a="farm" data-i="${i}" data-k="plant" data-item="${esc(x.key)}" style="${okS ? '' : 'opacity:.5'}"><div class="ic">${A.item(x.key)}</div><div class="t"><b>${esc(x.def.n)} ×${x.n}</b><span>${c2.seasons.join('/')} ・ ${c2.days}日${okS ? '' : ' ・ 今の季節は育ちません'}</span></div></button>`; }).join('')}</div>` : `<div class="empty">種を持っていません</div><button class="btn wide" data-a="shop" data-t="seed">種を買う</button>`);
    } else {
      const ready = cr.age >= def.days; const ferts = G.invList((d) => d.cat === 'tool');
      h = `<div style="width:120px;height:120px;margin:0 auto">${A.crop(cr.id, cr.age / def.days, ready)}</div><p style="text-align:center"><b>${C.items[cr.id].n}</b><br><span class="small">${ready ? '収穫できます！' : `あと${def.days - cr.age}日`} ・ ${p.water ? '水やり済み' : def.water ? 'まだ水やりしていません' : '水やりは少なくても大丈夫'}${cr.fert ? ' ・ 肥料あり' : ''}${def.regrow ? ' ・ くり返し実ります' : ''}</span></p>
        <div class="grid2">${ready ? `<button class="btn" data-a="farm" data-i="${i}" data-k="harvest">収穫する</button>` : `<button class="btn sky" data-a="farm" data-i="${i}" data-k="water" ${p.water ? 'disabled' : ''}>水やり</button>`}${ferts.map((x) => `<button class="btn sub" data-a="farm" data-i="${i}" data-k="fert" data-item="${esc(x.key)}" ${cr.fert ? 'disabled' : ''}>${esc(x.def.n)}</button>`).join('')}</div>`;
    }
    return { t: `畑 ${+i + 1}`, h };
  };

  /* ---- 建築・模様替え ---- */
  let placing = null;
  SHEETS.build = () => {
    const s = S(); const lv = G.villageLevel(); const v = s.village;
    const blds = C.buildings.map((b) => { const built = v.b[b.id]; const mats = Object.entries(b.mats).map(([m, n]) => `${C.items[m].n}${n}（${G.count(m)}）`).join('・'); return `<div class="li" style="${built || lv >= b.lv ? '' : 'opacity:.55'}"><div class="t"><b>${b.name}${built ? ' ✓' : ''}</b><span>${b.desc}${built ? '' : `<br>${yen(b.cost)} ＋ ${mats}${lv < b.lv ? ` ・ 発展レベル${b.lv}から` : ''}`}</span></div>${built ? '' : `<button class="btn sm" data-a="build" data-b="${b.id}" ${lv >= b.lv ? '' : 'disabled'}>建てる</button>`}</div>`; }).join('');
    const own = Object.keys(s.furnInv).filter((k) => s.furnInv[k] > 0);
    const sw = (k, obj) => `<div class="row wrap">${Object.entries(obj).map(([c, n]) => `<button class="swatch ${v[k] === c ? 'on' : ''}" style="background:${c}" data-a="house" data-k="${k}" data-v="${c}" aria-label="${n}"></button>`).join('')}</div>`;
    return { t: '建築・模様替え', h: `
      <p class="small">発展レベル${lv}（発展ポイント${G.villagePoints()}）。木材や石は探索で集まります。${G.household().some((c) => c.job === 'carpenter') ? '家族に大工がいるので建築費が1割引きです。' : ''}</p>
      <h3>家と土地</h3><div class="card">
        <div class="li"><div class="t"><b>家の増築</b><span>今：${C.houseCapacity[v.houseLv]}人までゆったり${C.houseUpgradeCost[v.houseLv] != null ? ` → ${C.houseCapacity[v.houseLv + 1]}人（${yen(C.houseUpgradeCost[v.houseLv])}）` : '（最大）'}。人数より狭いと家族のストレスがたまります</span></div><button class="btn sm" data-a="upgradeHouse" ${C.houseUpgradeCost[v.houseLv] != null ? '' : 'disabled'}>増築</button></div>
        <div class="li"><div class="t"><b>土地の拡張</b><span>畑 ${s.farm.plots.length}マス${C.landExpandCost[v.land] != null ? ` → +${C.plotsPerExpand}マス（${yen(C.landExpandCost[v.land])}）` : '（最大）'}</span></div><button class="btn sm" data-a="expandLand" ${C.landExpandCost[v.land] != null ? '' : 'disabled'}>広げる</button></div>
      </div>
      <h3>村の建物</h3><div class="card">${blds}</div>
      <h3>家の外観</h3><p class="small">屋根</p>${sw('roof', C.roofColors)}<p class="small">壁</p>${sw('wall', C.wallColors)}
      <h3>家の中</h3><div style="height:90px;border-radius:18px;background:linear-gradient(${v.paper} 62%,${v.floor} 62%);position:relative;overflow:hidden"><div style="position:absolute;left:12px;bottom:6px;width:60px;height:60px">${G.household()[0] ? face(G.household()[0]) : ''}</div></div><p class="small">壁紙</p>${sw('paper', C.wallpapers)}<p class="small">床</p>${sw('floor', C.floors)}
      <h3>庭の飾り</h3>${own.length ? `<div class="row wrap">${own.map((k) => `<button class="tile" style="min-height:70px;width:84px;${placing === k ? 'outline:3px solid var(--pink)' : ''}" data-a="placing" data-k="${k}">${A.furn(k)}${C.furniture[k].n}×${s.furnInv[k]}</button>`).join('')}</div><p class="small">${placing ? `下の庭をタップすると「${C.furniture[placing].n}」を置けます` : '飾りを選んでから、庭をタップして置きます'}</p>` : '<p class="small">家具はショップの「家具」で買えます。</p>'}
      <div class="garden" data-a="gardenTap">${v.decor.map((d, i) => `<div class="deco" style="left:${d.x}%;top:${d.y}%" data-a="decoRemove" data-i="${i}" title="${C.furniture[d.f].n}">${A.furn(d.f)}</div>`).join('')}</div><p class="small">置いた飾りをタップするとしまえます（お墓・記念樹・写真立ては残ります）。</p>` };
  };

  /* ---- 図鑑 ---- */
  let dexTab = 'look';
  SHEETS.dex = () => {
    const s = S(); const d = s.dex;
    const tabs = [['look', 'キャラクター'], ['evo', '進化'], ['crops', '農作物'], ['fish', '魚'], ['bugs', '虫'], ['dishes', '料理'], ['furn', '家具'], ['clothes', '服'], ['mats', '素材']];
    const hues = [0, 30, 55, 120, 210, 280]; const fams = ['あか', 'だいだい', 'きいろ', 'みどり', 'あお', 'むらさき'];
    const lists = {
      look: C.patterns.flatMap((p) => hues.map((h, i) => ({ k: p + '|' + fams[i], n: `${C.patternNames[p]}・${fams[i]}`, ic: A.mochi({ look: { hue: h, hue2: (h + 150) % 360, sat: 70, pattern: p } }, { stage: 'child', mood: 'happy' }) }))),
      evo: C.evolutions.map((e) => ({ k: e.id, n: e.name, ic: A.mochi({ look: { hue: 330, hue2: 40, sat: 65, pattern: 'none' }, evo: e.id, evoLv: 2 }, { stage: 'adult', mood: 'happy' }), hint: e.hint })),
      crops: Object.keys(C.crops).map((k) => ({ k, n: C.items[k].n, ic: A.item(k) })),
      fish: C.fish.map((f) => ({ k: f.id, n: f.n, ic: A.item('fish_' + f.id), hint: f.seasons.join('/') + '・' + f.where.map((w) => ({ river: '川', lake: '湖', sea: '海' }[w])).join('/') })),
      bugs: C.bugs.map((b) => ({ k: b.id, n: b.n, ic: A.item('bug_' + b.id), hint: b.seasons.join('/') })),
      dishes: Object.keys(C.recipes).map((k) => ({ k, n: C.items[k].n, ic: A.item(k) })),
      furn: Object.keys(C.furniture).map((k) => ({ k, n: C.furniture[k].n, ic: A.furn(k) })),
      clothes: Object.keys(C.clothes).map((k) => ({ k, n: C.clothes[k].n, ic: A.cloth(k) })),
      mats: Object.keys(C.items).filter((k) => C.items[k].cat === 'mat').map((k) => ({ k, n: C.items[k].n, ic: A.item(k) }))
    };
    const tot = Object.keys(lists).reduce((a, k) => a + lists[k].length, 0), got = Object.keys(lists).reduce((a, k) => a + lists[k].filter((x) => d[k][x.k]).length, 0);
    const L = lists[dexTab]; const g = L.filter((x) => d[dexTab][x.k]).length;
    return { t: '図鑑', h: `<p><b>全体の完成率 ${Math.round(got / tot * 100)}%</b> <span class="small">（${got}/${tot}）</span></p><div class="tabsrow">${tabs.map(([k, l]) => `<button class="${dexTab === k ? 'on' : ''}" data-a="dexTab" data-k="${k}">${l}</button>`).join('')}</div><p class="small">${g}/${L.length}（${Math.round(g / L.length * 100)}%）${dexTab === 'look' ? ' ・ 家族や住民で見つけた模様と色の組み合わせ' : ''}</p><div class="dex">${L.map((x) => { const on = d[dexTab][x.k]; return `<div class="${on ? '' : 'no'}">${x.ic}${on ? esc(x.n) : '？？？'}${!on && x.hint && dexTab !== 'evo' ? `<br><span style="font-size:10px">${esc(x.hint)}</span>` : ''}${!on && dexTab === 'evo' && x.hint ? `<br><span style="font-size:10px">${esc(x.hint)}</span>` : ''}</div>`; }).join('')}</div>` };
  };

  /* ---- アルバム ---- */
  SHEETS.album = () => {
    const s = S();
    return { t: 'アルバム', h: s.album.length ? s.album.slice(0, 200).map((a) => `<div class="card"><div class="row">${a.looks.slice(0, 4).map((l) => `<div class="face" style="width:56px;height:56px">${A.mochi({ look: l.look, evo: l.evo, evoLv: l.evoLv, wear: l.wear }, { stage: l.stage, mood: a.kind === 'farewell' ? 'sleep' : 'laugh' })}</div>`).join('')}<div class="t" style="flex:1"><b>${esc(a.text)}</b><div class="small">${G.dateLabel(a.d)}</div></div></div></div>`).join('') : '<div class="empty">大切な出来事が自動で記録されます</div>' };
  };

  /* ---- カレンダー ---- */
  let calSeason = null, calDay = null;
  SHEETS.cal = () => {
    const s = S(); const se = calSeason || G.seasonOf(s.day); const year = G.yearOf(s.day); const si = C.seasons.indexOf(se);
    const people = Object.values(S().chars).filter((c) => c.alive && c.born != null && !c.egg);
    const dayInfo = (d) => { const ev = C.events.filter((e) => e.season === se && e.day === d); const b = people.filter((c) => G.seasonOf(c.born) === se && G.dayOfSeason(c.born) === d); const an = G.household().filter((c) => c.spouse && c.marriedDay && c.id < c.spouse && G.seasonOf(c.marriedDay) === se && G.dayOfSeason(c.marriedDay) === d); return { ev, b, an }; };
    const cells = Array.from({ length: C.daysPerSeason }, (_, i) => { const d = i + 1; const { ev, b, an } = dayInfo(d); const today = se === G.seasonOf(s.day) && d === G.dayOfSeason(s.day); return `<button class="${today ? 'today' : ''}" data-a="calDay" data-d="${d}">${d}<span style="display:flex;gap:2px">${ev.length ? '<i style="background:var(--sun)"></i>' : ''}${b.length ? `<i style="background:${b.some((c) => c.family === 'player') ? 'var(--pink)' : 'var(--sky)'}"></i>` : ''}${an.length ? '<i style="background:var(--lav)"></i>' : ''}</span></button>`; }).join('');
    let det = '';
    if (calDay) { const { ev, b, an } = dayInfo(calDay); det = `<div class="card"><b>${se}の${calDay}日</b>${ev.map((e) => `<p><span class="pill y">行事</span> ${esc(e.name)}：${esc(e.desc)}</p>`).join('')}${b.map((c) => `<p><span class="pill ${c.family === 'player' ? 'p' : 's'}">誕生日</span> ${esc(c.name)}（${c.family === 'player' ? '家族' : '住民'}）</p>`).join('')}${an.map((c) => `<p><span class="pill l">記念日</span> ${esc(c.name)}と${esc(G.char(c.spouse).name)}の結婚記念日</p>`).join('')}${!ev.length && !b.length && !an.length ? '<p class="small">予定はありません</p>' : ''}</div>`; }
    return { t: 'カレンダー', h: `<p class="small">${year}年目。1つの季節は${C.daysPerSeason}日。<i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--sun)"></i> 行事 <i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--pink)"></i> 家族の誕生日 <i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--sky)"></i> 住民の誕生日 <i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--lav)"></i> 結婚記念日</p><div class="tabsrow">${C.seasons.map((x) => `<button class="${x === se ? 'on' : ''}" data-a="calSeason" data-k="${x}">${x}</button>`).join('')}</div><div class="cal">${cells}</div>${det}` };
  };

  /* ---- 収支 ---- */
  SHEETS.ledger = () => {
    const s = S(); const inc = s.ledger.filter((l) => l.d === s.day && l.a > 0).reduce((a, l) => a + l.a, 0), out = s.ledger.filter((l) => l.d === s.day && l.a < 0).reduce((a, l) => a + l.a, 0);
    return { t: '収支の記録', h: `<div class="grid2"><div class="card" style="margin:0"><div class="small">今日の収入</div><b style="font-size:20px;color:var(--mint)">+${yen(inc)}</b></div><div class="card" style="margin:0"><div class="small">今日の支出</div><b style="font-size:20px;color:var(--red)">${yen(out)}</b></div></div><p class="small">これまでの収入合計 ${yen(s.earned)}</p><div class="card">${s.ledger.slice(0, 150).map((l) => `<div class="li"><div class="t"><b>${esc(l.t)}</b><span>${G.dateLabel(l.d)} ・ 残高 ${yen(l.b)}</span></div><b style="color:${l.a >= 0 ? 'var(--mint)' : 'var(--red)'}">${l.a >= 0 ? '+' : ''}${yen(l.a)}</b></div>`).join('') || '<div class="empty">まだ記録がありません</div>'}</div>` };
  };

  /* ---- 設定 ---- */
  let backupText = '';
  SHEETS.settings = () => {
    const st = S().settings; const sw = (k, l) => `<label class="li"><div class="t"><b>${l}</b></div><input type="checkbox" data-a="setting" data-k="${k}" ${st[k] !== false ? 'checked' : ''} style="width:26px;height:26px"></label>`;
    return { t: '設定', h: `<h3>ゲームのタイトル</h3><form class="row" data-form="title"><input id="gtitle" maxlength="20" value="${esc(S().title)}"><button class="btn sm">変更</button></form>
      <h3>音と振動</h3><div class="card">${sw('bgm', 'BGM')}${sw('se', '効果音')}${sw('env', '環境音（雨・鳥の声）')}${sw('vib', '振動')}</div>
      <h3>セーブ</h3><p class="small">行動のたび・次の日になるたびに自動でセーブしています（このブラウザの中に保存）。</p>
      <div class="grid2"><button class="btn sub" data-a="manualSave">今すぐセーブ</button><button class="btn sub" data-a="backup">バックアップを作る</button></div>
      ${backupText ? `<p class="small">下の文字をコピーして、メモなどに保管してください。復元するときは「データを復元」に貼りつけます。</p><textarea id="bk" rows="4" readonly>${esc(backupText)}</textarea><div class="grid2" style="margin-top:8px"><button class="btn sm" data-a="copyBackup">コピー</button><button class="btn sm sub" data-a="downloadBackup">ファイルで保存</button></div>` : ''}
      <h3>データを復元</h3><textarea id="restore" rows="3" placeholder="バックアップの文字を貼りつけ"></textarea><button class="btn sub wide" style="margin-top:8px" data-a="restore">復元する</button>
      <h3>はじめからやり直す</h3><button class="btn sub wide" style="color:var(--red);border-color:#fde2e1" data-a="resetAsk">すべてのデータを消す</button>
      <p class="small" style="margin-top:16px">このゲームの病気・お薬・病院はゲームの中だけの架空のしくみで、現実の医療の判断には使えません。</p>` };
  };

  /* =========================================================
     モーダル（確認・名前・朝の報告）
     ========================================================= */
  let modalOpen = false;
  function modal(html) { closeModal(); const m = document.createElement('div'); m.className = 'modal'; m.id = 'modal'; m.innerHTML = `<div class="box">${html}</div>`; document.body.appendChild(m); modalOpen = true; const i = m.querySelector('input'); if (i) setTimeout(() => i.focus(), 50); }
  function closeModal() { const m = $('#modal'); if (m) m.remove(); modalOpen = false; }
  function prompts() {
    const s = S(); if (modalOpen || !s.started) return;
    if (s.pendingNames.length) { const c = G.char(s.pendingNames[0]); if (!c) { s.pendingNames.shift(); return; } const ps = c.parents.map(G.char).filter(Boolean); modal(`<div class="bigface">${c.egg ? A.egg(c.look) : face(c, 'laugh')}</div><h2 style="text-align:center">${c.egg ? (ps.length ? 'コウノトリの卵がかえりそう！' : '不思議な卵がかえりそう！') : ps.length ? `${esc(ps.map((p) => p.name).join('と'))}の赤ちゃん` : '赤ちゃん'}</h2><p class="small" style="text-align:center">${c.look.shiny ? 'めずらしい色をしています。' : ''}名前をつけてあげよう</p><form data-form="nameChild" data-id="${c.id}" style="display:grid;gap:10px"><input id="kname" maxlength="8" placeholder="${esc(G.suggestName())}"><button class="btn">決める</button></form>`); return; }
    if (s.pendingMemorial.length) { const c = G.char(s.pendingMemorial[0]); modal(`<div class="bigface" style="filter:grayscale(.5)">${face(c, 'sleep')}</div><h2 style="text-align:center">${esc(c.name)}、ありがとう</h2><p class="small" style="text-align:center">${c.death.age}歳で旅立ちました。思い出は家系図とアルバムにずっと残ります。庭に何を置きますか？</p><div class="grid3"><button class="tile" data-a="memorial" data-id="${c.id}" data-k="grave">${A.furn('grave')}お墓</button><button class="tile" data-a="memorial" data-id="${c.id}" data-k="memtree">${A.furn('memtree')}記念樹</button><button class="tile" data-a="memorial" data-id="${c.id}" data-k="photo">${A.furn('photo')}写真立て</button></div><button class="btn sub wide" style="margin-top:10px" data-a="memorial" data-id="${c.id}" data-k="">置かない</button>`); return; }
    if (s.needEgg) { modal(`<h2>家族がいなくなってしまいました</h2><p>でも村も家も畑も、思い出もそのまま残っています。新しい卵から、また暮らしを始めましょう。</p><button class="btn wide" data-a="newEgg">新しい卵を迎える</button>`); }
  }
  function sleepAsk() {
    const w = G.sleepWarnings(); const s = S();
    modal(`<h2>寝て、次の日にしますか？</h2><p class="small">今は${G.timeLabel(s.time)}。寝ると今日が終わり、${G.dateLabel(s.day + 1)}の朝になります。作物が育ち、家族が年をとり、自動でセーブされます。</p>
      ${w.length ? `<div class="banner warn" style="display:block"><b>寝る前に確認</b><ul style="margin:6px 0 0;padding-left:20px">${w.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '<p>気になることはありません。おやすみなさい。</p>'}
      <div class="grid2" style="margin-top:12px"><button class="btn sub" data-a="closeModal">まだ起きている</button><button class="btn" style="background:#5b6bb5;box-shadow:0 4px 0 #3f4d94" data-a="sleep" data-day="${s.day}">寝る</button></div>
      <button class="btn sub wide" style="margin-top:8px" data-a="napM">昼寝だけする（日付は進まない）</button>`);
  }
  function morning(rep) {
    const s = S(); const ev = G.todayEvent();
    modal(`<div style="text-align:center"><div style="width:70px;height:70px;margin:0 auto">${A.weatherIcon(s.weather)}</div><h2>おはよう！</h2><p><b>${G.dateLabel(s.day)}</b> ・ ${esc(s.weather)}</p></div>${rep.length ? `<div class="card" style="margin:8px 0">${rep.map((x) => `<div class="li" style="min-height:0;padding:7px 0"><div class="t"><b style="font-weight:700;${x.startsWith('⚠') ? 'color:var(--red)' : ''}">${esc(x)}</b></div></div>`).join('')}</div>` : ''}<button class="btn wide" data-a="closeModal">今日もがんばろう</button>`);
    if (ev) se('fanfare');
  }

  /* =========================================================
     操作
     ========================================================= */
  const ACT = {
    onbNext: () => { onb.step = 1; renderAll(); },
    hatchEgg: () => { se('fanfare'); vib([20, 40, 60]); const egg = G.newGame(onb.p, onb.v); onb.egg = egg.id; onb.step = 4; renderAll(); },
    close: closeSheet, closeModal: () => { closeModal(); renderAll(); },
    sheet: (d) => openSheet(d.k, d.id),
    shop: (d) => { shopTab = d.t || 'seed'; openSheet('shop'); },
    shopTab: (d) => { shopTab = d.k; renderSheet(); }, invTab: (d) => { invTab = d.k; renderSheet(); }, dexTab: (d) => { dexTab = d.k; renderSheet(); },
    calSeason: (d) => { calSeason = d.k; calDay = null; renderSheet(); }, calDay: (d) => { calDay = +d.d; renderSheet(); },
    openChar: (d) => openSheet('char', d.id),
    pick: (d) => openSheet('pick', { id: d.id, mode: d.mode || d.k }),
    pickV: (d) => openSheet('pickV', d.id),
    care: (d) => { const r = run(() => G.care(+d.id, d.k, d.item)); if (r && r.ok && sheet && sheet.kind === 'pick') openSheet('char', d.id); },
    dress: (d) => run(() => G.care(+d.id, 'dress', [d.slot, d.c || null])),
    setActive: (d) => run(() => G.setActive(+d.id)),
    setJob: (d) => { run(() => G.setJob(+d.id, d.j)); openSheet('char', d.id); },
    wantChild: (d) => run(() => G.wantChild(+d.id)),
    familyMeal: () => run(() => G.familyMeal()),
    nap: () => run(() => G.nap()), napM: () => { closeModal(); run(() => G.nap()); },
    sleepAsk, sleep: (d) => { closeModal(); closeSheet(); const r = G.sleep(+d.day); if (!r.ok) return; G.markTut('sleep'); se('sleep'); vib(30); renderAll(); morning(r.report); },
    plot: (d) => openSheet('plot', d.i),
    farm: (d) => { run(() => G.farmAct(+d.i, d.k, d.item)); },
    waterAll: () => run(() => G.waterAll()),
    animal: (d) => run(() => G.animalAct(+d.id, d.k)),
    buyAnimal: (d) => run(() => G.buyAnimal(d.k)),
    upgradeCan: () => run(() => G.upgradeCan()),
    buy: (d) => { const r = run(() => G.buy(JSON.parse(d.o), +d.n)); if (r && r.ok) se('coin'); },
    buyRecipe: (d) => run(() => G.buyRecipe(d.r)),
    sell: (d) => { run(() => G.sell(d.key, +d.n)); se('coin'); },
    cook: (d) => run(() => G.cook(d.r)),
    village: (d) => { const r = run(() => G.village(G.active() && G.active().id, +d.id, d.k, d.item)); if (r && r.ok && sheet && sheet.kind === 'pickV') openSheet('resident', d.id); if (r && r.ok && (d.k === 'wedding' || /恋人/.test(r.msg))) se('fanfare'); },
    fulfill: (d) => run(() => G.fulfill(+d.id)),
    explore: (d) => { const r = run(() => G.explore(d.id, d.m)); if (r && r.ok) modal(`<h2>${esc(C.areas.find((a) => a.id === d.id).name)}から帰ってきました</h2><div class="card">${(r.got || []).length ? r.got.map((g) => `<div class="li" style="min-height:0"><div class="t"><b>${esc(g)}</b></div></div>`).join('') : '<p>今日は何も見つかりませんでした</p>'}</div><button class="btn wide" data-a="closeModal">OK</button>`); },
    eventAsk: () => { const ev = G.todayEvent(); if (ev.contest) { const crops = G.invList((x) => x.cat === 'crop').sort((a, b) => b.q - a.q || G.sellPrice(b.key) - G.sellPrice(a.key)); modal(`<h2>${esc(ev.name)}</h2><p class="small">${esc(ev.desc)}</p>${crops.length ? `<div class="card">${crops.slice(0, 12).map((x) => `<button class="li" data-a="joinEvent" data-key="${esc(x.key)}"><div class="ic">${A.item(x.key)}</div><div class="t"><b>${esc(x.def.n)}を出品</b></div></button>`).join('')}</div>` : '<p>出品できる作物がありません。参加だけでも楽しめます。</p>'}<div class="grid2"><button class="btn sub" data-a="closeModal">やめる</button><button class="btn" data-a="joinEvent" data-key="">見るだけ参加</button></div>`); } else run(() => G.joinEvent()); },
    joinEvent: (d) => { closeModal(); run(() => G.joinEvent(d.key)); se('fanfare'); },
    build: (d) => run(() => G.build(d.b)), expandLand: () => run(() => G.expandLand()), upgradeHouse: () => run(() => G.upgradeHouse()),
    house: (d) => run(() => G.setHouse(d.k, d.v)),
    placing: (d) => { placing = placing === d.k ? null : d.k; renderSheet(); },
    decoRemove: (d, e) => { e.stopPropagation(); run(() => G.removeFurn(+d.i)); },
    gardenTap: (d, e, el) => { if (!placing) return toast('先に置く飾りを選んでください'); const r = el.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width) * 100, y = ((e.clientY - r.top) / r.height) * 100; const yy = 50 + (y / 100) * 40; run(() => G.placeFurn(placing, x, yy)); if (!(S().furnInv[placing] > 0)) placing = null; renderSheet(); },
    memorial: (d) => { closeModal(); G.placeMemorial(+d.id, d.k); renderAll(); },
    newEgg: () => { closeModal(); G.newEgg(); renderAll(); modal(`<div class="bigface">${A.egg({ hue: 200 })}</div><h2 style="text-align:center">新しい卵</h2><p class="small" style="text-align:center">卵をタップしてかえそう</p><button class="btn wide" data-a="hatchNew">かえす</button>`); },
    hatchNew: () => { closeModal(); const e = G.household().find((c) => c.egg); if (e) { S().pendingNames.push(e.id); } renderAll(); },
    namePrompt: () => { const e = G.household().find((c) => c.egg); if (e && !S().pendingNames.includes(e.id)) S().pendingNames.push(e.id); closeSheet(); renderAll(); },
    tutClose: () => { S().tut.closed = true; G.save(); renderAll(); },
    setting: (d, e, el) => { S().settings[d.k] = el.checked; G.save(); if (d.k === 'bgm') bgm(el.checked); ambient(); },
    helper: (d, e, el) => { G.setHelper(+d.id, el.checked); },
    manualSave: () => { toast(G.save() ? 'セーブしました' : 'セーブできませんでした（ブラウザの保存領域が使えません）'); },
    backup: () => { backupText = G.exportData(); renderSheet(); },
    copyBackup: () => { try { navigator.clipboard.writeText(backupText).then(() => toast('コピーしました'), () => { $('#bk').select(); toast('文字を選んだので、長押しでコピーしてください'); }); } catch (e) { $('#bk').select(); toast('長押しでコピーしてください'); } },
    downloadBackup: () => { try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([backupText], { type: 'text/plain' })); a.download = `mochimura-backup-day${S().day}.txt`; document.body.appendChild(a); a.click(); a.remove(); toast('保存しました（できない環境では「コピー」を使ってください）'); } catch (e) { toast('この環境ではファイル保存ができません。「コピー」を使ってください'); } },
    restore: () => { const v = $('#restore').value; if (!v.trim()) return toast('バックアップの文字を貼りつけてください'); const r = G.importData(v); toast(r.msg); if (r.ok) { closeSheet(); tab = 'home'; renderAll(); } },
    resetAsk: () => modal(`<h2>本当にすべて消しますか？</h2><p>家族・村・持ち物・アルバムがすべて消え、元に戻せません。必要ならバックアップを作ってからにしてください。</p><div class="grid2"><button class="btn sub" data-a="closeModal">やめる</button><button class="btn" style="background:var(--red);box-shadow:none" data-a="resetDo">消す</button></div>`),
    resetDo: () => { closeModal(); closeSheet(); G.resetAll(); onb = { step: 0, p: '', v: '', egg: null }; bgm(false); renderAll(); }
  };
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-a],[data-tab]'); if (!t) return;
    if (t.dataset.tab) { tab = t.dataset.tab; closeSheet(); renderAll(); scrollTo(0, 0); se('pop'); return; }
    const f = ACT[t.dataset.a]; if (f && t.tagName !== 'INPUT') { f(t.dataset, e, t); }
  });
  document.addEventListener('change', (e) => { const t = e.target; if (t.tagName === 'INPUT' && t.dataset.a && ACT[t.dataset.a]) ACT[t.dataset.a](t.dataset, e, t); });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('form[data-form]'); if (!f) return; e.preventDefault();
    const k = f.dataset.form;
    if (k === 'onbP') { onb.p = $('#pname').value.trim(); if (onb.p) { onb.step = 2; renderAll(); } }
    if (k === 'onbV') { onb.v = $('#vname').value.trim(); if (onb.v) { onb.step = 3; onb.hue = Math.floor(Math.random() * 360); renderAll(); } }
    if (k === 'onbName') { const r = G.hatch(onb.egg, $('#cname').value || $('#cname').placeholder); toast(r.msg); se('fanfare'); onb.step = 5; renderAll(); bgm(S().settings.bgm); setTimeout(() => modal(`<h2>ようこそ、${esc(S().village.name)}へ</h2><p>${esc(G.active().name)}のお世話をしながら、畑で作物を育てて暮らしていこう。</p><ul class="small" style="padding-left:20px"><li>キャラをタップするとお世話メニュー</li><li>行動すると時間とあなたの体力が減ります</li><li>右上の「寝る」で次の日へ（好きな時間に寝られます）</li><li>アプリを閉じている間は時間は進みません</li></ul><button class="btn wide" data-a="closeModal">はじめる</button>`), 400); }
    if (k === 'nameChild') { const id = +f.dataset.id; closeModal(); const r = G.nameChild(id, $('#kname') ? $('#kname').value || $('#kname').placeholder : ''); toast(r.msg); se('fanfare'); renderAll(); }
    if (k === 'title') { const v = $('#gtitle').value.trim(); if (v) { S().title = v; G.save(); toast('タイトルを変更しました'); renderAll(); } }
  });
  $('#sheetbg').addEventListener('click', closeSheet);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (modalOpen) { closeModal(); renderAll(); } else closeSheet(); } });

  /* ---------------- 起動 ---------------- */
  G.load();
  renderAll();
})();
