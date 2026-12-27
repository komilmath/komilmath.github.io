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
  ${t.terms ? `<details><summary>Key words in this test</summary><dl class="gloss">${t.terms.map(w => `<div><dt>${esc(w[0])}</dt><dd lang="uz">${esc(w[1])}</dd></div>`).join('')}</dl></details>` : ''}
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
      ${q.w ? `<details class="tr" ${UI.terms ? 'open' : ''}><summary>Translate key words</summary><dl class="gloss">${q.w.map(w => `<div><dt>${esc(w[0])}</dt><dd lang="uz">${esc(w[1])}</dd></div>`).join('')}</dl></details>` : ''}</section>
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
const FORMULAS = [['Circle', 'A = πr²', 'C = 2πr'], ['Rectangle', 'A = lw'], ['Triangle', 'A = (1/2)bh'], ['Right triangle', 'c² = a² + b²'], ['30°-60°-90° triangle', 'sides x, x√3, 2x'], ['45°-45°-90° triangle', 'sides s, s, s√2'], ['Box', 'V = lwh'], ['Cylinder', 'V = πr²h'], ['Sphere', 'V = (4/3)πr³'], ['Cone', 'V = (1/3)πr²h'], ['Pyramid', 'V = (1/3)lwh']];
const formulas = () => modal(`<h2>Formulas</h2><dl class="forms">${FORMULAS.map(f => `<div><dt>${f[0]}</dt>${f.slice(1).map(x => `<dd>${m(x)}</dd>`).join('')}</div>`).join('')}</dl><p>A circle has 360 degrees, or 2π radians. The angles of a triangle add up to 180 degrees.</p><button class="link" data-act="close">Close</button>`);

// ---------- word quiz ----------
let WQ = null;
function wquiz(n) {
  const all = deck(n), pick = shuffle(all.filter(x => !S.known[x.k])).concat(shuffle(all.filter(x => S.known[x.k]))).slice(0, 10);
  WQ = { i: 0, ok: 0, picked: null, l: pick.map(c => { const wrong = [...new Set(shuffle(deck(0)).map(x => x.uz))].filter(u => u !== c.uz).slice(0, 3); return { c, o: shuffle([c.uz, ...wrong]) }; }) }; wqShow();
}
function wqShow() {
  if (WQ.i >= WQ.l.length) return modal(`<h2>${WQ.ok} of ${WQ.l.length} correct</h2><p>${WQ.ok === WQ.l.length ? 'Those words are now marked as known.' : 'The words you missed stay in your deck.'}</p><div class="row"><button class="pill dark" data-act="wquiz"><span>Another 10</span><b>${ICON.go}</b></button><button class="link" data-act="close">Done</button></div>`);
  const x = WQ.l[WQ.i], p = WQ.picked;
  modal(`<p>Word ${WQ.i + 1} of ${WQ.l.length}</p><h2>${m(x.c.en)}</h2><ul class="opts small" lang="uz">${x.o.map((o, i) => `<li class="${p != null ? o === x.c.uz ? 'ok' : i === p ? 'no' : '' : ''}"><button data-wq="${i}" ${p != null ? 'disabled' : ''}><b>${'ABCD'[i]}</b><span>${m(o)}</span></button></li>`).join('')}</ul>${p != null ? `<button class="pill dark" data-act="wqnext"><span>Next</span><b>${ICON.go}</b></button>` : ''}`);
}

// ---------- dialogs ----------
let lastFocus = null;
function modal(html) {
  if (!$('.modal')) lastFocus = document.activeElement;
  $('#layer').innerHTML = `<div class="shade" data-act="close"></div><div class="modal" role="dialog" aria-modal="true" tabindex="-1"><button class="round x" data-act="close" aria-label="Close">${ICON.close}</button>${html}</div>`;
  $('.modal').focus();
}
function closeModal() { $('#layer').innerHTML = ''; lastFocus?.isConnected && lastFocus.focus(); }
