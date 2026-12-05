// Name tables (js/data.js, from isaac-autopsy-tools/gen_data.py) and the example save (js/sample.js, from isaac-autopsy-tools/make_sample.py).
const D = window.ISAAC_DATA;
const SAMPLE = window.ISAAC_SAMPLE || '';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => (n === null ? '\u2013' : Number(n).toLocaleString('en-US'));

const counterIndex = {};
for (const [i, [name]] of Object.entries(D.counters)) if (!(name in counterIndex)) counterIndex[name] = +i;
const C = (save, name) => { const v = save.counters[counterIndex[name]]; return v === null ? null : v || 0; };

function entName(key) {
  const [t, v, s] = key.split('.');
  return D.entities[key] || D.entities[`${t}.${v}.0`] || D.entities[`${t}.0.0`] || `Unknown enemy ${key}`;
}

const CHARS = ['ISAAC', 'MAGDALENE', 'CAIN', 'JUDAS', 'BLUE_BABY', 'EVE', 'SAMSON', 'AZAZEL', 'LAZARUS', 'EDEN', 'THE_LOST', 'LILITH', 'KEEPER', 'APOLLYON', 'THE_FORGOTTEN', 'BETHANY', 'JACOB_AND_ESAU'];
const CHAR_NAMES = { ISAAC: 'Isaac', MAGDALENE: 'Magdalene', CAIN: 'Cain', JUDAS: 'Judas', BLUE_BABY: '???', EVE: 'Eve', SAMSON: 'Samson', AZAZEL: 'Azazel', LAZARUS: 'Lazarus', EDEN: 'Eden', THE_LOST: 'The Lost', LILITH: 'Lilith', KEEPER: 'Keeper', APOLLYON: 'Apollyon', THE_FORGOTTEN: 'The Forgotten', BETHANY: 'Bethany', JACOB_AND_ESAU: 'Jacob & Esau' };
const MARKS = [
  ['MOMS_HEART', "Mom's Heart"], ['ISAAC', 'Isaac'], ['SATAN', 'Satan'], ['BLUE_BABY', '???'], ['THE_LAMB', 'The Lamb'],
  ['BOSSRUSH_CLEARED', 'Boss Rush'], ['HUSH', 'Hush'], ['MEGA_SATAN', 'Mega Satan'], ['GREED_MODE_CLEARED', 'Greed'],
  ['DELIRIUM', 'Delirium'], ['MOTHER', 'Mother'], ['BEAST', 'The Beast'],
];
const markIndex = {};
for (const [i, [name]] of Object.entries(D.counters)) {
  const m = /^PROGRESSION_(?:KILL_)?(.+)_WITH_(.+)$/.exec(name);
  if (m) markIndex[`${m[1]}|${m[2]}`] = +i;
}
const BOSSES = [
  ['MOM_KILLS', "Mom's Heart"], ['ISAAC_KILLS', 'Isaac'], ['SATAN_KILLS', 'Satan'], ['BLUE_BABY_KILLS', '???'],
  ['LAMB_KILLS', 'The Lamb'], ['MEGA_SATAN_KILLS', 'Mega Satan'], ['BOSSRUSHS_CLEARED', 'Boss Rush'], ['HUSH_KILLS', 'Hush'],
  ['DELIRIUM_KILLS', 'Delirium'], ['MOTHER_KILLS', 'Mother'], ['BEAST_KILLS', 'The Beast'], ['BABY_PLUM_KILLS', 'Baby Plum'],
];
const KV = [
  ['Runs', [['DEATHS', 'Deaths'], ['STREAK_COUNTER', 'Current win streak'], ['BEST_STREAK', 'Best win streak'], ['NEGATIVE_STREAK_COUNTER', 'Current losing streak'], ['DAILYS_PLAYED', 'Daily runs played'], ['DAILYS_WON', 'Daily runs won'], ['EDEN_TOKENS', 'Eden tokens']]],
  ['Deals & spending', [['DEVIL_DEALS_TAKEN', 'Devil deals taken'], ['ANGEL_DEALS_TAKEN', 'Angel deals taken'], ['SHOP_ITEMS_BOUGHT', 'Shop items bought'], ['DONATE_MACHINE_COUNTER', 'Donation machine coins'], ['GREED_DONATION_MACHINE_COUNTER', 'Greed machine coins'], ['BLOOD_DONATION_MACHINE_USED', 'Blood donations'], ['SHELLGAMES_PLAYED', 'Shell games played'], ['ARCADES_ENTERED', 'Arcades entered'], ['CHESTS_OPENED_WITH_KEY', 'Locked chests opened']]],
  ['Wreckage', [['ROCKS_DESTROYED', 'Rocks destroyed'], ['TINTED_ROCKS_DESTROYED', 'Tinted rocks'], ['SUPER_SPECIAL_ROCKS_DESTROYED', 'Super special rocks'], ['POOP_DESTROYED', 'Poop destroyed'], ['RAINBOW_POOP_DESTROYED', 'Rainbow poop'], ['SECRET_ROOMS_WALLS_OPENED', 'Secret room walls opened'], ['SHOPKEEPER_KILLED', 'Shopkeepers blown up'], ['SLOT_MACHINES_BROKEN', 'Slot machines broken'], ['BATTERY_BUMS_KILLED', 'Battery Bums killed']]],
  ['Consumables', [['PILLS_EATEN', 'Pills eaten'], ['CARDS_USED', 'Cards used'], ['XIII_DEATH_CARD_USED', 'XIII - Death used'], ['BATTERIES_COLLECTED', 'Batteries collected'], ['BEDS_USED', 'Beds slept in']]],
];

// ---------- game art (assets/, listed in js/sprites.js by isaac-autopsy-tools/render_sprites.py) ----------
// Sprite playback speed: 1 = the game's own 30 fps, 0.5 = half speed.
const ANIM_SPEED = 0.5;
const SP =window.ISAAC_SPRITES || { sprites: {}, portraits: [], stats: {} };
const PORTRAITS = new Set(SP.portraits);
const BOSS_SPRITES = { MOM_KILLS: '78.0.0', ISAAC_KILLS: '102.0.0', SATAN_KILLS: '84.0.0', BLUE_BABY_KILLS: '102.1.0', LAMB_KILLS: '273.0.0', MEGA_SATAN_KILLS: '274.0.0', HUSH_KILLS: '407.0.0', DELIRIUM_KILLS: '412.0.0', MOTHER_KILLS: '912.0.0', BEAST_KILLS: '951.0.0', BABY_PLUM_KILLS: '908.0.0' };

// Falls back from type.variant.subtype to type.variant.0 and type.0.0, like the names do.
function findKey(key, has) {
  const [t, v] = key.split('.');
  return [key, `${t}.${v}.0`, `${t}.0.0`].find(has) || null;
}

// An animated sprite strip scaled to fit a square box: whole-number zoom when it is small, shrink when it is big.
function strip(dir, key, meta, box) {
  if (!meta) return `<span class="ico" style="--box:${box}px"></span>`;
  const [n, w, h, fps] = meta;
  let s = Math.min(box / w, box / h, 3);
  if (s >= 1) s = Math.floor(s);
  const W = +(w * s).toFixed(2), H = +(h * s).toFixed(2);
  const style = `--w:${W}px;--h:${H}px;--n:${n};--d:${(n / fps / ANIM_SPEED).toFixed(2)}s`;
  // strips too long for WebP (over 16383 px, only Mother's) stay PNG; see isaac-autopsy-tools/optimize_images.py
  const ext = Math.max(n * w, h) > 16383 ? 'png' : 'webp';
  // the image is set once the sprite scrolls near the screen (see "sprites on screen" below)
  return `<span class="ico" style="--box:${box}px"><span class="spr${n > 1 ? ' anim' : ''}${s >= 1 ? ' px' : ''}" style="${style}" data-bg="assets/${dir}/${key}.${ext}"></span></span>`;
}
const enemySprite = (key, box = 40) => {
  const k = findKey(key, (x) => x in SP.sprites);
  return strip('sprites', k, k && SP.sprites[k], box);
};
const INK = new Set(SP.ink || []);  // menu sketches drawn in dark ink: shown on a paper chip
const statIcon = (name, box = 32) => (INK.has(name)
  ? `<span class="ink-chip">${strip('stats', name, SP.stats[name], box - 6)}</span>`
  : strip('stats', name, SP.stats[name], box));
const portrait = (key, cls = '') => {
  const k = findKey(key, (x) => PORTRAITS.has(x));
  return k ? `<img loading="lazy" decoding="async" class="portrait ${cls}" src="assets/portraits/${k}.webp" alt="">` : `<span class="portrait ${cls}"></span>`;
};
const headImg = (id) => `<img loading="lazy" decoding="async" class="head-ico" src="assets/heads/${id}.webp" alt="">`;

// ---------- unlocks (what completion marks and challenges unlock; from the Isaac wiki via gen_data.py) ----------
const UNLOCKS = D.unlocks || { marks: { regular: {}, tainted: {} }, challenges: {} };
const SHOW_UNLOCKS_KEY = 'isaac-autopsy:show-unlocks';
let showUnlocks = false;
try { showUnlocks = localStorage.getItem(SHOW_UNLOCKS_KEY) === '1'; } catch (e) { /* storage blocked: default */ }
// the unlock's own name: the quoted part of '"Lost Baby" has appeared in the basement', else the achievement name
function unlockName(aid) {
  const a = D.achievements[aid];
  if (!a) return `Achievement #${aid}`;
  const q = /"([^"]+)"/.exec(a[1] || '');
  return q ? q[1] : (a[0] || a[1]);
}
// its icon at 1x; faded when the save doesn't have it yet (have = null: no fading). eager: load it right away
// even while hidden (the marks table's unlock rows), so it is ready the moment it is shown
function unlockIcon(aid, have, eager = false) {
  const size = (SP.unlocks || {})[aid];
  const tip = esc(`Unlocks: ${unlockName(aid)}${have === null ? '' : have ? ' (you have it)' : ' (not yet)'}`);
  const cls = `unlock-ico${have === false ? ' missing' : ''}`;
  return size ? `<img${eager ? '' : ' loading="lazy" decoding="async"'} class="${cls}" src="assets/unlocks/${aid}.webp" width="${size[0]}" height="${size[1]}" alt="${tip}" title="${tip}">`
    : `<span class="${cls} q" title="${tip}">?</span>`;
}
// the game's player type numbers -> co-op menu heads (second halves of a pair use the pair's head)
const PLAYER_HEADS = ['ISAAC', 'MAGDALENE', 'CAIN', 'JUDAS', 'BLUE_BABY', 'EVE', 'SAMSON', 'AZAZEL', 'LAZARUS', 'EDEN',
  'THE_LOST', 'LAZARUS', 'JUDAS', 'LILITH', 'KEEPER', 'APOLLYON', 'THE_FORGOTTEN', 'THE_FORGOTTEN', 'BETHANY',
  'JACOB_AND_ESAU', 'JACOB_AND_ESAU', 'T_ISAAC', 'T_MAGDALENE', 'T_CAIN', 'T_JUDAS', 'T_BLUE_BABY', 'T_EVE', 'T_SAMSON',
  'T_AZAZEL', 'T_LAZARUS', 'T_EDEN', 'T_THE_LOST', 'T_LILITH', 'T_KEEPER', 'T_APOLLYON', 'T_THE_FORGOTTEN', 'T_BETHANY',
  'T_JACOB_AND_ESAU'];

// ink tally marks (groups of five, from the character select sheet's pencil strokes) at 2x
// Past 20 (one line of marks) the crossed groups are bundled: one group, "x12", then the rest - unless
// "Show all tally marks" is ticked on the note (remembered in this browser).
const TALLY_W = [0, 7, 12, 17, 22, 26];
const ALL_MARKS_KEY = 'isaac-autopsy:all-marks';
let showAllMarks = false;
try { showAllMarks = localStorage.getItem(ALL_MARKS_KEY) === '1'; } catch (e) { /* storage blocked: default */ }
function tallyMarks(n) {
  const img = (k) => `<img loading="lazy" decoding="async" src="assets/theme/tally-${k}.webp" width="${TALLY_W[k] * 2}" height="34" alt="">`;
  const groups = Math.floor(n / 5);
  const rest = n % 5 ? img(n % 5) : '';
  if (n > 20 && !showAllMarks) return `${img(5)}<span class="tally-x">\u00d7${groups}</span>${rest}`;
  return img(5).repeat(groups) + rest;
}

// the in-game boss health bar: skull end, repeated middle, right cap; the red fill set by v / max
function bossBar(v, max) {
  const f = max ? v / max : 0;
  return `<span class="bossbar"><span class="bb-left"></span><span class="bb-mid"></span><span class="bb-right"></span>${f > 0 ? `<span class="bb-fill" style="--f:${f.toFixed(4)}"></span>` : ''}</span>`;
}

// rows of [label, value, icon]; kind 'tally' draws tally marks, 'boss' a boss health bar
function bars(rows, max, titleFn, kind) {
  return rows.map(([label, v, icon]) => {
    const name = `<span class="label">${esc(label)}</span>`;
    // boss bars go under the name so they get the list's full width
    const body = kind === 'tally' ? `${name}<span class="tallies">${tallyMarks(v)}</span>` : `<span class="stack">${name}${bossBar(v, max)}</span>`;
    return `<li class="${icon ? 'has-ico' : ''}${kind === 'tally' ? '' : ' stacked'}" title="${esc(titleFn(label, v))}">${icon || ''}${body}<span class="val">${fmt(v)}</span></li>`;
  }).join('');
}

let state = { rows: [], sort: 'dead', dir: -1 };

// ---------- loaded saves ----------
// Stats (Bestiary, deaths, lifetime numbers) are added up over every loaded save. Progression (completion
// marks, achievements, items, challenges) is shown for one save at a time, picked with the save tabs.
const saves = [];   // { label, save, sample, hash }
const SUM_NOTE = 'across all saves';
const BEST_NOTE = 'best of all saves';
// each progression area picks its own save with its own tabs
const selBy = { summary: 0, marks: 0, todo: 0 };
const pick = (area) => (saves[selBy[area]] ? saves[selBy[area]].save : EMPTY);

// achievements, items, challenges and completion marks of one save
function progress(save) {
  const ach = save.achievements || [];
  const achIds = Object.keys(D.achievements).map(Number);
  // items the save has a slot for (older saves know fewer items); with no save open, all of them
  const slots = (save.items || []).length;
  const itemIds = Object.keys(D.items).map(Number).filter((i) => !slots || i < slots);
  const chalIds = Object.keys(D.challenges).map(Number);
  let marksDone = 0, marksHard = 0, marksAll = 0;
  for (const p of ['', 'T_']) for (const c of CHARS) for (const [m] of MARKS) {
    const i = markIndex[`${m}|${p}${c}`];
    if (i === undefined) continue;
    marksAll++;
    const v = save.counters[i] || 0;
    if (v) marksDone++;
    if (v & 2) marksHard++;
  }
  return {
    ach, achIds, itemIds, chalIds, marksDone, marksHard, marksAll,
    achDone: achIds.filter((i) => ach[i]).length,
    itemsDone: itemIds.filter((i) => save.items[i]).length,
    chalDone: chalIds.filter((i) => (save.challenges || [])[i]).length,
  };
}
const EMPTY = { version: 10, counters: [], bestiary: {}, achievements: [], items: [], challenges: [] };
// counters that don't add up show the best save instead: the highest streak, the shortest losing streak
const NOT_SUMMED = { BEST_STREAK: 'max', DAILYS_STREAK: 'max', STREAK_COUNTER: 'max', NEGATIVE_STREAK_COUNTER: 'min' };
function combine(list) {
  if (!list.length) return EMPTY;
  if (list.length === 1) return list[0];
  const n = Math.max(...list.map((s) => s.counters.length));
  const counters = Array.from({ length: n }, (_, i) => list.reduce((a, s) => a + (s.counters[i] || 0), 0));
  for (const [name, how] of Object.entries(NOT_SUMMED)) {
    const i = counterIndex[name];
    counters[i] = (how === 'max' ? Math.max : Math.min)(...list.map((s) => s.counters[i] || 0));
  }
  const bestiary = {};
  for (const s of list) {
    for (const [section, map] of Object.entries(s.bestiary || {})) {
      const into = bestiary[section] || (bestiary[section] = new Map());
      for (const [k, v] of map) into.set(k, (into.get(k) || 0) + v);
    }
  }
  return { counters, bestiary };
}

function render() {
  const all = combine(saves.map((s) => s.save));
  const B = all.bestiary || {};
  const enc = B[1] || new Map(), kil = B[2] || new Map(), hit = B[3] || new Map(), dth = B[4] || new Map();
  const keys = new Set([...enc.keys(), ...kil.keys(), ...hit.keys(), ...dth.keys()]);
  const rows = [...keys].map((k) => ({ key: k, name: entName(k), seen: enc.get(k) || 0, killed: kil.get(k) || 0, hit: hit.get(k) || 0, dead: dth.get(k) || 0 }));
  state.rows = rows;
  const totalDeaths = rows.reduce((a, r) => a + r.dead, 0);

  // summary: the first three boxes are totals, the four progression boxes follow the summary's save tabs
  const S = progress(pick('summary'));
  $('#summary').innerHTML = [
    ['Deaths', fmt(C(all, 'DEATHS')), SUM_NOTE],
    ["Mom's Heart kills", fmt(C(all, 'MOM_KILLS')), SUM_NOTE],
    ['Best win streak', fmt(C(all, 'BEST_STREAK')), BEST_NOTE],
    ['Achievements', `${fmt(S.achDone)} <small>/ ${fmt(S.achIds.length)}</small>`],
    ['Items found', `${fmt(S.itemsDone)} <small>/ ${fmt(S.itemIds.length)}</small>`],
    ['Challenges', `${S.chalDone} <small>/ ${S.chalIds.length}</small>`],
    ['Completion marks', `${S.marksDone} <small>/ ${S.marksAll}</small>`],
  ].map(([l, v, note]) => `<div class="stat"><span class="eyebrow">${l}</span><b>${v}${note ? `<small class="multi-only">${note}</small>` : ''}</b></div>`).join('');

  // death note
  const byDeath = rows.filter((r) => r.dead).sort((a, b) => b.dead - a.dead || b.seen - a.seen);
  if (!byDeath.length) {
    $('#note').innerHTML = `<p class="eyebrow">Killed by</p><p class="victim">Nobody yet</p><p class="tally">No enemy has killed you yet.</p>`;
  } else {
    const top = byDeath.filter((r) => r.dead === byDeath[0].dead);
    const shown = byDeath.slice(0, 12);
    const toggle = shown.some((r) => r.dead > 20)
      ? `<label class="mark-toggle"><input type="checkbox" id="all-marks"${showAllMarks ? ' checked' : ''}><span class="cb" aria-hidden="true"></span>Show all tally marks</label>` : '';
    $('#note').innerHTML = `<div class="note-head"><p class="eyebrow">Killed you the most</p>${toggle}</div>
      <div class="victim-row">${top.slice(0, 3).map((r) => portrait(r.key, 'big')).join('')}<p class="victim${top.length >= 2 ? ' few' : ''}">${top.slice(0, 3).map((r) => esc(r.name)).join(' &amp; ')}${top.length > 3 ? ` and ${top.length - 3} more...` : ''}</p></div>
      <p class="tally"><strong>${fmt(top[0].dead)} time${top[0].dead === 1 ? '' : 's'}</strong>${top.length > 1 ? ' each' : ''}, out of ${fmt(totalDeaths)} deaths to enemies.</p>
      <ul class="bars">${bars(shown.map((r) => [r.name, r.dead, portrait(r.key)]), byDeath[0].dead, (l, v) => `${l}: killed you ${v} time${v === 1 ? '' : 's'}`, 'tally')}</ul>
      ${byDeath.length > shown.length ? `<p class="eyebrow">+ ${byDeath.length - shown.length} more enemies in the Bestiary table below</p>` : ''}`;
  }
  const lethal = rows.filter((r) => r.dead && r.seen >= 5).sort((a, b) => b.dead / b.seen - a.dead / a.seen).slice(0, 6);
  $('#lethal').innerHTML = lethal.length
    ? lethal.map((r) => `<li><span class="who">${enemySprite(r.key)}${esc(r.name)}</span><span>${r.dead} in ${fmt(r.seen)} - ${Math.round((r.dead / r.seen) * 100)}%</span></li>`).join('')
    : '<li><span class="muted">Not enough fights yet.</span><span></span></li>';
  const hitters = rows.filter((r) => r.hit).sort((a, b) => b.hit - a.hit).slice(0, 6);
  $('#hitters').innerHTML = hitters.length
    ? hitters.map((r) => `<li><span class="who">${enemySprite(r.key)}${esc(r.name)}</span><span>${fmt(r.hit)} hits</span></li>`).join('')
    : '<li><span class="muted">Nothing has hit you yet.</span><span></span></li>';

  drawMarks(pick('marks'));
  drawBestiary();
  drawLifetime(all);
  drawLeft(pick('todo'));
}

// completion marks table for one save
function drawMarks(save) {
  const { ach, marksDone, marksHard, marksAll } = progress(save);
  $('#marks-total').textContent = `${marksDone} of ${marksAll} done, ${marksHard} on hard`;
  // every mark on every character on hard: the sheet gets soaked in blood (painted by js/paper.js)
  $('#marks').dataset.blood = marksAll > 0 && marksHard === marksAll ? '1' : '0';
  // one row per character: regular marks, then the tainted version's marks
  const head = `<thead><tr><th></th><th colspan="${MARKS.length}" class="grp">Characters</th><th></th><th></th><th colspan="${MARKS.length}" class="grp">Tainted</th><th></th></tr></thead>`;
  const key = `<ul class="mark-key">${MARKS.map(([m, l]) => `<li><img loading="lazy" decoding="async" class="mk" src="assets/marks/${m}_n.webp" alt="">${l}</li>`).join('')}</ul>`;
  // a character is unlocked by its achievement (Isaac always is); tainted ones are achievements 474-490
  const UNLOCK = { MAGDALENE: 1, CAIN: 2, JUDAS: 3, BLUE_BABY: 32, EVE: 42, SAMSON: 67, AZAZEL: 79, LAZARUS: 80, EDEN: 81,
    THE_LOST: 82, LILITH: 199, KEEPER: 251, APOLLYON: 340, THE_FORGOTTEN: 390, BETHANY: 404, JACOB_AND_ESAU: 405 };
  const unlocked = (p, c) => (p ? !!ach[474 + CHARS.indexOf(c)] : c === 'ISAAC' || !!ach[UNLOCK[c]]);
  const markCells = (p, c) => {
    const locked = !unlocked(p, c);
    let n = 0;
    const cells = MARKS.map(([m, ml]) => {
      const i = markIndex[`${m}|${p}${c}`];
      const v = i === undefined ? 0 : save.counters[i] || 0;
      if (v) n++;
      const greed = m === 'GREED_MODE_CLEARED';
      // saves store marks as bit flags: 1 = normal, 2 = hard (so a hard mark is usually 3)
      const hard = (v & 2) !== 0;
      const word = hard ? (greed ? 'Greedier' : 'Hard') : v ? (greed ? 'Greed' : 'Normal') : 'Not done';
      const img = `<img loading="lazy" decoding="async" class="mk${v ? '' : ' ghost'}" src="assets/marks/${m}_${hard ? 'h' : 'n'}.webp" alt="${esc(`${ml}: ${word}`)}">`;
      return `<td class="c${locked ? ' locked' : ''}" title="${esc(`${p ? 'Tainted ' : ''}${CHAR_NAMES[c]} - ${ml}: ${locked ? 'Locked' : word}`)}">${img}</td>`;
    }).join('');
    return `${cells}<td class="sum${locked ? ' locked' : ''}">${locked ? 'locked' : `${n}/${MARKS.length}`}</td>`;
  };
  // every mark on hard (Greedier for Greed): head and name get a bloody outline like the hard marks
  const allHard = (p, c) => MARKS.every(([m]) => ((save.counters[markIndex[`${m}|${p}${c}`]] || 0) & 2) !== 0);
  // locked characters get the game's "?" head and a faded row
  const head1 = (p, c) => headImg(!unlocked(p, c) ? 'LOCKED' : allHard(p, c) ? `${p}${c}_blood` : p + c);
  const nameClass = (c) => (!unlocked('', c) ? ' locked' : allHard('', c) ? ' bloody' : '');
  // "Show unlocks": a row of unlock icons under each character, each under its mark
  const have = (aid) => !!ach[aid];
  const regularUnlocks = (c) => {
    const u = UNLOCKS.marks.regular[c] || {};
    const cells = MARKS.map(([m]) => {
      const ids = m === 'GREED_MODE_CLEARED' ? [u.GREED_MODE_CLEARED, u.GREEDIER] : [u[m]];   // Greed and Greedier share a column
      return `<td><div class="u">${ids.filter(Boolean).map((a) => unlockIcon(a, have(a), true)).join('')}</div></td>`;
    }).join('');
    return `${cells}<td class="all-hard">${u.ALL_HARD ? `<div class="u">${unlockIcon(u.ALL_HARD, have(u.ALL_HARD), true)}</div>` : ''}</td>`;
  };
  const taintedUnlocks = (c) => {
    const groups = (UNLOCKS.marks.tainted[c] || []).map(([marks, a]) => [marks.map((m) => (m === 'GREEDIER' ? 'GREED_MODE_CLEARED' : m)), a]);
    let cells = '';
    MARKS.forEach(([m]) => {
      const g = groups.find(([marks]) => marks.includes(m));
      if (!g) cells += '<td></td>';
      else if (g[0][0] === m) cells += `<td colspan="${g[0].length}" class="${g[0].length > 1 ? 'grouped' : ''}"><div class="u">${unlockIcon(g[1], have(g[1]), true)}</div></td>`;
    });
    return `${cells}<td></td>`;
  };
  // always in the table, hidden unless "Show unlocks" is ticked (ticking it only flips a class, nothing is redrawn)
  const unlockRow = (c) => `<tr class="unlock-row"><th></th>${regularUnlocks(c)}<td></td>${taintedUnlocks(c)}</tr>`;
  const body = CHARS.map((c) => `<tr><th scope="row"><span class="who${nameClass(c)}">${head1('', c)}<span class="nm">${esc(CHAR_NAMES[c])}</span></span></th>${markCells('', c)}<td class="t-head" title="Tainted ${esc(CHAR_NAMES[c])}${unlocked('T_', c) ? '' : ' (locked)'}">${head1('T_', c)}</td>${markCells('T_', c)}</tr>${unlockRow(c)}`).join('');
  $('#marks').classList.toggle('show-unlocks', showUnlocks);
  $('#marks').innerHTML = `<div class="scroll-x"><table class="marks">${head}<tbody>${body}</tbody></table></div>${key}`;
}

// lifetime numbers (added up over every open save)
function drawLifetime(all) {
  // Boss Rush has no boss sprite, so it gets its hard completion mark (the red star)
  const bossIcon = (k) => (BOSS_SPRITES[k] ? enemySprite(BOSS_SPRITES[k], 44)
    : `<span class="ico" style="--box:44px"><img loading="lazy" decoding="async" class="mk" src="assets/marks/BOSSRUSH_CLEARED_h.webp" alt=""></span>`);
  const bossRows = BOSSES.map(([k, l]) => [l, C(all, k), bossIcon(k)]);
  $('#bossbars').innerHTML = bars(bossRows, Math.max(1, ...bossRows.map((r) => r[1])), (l, v) => `${l}: ${v}`, 'boss');
  // two independent columns (Runs + Wreckage, Deals + Consumables) so a short sheet doesn't leave a gap
  const sheet = ([g, list]) => `<div class="paper"><h3 style="margin-bottom:0.4rem">${g}</h3><dl class="kv">${list.map(([k, l]) => `<div><dt>${statIcon(k)}<span class="kv-label">${l}${k in NOT_SUMMED ? `<small class="multi-only">${BEST_NOTE}</small>` : ''}</span></dt><dd>${fmt(C(all, k))}</dd></div>`).join('')}</dl></div>`;
  const kvCol = (groups) => `<div class="kv-col">${groups.map(sheet).join('')}</div>`;
  $('#kv').innerHTML = `<div class="kv-grid">${kvCol([KV[0], KV[2]])}${kvCol([KV[1], KV[3]])}</div>`;

}

// what's left for one save
function drawLeft(save) {
  const { ach, achIds, itemIds, chalIds } = progress(save);
  todo.ach = achIds.filter((i) => !ach[i]).map((i) => [i, ...D.achievements[i]]);
  todo.items = itemIds.filter((i) => !save.items[i]).map((i) => [i, D.items[i]]);
  todo.chal = chalIds.filter((i) => !(save.challenges || [])[i]).map((i) => [i, ...D.challenges[i]]);
  $('#tab-ach').textContent = `Achievements (${todo.ach.length})`;
  $('#tab-items').textContent = `Items (${todo.items.length})`;
  $('#tab-chal').textContent = `Challenges (${todo.chal.length})`;
  drawTodo();
}

function drawBestiary() {
  const q = $('#bsearch').value.trim().toLowerCase();
  const { sort, dir } = state;
  const rows = state.rows.filter((r) => !q || r.name.toLowerCase().includes(q))
    .sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) * -dir : (a[sort] - b[sort]) * dir) || b.seen - a.seen);
  $('#bcount').textContent = `${rows.length} of ${state.rows.length}`;
  const cell = (v, cls = '') => `<td class="${v ? cls : 'zero'}">${fmt(v)}</td>`;
  $('#btable tbody').innerHTML = rows.map((r) => `<tr><td><span class="who">${enemySprite(r.key)}${esc(r.name)}</span></td>${cell(r.seen)}${cell(r.killed)}${cell(r.hit)}${cell(r.dead, 'dead')}</tr>`).join('')
    || '<tr><td colspan="5" class="muted">No enemy matches that search.</td></tr>';
  // Total row: every enemy, whatever the search shows
  const sum = (k) => state.rows.reduce((a, r) => a + r[k], 0);
  $('#btable tfoot').innerHTML = `<tr><th scope="row">Total</th><td>${fmt(sum('seen'))}</td><td>${fmt(sum('killed'))}</td><td>${fmt(sum('hit'))}</td><td class="dead">${fmt(sum('dead'))}</td></tr>`;
  document.querySelectorAll('#btable th button').forEach((b) => {
    if (b.dataset.k === sort) b.setAttribute('aria-sort', dir < 0 ? 'descending' : 'ascending');
    else b.removeAttribute('aria-sort');
    b.textContent = b.textContent.replace(/ [↑↓]$/, '') + (b.dataset.k === sort ? (dir < 0 ? ' ↓' : ' ↑') : '');
  });
}

const todo = { tab: 'ach', ach: [], items: [], chal: [] };
function drawTodo() {
  const el = $('#todo');
  const list = todo[todo.tab];
  if (!list.length) { el.innerHTML = '<p class="done-msg">Nothing left here. All done.</p>'; return; }
  if (todo.tab === 'ach') {
    // each achievement with the drawing from its unlock popup, at 1x like the game draws it
    const drawn = SP.achievements || {};
    el.innerHTML = `<ul class="ach-list">${list.map(([id, name, text, cond]) => `<li>
      <span class="ach-art">${drawn[id] ? `<img loading="lazy" decoding="async" src="assets/achievements/${id}.webp" width="${drawn[id][0]}" height="${drawn[id][1]}" alt="">` : ''}</span>
      <span class="ach-text"><span>${esc(text || name)}</span>${cond ? `<small>${esc(cond.charAt(0).toUpperCase() + cond.slice(1))}</small>` : ''}</span></li>`).join('')}</ul>`;
  } else if (todo.tab === 'items') {
    // a grid of item cells, each with its sprite at 2x
    const has = new Set(SP.items || []);
    el.innerHTML = `<ul class="item-grid">${list.map(([id, n]) => `<li>${has.has(id) ? `<img loading="lazy" decoding="async" src="assets/items/${id}.webp" width="64" height="64" alt="">` : '<span class="item-blank"></span>'}<span>${esc(n)}</span></li>`).join('')}</ul>`;
  } else {
    // the character the challenge is played as, then the items it starts with
    const has = new Set(SP.items || []);
    el.innerHTML = `<ul class="chal-list">${list.map(([i, n, player, start]) => `<li>
      ${headImg(PLAYER_HEADS[player] || 'ISAAC')}
      <span class="chal-text"><span>${esc(n)}</span><small>Challenge #${i}</small>${(UNLOCKS.challenges[i] || []).length ? `<span class="chal-unlock">${UNLOCKS.challenges[i].map((a) => `${unlockIcon(a, null)}<small>Unlocks: ${esc(unlockName(a))}</small>`).join('')}</span>` : ''}</span>
      <span class="chal-items">${start.filter((id) => has.has(id)).map((id) => `<img loading="lazy" decoding="async" src="assets/items/${id}.webp" width="32" height="32" alt="" title="${esc(D.items[id] || '')}">`).join('')}</span></li>`).join('')}</ul>`;
  }
}

$('#tabs').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-t]');
  if (!b) return;
  todo.tab = b.dataset.t;
  document.querySelectorAll('#tabs button').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
  drawTodo();
});
$('#btable thead').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-k]');
  if (!b) return;
  if (state.sort === b.dataset.k) state.dir = -state.dir;
  else { state.sort = b.dataset.k; state.dir = b.dataset.k === 'name' ? 1 : -1; }
  drawBestiary();
});
$('#bsearch').addEventListener('input', drawBestiary);

$('#note').addEventListener('change', (e) => {
  if (e.target.id !== 'all-marks') return;
  showAllMarks = e.target.checked;
  try { localStorage.setItem(ALL_MARKS_KEY, showAllMarks ? '1' : '0'); } catch (err) { /* storage blocked */ }
  render();
  $('#all-marks').focus();
});

function hashBytes(u8) {
  let h = 2166136261;
  for (const b of u8) { h ^= b; h = Math.imul(h, 16777619); }
  return h >>> 0;
}
// "Slot 1 (Repentance+)" from rep+persistentgamedata1.dat; other names are kept as they are
function labelFor(name, save) {
  const m = /persistentgamedata(\d)/i.exec(name);
  return `${m ? `Slot ${m[1]}` : name.replace(/\.dat$/i, '')} (${save.version >= 10 ? 'Repentance+' : 'Repentance'})`;
}
function addSave(buf, name, sample) {
  const save = parseIsaacSave(buf);
  const hash = hashBytes(new Uint8Array(buf));
  if (saves.some((s) => s.hash === hash && !s.sample)) throw new Error('This save is already open.');
  if (!sample) for (let i = saves.length - 1; i >= 0; i--) if (saves[i].sample) saves.splice(i, 1);  // your saves replace the example
  let label = sample ? 'Example save' : labelFor(name, save);
  const taken = saves.filter((s) => s.label === label || s.label.startsWith(`${label} #`)).length;
  if (taken) label += ` #${taken + 1}`;
  saves.push({ label, save, sample, hash });
}

// the list of open saves (each removable) and the save tabs in the progression sections
function drawSaves() {
  const mine = saves.filter((s) => !s.sample);
  const st = $('#status');
  st.hidden = mine.length > 0;
  st.textContent = saves.length ? 'Showing an example save' : 'No save loaded';
  st.classList.toggle('sample', saves.length > 0);
  const list = $('#saves');
  list.hidden = !mine.length;
  list.innerHTML = saves.map((s, i) => (s.sample ? '' : `<li><span>${esc(s.label)}</span><button type="button" data-remove="${i}" aria-label="Close ${esc(s.label)}" title="Close this save">\u00d7</button></li>`)).join('');
  document.querySelectorAll('[data-save-tabs]').forEach((box) => {
    const area = box.dataset.saveTabs;
    if (selBy[area] >= saves.length) selBy[area] = Math.max(0, saves.length - 1);
    box.innerHTML = saves.length > 1
      ? saves.map((s, i) => `<button type="button" data-save="${i}" data-area="${area}" aria-selected="${i === selBy[area]}">${esc(s.label)}</button>`).join('') : '';
  });
}
// the "across all saves" / "best of all saves" notes only show while more than one save is open
function refresh() { document.body.classList.toggle('multi', saves.length > 1); drawSaves(); render(); }

document.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-save]');
  if (tab) { selBy[tab.dataset.area] = +tab.dataset.save; refresh(); return; }
  const close = e.target.closest('[data-remove]');
  if (close) {
    const i = +close.dataset.remove;
    saves.splice(i, 1);
    for (const area of Object.keys(selBy)) if (selBy[area] > i || selBy[area] >= saves.length) selBy[area] = Math.max(0, selBy[area] - 1);
    if (!saves.length && SAMPLE) addSave(sampleBuffer(), 'example', true);
    refresh();
  }
});

async function openFiles(files) {
  const errors = [];
  const before = saves.filter((s) => !s.sample).length;
  for (const f of files) {
    try { addSave(await f.arrayBuffer(), f.name, false); } catch (err) { errors.push(`${f.name}: ${err.message}`); }
  }
  const e = $('#error');
  e.textContent = errors.join(' ');
  e.hidden = !errors.length;
  if (saves.filter((s) => !s.sample).length > before) {
    if (!before) for (const area of Object.keys(selBy)) selBy[area] = 0;
    $('#where').open = false;
  }
  refresh();
}
$('#file').addEventListener('change', (e) => { openFiles([...e.target.files]); e.target.value = ''; });
let dragDepth = 0;
addEventListener('dragenter', (e) => { if (e.dataTransfer?.types?.includes('Files')) { dragDepth++; $('#drop').hidden = false; } });
addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) $('#drop').hidden = true; });
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => { e.preventDefault(); dragDepth = 0; $('#drop').hidden = true; openFiles([...e.dataTransfer.files]); });

const sampleBuffer = () => Uint8Array.from(atob(SAMPLE), (c) => c.charCodeAt(0)).buffer;
if (SAMPLE) addSave(sampleBuffer(), 'example', true);
refresh();

// pictures can't be dragged off the page (Firefox ignores the CSS for this)
document.addEventListener('dragstart', (e) => { if (e.target instanceof HTMLImageElement) e.preventDefault(); });

// ---------- sprites on screen ----------
// Sprite strips only load their image once they come near the screen, and only animate while visible,
// so the 460-row Bestiary doesn't fetch and animate hundreds of sprites nobody is looking at.
const spriteWatch = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
  for (const e of entries) {
    const el = e.target;
    if (e.isIntersecting && el.dataset.bg) { el.style.backgroundImage = `url('${el.dataset.bg}')`; delete el.dataset.bg; }
    el.classList.toggle('vis', e.isIntersecting);
  }
}, { rootMargin: '300px' }) : null;
const watchSprites = (root) => root.querySelectorAll && root.querySelectorAll('.spr').forEach((el) => {
  if (spriteWatch) spriteWatch.observe(el);
  else { if (el.dataset.bg) el.style.backgroundImage = `url('${el.dataset.bg}')`; el.classList.add('vis'); }
});
new MutationObserver((list) => {
  for (const m of list) {
    m.addedNodes.forEach(watchSprites);
    if (spriteWatch) m.removedNodes.forEach((n) => n.querySelectorAll && n.querySelectorAll('.spr').forEach((el) => spriteWatch.unobserve(el)));
  }
}).observe(document.body, { childList: true, subtree: true });
watchSprites(document);

// "Show unlocks" checkbox in the completion marks section (remembered in this browser)
const unlockBox = $('#show-unlocks');
if (unlockBox) {
  unlockBox.checked = showUnlocks;
  unlockBox.addEventListener('change', () => {
    showUnlocks = unlockBox.checked;
    try { localStorage.setItem(SHOW_UNLOCKS_KEY, showUnlocks ? '1' : '0'); } catch (e) { /* storage blocked */ }
    $('#marks').classList.toggle('show-unlocks', showUnlocks);   // only shows/hides the rows: no redraw, no blinking
  });
}
// The completion marks' unlock icons (~400 tiny files) are also decoded in the background once the page has
// loaded (the hidden rows only download them), so they appear at once when the box is ticked. Kept referenced
// so the browser holds them decoded in memory.
const preloaded = [];
function preloadUnlockIcons() {
  const ids = new Set();
  Object.values(UNLOCKS.marks.regular).forEach((marks) => Object.values(marks).forEach((a) => ids.add(a)));
  Object.values(UNLOCKS.marks.tainted).forEach((groups) => groups.forEach(([, a]) => ids.add(a)));
  ids.forEach((aid) => {
    if (!(SP.unlocks || {})[aid]) return;
    const img = new Image();
    img.src = `assets/unlocks/${aid}.webp`;
    if (img.decode) img.decode().catch(() => {});
    preloaded.push(img);
  });
}
window.addEventListener('load', () => (window.requestIdleCallback || setTimeout)(preloadUnlockIcons, { timeout: 3000 }));
