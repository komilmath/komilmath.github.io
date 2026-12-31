// The test screen. R is the current session; it is saved after every action, so a closed tab loses nothing.
let R = null, tick = null;
const timed = () => R && R.left != null;
function startRun(o) { R = { a: {}, x: {}, i: 0, secs: 0, shown: {}, ...o }; persist(); location.hash === '#run' ? render() : location.hash = 'run'; }
const startTest = id => { const t = TESTS[id]; startRun({ id, title: t.title, q: t.q, left: (t.split ? t.min / 2 : t.min) * 60, ...(t.split && { split: t.split, mod: 1 }) }); };
// Two modules: only the questions of the current module can be opened. R.brk = the screen between the modules (clock stopped).
const lo = () => R.split && R.mod === 2 ? R.split : 0, hi = () => R.split && R.mod === 1 ? R.split : R.q.length;
const firstMod = () => !!R.split && R.mod === 1;
function endModule1() { stopClock(); closeModal(); Object.assign(R, { mod: 2, i: R.split, left: TESTS[R.id].min / 2 * 60, brk: 1 }); persist(); render(); scrollTo(0, 0); }
function startModule2() { R.brk = 0; persist(); render(); scrollTo(0, 0); }
function breakView() {
  const n = R.q.slice(0, R.split).filter(id => R.a[id]).length;
  return `<div class="run brk"><header><button class="link" data-act="leave">${ICON.back}<span>Save and leave</span></button><div class="rt"><strong>${esc(R.title)}</strong></div><div class="tools"></div></header>
  <section><h1>Module 1 is finished</h1><p>You answered ${n} of ${R.split} questions. You cannot go back to them.</p><p>Module 2 has ${R.q.length - R.split} harder questions and a new ${TESTS[R.id].min / 2}-minute clock. The clock starts when you press the button.</p><p lang="uz">Ikkinchi modul qiyinroq. Tayyor bo‘lsangiz, boshlang.</p><button class="pill dark" data-act="mod2"><span>Start Module 2</span><b>${ICON.go}</b></button></section></div>`;
}
const startSet = (title, q) => startRun({ id: 'set', title, q, left: null });
function persist() { S.run = R; save(); }

function intro(id) {
  const t = TESTS[id], other = S.run && S.run.id !== id;
  modal(`<h2>${esc(t.title)}</h2><p>${t.split ? `Two modules, like the real SAT Math section: ${t.split} questions in ${t.min / 2} minutes, then ${t.q.length - t.split} harder questions in ${t.min / 2} minutes. After Module 1 you cannot go back to it.` : `${t.q.length} questions in ${t.min} minutes.`} The clock starts when you press Start and stops while the page is closed.</p>
  ${t.kind === 'diag' ? '<p>Work without a calculator. If you do not know an answer, leave it empty instead of guessing: this test only finds your starting point.</p><p lang="uz">Bilmasangiz, bo‘sh qoldiring. Taxmin qilmang.</p>' : '<p>A calculator is allowed on every question. For questions without options, type your answer.</p>'}
  ${t.terms ? `<details><summary>Key words in this test</summary><dl class="gloss">${t.terms.map(w => `<div><dt>${esc(w[0])}</dt><dd><span lang="uz">${esc(w[1])}</span>${ru(w[0]) ? `<span lang="ru">${esc(ru(w[0]))}</span>` : ''}</dd></div>`).join('')}</dl></details>` : ''}
  ${other ? `<p class="warn">Starting this will discard your unfinished session, “${esc(S.run.title)}”.</p>` : ''}
  <div class="row"><button class="pill dark" data-act="go-${id}"><span>Start</span><b>${ICON.go}</b></button><button class="link" data-act="close">Not now</button></div>`);
}
const clock = s => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;
let last = 0;
function startClock() {                    // one steady clock, kept running while questions change
  if (tick) return; last = Date.now();
  tick = setInterval(() => {
    const now = Date.now(), d = Math.min(5, (now - last) / 1000); last = now;
    if (!R || location.hash !== '#run') return stopClock();
    const before = Math.floor(R.secs / 5); R.secs += d; const id = R.q[R.i]; (R.t ??= {})[id] = (R.t[id] || 0) + d;
    if (timed()) {
      R.left = Math.max(0, R.left - d); const e = $('#clock');
      if (e) { e.textContent = clock(R.left); e.classList.toggle('low', R.left < 300); }
      if (R.left === 0 && firstMod()) { toast('Time is up for Module 1.'); return endModule1(); }
      if (R.left === 0) { toast('Time is up. Your answers were submitted.'); return finish(); }
    }
    if (Math.floor(R.secs / 5) !== before) { S.run = R; local.set(userKey(), S); }
  }, 500);
}
const stopClock = () => { clearInterval(tick); tick = null; };
function runView() {
  if (!R) R = S.run; if (!R) { location.hash = 'dashboard'; return ''; }
  if (R.brk) return breakView();
  const q = QBY[R.q[R.i]], a = R.a[q.id], n = hi() - lo(), practice = !timed(), shown = practice && R.shown[q.id], cut = R.x[q.id] || [];
  const done = R.q.slice(lo(), hi()).filter(k => R.a[k]).length;
  startClock();
  const calc = CALC.open && R.id !== 'diagnostic';
  return `<div class="run ${calc ? 'split' : ''}"><header><button class="link" data-act="leave">${ICON.back}<span>Save and leave</span></button><div class="rt"><strong>${esc(R.title)}${R.split ? `, Module ${R.mod}` : ''}</strong>${timed() ? `<button id="clock" class="${R.left < 300 ? 'low' : ''} ${UI.hideClock ? 'hid' : ''}" data-act="clock" aria-label="Time left. Press to hide or show">${clock(R.left)}</button>` : ''}</div>
    <div class="tools"><button data-act="formulas">Formulas</button>${R.id === 'diagnostic' ? '' : calcButton()}</div></header>
  ${R.id === 'diagnostic' ? '' : '<div id="calcslot"></div>'}<div class="work ${q.o ? '' : 'spr'}"><section><div class="qtop"><b>${R.i - lo() + 1}</b><button data-act="mark" aria-pressed="${!!S.marks[q.id]}">${ICON.mark}<span>${S.marks[q.id] ? 'Marked' : 'Mark for review'}</span></button></div>
      <div class="stem">${lines(q.s)}</div>
      ${q.w ? `<details class="tr" ${UI.terms ? 'open' : ''}><summary>Translate key words</summary><dl class="gloss">${q.w.map(w => `<div><dt>${esc(w[0])}</dt><dd><span lang="uz">${esc(w[1])}</span>${ru(w[0]) ? `<span lang="ru">${esc(ru(w[0]))}</span>` : ''}</dd></div>`).join('')}</dl></details>` : ''}</section>
    <section>${q.o ? `<ul class="opts">${q.o.map((o, j) => { const L = 'ABCD'[j], c = shown ? L === q.a ? 'ok' : L === a ? 'no' : '' : L === a ? 'sel' : ''; return `<li class="${c} ${cut.includes(L) ? 'cut' : ''}"><button data-pick="${L}" ${shown ? 'disabled' : ''} aria-pressed="${L === a}"><b>${L}</b><span>${m(o)}</span></button>${shown ? '' : `<button class="x" data-cut="${L}" aria-label="${cut.includes(L) ? 'Restore' : 'Cross out'} option ${L}" title="${cut.includes(L) ? 'Restore' : 'Cross out'}">${ICON.close}</button>`}</li>`; }).join('')}</ul>`
      : `<label class="sprl" for="spr">Your answer</label><input id="spr" inputmode="text" autocomplete="off" maxlength="9" value="${esc(a || '')}" ${shown ? 'disabled' : ''}><p class="hint">Type a number, decimal or fraction, for example 3/4 or −2.5.</p>`}
      ${shown ? `<div class="sol ${S.ans[q.id]?.ok ? 'ok' : 'no'}"><h3>${correct(q, a) ? 'Correct' : `Not this time. The answer is ${q.o ? q.a : m(q.a)}.`}</h3><div class="exp">${expl(q)}</div></div>` : ''}</section></div>
  <footer><button class="pill line" data-act="map" aria-haspopup="dialog"><span><u class="qw">Question </u>${R.i - lo() + 1} of ${n}</span><b>${ICON.bank}</b></button><div class="row">${R.i > lo() ? `<button class="round" data-act="prev" aria-label="Previous question">${ICON.back}</button>` : ''}
    ${practice && !shown ? `<button class="pill dark" data-act="check" ${a ? '' : 'disabled'}><span>Check</span><b>${ICON.check}</b></button>` : R.i < hi() - 1 ? `<button class="pill dark" data-act="next"><span>Next</span><b>${ICON.go}</b></button>` : `<button class="pill dark" data-act="submit"><span>${practice ? 'Finish' : firstMod() ? 'Finish Module 1' : 'Submit'}</span><b>${ICON.check}</b></button>`}</div></footer>
  <i class="meter prog"><u style="width:${100 * done / n}%"></u></i></div>`;
}
function map() {
  modal(`<h2>${R.split ? `Module ${R.mod} questions` : 'Questions'}</h2><div class="map">${R.q.map((id, i) => i < lo() || i >= hi() ? '' : `<button data-goto="${i}" class="${R.a[id] ? 'has' : ''} ${i === R.i ? 'cur' : ''}" aria-label="Question ${i - lo() + 1}${R.a[id] ? ', answered' : ''}${S.marks[id] ? ', marked' : ''}">${i - lo() + 1}${S.marks[id] ? `<i>${ICON.mark}</i>` : ''}</button>`).join('')}</div><p>Filled squares are answered. A bookmark means you marked it for review.</p>
  <div class="row"><button class="pill dark" data-act="submit"><span>${firstMod() ? 'Finish Module 1' : timed() ? 'Submit test' : 'Finish practice'}</span><b>${ICON.check}</b></button><button class="link" data-act="close">Back to the question</button></div>`);
}
function trySubmit() {
  const empty = R.q.slice(lo(), hi()).filter(id => !R.a[id]).length;
  if (firstMod()) return modal(`<h2>Finish Module 1?</h2><p>${empty ? `You have ${plural(empty, 'empty answer')}. There is no penalty for a wrong answer on the SAT, so an empty one never helps.` : 'All questions are answered.'} After this you cannot go back to Module 1.</p><div class="row"><button class="pill dark" data-act="endmod1"><span>Finish Module 1</span><b>${ICON.check}</b></button><button class="link" data-act="map">Check my questions</button></div>`);
  if (!timed() || !empty) return finish();
  modal(`<h2>Submit with ${plural(empty, 'empty answer')}?</h2><p>${R.id === 'diagnostic' ? 'Empty answers are fine on the diagnostic.' : 'There is no penalty for a wrong answer on the SAT, so an empty one never helps.'}</p><div class="row"><button class="pill dark" data-act="finish"><span>Submit test</span><b>${ICON.check}</b></button><button class="link" data-act="map">Check my questions</button></div>`);
}
function finish() {
  stopClock(); closeModal();
  if (!timed()) { const n = R.q.filter(id => R.shown[id]).length, ok = R.q.filter(id => R.shown[id] && correct(QBY[id], R.a[id])).length; R = S.run = null; save(true);
    if (n) toast(`${ok} of ${n} correct.`); location.hash = 'bank'; return; }
  const r = R.q.map(id => R.a[id] ? +record(QBY[id], R.a[id]) : 0), k = Date.now().toString(36);
  S.attempts.push({ k, id: R.id, title: R.title, at: Date.now(), secs: Math.round(R.secs), q: R.q, a: R.q.map(id => R.a[id] || ''), t: R.q.map(id => Math.round(R.t?.[id] || 0)), r, ok: r.reduce((x, y) => x + y, 0), total: r.length });
  R = S.run = null; UI.onlyWrong = false; save(true); location.hash = 'result-' + k;
}
// Reference sheet: drawn figures in the course colours, English and Uzbek names
const FG = (w, body) => `<svg viewBox="0 0 ${w} 100" aria-hidden="true" class="rf">${body}</svg>`;
const FT = (x, y, s, c = '') => `<text x="${x}" y="${y}" class="${c}">${s}</text>`;
const FRM = (x, y, dx, dy) => `<path class="thin" d="M${x + dx} ${y}V${y + dy}H${x}"/>`;   // right-angle mark
const FORMULAS = [
  { n: 'Circle', u: 'Aylana', f: ['A = πr²', 'C = 2πr'], g: FG(140, `<circle cx="70" cy="50" r="36" class="fill"/><path class="k" d="M70 50H106"/><circle cx="70" cy="50" r="2.6" class="dot"/>${FT(86, 44, 'r', 'kt')}`) },
  { n: 'Rectangle', u: 'To‘g‘ri to‘rtburchak', f: ['A = ℓw'], g: FG(140, `<rect x="24" y="30" width="92" height="44" class="fill"/>${FT(70, 22, 'ℓ')}${FT(124, 56, 'w')}`) },
  { n: 'Triangle', u: 'Uchburchak', f: ['A = (1/2)bh'], g: FG(140, `<path class="fill" d="M16 80H124L52 20Z"/><path class="k dash" d="M52 20V80"/>${FRM(52, 80, 7, -7)}${FT(58, 56, 'h', 'kt')}${FT(70, 96, 'b')}`) },
  { n: 'Pythagorean theorem', u: 'Pifagor teoremasi', f: ['c² = a² + b²'], g: FG(140, `<path class="fill" d="M26 82H118L26 20Z"/>${FRM(26, 82, 9, -9)}${FT(72, 97, 'a')}${FT(14, 55, 'b')}${FT(78, 46, 'c')}`) },
  { n: 'Special right triangles', u: 'Maxsus to‘g‘ri burchakli uchburchaklar', wide: 1, f: ['30°-60°-90°: x, x√3, 2x', '45°-45°-90°: s, s, s√2'],
    g: FG(260, `<path class="fill" d="M12 80H116V20Z"/>${FRM(116, 80, -8, -8)}${FT(42, 75, '30°', 'kt sm')}${FT(104, 38, '60°', 'kt sm')}${FT(56, 42, '2x')}${FT(127, 54, 'x')}${FT(64, 96, 'x√3')}
      <path class="fill" d="M162 80H222L162 20Z"/>${FRM(162, 80, 8, -8)}${FT(175, 47, '45°', 'kt sm')}${FT(199, 73, '45°', 'kt sm')}${FT(150, 54, 's')}${FT(192, 96, 's')}${FT(206, 44, 's√2')}`) },
  { v: 1, n: 'Rectangular prism', u: 'Parallelepiped', f: ['V = ℓwh'], g: FG(140, `<path class="fill" d="M22 42H92V84H22Z"/><path class="fill2" d="M22 42L44 26H114L92 42Z"/><path class="fill2" d="M92 42L114 26V68L92 84Z"/><path class="dash thin" d="M22 84L44 68H114M44 68V26"/>${FT(57, 97, 'ℓ')}${FT(110, 84, 'w')}${FT(122, 50, 'h')}`) },
  { n: 'Cylinder', u: 'Silindr', f: ['V = πr²h'], g: FG(140, `<path class="fill" d="M36 24V76A34 9 0 0 0 104 76V24"/><ellipse cx="70" cy="24" rx="34" ry="9" class="fill2"/><path class="dash thin" d="M36 76A34 9 0 0 1 104 76"/><path class="k" d="M70 24H104"/><circle cx="70" cy="24" r="2.4" class="dot"/>${FT(88, 9, 'r', 'kt')}${FT(112, 56, 'h')}`) },
  { n: 'Sphere', u: 'Shar', f: ['V = (4/3)πr³'], g: FG(140, `<circle cx="70" cy="50" r="38" class="fill"/><path class="thin" d="M32 50A38 10 0 0 0 108 50"/><path class="dash thin" d="M32 50A38 10 0 0 1 108 50"/><path class="k" d="M70 50L104 34"/><circle cx="70" cy="50" r="2.4" class="dot"/>${FT(84, 36, 'r', 'kt')}`) },
  { n: 'Cone', u: 'Konus', f: ['V = (1/3)πr²h'], g: FG(140, `<path class="fill" d="M70 12L34 80A36 9 0 0 0 106 80Z"/><path class="dash thin" d="M34 80A36 9 0 0 1 106 80"/><path class="k dash" d="M70 12V80"/><path class="k" d="M70 80H106"/>${FRM(70, 80, 6, -6)}${FT(60, 54, 'h', 'kt')}${FT(88, 96, 'r', 'kt')}`) },
  { n: 'Pyramid', u: 'Piramida', f: ['V = (1/3)ℓwh'], g: FG(140, `<path class="fill" d="M70 12L20 82H94Z"/><path class="fill2" d="M70 12L94 82L120 64Z"/><path class="dash thin" d="M20 82L46 64H120M46 64L70 12"/><path class="k dash" d="M70 12V73"/>${FT(60, 50, 'h', 'kt')}${FT(55, 97, 'ℓ')}${FT(114, 82, 'w')}`) }];
const FACTS = [['360°', 'degrees of arc in a circle', 'aylanadagi yoy gradusi'], ['2π', 'radians of arc in a circle', 'aylanadagi yoy radiani'], ['180°', 'sum of the angles of a triangle', 'uchburchak burchaklari yig‘indisi']];
const fm = x => m(x).replace(/\((<span class="fr">.*?<\/span><\/span>)\)/g, '$1');
const fcard = f => `<figure class="${f.wide ? 'wide' : ''}">${f.g}<figcaption><b>${f.n}</b><span>${f.u}</span>${f.f.map(x => `<em>${fm(x)}</em>`).join('')}</figcaption></figure>`;
const formulas = () => { const vi = FORMULAS.findIndex(f => f.v); modal(`<header class="refh"><small>Reference sheet</small><h2>Formulas</h2></header>
  <h3 class="refs">Area and triangles <span>Yuza va uchburchaklar</span></h3><div class="ref area">${FORMULAS.slice(0, vi).map(fcard).join('')}</div>
  <h3 class="refs">Volume <span>Hajm</span></h3><div class="ref vol">${FORMULAS.slice(vi).map(fcard).join('')}</div>
  <div class="facts">${FACTS.map(([a, b, c]) => `<div><strong>${a}</strong><span>${b}</span><small>${c}</small></div>`).join('')}</div>
  <button class="link" data-act="close">Close</button>`); $('.modal').classList.add('sheet'); };

// ---------- word quiz ----------
let WQ = null;
function wquiz(n) {
  const all = deck(n), pick = shuffle(all.filter(x => !S.known[x.k])).concat(shuffle(all.filter(x => S.known[x.k]))).slice(0, 10);
  WQ = { i: 0, ok: 0, picked: null, l: pick.map(c => { const seen = new Set([c.uz]), wrong = shuffle(deck(0)).filter(x => !seen.has(x.uz) && seen.add(x.uz)).slice(0, 3), all = shuffle([c, ...wrong]); return { c, o: all.map(x => x.uz), r: all.map(x => x.ru) }; }) }; wqShow();
}
function wqShow() {
  if (WQ.i >= WQ.l.length) return modal(`<h2>${WQ.ok} of ${WQ.l.length} correct</h2><p>${WQ.ok === WQ.l.length ? 'Those words are now marked as known.' : 'The words you missed stay in your deck.'}</p><div class="row"><button class="pill dark" data-act="wquiz"><span>Another 10</span><b>${ICON.go}</b></button><button class="link" data-act="close">Done</button></div>`);
  const x = WQ.l[WQ.i], p = WQ.picked;
  modal(`<p>Word ${WQ.i + 1} of ${WQ.l.length}</p><h2>${m(x.c.en)}</h2><ul class="opts small" lang="uz">${x.o.map((o, i) => `<li class="${p != null ? o === x.c.uz ? 'ok' : i === p ? 'no' : '' : ''}"><button data-wq="${i}" ${p != null ? 'disabled' : ''}><b>${'ABCD'[i]}</b><span>${m(o)}${x.r && x.r[i] ? `<small lang="ru">${m(x.r[i])}</small>` : ''}</span></button></li>`).join('')}</ul>${p != null ? `<button class="pill dark" data-act="wqnext"><span>Next</span><b>${ICON.go}</b></button>` : ''}`);
}

// ---------- dialogs ----------
let lastFocus = null;
function modal(html) {
  if (!$('.modal')) lastFocus = document.activeElement;
  $('#layer').innerHTML = `<div class="shade" data-act="close"></div><div class="modal" role="dialog" aria-modal="true" tabindex="-1"><button class="round x" data-act="close" aria-label="Close">${ICON.close}</button>${html}</div>`;
  $('.modal').focus();
}
function closeModal() { $('#layer').innerHTML = ''; lastFocus?.isConnected && lastFocus.focus(); }
