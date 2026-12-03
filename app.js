// مصحفي — تطبيق مصحف شخصي بمزامنة بين الأجهزة
{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = n => String(n).replace(/\d/g, d => AR[d]);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad3 = n => String(n).padStart(3, '0');
const now = () => Date.now();
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);

const FONT_BASES = [
  'https://cdn.jsdelivr.net/npm/quran-qcf4@1.1.0/fonts-woff2/',
  'https://cdn.jsdelivr.net/gh/MohamadHajjRabee/quran-qcf4@main/fonts-woff2/'
];
try { const lf = localStorage.getItem('mushafi.fontBase'); if (lf) FONT_BASES.unshift(lf); } catch (e) {}

// المصحف المرتل — تسجيلات إذاعة القرآن الكريم من القاهرة (رواية حفص)
const RECITERS = [
  { id: 'husary', name: 'محمود خليل الحصري', dir: 'Husary_128kbps' },
  { id: 'minshawi', name: 'محمد صديق المنشاوي', dir: 'Minshawy_Murattal_128kbps' },
  { id: 'abdulbasit', name: 'عبد الباسط عبد الصمد', dir: 'Abdul_Basit_Murattal_192kbps' },
  { id: 'mustafa', name: 'مصطفى إسماعيل', dir: 'Mustafa_Ismail_48kbps' },
  { id: 'banna', name: 'محمود علي البنا', dir: 'mahmoud_ali_al_banna_32kbps' }
];
const audioUrl = (r, s, a) => `https://everyayah.com/data/${r.dir}/${pad3(s)}${pad3(a)}.mp3`;

const TAFASIR = [
  { id: 'muyassar', name: 'التفسير الميسر', src: 'aqc', ed: 'ar.muyassar' },
  { id: 'jalalayn', name: 'تفسير الجلالين', src: 'aqc', ed: 'ar.jalalayn' },
  { id: 'saadi', name: 'تفسير السعدي', src: 'qc', ed: 91 },
  { id: 'ibnkathir', name: 'تفسير ابن كثير', src: 'qc', ed: 14 }
];

const RULES = {
  madda_necessary: ['مد لازم', '٦ حركات', 'حرف مد بعده سكون أصلي في كلمة واحدة أو في الحروف المقطعة.'],
  madda_obligatory: ['مد واجب متصل', '٤ أو ٥ حركات', 'حرف مد بعده همزة في نفس الكلمة.'],
  madda_permissible: ['مد جائز', '٢ أو ٤ أو ٦ حركات', 'المد المنفصل (حرف مد آخر الكلمة وهمزة أول التي بعدها)، والعارض للسكون، ومد اللين عند الوقف.'],
  madda_normal: ['مد طبيعي', 'حركتان', 'المد الأصلي الذي لا يقوم الحرف إلا به، ومنه مد العوض والصلة الصغرى وألف التنبيه.'],
  ghunnah: ['غنة', 'حركتان', 'صوت أغن يخرج من الخيشوم في النون والميم المشددتين.'],
  ikhafa: ['إخفاء', 'بغنة', 'النون الساكنة أو التنوين قبل أحد حروف الإخفاء الخمسة عشر.'],
  ikhafa_shafawi: ['إخفاء شفوي', 'بغنة', 'الميم الساكنة قبل الباء.'],
  idgham_ghunnah: ['إدغام بغنة', 'بغنة', 'النون الساكنة أو التنوين قبل حروف (ينمو).'],
  idgham_shafawi: ['إدغام شفوي', 'بغنة', 'الميم الساكنة قبل ميم متحركة (إدغام مثلين صغير).'],
  iqlab: ['إقلاب', 'بغنة', 'قلب النون الساكنة أو التنوين ميمًا مخفاة عند الباء.'],
  idgham_wo_ghunnah: ['إدغام بلا غنة', 'لا يُنطق', 'النون الساكنة أو التنوين قبل اللام أو الراء.'],
  idgham_mutajanisayn: ['إدغام متجانسين', 'لا يُنطق', 'حرفان اتحدا مخرجًا واختلفا صفة، مثل (قد تبين).'],
  idgham_mutaqaribayn: ['إدغام متقاربين', 'لا يُنطق', 'حرفان تقاربا مخرجًا وصفة، مثل (ألم نخلقكم).'],
  qalaqah: ['قلقلة', '', 'اضطراب الصوت عند النطق بأحد حروف (قطب جد) ساكنًا.'],
  tafkhim: ['تفخيم', '', 'تسمين صوت الحرف، ويُلوَّن به الراء المفخمة وحروف الاستعلاء.'],
  ham_wasl: ['همزة وصل', 'لا تُنطق وصلًا', 'تُنطق في الابتداء وتسقط في الوصل.'],
  laam_shamsiyah: ['لام شمسية', 'لا تُنطق', 'لام (ال) قبل الحروف الشمسية تُدغم فيما بعدها.'],
  slnt: ['حرف لا يُنطق', '', 'حروف تُكتب ولا تُنطق وصلًا ولا وقفًا.']
};
const RULE_PRIORITY = ['madda_necessary','madda_obligatory','madda_permissible','madda_normal','qalaqah','tafkhim','iqlab','idgham_ghunnah','idgham_shafawi','idgham_wo_ghunnah','idgham_mutajanisayn','idgham_mutaqaribayn','ikhafa','ikhafa_shafawi','ghunnah','ham_wasl','laam_shamsiyah','slnt'];

// ---------- state ----------
const DEV = (() => { try { let d = localStorage.getItem('mushafi.dev'); if (!d) { d = Math.random().toString(36).slice(2, 10); localStorage.setItem('mushafi.dev', d); } return d; } catch (e) { return 'x'; } })();
const DEF = {
  pos: { page: 1, s: 1, a: 1, t: 0, dev: DEV },
  marks: { t: 0, list: [null, null, null, null] },
  favs: { t: 0, list: [] },
  khatma: { t: 0, plan: null },
  prefs: { t: 0, reciter: 'husary', theme: 'light', mode: 'mushaf', tafsir: 'muyassar', speed: 1, tjfs: 26, spread: 'auto', wake: false, rep: 1, stopAt: 'none' }
};
let S;
try { S = JSON.parse(localStorage.getItem('mushafi.v1')) || {}; } catch (e) { S = {}; }
for (const k in DEF) S[k] = Object.assign({}, DEF[k], S[k] || {});
if (!Array.isArray(S.marks.list) || S.marks.list.length !== 4) S.marks.list = [null, null, null, null];
const MARK_COLORS = ['#c0392b', '#2471a3', '#1e8449', '#b9770e'];
const MARK_NAMES = ['الأحمر', 'الأزرق', 'الأخضر', 'الذهبي'];

let syncApi = null, pushTimer = null;
function save(keys = []) {
  for (const k of keys) S[k].t = now();
  try { localStorage.setItem('mushafi.v1', JSON.stringify(S)); } catch (e) {}
  if (keys.length && syncApi) { clearTimeout(pushTimer); pushTimer = setTimeout(pushSync, 1200); }
}
function pushSync() {
  if (!syncApi || !syncApi.user()) return;
  syncApi.push({ pos: S.pos, marks: S.marks, favs: S.favs, khatma: S.khatma, prefs: S.prefs }).catch(() => setSyncStatus('err'));
}

// ---------- data ----------
let META, PAGE_AYAHS;
const pageCache = new Map(), tjCache = new Map(), fontsLoaded = new Map();
let LEGEND = null;
async function getJSON(u) { const r = await fetch(u); if (!r.ok) throw new Error(r.status); return r.json(); }
async function getPage(p) {
  if (!pageCache.has(p)) pageCache.set(p, getJSON(`data/pages/${pad3(p)}.json`).catch(e => { pageCache.delete(p); throw e; }));
  return pageCache.get(p);
}
async function getTJ(s) {
  if (!LEGEND) LEGEND = getJSON('data/tj/legend.json');
  if (!tjCache.has(s)) tjCache.set(s, getJSON(`data/tj/${s}.json`).catch(e => { tjCache.delete(s); throw e; }));
  const [lg, d] = await Promise.all([LEGEND, tjCache.get(s)]);
  return { lg, d };
}
function loadFont(name) {
  if (fontsLoaded.has(name)) return fontsLoaded.get(name);
  const file = name === 'QCF4_QBSML' ? `${name}.woff2` : `${name}_W.woff2`;
  const pr = (async () => {
    for (const b of FONT_BASES) {
      try { const ff = new FontFace(name, `url(${b}${file})`, { display: 'block' }); await ff.load(); document.fonts.add(ff); return true; } catch (e) {}
    }
    fontsLoaded.delete(name); throw new Error('font');
  })();
  fontsLoaded.set(name, pr);
  return pr;
}
const surahName = s => META.surahs[s - 1][0];
const pageOf = (s, a) => META.ap[s - 1][a - 1];
const gIndex = (s, a) => META.surahs[s - 1][2] + a - 1;
function juzOf(s, a) { const g = gIndex(s, a); let j = 1; META.juz.forEach((k, i) => { if (gIndex(k[0], k[1]) <= g) j = i + 1; }); return j; }
function hizbQOf(s, a) { const g = gIndex(s, a); let q = 1; META.hizbQ.forEach((k, i) => { if (gIndex(k[0], k[1]) <= g) q = i + 1; }); return q; }
function quarterLabel(q) { const h = Math.ceil(q / 4), r = (q - 1) % 4; return (['', 'ربع ', 'نصف ', 'ثلاثة أرباع '][r]) + 'الحزب ' + ar(h); }
function primaryRule(codes, lg) {
  let best = null, bi = 99;
  for (const c of codes) { const n = lg[c]; const i = RULE_PRIORITY.indexOf(n); if (i > -1 && i < bi) { bi = i; best = n; } }
  return best;
}
function tjHTML(segs, lg) {
  return segs.map(([t, c]) => { const r = c.length ? primaryRule(c, lg) : null; return r ? `<span data-r="${r}" style="--c:var(--r-${r})">${esc(t)}</span>` : esc(t); }).join('');
}
const plainOf = segs => segs.map(x => x[0]).join('').trim();

// ---------- view ----------
const app = $('#app'), reader = $('#reader'), spread = $('#spread');
let shown = [];      // pages on screen
let selKey = null, playKey = null;

function applyTheme() {
  let t = S.prefs.theme;
  if (t === 'auto') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
  $('meta[name=theme-color]').content = t === 'dark' ? '#141816' : '#0f3d2e';
  document.documentElement.style.setProperty('--tjfs', S.prefs.tjfs + 'px');
  $('#modeBtn').classList.toggle('on', S.prefs.mode === 'tajweed');
}
function useSpread() {
  if (S.prefs.spread === 'off') return false;
  const w = innerWidth, h = innerHeight;
  return w >= 900 && w > h * 1.15;
}
function pagesFor(p) {
  if (!useSpread()) return [p];
  const odd = p % 2 ? p : p - 1;
  return odd + 1 <= 604 ? [odd, odd + 1] : [odd];
}
function pageSize(n) {
  const R = reader.getBoundingClientRect();
  const availW = (R.width - 12 - (n - 1) * 10) / n, availH = R.height - 12;
  // نسبة صفحة المصحف تقريبًا ٠٫٦٥
  let h = availH, w = h * 0.66;
  if (w > availW) { w = availW; h = Math.min(availH, w * (n === 1 ? 1.95 : 1 / 0.6)); }
  return { w: Math.floor(w), h: Math.floor(h) };
}
let renderSeq = 0;
async function render(dir) {
  const seq = ++renderSeq;
  const list = pagesFor(S.pos.page);
  shown = list;
  updateTop();
  const { w, h } = pageSize(list.length);
  const els = list.map(p => {
    const d = document.createElement('div');
    d.className = 'pg'; d.style.width = w + 'px'; d.style.height = h + 'px'; d.dataset.p = p;
    d.innerHTML = `<div class="loading"><div><i></i><br>جارٍ التحميل…</div></div>`;
    return d;
  });
  if (dir) { spread.classList.add(dir === 'next' ? 'out-next' : 'out-prev'); await new Promise(r => setTimeout(r, 160)); }
  if (seq !== renderSeq) return;
  spread.replaceChildren(...els);
  if (dir) { spread.className = 'in ' + (dir === 'next' ? 'out-prev' : 'out-next'); void spread.offsetWidth; spread.className = ''; }
  await Promise.all(list.map((p, i) => (S.prefs.mode === 'tajweed' ? fillTajweed : fillMushaf)(els[i], p, w, h).catch(e => {
    els[i].innerHTML = `<div class="loading"><div>تعذّر تحميل الصفحة ${ar(p)}<br><button class="btn sm" data-retry>إعادة المحاولة</button></div></div>`;
  })));
  if (seq !== renderSeq) return;
  markHL();
  [S.pos.page + 1, S.pos.page + 2, S.pos.page - 1].forEach(p => { if (p >= 1 && p <= 604) getPage(p).then(d => loadFont(d.f)).catch(() => {}); });
}
function headerFor(p) {
  const pa = PAGE_AYAHS[p][0];
  return { surah: surahName(pa[0]), juz: juzOf(pa[0], pa[1]) };
}
async function fillMushaf(el, p, w, h) {
  const d = await getPage(p);
  const fonts = new Set([d.f]);
  d.l.forEach(r => r.forEach(it => { const f = it[it.length - 1]; if (typeof f === 'string' && f.startsWith('QCF')) fonts.add(f); }));
  await Promise.all([...fonts].map(loadFont));
  const hd = headerFor(p);
  const innerH = h - 18 - 22 - 20;
  const lh = innerH / 15;
  const fs = Math.min((w - 34) / 17.2, lh / 1.55);
  const rows = d.l.map(r => {
    const t0 = r[0][0];
    if (t0 === 'h') return `<div class="ln hdr"><div class="frame" style="font-family:'QCF4_QBSML'">${String.fromCharCode(r[0][1])}</div></div>`;
    if (t0 === 'b') return `<div class="ln bsm"><span style="font-family:'${typeof r[0][r[0].length - 1] === 'string' ? r[0][r[0].length - 1] : d.f}'">${String.fromCharCode(r[0][1])}</span></div>`;
    return `<div class="ln">` + r.map(it => {
      const f = typeof it[it.length - 1] === 'string' ? it[it.length - 1] : d.f;
      const k = it.length >= 4 && typeof it[2] === 'number' ? `${it[2]}:${it[3]}` : '';
      const cls = it[0] === 'e' ? 'e' : it[0] === 'q' ? 'q' : 'w';
      return `<span class="${cls}"${k ? ` data-k="${k}"` : ''}${f !== d.f ? ` style="font-family:'${f}'"` : ''}>${String.fromCharCode(it[1])}</span>`;
    }).join('') + `</div>`;
  });
  // صفحات أقل من ١٥ سطر (الفاتحة وأول البقرة) تتوسّط
  const center = p <= 2;
  el.classList.toggle('center', center);
  el.innerHTML = `<div class="pgh"><b>${esc(hd.surah)}</b><span>الجزء ${ar(hd.juz)}</span></div>
    <div class="lines" style="font-family:'${d.f}';--fs:${fs.toFixed(2)}px;--lh:${(center ? Math.min(lh, fs * 2.2) : lh).toFixed(2)}px;${center ? 'justify-content:center;gap:' + (lh * 0.25).toFixed(1) + 'px' : ''}">${rows.join('')}</div>
    <div class="pgf">${ar(p)}</div>`;
  if (center) $$('.ln', el).forEach(l => { if (!l.classList.contains('hdr') && !l.classList.contains('bsm')) l.style.justifyContent = 'center'; });
}
async function fillTajweed(el, p, w, h) {
  el.classList.add('tj');
  const ayahs = PAGE_AYAHS[p];
  const ss = [...new Set(ayahs.map(x => x[0]))];
  const tj = {}; await Promise.all(ss.map(async s => { tj[s] = await getTJ(s); }));
  const hd = headerFor(p);
  let html = '';
  for (const [s, a] of ayahs) {
    const { lg, d } = tj[s];
    if (a === 1) {
      html += `<span class="sh">سورة ${esc(surahName(s))}</span>`;
      if (s !== 1 && s !== 9) html += `<span class="bs">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</span>`;
    }
    html += `<span class="ay" data-k="${s}:${a}">${tjHTML(d[a - 1], lg)}</span><span class="n">&#x6DD;${ar(a)}</span> `;
  }
  el.innerHTML = `<div class="pgh"><b>${esc(hd.surah)}</b><span>الجزء ${ar(hd.juz)}</span></div><div class="tjbody">${html}</div><div class="pgf">${ar(p)}</div>`;
}
function updateTop() {
  const p = S.pos.page, pa = PAGE_AYAHS[p][0];
  const names = [...new Set(shown.flatMap(x => PAGE_AYAHS[x].map(y => y[0])))].map(surahName);
  $('#tbSurah').textContent = names.length > 2 ? names[0] + ' … ' + names[names.length - 1] : names.join(' • ');
  $('#tbSub').textContent = `صفحة ${shown.map(ar).join('–')} • الجزء ${ar(juzOf(pa[0], pa[1]))} • ${quarterLabel(hizbQOf(pa[0], pa[1]))}`;
  document.title = 'مصحفي — ' + names[0];
}
function markHL() {
  $$('.hl,.sel', spread).forEach(x => x.classList.remove('hl', 'sel'));
  if (playKey) $$(`[data-k="${playKey}"]`, spread).forEach(x => x.classList.add('hl'));
  if (selKey && selKey !== playKey) $$(`[data-k="${selKey}"]`, spread).forEach(x => x.classList.add('sel'));
}

// ---------- navigation ----------
let lastNav = 0;
function go(p, opt = {}) {
  p = Math.max(1, Math.min(604, p | 0));
  const before = S.pos.page;
  const sameView = pagesFor(p).join() === shown.join();
  const first = PAGE_AYAHS[p][0];
  S.pos = { page: p, s: opt.s || first[0], a: opt.a || first[1], t: now(), dev: DEV };
  // الختمة: القراءة المتتابعة
  const k = S.khatma.plan;
  if (k && p === before + (useSpread() ? 2 : 1) && before >= k.from) { const last = useSpread() ? before + 1 : before; if (last > (k.reach || 0)) { k.reach = Math.min(last, 604); save(['khatma']); } }
  save(['pos']);
  lastNav = now();
  if (!sameView || opt.force) render(opt.dir || (p > before ? 'next' : p < before ? 'prev' : null)); else { updateTop(); markHL(); }
}
const step = () => useSpread() ? 2 : 1;
function next() { if (S.pos.page < 604) go(Math.min(604, (pagesFor(S.pos.page)[0]) + step()), { dir: 'next' }); }
function prev() { if (S.pos.page > 1) go(Math.max(1, pagesFor(S.pos.page)[0] - step()), { dir: 'prev' }); }
function goAyah(s, a, select = true) {
  if (select) selKey = `${s}:${a}`;
  go(pageOf(s, a), { s, a });
  markHL();
}

// gestures
let px = 0, py = 0, pt = 0, moved = false, down = false;
reader.addEventListener('pointerdown', e => { down = true; px = e.clientX; py = e.clientY; pt = now(); moved = false; });
reader.addEventListener('pointermove', e => { if (down && (Math.abs(e.clientX - px) > 10 || Math.abs(e.clientY - py) > 10)) moved = true; });
reader.addEventListener('pointerup', e => {
  if (!down) return; down = false;
  const dx = e.clientX - px, dy = e.clientY - py;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3 && now() - pt < 800) { dx > 0 ? next() : prev(); return; }
  if (moved) return;
  const r = e.target.closest('[data-retry]'); if (r) { render(); return; }
  const w = e.target.closest('[data-k]');
  const tr = e.target.closest('[data-r]');
  if (w) { selKey = w.dataset.k; markHL(); ayahSheet(selKey, tr ? tr.dataset.r : null); return; }
  app.classList.toggle('chrome');
});
reader.addEventListener('pointercancel', () => { down = false; });
addEventListener('keydown', e => {
  if (e.target.matches('input,select,textarea')) return;
  if (e.key === 'ArrowLeft') next(); else if (e.key === 'ArrowRight') prev();
  else if (e.key === ' ' && player.on) { e.preventDefault(); player.toggle(); }
  else if (e.key === 'Escape') closeSheet();
});
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => render(), 200); });
$('#btnIndex').onclick = () => indexSheet();
$('#btnSearch').onclick = () => searchSheet();
$('#botbar').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'index') indexSheet();
  else if (a === 'marks') marksSheet();
  else if (a === 'play') { if (player.on) player.toggle(); else player.start(...(selKey ? selKey.split(':').map(Number) : PAGE_AYAHS[S.pos.page][0])); }
  else if (a === 'mode') { S.prefs.mode = S.prefs.mode === 'tajweed' ? 'mushaf' : 'tajweed'; save(['prefs']); applyTheme(); render(); toast(S.prefs.mode === 'tajweed' ? 'عرض التجويد الملوّن' : 'عرض المصحف'); }
  else if (a === 'more') moreSheet();
});

// ---------- sheets ----------
const sheet = $('#sheet'), scrim = $('#scrim');
let sheetOnClose = null;
function openSheet(title, html, onClose) {
  $('#sheetTitle').textContent = title; $('#sheetBody').innerHTML = html; $('#sheetBody').scrollTop = 0;
  sheet.hidden = false; scrim.hidden = false; sheetOnClose = onClose || null;
  return $('#sheetBody');
}
function closeSheet() { if (sheet.hidden) return; sheet.hidden = true; scrim.hidden = true; if (sheetOnClose) sheetOnClose(); sheetOnClose = null; }
$('#sheetClose').onclick = closeSheet; scrim.onclick = closeSheet;
let tt; function toast(m, ms = 2200) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, ms); }

function indexSheet(tab = 'surah') {
  const b = openSheet('الفهرس', `<div class="tabs"><button data-t="surah">السور</button><button data-t="juz">الأجزاء</button><button data-t="hizb">الأحزاب</button></div>
    <div class="row"><input type="number" id="goPage" min="1" max="604" inputmode="numeric" placeholder="رقم الصفحة (١–٦٠٤)" style="flex:1"><button class="btn" id="goPageBtn">انتقال</button></div><ul class="list" id="idxList"></ul>`);
  const fill = t => {
    $$('.tabs button', b).forEach(x => x.classList.toggle('on', x.dataset.t === t));
    let h = '';
    if (t === 'surah') META.surahs.forEach(([n, c, , mk], i) => { h += `<li data-s="${i + 1}" data-a="1"><div class="num"><span>${ar(i + 1)}</span></div><div class="li-main"><b>سورة ${esc(n)}</b><small>${mk ? 'مكية' : 'مدنية'} • ${ar(c)} آية</small></div><div class="li-end">ص ${ar(pageOf(i + 1, 1))}</div></li>`; });
    else if (t === 'juz') META.juz.forEach(([s, a], i) => { h += `<li data-s="${s}" data-a="${a}"><div class="num"><span>${ar(i + 1)}</span></div><div class="li-main"><b>الجزء ${ar(i + 1)}</b><small>${esc(surahName(s))} — آية ${ar(a)}</small></div><div class="li-end">ص ${ar(pageOf(s, a))}</div></li>`; });
    else META.hizbQ.forEach(([s, a], i) => { if (i % 4 === 0) h += `<li data-s="${s}" data-a="${a}"><div class="num"><span>${ar(i / 4 + 1)}</span></div><div class="li-main"><b>الحزب ${ar(i / 4 + 1)}</b><small>${esc(surahName(s))} — آية ${ar(a)}</small></div><div class="li-end">ص ${ar(pageOf(s, a))}</div></li>`; });
    $('#idxList', b).innerHTML = h;
    if (t === 'surah') { const cur = $(`#idxList li[data-s="${S.pos.s}"]`, b); if (cur) cur.scrollIntoView({ block: 'center' }); }
  };
  b.onclick = e => {
    const t = e.target.closest('.tabs button'); if (t) return fill(t.dataset.t);
    const li = e.target.closest('li[data-s]'); if (li) { closeSheet(); selKey = null; goAyah(+li.dataset.s, +li.dataset.a, false); }
  };
  $('#goPageBtn', b).onclick = () => { const v = +$('#goPage', b).value; if (v >= 1 && v <= 604) { closeSheet(); go(v); } else toast('اكتب رقم صفحة من ١ لـ ٦٠٤'); };
  fill(tab);
}

async function ayahSheet(key, rule) {
  const [s, a] = key.split(':').map(Number);
  const isFav = S.favs.list.some(f => f.s === s && f.a === a);
  const b = openSheet(`سورة ${surahName(s)} — آية ${ar(a)}`, `<div class="ayahbox" id="ayBox">…</div>
    ${rule && RULES[rule] ? `<p class="muted" style="margin:-4px 0 10px"><span class="dot" style="background:var(--r-${rule})"></span> الحرف الملوّن: <b>${RULES[rule][0]}</b> ${RULES[rule][1] ? '(' + RULES[rule][1] + ')' : ''} — ${RULES[rule][2]}</p>` : ''}
    <div class="actions">
      <button data-x="play"><svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>استمع من هنا</button>
      <button data-x="one"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4"/></svg>كرّر الآية</button>
      <button data-x="tafsir"><svg viewBox="0 0 24 24"><path d="M4 5h7a3 3 0 013 3v12a2 2 0 00-2-2H4zM20 5h-5a3 3 0 00-3 3"/></svg>التفسير</button>
      <button data-x="fav"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.3-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.7-7 10-7 10z"/></svg>${isFav ? 'شيلها من المحفوظة' : 'احفظ الآية'}</button>
      <button data-x="mark"><svg viewBox="0 0 24 24"><path d="M7 3h10v18l-5-4-5 4z"/></svg>ضع فاصل هنا</button>
      <button data-x="copy"><svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/></svg>نسخ الآية</button>
    </div><div id="tfWrap"></div>`, () => { selKey = null; markHL(); });
  let plain = '';
  try { const { lg, d } = await getTJ(s); $('#ayBox', b).innerHTML = tjHTML(d[a - 1], lg) + ` <span class="n" style="color:var(--gold)">&#x6DD;${ar(a)}</span>`; plain = plainOf(d[a - 1]); } catch (e) { $('#ayBox', b).textContent = 'تعذّر تحميل نص الآية'; }
  b.onclick = async e => {
    const x = e.target.closest('[data-x]'); if (!x) return;
    const c = x.dataset.x;
    if (c === 'play') { closeSheet(); player.start(s, a); }
    else if (c === 'one') { closeSheet(); S.prefs.rep = 0; save(['prefs']); player.start(s, a, { range: [[s, a], [s, a]] }); toast('تكرار الآية بدون توقف — اضغط ■ للإيقاف'); }
    else if (c === 'tafsir') tafsirInto($('#tfWrap', b), s, a);
    else if (c === 'fav') {
      const i = S.favs.list.findIndex(f => f.s === s && f.a === a);
      if (i > -1) { S.favs.list.splice(i, 1); toast('اتشالت من الآيات المحفوظة'); } else { S.favs.list.unshift({ s, a, t: now() }); toast('اتحفظت في الآيات المحفوظة'); }
      save(['favs']); closeSheet();
    } else if (c === 'mark') { closeSheet(); marksSheet(); }
    else if (c === 'copy') {
      try { await navigator.clipboard.writeText(`﴿${plain}﴾ [${surahName(s)}: ${ar(a)}]`); toast('اتنسخت'); } catch (er) { toast('النسخ مش متاح هنا'); }
    }
  };
}
const tfCache = new Map();
async function fetchTafsir(t, s, a) {
  const key = t.id + s + ':' + a;
  if (tfCache.has(key)) return tfCache.get(key);
  let txt;
  if (t.src === 'aqc') { const j = await getJSON(`https://api.alquran.cloud/v1/ayah/${s}:${a}/${t.ed}`); txt = j.data.text; }
  else { const j = await getJSON(`https://api.quran.com/api/v4/tafsirs/${t.ed}/by_ayah/${s}:${a}`); const doc = new DOMParser().parseFromString(j.tafsir.text, 'text/html'); doc.querySelectorAll('p,br,h2,h3').forEach(n => n.append('\n')); txt = doc.body.textContent.replace(/\n{3,}/g, '\n\n').trim(); }
  tfCache.set(key, txt); return txt;
}
async function tafsirInto(box, s, a) {
  box.innerHTML = `<div class="h3">التفسير</div><div class="seg" style="margin-bottom:8px;flex-wrap:wrap">${TAFASIR.map(t => `<button data-tf="${t.id}" class="${t.id === S.prefs.tafsir ? 'on' : ''}">${t.name}</button>`).join('')}</div><div class="tafsir" id="tfText">جارٍ التحميل…</div>`;
  const load = async () => {
    const t = TAFASIR.find(x => x.id === S.prefs.tafsir) || TAFASIR[0];
    $$('[data-tf]', box).forEach(x => x.classList.toggle('on', x.dataset.tf === t.id));
    const el = $('#tfText', box); el.textContent = 'جارٍ التحميل…';
    try { el.textContent = await fetchTafsir(t, s, a) || 'لا يوجد تفسير لهذه الآية في هذا المصدر.'; } catch (e) { el.textContent = 'تعذّر تحميل التفسير — اتأكد من الاتصال بالنت.'; }
  };
  box.onclick = e => { const t = e.target.closest('[data-tf]'); if (t) { e.stopPropagation(); S.prefs.tafsir = t.dataset.tf; save(['prefs']); load(); } };
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  load();
}

function marksSheet() {
  const b = openSheet('العلامات', '');
  const draw = () => {
    let h = `<div class="h3">الفواصل</div><p class="muted" style="margin:0 0 4px">أربع فواصل ملوّنة زي شرايط المصحف الورقي — حط الفاصل على الصفحة اللي انت فيها.</p><ul class="list">`;
    S.marks.list.forEach((m, i) => {
      h += `<li data-m="${i}"><span class="mark" style="background:${MARK_COLORS[i]}"></span><div class="li-main"><b>الفاصل ${MARK_NAMES[i]}</b><small>${m ? `صفحة ${ar(m.p)} — سورة ${esc(surahName(PAGE_AYAHS[m.p][0][0]))}` : 'فاضي'}</small></div>
        <button class="btn sm ghost" data-set="${i}">ضعه هنا</button>${m ? `<button class="btn sm" data-go="${i}">اذهب</button>` : ''}</li>`;
    });
    h += `</ul><div class="h3">الآيات المحفوظة</div>`;
    if (!S.favs.list.length) h += `<p class="muted">لسه مفيش آيات محفوظة. اضغط على أي آية واختار "احفظ الآية".</p>`;
    else h += `<ul class="list">` + S.favs.list.map((f, i) => `<li data-f="${i}"><div class="li-main"><b>سورة ${esc(surahName(f.s))} — آية ${ar(f.a)}</b><small>صفحة ${ar(pageOf(f.s, f.a))}</small></div><button class="ib" data-del="${i}" aria-label="حذف"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg></button></li>`).join('') + `</ul>`;
    b.innerHTML = h;
  };
  b.onclick = e => {
    const st = e.target.closest('[data-set]'), g = e.target.closest('[data-go]'), del = e.target.closest('[data-del]'), f = e.target.closest('li[data-f]');
    if (st) { S.marks.list[+st.dataset.set] = { p: S.pos.page, t: now() }; save(['marks']); draw(); toast('اتحط الفاصل'); }
    else if (g) { closeSheet(); go(S.marks.list[+g.dataset.go].p); }
    else if (del) { S.favs.list.splice(+del.dataset.del, 1); save(['favs']); draw(); }
    else if (f) { const x = S.favs.list[+f.dataset.f]; closeSheet(); goAyah(x.s, x.a); }
  };
  draw();
}

// ---------- search ----------
let SEARCH = null;
const norm = s => s.replace(/ٰ/g, 'ا').replace(/[ؐ-ًؚ-ٟۖ-ۭـ]/g, '').replace(/[اٱأإآء]/g, '').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ');
async function buildSearch(onProg) {
  if (SEARCH) return SEARCH;
  const out = []; let done = 0;
  await Promise.all(META.surahs.map(async (_, i) => {
    const { d } = await getTJ(i + 1);
    d.forEach((segs, j) => { const p = plainOf(segs); out.push({ s: i + 1, a: j + 1, p, n: norm(p) }); });
    onProg(++done);
  }));
  out.sort((x, y) => x.s - y.s || x.a - y.a);
  return (SEARCH = out);
}
function searchSheet() {
  const b = openSheet('البحث في القرآن', `<input type="search" id="q" placeholder="اكتب كلمة أو جزء من آية…" autocomplete="off"><p class="muted" id="qInfo">البحث بالحروف من غير تشكيل.</p><ul class="list hit" id="qRes"></ul>`);
  const q = $('#q', b); setTimeout(() => q.focus(), 50);
  let t;
  q.oninput = () => { clearTimeout(t); t = setTimeout(run, 250); };
  async function run() {
    const v = norm(q.value.trim());
    if (v.length < 2) { $('#qRes', b).innerHTML = ''; $('#qInfo', b).textContent = 'البحث بالحروف من غير تشكيل.'; return; }
    const idx = await buildSearch(n => $('#qInfo', b).textContent = `بيجهّز البحث… ${ar(n)}/١١٤`);
    const res = idx.filter(x => x.n.includes(v));
    $('#qInfo', b).textContent = res.length ? `${ar(res.length)} نتيجة${res.length > 150 ? ' (أول ١٥٠)' : ''}` : 'مفيش نتايج';
    $('#qRes', b).innerHTML = res.slice(0, 150).map(x => `<li data-s="${x.s}" data-a="${x.a}"><div class="li-main"><b>${esc(surahName(x.s))} — ${ar(x.a)}</b><small style="font-family:'Amiri Quran',serif;font-size:17px;line-height:1.9">${esc(x.p.length > 140 ? x.p.slice(0, 140) + '…' : x.p)}</small></div><div class="li-end">ص ${ar(pageOf(x.s, x.a))}</div></li>`).join('');
  }
  b.onclick = e => { const li = e.target.closest('li[data-s]'); if (li) { closeSheet(); goAyah(+li.dataset.s, +li.dataset.a); } };
}

// ---------- khatma ----------
function khatmaInfo() {
  const k = S.khatma.plan; if (!k) return null;
  const total = 604 - k.from + 1, per = Math.ceil(total / k.days);
  const day = Math.max(0, dayDiff(k.start, todayStr()));
  const reach = Math.max(k.reach || 0, k.from - 1);
  const targetEnd = Math.min(604, k.from - 1 + per * (day + 1));
  const todayFrom = Math.min(604, k.from + per * day);
  const done = reach - k.from + 1;
  return { per, day, reach, targetEnd, todayFrom, done: Math.max(0, done), total, left: Math.max(0, targetEnd - reach) };
}
function khatmaSheet() {
  const b = openSheet('الختمة والورد اليومي', '');
  const draw = () => {
    const k = S.khatma.plan, i = khatmaInfo();
    if (!k) {
      b.innerHTML = `<p class="muted">حدّد مدة الختمة، والتطبيق يحسب وردك اليومي ويتابع تقدّمك وانت بتقلّب الصفحات بالترتيب، ويتزامن على كل أجهزتك.</p>
        <label class="fld"><span>مدة الختمة</span><select id="kDays">${[7, 10, 15, 20, 30, 40, 60, 90].map(d => `<option value="${d}" ${d === 30 ? 'selected' : ''}>${ar(d)} يوم</option>`).join('')}</select></label>
        <label class="fld"><span>تبدأ من صفحة</span><input type="number" id="kFrom" min="1" max="604" value="${S.pos.page}" style="width:110px"></label>
        <div class="row"><button class="btn" id="kStart">ابدأ الختمة</button></div>`;
      return;
    }
    const pct = Math.round(i.done / i.total * 100);
    b.innerHTML = `<div class="h3">ورد النهارده (اليوم ${ar(i.day + 1)} من ${ar(k.days)})</div>
      <p style="margin:4px 0">${i.left ? `من صفحة <b>${ar(Math.max(i.reach + 1, i.todayFrom))}</b> لحد صفحة <b>${ar(i.targetEnd)}</b> — فاضل <b>${ar(i.left)}</b> صفحة` : '<b>خلّصت ورد النهارده، تقبّل الله.</b>'}</p>
      <div class="row"><button class="btn" id="kGo">${i.reach + 1 <= 604 ? 'كمّل من صفحة ' + ar(Math.min(604, i.reach + 1)) : 'الختمة خلصت'}</button><button class="btn ghost sm" id="kMark">علّم الصفحة الحالية إنها آخر حاجة قريتها</button></div>
      <div class="h3">تقدّم الختمة</div><div class="bar"><i style="width:${pct}%"></i></div>
      <p class="muted">${ar(i.done)} من ${ar(i.total)} صفحة (${ar(pct)}٪) • الورد اليومي ${ar(i.per)} صفحة • بدأت ${ar(k.start.split('-').reverse().join('/'))}</p>
      <div class="row"><button class="btn ghost sm" id="kReset">إلغاء الختمة وبدء واحدة جديدة</button></div>`;
  };
  b.onclick = e => {
    const id = e.target.id;
    if (id === 'kStart') { const from = Math.max(1, Math.min(604, +$('#kFrom', b).value || 1)); S.khatma.plan = { start: todayStr(), from, days: +$('#kDays', b).value, reach: from - 1 }; save(['khatma']); draw(); toast('بالتوفيق في الختمة'); }
    else if (id === 'kGo') { const i = khatmaInfo(); closeSheet(); go(Math.min(604, i.reach + 1)); }
    else if (id === 'kMark') { const last = Math.max(...shown); S.khatma.plan.reach = last; save(['khatma']); draw(); toast('اتسجّل'); }
    else if (id === 'kReset') { S.khatma.plan = null; save(['khatma']); draw(); }
  };
  draw();
}

// ---------- legend ----------
function legendSheet() {
  const ex = { madda_necessary: 'الٓمٓ', madda_obligatory: 'السَّمَاۤءِ', madda_permissible: 'بِمَاۤ أُنزِلَ', madda_normal: 'قَالَ', ghunnah: 'إِنَّ', ikhafa: 'مِن قَبْلِ', ikhafa_shafawi: 'تَرْمِيهِم بِحِجَارَةٍ', idgham_ghunnah: 'مَن يَقُولُ', idgham_shafawi: 'لَهُم مَّا', iqlab: 'مِنۢ بَعْدِ', idgham_wo_ghunnah: 'مِن رَّبِّهِمْ', idgham_mutajanisayn: 'قَد تَّبَيَّنَ', idgham_mutaqaribayn: 'أَلَمْ نَخْلُقكُّم', qalaqah: 'أَحَدٌ', tafkhim: 'رَبِّ', ham_wasl: 'ٱهْدِنَا', laam_shamsiyah: 'ٱلشَّمْسِ', slnt: 'أُو۟لَـٰٓئِكَ' };
  openSheet('أحكام التجويد', `<p class="muted">الألوان دي بتظهر في عرض «التجويد». اضغط على أي آية في عرض التجويد وهيظهرلك اسم الحكم الملوّن.</p><ul class="list legend">` +
    Object.entries(RULES).map(([k, [n, d, x]]) => `<li><span class="sw" style="background:var(--r-${k})"></span><div class="li-main"><b>${n}${d ? ` <small>(${d})</small>` : ''}</b><small>${x}</small></div><span class="ex" style="color:var(--r-${k})">${ex[k] || ''}</span></li>`).join('') + `</ul>`);
}

// ---------- player ----------
const player = {
  on: false, playing: false, cur: null, cnt: 0, a1: new Audio(), a2: new Audio(), act: null, bsm: false, range: null, rangeCnt: 0,
  get rec() { return RECITERS.find(r => r.id === S.prefs.reciter) || RECITERS[0]; },
  start(s, a, opt = {}) {
    this.on = true; this.range = opt.range || null; this.rangeCnt = 0; this.cnt = 0;
    $('#player').hidden = false; this.setAyah(s, a, true);
  },
  setAyah(s, a, withBsm) {
    this.cur = [s, a];
    this.bsm = withBsm && a === 1 && s !== 1 && s !== 9;
    const url = this.bsm ? audioUrl(this.rec, 1, 1) : audioUrl(this.rec, s, a);
    const el = this.act === this.a1 ? this.a2 : this.a1; // استخدم المُحمّل مسبقًا لو موجود
    const pre = [this.a1, this.a2].find(x => x.dataset.u === url);
    this.act = pre || el;
    if (!pre) { this.act.src = url; this.act.dataset.u = url; }
    this.act.playbackRate = S.prefs.speed;
    [this.a1, this.a2].forEach(x => { if (x !== this.act) x.pause(); });
    try { this.act.currentTime = 0; } catch (e) {}
    this.act.play().then(() => this.setPlaying(true)).catch(err => { if (err.name !== 'AbortError') { this.setPlaying(false); toast('اضغط تشغيل ▶ — أو اتأكد من النت'); } });
    playKey = `${s}:${a}`;
    const pg = pageOf(s, a);
    if (!shown.includes(pg)) go(pg, { s, a }); else { S.pos.s = s; S.pos.a = a; S.pos.t = now(); save(['pos']); markHL(); }
    $('#plReciter').textContent = this.rec.name;
    $('#plAyah').textContent = `${surahName(s)} — آية ${ar(a)}${this.bsm ? ' (البسملة)' : ''}`;
    this.media();
    this.preload();
  },
  nextKey() {
    let [s, a] = this.cur;
    if (this.range) {
      const [f, t] = this.range;
      if (s === t[0] && a === t[1]) { this.rangeCnt++; const lim = S.prefs.rep; if (lim && this.rangeCnt >= lim) return null; return f.slice(); }
    }
    if (a < META.surahs[s - 1][1]) return [s, a + 1];
    if (S.prefs.stopAt === 'surah' || s === 114) return null;
    return [s + 1, 1];
  },
  preload() {
    const n = this.bsm ? this.cur : this.nextKey(); if (!n) return;
    const url = audioUrl(this.rec, n[0], n[1]);
    const other = this.act === this.a1 ? this.a2 : this.a1;
    if (other.dataset.u !== url) { other.src = url; other.dataset.u = url; other.preload = 'auto'; try { other.load(); } catch (e) {} }
  },
  ended() {
    if (this.bsm) { this.setAyah(this.cur[0], this.cur[1], false); return; }
    if (!this.range) { this.cnt++; const rep = S.prefs.rep || Infinity; if (this.cnt < rep) { this.setAyah(...this.cur, false); return; } }
    this.cnt = 0;
    const prevS = this.cur[0];
    const n = this.nextKey();
    if (!n) { this.stop(); toast('انتهت التلاوة'); return; }
    if (S.prefs.stopAt === 'page' && pageOf(...n) !== pageOf(...this.cur)) { this.stop(); toast('انتهت الصفحة'); return; }
    if (S.prefs.stopAt === 'juz' && juzOf(...n) !== juzOf(...this.cur)) { this.stop(); toast('انتهى الجزء'); return; }
    this.setAyah(n[0], n[1], n[0] !== prevS || (this.range && n[0] === this.range[0][0] && n[1] === this.range[0][1] && n[1] === 1));
  },
  toggle() { if (!this.act) return; if (this.act.paused) { this.act.play().then(() => this.setPlaying(true)).catch(() => {}); } else { this.act.pause(); this.setPlaying(false); } },
  stop() { this.on = false; [this.a1, this.a2].forEach(x => { x.pause(); x.removeAttribute('src'); x.dataset.u = ''; try { x.load(); } catch (e) {} }); this.act = null; this.setPlaying(false); $('#player').hidden = true; playKey = null; markHL(); },
  skip(d) {
    if (!this.cur) return; let [s, a] = this.cur;
    if (d > 0) { if (a < META.surahs[s - 1][1]) a++; else if (s < 114) { s++; a = 1; } }
    else { if (a > 1) a--; else if (s > 1) { s--; a = META.surahs[s - 1][1]; } }
    this.cnt = 0; this.setAyah(s, a, d > 0 && a === 1);
  },
  setPlaying(v) {
    this.playing = v;
    $('#plIcon').innerHTML = v ? '<rect x="7" y="5" width="3.5" height="14" rx="1"/><rect x="13.5" y="5" width="3.5" height="14" rx="1"/>' : '<path d="M8 5l11 7-11 7z"/>';
    $('#plPlay').setAttribute('aria-label', v ? 'إيقاف مؤقت' : 'تشغيل');
    $('[data-act=play] span').textContent = this.on ? (v ? 'إيقاف مؤقت' : 'تشغيل') : 'استماع';
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = v ? 'playing' : 'paused';
  },
  media() {
    if (!('mediaSession' in navigator)) return;
    const [s, a] = this.cur;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: `سورة ${surahName(s)} — آية ${a}`, artist: this.rec.name, album: 'المصحف المرتل', artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
      navigator.mediaSession.setActionHandler('play', () => this.toggle());
      navigator.mediaSession.setActionHandler('pause', () => this.toggle());
      navigator.mediaSession.setActionHandler('nexttrack', () => this.skip(1));
      navigator.mediaSession.setActionHandler('previoustrack', () => this.skip(-1));
    } catch (e) {}
  }
};
[player.a1, player.a2].forEach(x => {
  x.preload = 'auto';
  x.addEventListener('ended', () => { if (x === player.act) player.ended(); });
  x.addEventListener('error', () => { if (x === player.act && player.on && x.getAttribute('src')) { player.setPlaying(false); toast('تعذّر تحميل الصوت — اتأكد من النت'); } });
});
$('#plPlay').onclick = () => player.toggle();
$('#plStop').onclick = () => player.stop();
$('#plNext').onclick = () => player.skip(1);
$('#plPrev').onclick = () => player.skip(-1);
$('#plSettings').onclick = () => playerSheet();

function playerSheet() {
  const p = S.prefs;
  const b = openSheet('إعدادات التلاوة', `<div class="h3">القارئ — المصحف المرتل</div><ul class="list" id="recList">${RECITERS.map(r => `<li data-r="${r.id}"><div class="li-main"><b>${r.name}</b><small>مرتل — رواية حفص عن عاصم</small></div>${r.id === p.reciter ? '<span style="color:var(--gold);font-weight:700">✓</span>' : ''}</li>`).join('')}</ul>
    <label class="fld"><span>تكرار كل آية</span><select id="pRep">${[[1, 'مرة واحدة'], [2, 'مرتين'], [3, '٣ مرات'], [5, '٥ مرات'], [10, '١٠ مرات'], [0, 'بدون توقف']].map(([v, t]) => `<option value="${v}" ${+p.rep === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label class="fld"><span>السرعة</span><select id="pSpeed">${[0.75, 0.9, 1, 1.15, 1.25, 1.5].map(v => `<option value="${v}" ${+p.speed === v ? 'selected' : ''}>${ar(v)}×</option>`).join('')}</select></label>
    <label class="fld"><span>التوقف عند</span><select id="pStop">${[['none', 'من غير توقف'], ['page', 'نهاية الصفحة'], ['surah', 'نهاية السورة'], ['juz', 'نهاية الجزء']].map(([v, t]) => `<option value="${v}" ${p.stopAt === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <div class="h3">تكرار مقطع (للحفظ)</div>
    <div class="row"><span>من</span><select id="rS1" style="flex:1"></select><input id="rA1" type="number" min="1" style="width:76px"><span>إلى</span><select id="rS2" style="flex:1"></select><input id="rA2" type="number" min="1" style="width:76px"></div>
    <div class="row"><button class="btn" id="rGo">شغّل المقطع</button><span class="muted">عدد مرات تكرار المقطع = إعداد «تكرار» فوق</span></div>`);
  const opts = META.surahs.map((x, i) => `<option value="${i + 1}">${ar(i + 1)}. ${esc(x[0])}</option>`).join('');
  ['#rS1', '#rS2'].forEach(id => $(id, b).innerHTML = opts);
  const c = player.cur || PAGE_AYAHS[S.pos.page][0];
  $('#rS1', b).value = c[0]; $('#rA1', b).value = c[1]; $('#rS2', b).value = c[0]; $('#rA2', b).value = Math.min(META.surahs[c[0] - 1][1], c[1] + 4);
  b.onclick = e => {
    const li = e.target.closest('li[data-r]');
    if (li) { p.reciter = li.dataset.r; save(['prefs']); if (player.on && player.cur) { player.a1.dataset.u = player.a2.dataset.u = ''; player.setAyah(...player.cur, false); } playerSheet(); }
    if (e.target.id === 'rGo') {
      const s1 = +$('#rS1', b).value, s2 = +$('#rS2', b).value;
      const a1 = Math.max(1, Math.min(META.surahs[s1 - 1][1], +$('#rA1', b).value || 1)), a2 = Math.max(1, Math.min(META.surahs[s2 - 1][1], +$('#rA2', b).value || 1));
      if (gIndex(s2, a2) < gIndex(s1, a1)) { toast('نهاية المقطع لازم تكون بعد بدايته'); return; }
      closeSheet(); player.start(s1, a1, { range: [[s1, a1], [s2, a2]] });
    }
  };
  b.onchange = e => {
    if (e.target.id === 'pRep') p.rep = +e.target.value;
    if (e.target.id === 'pSpeed') { p.speed = +e.target.value; [player.a1, player.a2].forEach(x => x.playbackRate = p.speed); }
    if (e.target.id === 'pStop') p.stopAt = e.target.value;
    save(['prefs']);
  };
}

// ---------- more / settings ----------
function moreSheet() {
  const p = S.prefs, u = syncApi && syncApi.user();
  const b = openSheet('المزيد', `
    <div class="actions" style="margin-bottom:6px">
      <button data-x="khatma"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></svg>الختمة والورد</button>
      <button data-x="legend"><svg viewBox="0 0 24 24"><circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><circle cx="12" cy="16" r="3"/></svg>أحكام التجويد</button>
      <button data-x="player"><svg viewBox="0 0 24 24"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg>القارئ والتكرار</button>
      <button data-x="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>البحث</button>
    </div>
    <div class="h3">المزامنة بين الأجهزة</div>
    <div class="acct" id="acct"></div>
    <div class="h3">العرض</div>
    <label class="fld"><span>الخلفية</span><span class="seg" id="thSeg">${[['light', 'فاتح'], ['sepia', 'ورقي'], ['dark', 'ليلي'], ['auto', 'تلقائي']].map(([v, t]) => `<button data-th="${v}" class="${p.theme === v ? 'on' : ''}">${t}</button>`).join('')}</span></label>
    <label class="fld"><span>طريقة العرض</span><span class="seg">${[['mushaf', 'المصحف'], ['tajweed', 'التجويد']].map(([v, t]) => `<button data-md="${v}" class="${p.mode === v ? 'on' : ''}">${t}</button>`).join('')}</span></label>
    <label class="fld"><span>حجم خط التجويد</span><span class="seg"><button data-fs="-2">أ−</button><button disabled>${ar(p.tjfs)}</button><button data-fs="2">أ+</button></span></label>
    <label class="fld"><span>صفحتين جنب بعض (التابلت واللاب بالعرض)</span><select id="spSel"><option value="auto" ${p.spread === 'auto' ? 'selected' : ''}>تلقائي</option><option value="off" ${p.spread === 'off' ? 'selected' : ''}>صفحة واحدة</option></select></label>
    <label class="fld"><span>الشاشة متطفيش وانا بقرأ</span><input type="checkbox" id="wakeCb" ${p.wake ? 'checked' : ''} style="width:24px;min-height:24px"></label>
    <div class="h3">بدون إنترنت</div>
    <p class="muted" style="margin:0 0 6px">نزّل صفحات المصحف وخطوطه مرة واحدة (حوالي ٤٠ ميجا) عشان القراءة تشتغل من غير نت. التلاوة والتفسير محتاجين نت.</p>
    <div class="row"><button class="btn ghost" id="dlAll">تنزيل المصحف للقراءة بدون نت</button><span class="muted" id="dlInfo"></span></div>
    <div class="h3">عن التطبيق</div>
    <p class="muted">رسم الصفحات بخط مصحف المدينة (QCF4 — مجمع الملك فهد). نص التجويد من بيانات Quran.com. التلاوات من EveryAyah. التفاسير من AlQuran.cloud وQuran.com.</p>`);
  drawAcct();
  b.onclick = async e => {
    const x = e.target.closest('[data-x]');
    if (x) { const c = x.dataset.x; if (c === 'khatma') khatmaSheet(); else if (c === 'legend') legendSheet(); else if (c === 'player') playerSheet(); else if (c === 'search') searchSheet(); return; }
    const th = e.target.closest('[data-th]'); if (th) { p.theme = th.dataset.th; save(['prefs']); applyTheme(); moreSheet(); return; }
    const md = e.target.closest('[data-md]'); if (md) { p.mode = md.dataset.md; save(['prefs']); applyTheme(); render(); moreSheet(); return; }
    const fs = e.target.closest('[data-fs]'); if (fs) { p.tjfs = Math.max(18, Math.min(44, p.tjfs + +fs.dataset.fs)); save(['prefs']); applyTheme(); moreSheet(); return; }
    if (e.target.id === 'dlAll') downloadAll($('#dlInfo', b));
    const ac = e.target.closest('[data-acct]');
    if (ac) {
      const a = ac.dataset.acct;
      if (a === 'in') { try { await syncApi.signIn(); } catch (er) { toast('تعذّر تسجيل الدخول: ' + (er.code || er.message)); } }
      if (a === 'out') { await syncApi.signOut(); drawAcct(); }
      if (a === 'now') { pushSync(); toast('اتزامن'); }
    }
  };
  b.onchange = e => {
    if (e.target.id === 'spSel') { p.spread = e.target.value; save(['prefs']); render(); }
    if (e.target.id === 'wakeCb') { p.wake = e.target.checked; save(['prefs']); wake(); }
  };
}
let syncState = 'off', syncTime = 0;
function setSyncStatus(st) { syncState = st; if (st === 'ok') syncTime = now(); drawAcct(); }
function drawAcct() {
  const el = $('#acct'); if (!el) return;
  if (!syncApi) { el.innerHTML = `<span class="dot"></span><div class="li-main"><b>المزامنة لسه مش متفعّلة</b><small class="muted">${syncState === 'nocfg' ? 'محتاجة إعداد Firebase مرة واحدة.' : 'جاري التجهيز…'} القراءة والعلامات متسجلة على الجهاز ده.</small></div>`; return; }
  const u = syncApi.user();
  if (!u) { el.innerHTML = `<span class="dot"></span><div class="li-main"><b>سجّل دخول بحساب جوجل</b><small class="muted">عشان مكانك وعلاماتك وختمتك يتنقلوا بين الموبايل والتابلت واللاب.</small></div><button class="btn sm" data-acct="in">دخول بجوجل</button>`; return; }
  el.innerHTML = `${u.photoURL ? `<img src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer">` : ''}<div class="li-main"><b>${esc(u.displayName || u.email)}</b><small class="muted"><span class="dot ${syncState === 'ok' ? 'ok' : syncState === 'err' ? 'err' : ''}"></span> ${syncState === 'ok' ? 'متزامن' + (syncTime ? ' — ' + new Date(syncTime).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : '') : syncState === 'err' ? 'فيه مشكلة في المزامنة' : 'بيتزامن…'} • ${esc(u.email || '')}</small></div><button class="btn sm ghost" data-acct="out">خروج</button>`;
}
async function downloadAll(info) {
  info.textContent = 'بيبدأ…';
  try {
    for (let p = 1; p <= 604; p++) { await getPage(p); if (p % 20 === 0) info.textContent = `الصفحات ${ar(p)}/٦٠٤`; }
    const fonts = new Set(); for (let p = 1; p <= 604; p++) { const d = await getPage(p); fonts.add(d.f); }
    fonts.add('QCF4_QBSML'); let i = 0;
    for (const f of fonts) { await loadFont(f); info.textContent = `الخطوط ${ar(++i)}/${ar(fonts.size)}`; }
    for (let s = 1; s <= 114; s++) await getTJ(s);
    info.textContent = 'تم — المصحف متاح بدون نت ✓';
  } catch (e) { info.textContent = 'وقف التنزيل — جرّب تاني لما النت يرجع'; }
}
let wl = null;
async function wake() {
  try { if (S.prefs.wake && document.visibilityState === 'visible' && 'wakeLock' in navigator) { wl = await navigator.wakeLock.request('screen'); } else if (wl) { await wl.release(); wl = null; } } catch (e) {}
}

// ---------- sync ----------
let visibleAt = now();
function onRemote(d) {
  if (!d) { pushSync(); return; }
  let changed = false, posJump = null;
  for (const k of ['marks', 'favs', 'khatma', 'prefs']) if (d[k] && (d[k].t || 0) > (S[k].t || 0)) { S[k] = Object.assign({}, DEF[k], d[k]); changed = true; }
  if (d.pos && (d.pos.t || 0) > (S.pos.t || 0) && d.pos.dev !== DEV) posJump = d.pos;
  const localNewer = ['pos', 'marks', 'favs', 'khatma', 'prefs'].some(k => (S[k].t || 0) > ((d[k] && d[k].t) || 0));
  if (changed) { try { localStorage.setItem('mushafi.v1', JSON.stringify(S)); } catch (e) {} applyTheme(); }
  if (posJump) {
    const fresh = now() - visibleAt < 15000 && now() - lastNav > 3000 && !player.on;
    if (fresh) { S.pos = posJump; save([]); render(); toast(`كمّلت من مكانك على الجهاز التاني — صفحة ${ar(posJump.page)}`, 3200); }
    else showSyncToast(posJump);
  } else if (changed) render();
  if (localNewer) pushSync();
  setSyncStatus('ok');
}
function showSyncToast(pos) {
  const t = $('#syncToast');
  t.innerHTML = `<span>وصلت لصفحة ${ar(pos.page)} على جهاز تاني</span><button>روح لها</button>`;
  t.hidden = false;
  t.querySelector('button').onclick = () => { t.hidden = true; S.pos = pos; save([]); render(); };
  setTimeout(() => t.hidden = true, 9000);
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { visibleAt = now(); wake(); if (syncApi && syncApi.refresh) syncApi.refresh(); }
  else { clearTimeout(pushTimer); pushSync(); }
});
async function startSync() {
  try {
    const m = await import('./sync.js?v=2');
    syncApi = await m.initSync({ onRemote, onStatus: st => { if (st === 'nocfg') { syncApi = null; } setSyncStatus(st); } });
    drawAcct();
  } catch (e) { syncState = 'err'; console.warn('sync', e); }
}

// ---------- boot ----------
(async () => {
  applyTheme();
  try { META = await getJSON('data/meta.json'); }
  catch (e) { spread.innerHTML = '<div class="loading">تعذّر تحميل التطبيق — اتأكد من النت وافتحه تاني.</div>'; return; }
  PAGE_AYAHS = Array.from({ length: 605 }, () => []);
  META.ap.forEach((arr, si) => arr.forEach((p, ai) => PAGE_AYAHS[p].push([si + 1, ai + 1])));
  const h = location.hash.match(/^#p(\d+)$/); if (h) S.pos.page = +h[1];
  render();
  setTimeout(() => app.classList.remove('chrome'), 2500);
  wake();
  startSync();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
}
