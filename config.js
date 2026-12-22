/* =========================================================
   設定データ（ゲームバランスの数値はすべてここで調整できます）
   プログラム本体（game.js）はこの値を読むだけで、数値を直接持ちません。
   ========================================================= */
window.CFG = {
  title: 'もちもち村ぐらし', // 仮タイトル（設定画面からも変更できます）
  saveKey: 'mochimura.save',
  saveVersion: 1,

  /* ---------- 時間 ---------- */
  daysPerSeason: 28,
  seasons: ['春', '夏', '秋', '冬'],
  dayStartMin: 6 * 60,      // 朝6:00から1日が始まる
  dayEndMin: 24 * 60,       // 24:00を過ぎると「寝る」以外できない
  napMin: 60,               // 昼寝（日付は進まない）
  daysPerYearOfAge: 3,      // ゲーム内3日で1歳としてカウント

  /* ---------- 成長段階（年齢・歳） ---------- */
  stages: [
    { id: 'egg', name: '卵', from: -1 },
    { id: 'baby', name: '赤ちゃん', from: 0 },
    { id: 'toddler', name: '幼児', from: 1 },
    { id: 'child', name: '子供', from: 3 },
    { id: 'youth', name: '青年', from: 12 },
    { id: 'adult', name: '成人', from: 18 },
    { id: 'middle', name: '中年', from: 40 },
    { id: 'elder', name: '高齢者', from: 65 }
  ],
  stageScale: { egg: .7, baby: .55, toddler: .68, child: .8, youth: .92, adult: 1, middle: 1.03, elder: .97 },
  lifespan: { base: 82, spread: 8, min: 70 }, // 寿命（歳）。遺伝・病歴で前後する
  oldAgeWarnYears: 4,       // 寿命の何歳前から「弱ってきた」と知らせるか
  oldAgeDeathPerDay: .25,   // 寿命を過ぎ、警告済みのときの1晩あたりの確率
  marriageStage: 'adult',
  pregnancyDays: 8,
  twinChance: .03,
  rareBirthChance: .04,
  mutationChance: .15,

  /* ---------- ステータス（0〜100） ---------- */
  statNames: { full: '満腹度', water: '水分', stamina: '体力', energy: '元気', happy: '幸福度', clean: '清潔度', health: '健康', stress: 'ストレス' },
  decayPerHour: { full: 1.6, water: 1.8, clean: .8, energy: 1.2 },
  overnight: { full: -15, water: -15, clean: -10, stamina: 100, energy: 45, stress: -12 },
  playerStaminaMax: 100,
  napStamina: 30,

  /* ---------- 行動にかかる時間（分）とプレイヤー体力 ---------- */
  act: {
    feed: [15, 1], drink: [5, 0], bath: [30, 3], play: [45, 6], pet: [5, 0], talk: [10, 0], gift: [5, 0],
    dress: [5, 0], rest: [60, 0], medicine: [10, 0], hospital: [120, 4],
    till: [10, 3], plant: [5, 1], water: [5, 1], harvest: [5, 1], fertilize: [5, 1],
    cook: [40, 4], feedAnimal: [10, 2], brushAnimal: [10, 2], collect: [5, 1],
    explore: [150, 22], fish: [60, 10], bug: [60, 10],
    vTalk: [15, 1], vGift: [5, 0], vPlay: [45, 6], vHelp: [90, 14], vMeal: [60, 2], confess: [20, 0], propose: [20, 0],
    event: [120, 8], familyMeal: [60, 2], build: [30, 5]
  },

  /* ---------- お金 ---------- */
  startMoney: 600,
  qualityMult: [1, 1.3, 1.8],          // 品質（★なし・★・★★）による売値倍率
  restaurantDishBonus: 1.2,            // 料理店があると料理の売値アップ
  hospitalFee: 300,
  hospitalAidNote: '所持金が足りないときは、村の助け合い基金が治療費を出してくれます',
  weddingFee: 2000, weddingHallFee: 1200,
  landExpandCost: [1500, 3000, 6000, 10000],
  houseUpgradeCost: [3000, 8000, 16000],
  houseCapacity: [4, 6, 9, 14],
  freeSeedsWhenBroke: 'turnip',        // 一文なしで作物も無いとき、種屋がくれる種

  /* ---------- 天気（季節ごとの出やすさ） ---------- */
  weather: {
    '春': { 晴れ: 45, 曇り: 25, 雨: 22, 大雨: 4, 虹: 4 },
    '夏': { 晴れ: 55, 曇り: 15, 雨: 15, 大雨: 10, 虹: 5 },
    '秋': { 晴れ: 45, 曇り: 30, 雨: 18, 大雨: 4, 虹: 3 },
    '冬': { 晴れ: 40, 曇り: 25, 雪: 30, 大雨: 2, 虹: 3 }
  },
  shootingStarChance: .06,  // 晴れた夜に流れ星
  rainyWeather: ['雨', '大雨'],

  /* ---------- 病気 ----------
     rate: 現実の年間発症率の目安（1年あたりの回数・割合）。
       kind:'acute' … ゲーム内の1年（4季節×28日＝112日）を現実の1年として換算
       kind:'age'   … 年齢1歳あたりの発症率として換算（加齢・生活習慣病・がん等）
     年齢帯ごとに倍率 ageMult を掛け、生活の状態で上下させる（modifiers）。
     ※ゲーム内の架空の設定です。現実の医療判断には使えません。 */
  illnesses: [
    { id: 'cold', name: '風邪', kind: 'acute', rate: 2.5, ageMult: { baby: 2.4, toddler: 2.4, child: 2, youth: 1, adult: 1, middle: .9, elder: 1 }, season: { '冬': 2, '秋': 1.2, '夏': .6 }, cure: 'medicine', days: 3, sev: 1 },
    { id: 'fever', name: '発熱', kind: 'acute', rate: .6, ageMult: { baby: 2, toddler: 2, child: 1.5 }, season: { '冬': 1.4 }, cure: 'medicine', days: 2, sev: 1 },
    { id: 'flu', name: 'インフルエンザのような感染症', kind: 'acute', rate: .12, ageMult: { baby: 1.5, toddler: 1.5, child: 1.6, elder: 1.8 }, season: { '冬': 4, '春': .6, '夏': .1, '秋': .5 }, cure: 'hospital', days: 5, sev: 2, contagious: true },
    { id: 'gastro', name: '胃腸炎', kind: 'acute', rate: .25, ageMult: { baby: 1.6, toddler: 1.6, child: 1.4 }, season: { '冬': 1.6 }, cure: 'medicine', days: 3, sev: 1, contagious: true },
    { id: 'foodpoison', name: '食中毒', kind: 'acute', rate: .08, ageMult: {}, season: { '夏': 2.5 }, cure: 'hospital', days: 3, sev: 2 },
    { id: 'allergy', name: 'アレルギー', kind: 'acute', rate: .15, ageMult: { child: 1.3, youth: 1.2 }, season: { '春': 3, '冬': .3 }, cure: 'medicine', days: 4, sev: 1 },
    { id: 'malnutrition', name: '栄養不足', kind: 'cond', cure: 'meal', days: 4, sev: 1 },
    { id: 'fatigue', name: '疲労', kind: 'cond', cure: 'rest', days: 2, sev: 1 },
    { id: 'lifestyle', name: '生活習慣病', kind: 'age', rate: .012, ageMult: { adult: .5, middle: 1.6, elder: 2 }, cure: 'hospital', days: 10, sev: 2, lifespanPenalty: 2 },
    { id: 'heart', name: '心臓の病気', kind: 'age', rate: .004, ageMult: { adult: .3, middle: 1.2, elder: 3 }, cure: 'hospital', days: 8, sev: 3, lifespanPenalty: 3 },
    { id: 'cancer', name: 'がんなどの重い病気', kind: 'age', rate: .004, ageMult: { youth: .05, adult: .4, middle: 1.5, elder: 3.5 }, cure: 'hospital', days: 12, sev: 3, lifespanPenalty: 5 },
    { id: 'aging', name: '加齢による病気', kind: 'age', rate: .03, ageMult: { elder: 1 }, cure: 'hospital', days: 6, sev: 2, lifespanPenalty: 1 }
  ],
  illnessModifiers: { lowNutrition: 1.5, dirty: 1.4, tired: 1.3, stressed: 1.4, goodHealth: .7, weakGene: 1.2, history: 1.15, max: 4 },
  illnessStages: ['軽症', '中等症', '重症'],
  severeDeathNights: 4,      // 重症のまま治療せずに何晩たつと命の危険（その前に必ず警告）
  severeDeathChance: .3,
  extremeHealthDays: 6,      // 健康0〜10が何日続くと命の危険（その前に必ず警告）
  medicinePrice: 120, strongMedicinePrice: 320,

  /* ---------- 栄養 ---------- */
  nutrients: { veg: '野菜', fruit: '果物', prot: 'たんぱく質', carb: '炭水化物' },

  /* ---------- 性格・趣味 ---------- */
  personalities: [
    { id: 'amaen', name: '甘えん坊', bond: 1.4, desc: 'なでられたり話しかけられるのが大好き' },
    { id: 'nonbiri', name: 'のんびり屋', stress: .6, desc: 'ストレスをためにくい' },
    { id: 'kuishin', name: '食いしん坊', hunger: 1.3, food: 1.5, desc: 'すぐお腹がすくけど、食べると大喜び' },
    { id: 'koukishin', name: '好奇心旺盛', explore: 1.3, desc: '探索でたくさん見つける' },
    { id: 'hazukashi', name: '恥ずかしがり屋', romance: .75, desc: '仲良くなるのに少し時間がかかる' },
    { id: 'majime', name: '真面目', work: 1.3, desc: '仕事や勉強で能力がよく伸びる' },
    { id: 'kappatsu', name: '活発', play: 1.4, desc: '遊ぶのが大好きで体力がある' },
    { id: 'yasashii', name: '優しい', social: 1.3, desc: '誰とでも仲良くなりやすい' },
    { id: 'mypace', name: 'マイペース', auto: 1.5, desc: '自分のことは自分でやる' }
  ],
  hobbies: ['お昼寝', 'お絵かき', '歌', '虫とり', '釣り', '園芸', '料理', '読書', '星を見る', '散歩'],
  abilities: { farm: '農業', cook: '料理', fish: '釣り', body: '体力', know: '知識', comm: 'コミュニケーション' },

  /* ---------- 見た目と進化 ---------- */
  patterns: ['none', 'spots', 'stripe', 'heart', 'star', 'patch', 'cheek'],
  patternNames: { none: 'むじ', spots: '水玉', stripe: 'しま', heart: 'ハート', star: '星', patch: 'ぶち', cheek: 'ほっぺ' },
  evolutions: [
    { id: 'basic', name: 'もちもちタイプ' },
    { id: 'plant', name: '植物タイプ', hint: '野菜や作物をよく食べる' },
    { id: 'water', name: '水タイプ', hint: '魚料理や雨の日の遊び、水をよく飲む' },
    { id: 'animal', name: '動物タイプ', hint: '卵・牛乳などのたんぱく質をよく食べる' },
    { id: 'star', name: '星タイプ', hint: '夜に遊ぶ、流れ星の日を過ごす' },
    { id: 'flower', name: '花タイプ', hint: '花を贈られる、庭に花を飾る、園芸好き' },
    { id: 'fluffy', name: 'もふもふタイプ', hint: 'たくさんなでられ、お風呂でふわふわ' },
    { id: 'rare', name: 'ふしぎなレアタイプ', hint: '？？？' }
  ],
  evoThreshold: 12,
  rareEvoChance: .03,

  /* ---------- 恋愛・結婚 ---------- */
  rel: { friend: 30, close: 60, confessAt: 70, proposeAt: 90, max: 100 },
  ringPrice: 1500,

  /* ---------- 村の発展と探索 ---------- */
  villageLevels: [0, 3, 7, 12, 18],
  areas: [
    { id: 'forest', name: '森', lv: 1, mats: ['wood', 'wood', 'branch', 'mushroom', 'acorn', 'herb'], bugs: true, fish: false },
    { id: 'river', name: '川', lv: 1, mats: ['stone', 'pebble', 'herb'], bugs: true, fish: 'river' },
    { id: 'flowerfield', name: '花畑', lv: 2, mats: ['petal', 'honey', 'herb', 'flowerseed'], bugs: true, fish: false },
    { id: 'lake', name: '湖', lv: 2, mats: ['pebble', 'reed', 'clay'], bugs: true, fish: 'lake' },
    { id: 'mountain', name: '山', lv: 3, mats: ['stone', 'ore', 'wood', 'mushroom', 'chestnut'], bugs: true, fish: false },
    { id: 'sea', name: '海', lv: 3, mats: ['shell', 'seaweed', 'pebble', 'driftwood'], bugs: false, fish: 'sea' },
    { id: 'cave', name: '洞窟', lv: 4, mats: ['ore', 'ore', 'crystal', 'stone', 'clay'], bugs: true, fish: false },
    { id: 'snowmt', name: '雪山', lv: 4, mats: ['ice', 'ore', 'crystal', 'snowberry'], bugs: false, fish: 'lake' },
    { id: 'secret', name: '秘密の場所', lv: 5, mats: ['crystal', 'stardust', 'rareseed', 'honey'], bugs: true, fish: 'lake' }
  ],
  exploreFinds: [2, 4],
  rareSeedChance: .05, eggFindChance: .03, meetChance: .12,

  /* ---------- 住民 ---------- */
  residentMin: 8,
  residentMarryChancePerDay: .02,
  residentBabyChancePerDay: .02,
  names: ['モチ', 'マロ', 'ポポ', 'ミル', 'ココ', 'ルル', 'ピノ', 'ナナ', 'トト', 'フク', 'ハル', 'ソラ', 'ユキ', 'モモ', 'リン', 'コハク', 'ツムギ', 'ミント', 'ラテ', 'クルミ', 'プリン', 'ゴマ', 'キナコ', 'シロ', 'アズキ', 'ミカン', 'ノア', 'ペコ', 'チャチャ', 'ムギ', 'スズ', 'ヒナ', 'カエデ', 'ナギ', 'ワカバ', 'ツクシ', 'ホタル', 'サクラ', 'イブキ', 'ユズ', 'マシロ', 'ポテ', 'モコ', 'ふわり', 'こむぎ', 'だんご', 'ぽんず', 'みたらし', 'うさまる', 'ころん'],

  /* ---------- 仕事 ---------- */
  jobs: [
    { id: 'farmer', name: '農家', abil: 'farm', base: 80, desc: '毎朝、畑の水やりを多めに手伝う' },
    { id: 'chef', name: '料理人', abil: 'cook', base: 110, need: 'restaurant' },
    { id: 'fisher', name: '釣り人', abil: 'fish', base: 90, need: 'pier', desc: 'ときどき魚を持ち帰る' },
    { id: 'carpenter', name: '大工', abil: 'body', base: 120, desc: '建築費が少し安くなる' },
    { id: 'clerk', name: '店員', abil: 'comm', base: 100 },
    { id: 'doctor', name: '医者', abil: 'know', base: 150, need: 'hospital2', desc: '家族の病気が治りやすい' },
    { id: 'explorer', name: '探検家', abil: 'body', base: 70, desc: 'ときどき素材を持ち帰る' },
    { id: 'florist', name: '花屋', abil: 'comm', base: 90, desc: '花の売値が上がる' }
  ],

  /* ---------- 建物 ---------- */
  buildings: [
    { id: 'coop', name: 'ニワトリ小屋', cost: 2500, mats: { wood: 10 }, lv: 1, desc: 'ニワトリを4羽まで飼える' },
    { id: 'barn', name: '家畜小屋', cost: 5000, mats: { wood: 20, stone: 10 }, lv: 2, desc: 'ウシ・ヒツジ・ヤギを4頭まで飼える' },
    { id: 'storage', name: '倉庫', cost: 1500, mats: { wood: 8 }, lv: 1, desc: '作物が品質を保ったまま季節をこせる（季節の変わり目に枯れない）' },
    { id: 'greenhouse', name: '温室', cost: 6000, mats: { wood: 10, crystal: 2 }, lv: 3, desc: '畑の4マスがどの季節でも育つ' },
    { id: 'park', name: '公園', cost: 3000, mats: { wood: 6, stone: 6 }, lv: 1, desc: '村のみんなが毎朝すこし幸せになる' },
    { id: 'library', name: '図書館', cost: 4000, mats: { wood: 15 }, lv: 2, desc: '読書で知識が伸び、新しいレシピが手に入る' },
    { id: 'school', name: '学校', cost: 5000, mats: { wood: 15, stone: 8 }, lv: 2, desc: '子供・青年の能力が毎朝伸びる' },
    { id: 'pier', name: '釣り場', cost: 2000, mats: { wood: 10 }, lv: 1, desc: '釣りで魚が多く釣れる。釣り人の仕事ができる' },
    { id: 'restaurant', name: '料理店', cost: 4500, mats: { wood: 12, stone: 5 }, lv: 2, desc: '料理の売値が上がる。料理人の仕事ができる' },
    { id: 'hospital2', name: '大きな病院', cost: 8000, mats: { stone: 20, ore: 5 }, lv: 3, desc: '重い病気が治りやすくなる。医者の仕事ができる' },
    { id: 'chapel', name: '結婚式場', cost: 6000, mats: { wood: 10, stone: 10, petal: 5 }, lv: 2, desc: '結婚式が安くなり、村のみんなが祝福に来る' },
    { id: 'shop2', name: '雑貨屋の拡張', cost: 3500, mats: { wood: 10 }, lv: 2, desc: '家具や服の品ぞろえが増える' }
  ],

  /* ---------- 家畜 ---------- */
  animals: [
    { id: 'chicken', name: 'ニワトリ', price: 800, house: 'coop', product: 'egg', color: '#fff7e8' },
    { id: 'cow', name: 'ウシ', price: 3000, house: 'barn', product: 'milk', color: '#ffffff' },
    { id: 'sheep', name: 'ヒツジ', price: 2500, house: 'barn', product: 'wool', color: '#f5efe6', every: 3 },
    { id: 'goat', name: 'ヤギ', price: 2000, house: 'barn', product: 'goatmilk', color: '#efe4d2' }
  ],
  animalCap: 4,

  /* ---------- 季節のイベント（ゲーム内カレンダー） ---------- */
  events: [
    { season: '春', day: 1, id: 'newyear', name: 'お正月', desc: '新しい1年のはじまり。家族そろってお祝いします', gift: 'mochi', mood: 15 },
    { season: '春', day: 8, id: 'hanami', name: 'お花見', desc: '満開の木の下でお弁当。みんなの幸福度が上がります', gift: 'petal', mood: 20 },
    { season: '夏', day: 10, id: 'summerfes', name: '夏祭り', desc: '屋台と盆おどり。住民と仲良くなりやすい日です', gift: 'candy', mood: 18, social: 6 },
    { season: '夏', day: 22, id: 'fireworks', name: '花火大会', desc: '夜空に大きな花火。恋人と見ると特別な思い出に', gift: null, mood: 22, romance: 8 },
    { season: '秋', day: 12, id: 'harvest', name: '収穫祭', desc: '自慢の作物を持ち寄る日。作物を1つ出すと賞品がもらえます', gift: 'cake', mood: 15, contest: true },
    { season: '秋', day: 27, id: 'halloween', name: 'ハロウィン', desc: '仮装しておかしをもらいに行きます', gift: 'candy', mood: 18 },
    { season: '冬', day: 24, id: 'christmas', name: 'クリスマス', desc: 'プレゼント交換。家族みんなの幸福度が大きく上がります', gift: 'cookie', mood: 25 }
  ],

  /* ---------- 依頼 ---------- */
  requestsPerDay: [1, 3],

  /* ---------- 家の見た目 ---------- */
  roofColors: { '#e98a8a': 'いちご', '#8ab6e9': 'そら', '#9ccf8f': 'わかば', '#e9c46a': 'はちみつ', '#b79ad8': 'ラベンダー' },
  wallColors: { '#fff6ea': 'ミルク', '#fde3e3': 'さくら', '#e6f3ff': 'みず', '#eef6dd': 'メロン', '#f7ead2': 'きなこ' },
  wallpapers: { '#fff3e6': 'クリーム', '#ffe4ec': 'ピンク', '#e3f1ff': 'ブルー', '#e8f6e4': 'ミント', '#f1e7ff': 'すみれ' },
  floors: { '#e6c9a5': 'もくめ', '#d9b28c': 'こげちゃ', '#c9e0d0': 'たたみ', '#f0d6e0': 'じゅうたん' }
};

/* ---------- アイテム ----------
   cat: seed 種 / crop 作物 / food 食材 / dish 料理 / med 薬 / mat 素材 / fish 魚 / bug 虫 / prod 畜産物 / cloth 服 / furn 家具 / tool 道具 / feed エサ / gift 贈り物
   buy: 買値（0なら店で売っていない） sell: 売値
   nut: 栄養 {veg,fruit,prot,carb}  full: 満腹度  hap: 幸福度  c: 色 */
CFG.items = {
  /* 作物（種は自動生成） */
  carrot: { n: 'ニンジン', cat: 'crop', sell: 60, nut: { veg: 2 }, full: 8, c: '#f39a4d' },
  potato: { n: 'ジャガイモ', cat: 'crop', sell: 50, nut: { carb: 2, veg: 1 }, full: 10, c: '#d9b77a' },
  turnip: { n: 'カブ', cat: 'crop', sell: 40, nut: { veg: 2 }, full: 7, c: '#f3f0ee' },
  cabbage: { n: 'キャベツ', cat: 'crop', sell: 110, nut: { veg: 3 }, full: 9, c: '#9ed17a' },
  strawberry: { n: 'イチゴ', cat: 'crop', sell: 45, nut: { fruit: 2 }, full: 5, hap: 4, c: '#ef5b6c' },
  onion: { n: 'タマネギ', cat: 'crop', sell: 55, nut: { veg: 2 }, full: 5, c: '#e5c28f' },
  tulip: { n: 'チューリップ', cat: 'crop', sell: 40, flower: true, c: '#f27aa0' },
  tomato: { n: 'トマト', cat: 'crop', sell: 35, nut: { veg: 2, fruit: 1 }, full: 6, c: '#e8504a' },
  cucumber: { n: 'キュウリ', cat: 'crop', sell: 30, nut: { veg: 2 }, full: 5, c: '#6bb35a' },
  corn: { n: 'トウモロコシ', cat: 'crop', sell: 70, nut: { carb: 2, veg: 1 }, full: 10, c: '#f3cf43' },
  watermelon: { n: 'スイカ', cat: 'crop', sell: 220, nut: { fruit: 3 }, full: 12, hap: 8, c: '#5fae5a' },
  sunflower: { n: 'ヒマワリ', cat: 'crop', sell: 60, flower: true, c: '#f6c533' },
  rice: { n: '米', cat: 'crop', sell: 40, nut: { carb: 3 }, full: 12, c: '#f4efe2' },
  pumpkin: { n: 'カボチャ', cat: 'crop', sell: 160, nut: { veg: 2, carb: 1 }, full: 12, c: '#ec9440' },
  wheat: { n: '小麦', cat: 'crop', sell: 35, nut: { carb: 2 }, full: 4, c: '#e2c27a' },
  sweetpotato: { n: 'サツマイモ', cat: 'crop', sell: 65, nut: { carb: 2, veg: 1 }, full: 11, hap: 3, c: '#b4568c' },
  apple: { n: 'リンゴ', cat: 'crop', sell: 75, nut: { fruit: 3 }, full: 7, hap: 4, c: '#e0444f' },
  grape: { n: 'ブドウ', cat: 'crop', sell: 90, nut: { fruit: 3 }, full: 6, hap: 5, c: '#8a5bb5' },
  cosmos: { n: 'コスモス', cat: 'crop', sell: 50, flower: true, c: '#f2a6c8' },
  hakusai: { n: 'ハクサイ', cat: 'crop', sell: 95, nut: { veg: 3 }, full: 9, c: '#d8ecc0' },
  spinach: { n: 'ホウレンソウ', cat: 'crop', sell: 50, nut: { veg: 3 }, full: 5, c: '#4f9a4a' },
  snowdrop: { n: 'スノードロップ', cat: 'crop', sell: 80, flower: true, c: '#f4f7ff' },
  starfruit: { n: 'ほしのみ', cat: 'crop', sell: 400, nut: { fruit: 3 }, full: 8, hap: 15, c: '#ffd95a' },

  /* 食材（お店） */
  bread: { n: 'パン', cat: 'food', buy: 60, sell: 25, nut: { carb: 2 }, full: 18, c: '#e3b073' },
  dango: { n: 'おだんご', cat: 'food', buy: 40, sell: 15, nut: { carb: 1 }, full: 12, hap: 3, c: '#f6d6dc' },
  egg: { n: '卵', cat: 'prod', buy: 50, sell: 40, nut: { prot: 2 }, full: 6, c: '#fff4dc' },
  milk: { n: '牛乳', cat: 'prod', buy: 80, sell: 70, nut: { prot: 2 }, full: 6, c: '#fbfbfb', drink: 20 },
  goatmilk: { n: 'ヤギミルク', cat: 'prod', buy: 0, sell: 110, nut: { prot: 2 }, full: 6, c: '#f7f2e4', drink: 20 },
  wool: { n: '羊毛', cat: 'prod', buy: 0, sell: 260, c: '#f5efe6' },
  flour: { n: '小麦粉', cat: 'food', buy: 50, sell: 20, c: '#f5efe3' },
  ricebag: { n: 'お米（袋）', cat: 'food', buy: 70, sell: 25, nut: { carb: 3 }, full: 12, c: '#f4efe2', as: 'rice' },
  butter: { n: 'バター', cat: 'food', buy: 90, sell: 40, c: '#f7dc7a' },
  sugar: { n: '砂糖', cat: 'food', buy: 40, sell: 10, c: '#ffffff' },
  fishfillet: { n: '切り身の魚', cat: 'food', buy: 120, sell: 50, nut: { prot: 3 }, full: 8, c: '#f3b4a2' },
  meat: { n: 'お肉', cat: 'food', buy: 150, sell: 60, nut: { prot: 3 }, full: 10, c: '#d97b6c' },
  juicebox: { n: 'ジュース', cat: 'food', buy: 50, sell: 15, nut: { fruit: 1 }, full: 2, hap: 4, c: '#f6a940', drink: 25 },
  feed: { n: '家畜のエサ', cat: 'feed', buy: 30, sell: 5, c: '#c9a66b' },

  /* 薬 */
  medicine: { n: 'かぜ薬', cat: 'med', buy: 120, sell: 30, c: '#9fd8e8' },
  strongmed: { n: 'よく効くお薬', cat: 'med', buy: 320, sell: 80, c: '#7fb7e8' },
  vitamin: { n: 'えいようドリンク', cat: 'med', buy: 150, sell: 40, c: '#f2d14f', drink: 10 },

  /* 肥料・道具 */
  fertilizer: { n: 'ひりょう', cat: 'tool', buy: 40, sell: 10, c: '#8a6a4a' },
  goodfert: { n: 'すごいひりょう', cat: 'tool', buy: 120, sell: 30, c: '#6a4a2a' },
  ring: { n: '約束の指輪', cat: 'gift', buy: 1500, sell: 300, c: '#ffd95a' },

  /* 料理 */
  salad: { n: 'サラダ', cat: 'dish', sell: 160, nut: { veg: 4 }, full: 18, hap: 4, c: '#8fcf74' },
  soup: { n: '野菜スープ', cat: 'dish', sell: 180, nut: { veg: 4 }, full: 20, hap: 6, c: '#f2b45a', drink: 15 },
  onigiri: { n: 'おにぎり', cat: 'dish', sell: 90, nut: { carb: 4 }, full: 30, hap: 4, c: '#fbf8ef' },
  pan: { n: '焼きたてパン', cat: 'dish', sell: 110, nut: { carb: 4 }, full: 28, hap: 5, c: '#e0a462' },
  curry: { n: 'カレー', cat: 'dish', sell: 420, nut: { veg: 3, carb: 3, prot: 1 }, full: 45, hap: 12, c: '#d98a2b' },
  omelet: { n: 'オムレツ', cat: 'dish', sell: 220, nut: { prot: 4 }, full: 28, hap: 8, c: '#f7d35a' },
  stew: { n: 'シチュー', cat: 'dish', sell: 380, nut: { veg: 3, prot: 3, carb: 1 }, full: 40, hap: 12, c: '#f4eadb', drink: 10 },
  cake: { n: 'ケーキ', cat: 'dish', sell: 520, nut: { carb: 2, fruit: 2, prot: 1 }, full: 25, hap: 22, c: '#fbd1dc' },
  juice: { n: 'フルーツジュース', cat: 'dish', sell: 170, nut: { fruit: 4 }, full: 6, hap: 10, c: '#f6a1b3', drink: 35 },
  cookie: { n: 'クッキー', cat: 'dish', sell: 140, nut: { carb: 2 }, full: 10, hap: 12, c: '#d8a26a' },
  grilledfish: { n: '焼き魚', cat: 'dish', sell: 200, nut: { prot: 4 }, full: 25, hap: 7, c: '#d9a07c' },
  pumpkinsoup: { n: 'カボチャスープ', cat: 'dish', sell: 330, nut: { veg: 4, carb: 1 }, full: 24, hap: 10, c: '#f0a040', drink: 15 },
  bakedpotato: { n: 'ほくほくポテト', cat: 'dish', sell: 140, nut: { carb: 3, veg: 1 }, full: 24, hap: 6, c: '#e7c07a' },
  pie: { n: 'アップルパイ', cat: 'dish', sell: 480, nut: { fruit: 3, carb: 2 }, full: 25, hap: 18, c: '#e9b468' },
  sushi: { n: 'おすし', cat: 'dish', sell: 460, nut: { prot: 3, carb: 3 }, full: 32, hap: 14, c: '#f6c9b8' },
  hotpot: { n: 'あったかお鍋', cat: 'dish', sell: 560, nut: { veg: 4, prot: 3 }, full: 42, hap: 16, c: '#e9864c', drink: 15 },
  honeytea: { n: 'はちみつハーブティー', cat: 'dish', sell: 150, nut: { fruit: 1 }, full: 4, hap: 10, c: '#f0c35a', drink: 40, heal: 5 },
  mochi: { n: 'おもち', cat: 'dish', sell: 120, nut: { carb: 3 }, full: 22, hap: 10, c: '#fbf6f0' },
  candy: { n: 'キャンディ', cat: 'gift', sell: 30, full: 2, hap: 8, c: '#ff9ec7' },

  /* 素材 */
  wood: { n: '木材', cat: 'mat', sell: 15, c: '#b98a5a' }, branch: { n: '小枝', cat: 'mat', sell: 5, c: '#a37b52' },
  stone: { n: '石', cat: 'mat', sell: 10, c: '#a9a9a9' }, pebble: { n: 'きれいな小石', cat: 'mat', sell: 25, c: '#c9c3d9' },
  ore: { n: '鉱石', cat: 'mat', sell: 60, c: '#8f9bb3' }, crystal: { n: 'すいしょう', cat: 'mat', sell: 220, c: '#b9e4f5' },
  clay: { n: 'ねんど', cat: 'mat', sell: 20, c: '#c79a76' }, reed: { n: 'あし', cat: 'mat', sell: 12, c: '#b9c27a' },
  shell: { n: '貝がら', cat: 'mat', sell: 35, c: '#f6d7cf' }, seaweed: { n: '海そう', cat: 'mat', sell: 20, nut: { veg: 1 }, full: 3, c: '#4b8a5f' },
  driftwood: { n: '流木', cat: 'mat', sell: 25, c: '#c2a68a' }, ice: { n: '氷のかけら', cat: 'mat', sell: 30, c: '#dff3ff' },
  petal: { n: '花びら', cat: 'mat', sell: 15, c: '#f7b6cf' }, honey: { n: 'はちみつ', cat: 'mat', sell: 90, nut: { fruit: 1 }, full: 4, hap: 6, c: '#f2b63c' },
  herb: { n: 'ハーブ', cat: 'mat', sell: 20, c: '#86c48a' }, mushroom: { n: 'キノコ', cat: 'mat', sell: 45, nut: { veg: 1 }, full: 4, c: '#c98a6a' },
  acorn: { n: 'どんぐり', cat: 'mat', sell: 8, c: '#a5703f' }, chestnut: { n: 'くり', cat: 'mat', sell: 50, nut: { carb: 1 }, full: 5, c: '#8a5a33' },
  snowberry: { n: 'ゆきいちご', cat: 'mat', sell: 120, nut: { fruit: 2 }, full: 4, hap: 6, c: '#e9eefc' },
  stardust: { n: 'ほしくず', cat: 'mat', sell: 300, c: '#fff2a8' }, flowerseed: { n: '花のたね（野生）', cat: 'mat', sell: 10, c: '#a5d18a' },
  rareseed: { n: 'ふしぎな種', cat: 'mat', sell: 200, c: '#ffd95a' }
};

/* ---------- 作物の育て方 ----------
   seed: 種の値段 days: 収穫までの日数 seasons: 育つ季節 water: 毎日の水やりが必要か
   yield: 収穫量 [最小,最大] regrow: 収穫後また実るまでの日数（0なら1回きり） */
CFG.crops = {
  turnip: { seed: 20, days: 4, seasons: ['春'], water: true, yield: [1, 1], regrow: 0 },
  carrot: { seed: 30, days: 5, seasons: ['春', '秋'], water: true, yield: [1, 2], regrow: 0 },
  potato: { seed: 30, days: 6, seasons: ['春'], water: true, yield: [2, 3], regrow: 0 },
  cabbage: { seed: 70, days: 9, seasons: ['春'], water: true, yield: [1, 1], regrow: 0 },
  strawberry: { seed: 80, days: 8, seasons: ['春'], water: true, yield: [1, 2], regrow: 3 },
  onion: { seed: 30, days: 6, seasons: ['春', '秋'], water: true, yield: [1, 2], regrow: 0 },
  tulip: { seed: 20, days: 5, seasons: ['春'], water: true, yield: [1, 1], regrow: 0 },
  tomato: { seed: 50, days: 8, seasons: ['夏'], water: true, yield: [1, 2], regrow: 3 },
  cucumber: { seed: 40, days: 6, seasons: ['夏'], water: true, yield: [1, 2], regrow: 3 },
  corn: { seed: 60, days: 10, seasons: ['夏', '秋'], water: true, yield: [1, 2], regrow: 4 },
  watermelon: { seed: 120, days: 12, seasons: ['夏'], water: true, yield: [1, 1], regrow: 0 },
  sunflower: { seed: 40, days: 7, seasons: ['夏'], water: true, yield: [1, 1], regrow: 0 },
  rice: { seed: 40, days: 10, seasons: ['夏', '秋'], water: true, yield: [2, 4], regrow: 0 },
  pumpkin: { seed: 100, days: 12, seasons: ['秋'], water: true, yield: [1, 1], regrow: 0 },
  wheat: { seed: 20, days: 6, seasons: ['秋', '冬'], water: false, yield: [2, 3], regrow: 0 },
  sweetpotato: { seed: 60, days: 7, seasons: ['秋'], water: true, yield: [1, 3], regrow: 0 },
  apple: { seed: 300, days: 14, seasons: ['秋'], water: true, yield: [2, 3], regrow: 4 },
  grape: { seed: 250, days: 12, seasons: ['秋'], water: true, yield: [2, 3], regrow: 3 },
  cosmos: { seed: 30, days: 6, seasons: ['秋'], water: true, yield: [1, 1], regrow: 0 },
  hakusai: { seed: 60, days: 8, seasons: ['冬'], water: true, yield: [1, 1], regrow: 0 },
  spinach: { seed: 30, days: 5, seasons: ['冬'], water: true, yield: [1, 2], regrow: 0 },
  snowdrop: { seed: 50, days: 6, seasons: ['冬'], water: true, yield: [1, 1], regrow: 0 },
  starfruit: { seed: 0, days: 10, seasons: ['春', '夏', '秋', '冬'], water: true, yield: [1, 2], regrow: 0, rare: true }
};
CFG.plotsStart = 9;
CFG.plotsPerExpand = 6;
CFG.greenhousePlots = 4;

/* ---------- 料理のレシピ ----------
   need: 材料。配列は「どれか1つ」、文字列はそのもの */
CFG.recipes = {
  salad: { need: [['cabbage', 'cucumber', 'tomato', 'carrot', 'spinach', 'hakusai', 'turnip'], ['cabbage', 'cucumber', 'tomato', 'carrot', 'spinach', 'hakusai', 'turnip']], start: true },
  soup: { need: [['carrot', 'onion', 'cabbage', 'potato', 'turnip', 'hakusai', 'spinach'], ['carrot', 'onion', 'cabbage', 'potato', 'turnip', 'hakusai', 'spinach']], start: true },
  onigiri: { need: [['rice', 'ricebag']], start: true },
  bakedpotato: { need: ['potato'], start: true },
  juice: { need: [['strawberry', 'apple', 'grape', 'watermelon', 'snowberry'], ['strawberry', 'apple', 'grape', 'watermelon', 'snowberry']], start: true },
  pan: { need: [['flour', 'wheat']], price: 300 },
  omelet: { need: ['egg', 'milk'], price: 300 },
  grilledfish: { need: [['fish', 'fishfillet']], price: 250 },
  curry: { need: [['rice', 'ricebag'], 'carrot', 'potato', 'onion'], price: 800 },
  stew: { need: [['milk', 'goatmilk'], 'potato', 'carrot'], price: 700 },
  cookie: { need: [['flour', 'wheat'], 'egg', ['butter', 'milk']], price: 500 },
  cake: { need: [['flour', 'wheat'], 'egg', ['milk', 'goatmilk'], 'strawberry'], price: 1200 },
  pumpkinsoup: { need: ['pumpkin', ['milk', 'goatmilk']], price: 600 },
  pie: { need: [['flour', 'wheat'], 'apple', 'butter'], library: true },
  sushi: { need: [['rice', 'ricebag'], ['fish', 'fishfillet'], 'seaweed'], library: true },
  hotpot: { need: [['hakusai', 'cabbage'], ['meat', 'fish', 'fishfillet'], 'mushroom'], library: true },
  honeytea: { need: ['herb', 'honey'], library: true },
  mochi: { need: [['rice', 'ricebag'], ['rice', 'ricebag']], price: 400 }
};

/* ---------- 魚と虫（季節・場所） ---------- */
CFG.fish = [
  { id: 'medaka', n: 'メダカ', where: ['river', 'lake'], seasons: ['春', '夏', '秋'], sell: 30, w: 30 },
  { id: 'funa', n: 'フナ', where: ['river', 'lake'], seasons: ['春', '夏', '秋', '冬'], sell: 60, w: 30 },
  { id: 'ayu', n: 'アユ', where: ['river'], seasons: ['夏'], sell: 120, w: 15 },
  { id: 'iwana', n: 'イワナ', where: ['river'], seasons: ['春', '秋'], sell: 150, w: 10 },
  { id: 'koi', n: 'コイ', where: ['lake'], seasons: ['春', '夏', '秋', '冬'], sell: 140, w: 15 },
  { id: 'wakasagi', n: 'ワカサギ', where: ['lake'], seasons: ['冬'], sell: 90, w: 25 },
  { id: 'aji', n: 'アジ', where: ['sea'], seasons: ['春', '夏', '秋'], sell: 80, w: 30 },
  { id: 'saba', n: 'サバ', where: ['sea'], seasons: ['秋', '冬'], sell: 110, w: 20 },
  { id: 'tai', n: 'タイ', where: ['sea'], seasons: ['春'], sell: 300, w: 6 },
  { id: 'katsuo', n: 'カツオ', where: ['sea'], seasons: ['夏'], sell: 260, w: 8 },
  { id: 'buri', n: 'ブリ', where: ['sea'], seasons: ['冬'], sell: 320, w: 6 },
  { id: 'nushi', n: '湖のヌシ', where: ['lake'], seasons: ['夏'], sell: 1500, w: 1 }
];
CFG.bugs = [
  { id: 'chou', n: 'モンシロチョウ', seasons: ['春'], sell: 20, w: 30 },
  { id: 'tento', n: 'テントウムシ', seasons: ['春', '夏'], sell: 25, w: 25 },
  { id: 'mitsubachi', n: 'ミツバチ', seasons: ['春', '夏'], sell: 30, w: 20 },
  { id: 'kabuto', n: 'カブトムシ', seasons: ['夏'], sell: 200, w: 8 },
  { id: 'semi', n: 'セミ', seasons: ['夏'], sell: 40, w: 30 },
  { id: 'hotaru', n: 'ホタル', seasons: ['夏'], sell: 120, w: 10 },
  { id: 'tonbo', n: 'アカトンボ', seasons: ['秋'], sell: 40, w: 30 },
  { id: 'suzumushi', n: 'スズムシ', seasons: ['秋'], sell: 80, w: 15 },
  { id: 'kamakiri', n: 'カマキリ', seasons: ['秋'], sell: 60, w: 15 },
  { id: 'yukimushi', n: 'ユキムシ', seasons: ['冬'], sell: 90, w: 20 },
  { id: 'niji', n: 'にじいろクワガタ', seasons: ['夏'], sell: 1200, w: 1 }
];

/* ---------- 服とアクセサリー ---------- */
CFG.clothes = {
  ribbon: { n: 'リボン', slot: 'hat', buy: 200, c: '#f27aa0' },
  strawhat: { n: '麦わらぼうし', slot: 'hat', buy: 350, c: '#e9c46a' },
  beret: { n: 'ベレー帽', slot: 'hat', buy: 400, c: '#8a6ac9' },
  knit: { n: 'ニット帽', slot: 'hat', buy: 380, c: '#6aa6d9' },
  flowercrown: { n: '花かんむり', slot: 'hat', buy: 600, c: '#f7b6cf', shop2: true },
  crown: { n: 'おうかん', slot: 'hat', buy: 2500, c: '#ffd24a', shop2: true },
  scarf: { n: 'マフラー', slot: 'acc', buy: 300, c: '#e86a5a' },
  bowtie: { n: 'ちょうネクタイ', slot: 'acc', buy: 250, c: '#4a6ac9' },
  bib: { n: 'よだれかけ', slot: 'acc', buy: 150, c: '#bfe3f7' },
  apron: { n: 'エプロン', slot: 'acc', buy: 450, c: '#f6d36a', shop2: true },
  cape: { n: 'マント', slot: 'acc', buy: 900, c: '#c94a6a', shop2: true }
};

/* ---------- 庭に置ける家具・飾り ---------- */
CFG.furniture = {
  bench: { n: 'ベンチ', buy: 500, c: '#c08a5a' },
  flowerpot: { n: '植木ばち', buy: 200, c: '#e98a6a', flower: true },
  lamp: { n: '庭のランプ', buy: 600, c: '#ffd95a' },
  fence: { n: 'さく', buy: 150, c: '#e6d2b5' },
  pond: { n: '小さな池', buy: 1800, c: '#7fc4e8' },
  tree: { n: '木', buy: 400, c: '#6bb35a' },
  sakura: { n: 'さくらの木', buy: 1500, c: '#f7b6cf', flower: true, shop2: true },
  swing: { n: 'ブランコ', buy: 1200, c: '#e98a8a', shop2: true },
  mailbox: { n: 'ポスト', buy: 300, c: '#e85a5a' },
  path: { n: '石の道', buy: 100, c: '#cfc6b8' },
  grave: { n: 'お墓', buy: 0, c: '#b8bcc6', memorial: true },
  memtree: { n: '記念樹', buy: 0, c: '#5fae5a', memorial: true },
  photo: { n: '思い出の写真立て', buy: 0, c: '#f2d9a8', memorial: true }
};

/* ---------- 会話 ---------- */
CFG.talk = {
  baby: ['ばぶ…', 'あー！', 'むにゃ…', 'きゃっきゃっ'],
  toddler: ['あそぼ！', 'おなかすいたー', 'これなあに？', 'だっこ！'],
  hungry: ['おなかがぺこぺこ…', 'なにか食べたいな'],
  thirsty: ['のどがかわいたよ'],
  dirty: ['おふろに入りたいな'],
  sick: ['なんだか体がだるい…', 'ちょっとしんどい…'],
  tired: ['ねむくなってきた…'],
  happy: ['今日もいい日だね！', 'だいすき！', 'えへへ、しあわせ'],
  amaen: ['もっとなでなでして！', 'そばにいてね'],
  nonbiri: ['ゆっくりいこう〜', 'お昼寝日和だねえ'],
  kuishin: ['次のごはんなにかな？', 'おいしいものの話しよ！'],
  koukishin: ['あっちに何があるんだろう？', '探検に行きたい！'],
  hazukashi: ['…あ、こんにちは', 'えっと…うれしい'],
  majime: ['今日もがんばろう', 'やることリスト、終わったかな'],
  kappatsu: ['走りまわりたい！', 'あそぼうあそぼう！'],
  yasashii: ['みんな元気かな', 'いつもありがとう'],
  mypace: ['ふーん、まあいっか', 'わたしはわたし'],
  elder: ['昔はね…', 'みんなが元気で何よりだよ', '若い子たちを見ると元気が出るねえ'],
  love: ['あの子のことが気になるんだ…', '大切な人ができたよ']
};
