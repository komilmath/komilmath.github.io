// Routing and clicks.
const UI = { bank: { dom: 'all', topic: 'all', lv: 'all', st: 'all', n: 10 }, words: { t: 0, i: 0, flip: false, all: false, q: '' }, lesson: {}, onlyWrong: false, terms: false, hideClock: false };
let after = null, shownRoute = null;
const route = () => location.hash.slice(1) || 'home';
function render() {
  let r = route();
  if (!USER && r !== 'home' && r !== 'signin') { after = r; r = 'signin'; history.replaceState(null, '', '#signin'); }
  if (USER && r === 'signin') return enter();
  if (!USER && r === 'home') after = null;
  if (USER && !USER.teacher && /^(students|student|check)\b/.test(r)) r = 'dashboard';
  const [name, ...rest] = r.split('-'), arg = rest.join('-'), v = $('#view');
  const y = scrollY, same = shownRoute === r;
  document.body.className = name === 'home' || name === 'signin' ? 'at-home' : name === 'run' ? 'at-run' : 'at-app';
  if (name === 'home') { v.innerHTML = landing(); weekCard(); climb(); tryQ(); const im = $('.hero .scene'); im.complete ? placeDot() : im.onload = placeDot; }
  else if (name === 'signin') v.innerHTML = signInPage();
  else if (name === 'run') paintRun(v);
  else v.innerHTML = (VIEWS[name] || VIEWS.dashboard)(name === 'topic' ? +arg : arg);
  shownRoute = r; if (same) scrollTo(0, y); else { scrollTo(0, 0); if (name !== 'home') v.focus({ preventScroll: true }); }
}
const signIn = () => { if (USER) return enter(); route() === 'signin' ? render() : location.hash = 'signin'; };
function signInPage() {
  const g = Auth.live ? '<img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" width="20" height="20">' : ICON.go;
  return `<section class="signin"><img class="bg" src="img/stairs.svg" alt="A stone staircase rising out of still water toward the moon at dusk, its steps marked 400 to 800">
  <div class="veil" aria-hidden="true"></div>
  <header><a class="brand" href="#home">${LOGO}</a><nav aria-label="Pages"><a href="#course">Course</a><a href="#tests">Tests</a><a href="#words">Words</a><a href="#home">${ICON.back} Home</a></nav></header>
  <div class="ask"><small class="eyebrow">SAT Math · from zero to 700+</small><h1>Your next step<br>is <em>waiting.</em></h1><p>Sign in to open your course, your homework and your results.</p>
    ${Auth.failed ? '<p class="warn">Google sign-in could not load. Check your connection and refresh the page.</p>' : ''}
    <button class="google" data-act="google" ${Auth.failed ? 'disabled' : ''}><i>${g}</i><span>Continue with Google</span></button></div>
  <footer><p class="fine">New here? The same button creates your account. Your teacher can see your progress.</p><span class="goal"><b>700+</b>January to May</span></footer></section>`;
}
function enter() {
  closeModal(); const to = after || (USER.teacher ? 'students' : 'dashboard'); after = null;
  if (to.startsWith('open:')) { history.replaceState(null, '', '#tests'); render(); intro(to.slice(5)); }
  else { history.replaceState(null, '', '#' + to); render(); }
}
const need = to => { after = to; USER ? enter() : signIn(); };
const jump = id => { const go = () => $('#' + id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); if (route() !== 'home') { location.hash = 'home'; setTimeout(go, 80); } else go(); };
const card = d => { const w = UI.words, l = deck(w.t).filter(x => !S.known[x.k]); w.flip = false; if (d) { const c = l[w.i % l.length]; S.known[c.k] = 1; touch(); save(); } else w.i++; render(); };

const ACT = {
  enter: () => need(''), 'enter-tests': () => need('tests'), 'enter-diagnostic': () => need('open:diagnostic'),
  'hero-next': () => { heroWeek = heroWeek % 16 + 1; weekCard(); }, 'hero-prev': () => { heroWeek = (heroWeek + 14) % 16 + 1; weekCard(); },
  async google() {
    if (!Auth.live) return modal(`<h2>Google sign-in is waiting for your domain</h2><p>The button is built. Google only allows it on a website address you own, so it turns on after you publish the site and paste your Firebase keys (steps are in the README file).</p><p>Until then you can look around as a student or as the teacher. Student progress stays in this browser, and the teacher page shows sample students.</p><div class="row"><button class="pill dark" data-act="preview"><span>Open the preview</span><b>${ICON.go}</b></button><button class="pill line" data-act="preview-teacher"><span>Teacher preview</span><b>${ICON.go}</b></button></div>`);
    try { await Auth.signIn(); } catch (e) { if (!/popup-closed|cancelled/.test(e.code || '')) toast(/popup-blocked/.test(e.code || '') ? 'Your browser blocked the Google window. Allow pop-ups for this site and try again.' : 'Google sign-in did not finish. Please try again.'); }
  },
  preview: () => { Auth.openPreview(false); enter(); }, 'preview-teacher': () => { Auth.openPreview(true); after = 'students'; TT.list = null; enter(); },
  async signout() { history.replaceState(null, '', '#home'); after = null; await Auth.signOut(); R = null; TT.list = null; UI.words.i = 0; location.hash = 'home'; render(); },
  close: closeModal, resume: () => { R = S.run; location.hash = 'run'; }, startbank: () => begin('Question bank practice', shuffle(bankPool()).slice(0, UI.bank.n).map(q => q.id)),
  fix: () => begin('Fix my mistakes', shuffle(C.q.filter(q => S.ans[q.id] && !S.ans[q.id].ok)).slice(0, 10).map(q => q.id)),
  allq: () => { UI.onlyWrong = false; render(); }, wrongq: () => { UI.onlyWrong = true; render(); },
  flip: () => { UI.words.flip = !UI.words.flip; render(); }, know: () => card(1), again: () => card(0), wreset: () => { deck(UI.words.t).forEach(x => delete S.known[x.k]); save(); render(); },
  wquiz: () => wquiz(UI.words.t), wqnext: () => { WQ.i++; WQ.picked = null; wqShow(); },
  calc: toggleCalc,
  leave: () => { persist(); location.hash = timed() ? 'tests' : 'dashboard'; }, clock: () => { UI.hideClock = !UI.hideClock; $('#clock').classList.toggle('hid', UI.hideClock); }, formulas, map,
  mark: () => { const id = R.q[R.i]; S.marks[id] ? delete S.marks[id] : S.marks[id] = 1; persist(); render(); },
  prev: () => { R.i--; persist(); render(); scrollTo(0, 0); }, next: () => { R.i++; persist(); render(); scrollTo(0, 0); }, submit: trySubmit, finish, endmod1: () => endModule1(), mod2: () => startModule2(),
  check: () => { const q = QBY[R.q[R.i]]; R.shown[q.id] = 1; record(q, R.a[q.id]); persist(); render(); }
};
function begin(title, ids) { if (!ids.length) return toast('No questions to practice yet.'); if (S.run && S.run.left != null) return modal(`<h2>You have an unfinished test</h2><p>“${esc(S.run.title)}” is saved. Starting this practice will discard it.</p><div class="row"><button class="pill dark" data-act="resume"><span>Continue the test</span><b>${ICON.go}</b></button><button class="link" data-act="force">Discard and practice</button></div>`), ACT.force = () => { closeModal(); R = null; startSet(title, ids); }; startSet(title, ids); }

document.addEventListener('click', e => {
  const b = e.target.closest('button,a,[data-act]'); if (!b) return; const D = b.dataset;
  if (D.jump) { e.preventDefault(); return jump(D.jump); }
  if (D.act) { const a = D.act, x = a.indexOf('-'), arg = a.slice(x + 1);
    if (ACT[a]) return ACT[a]();
    if (a.startsWith('open-')) return intro(arg);
    if (a.startsWith('go-')) { closeModal(); return startTest(arg); }
    if (a.startsWith('one-')) return begin('Question of the day', [arg]);
    if (a.startsWith('topicset-')) { const l = C.q.filter(q => q.h === +arg), fresh = l.filter(q => !S.ans[q.id]?.ok); return begin(C.themes[arg - 1].title, shuffle(fresh.length ? fresh : l).slice(0, 5).map(q => q.id)); }
    if (a.startsWith('cards-')) { UI.words = { ...UI.words, t: +arg, i: 0, flip: false }; location.hash = 'words'; return; }
    if (a.startsWith('topicgo-')) { location.hash = 'topic-' + arg; return; }
    if (a.startsWith('hwset-')) { const h = HW.find(x => x.id === arg), l = C.q.filter(q => q.h === h.ref && !(S.ans[q.id]?.at >= h.at)); return begin(hwTitle(h), shuffle(l).slice(0, h.n - hwState(h).have).map(q => q.id)); }
    if (a.startsWith('delhw-')) return askDel(arg);
    if (a.startsWith('dropw-')) return dropHw(arg);
    if (a.startsWith('redo-')) { const t = S.attempts.find(x => x.k === arg); return begin(`${t.title}: mistakes`, t.q.filter((_, i) => !t.r[i])); }
  }
  if (D.week) { climbWeek = +D.week; return climb(); }
  if (D.try != null) { tryPick = D.try || null; return tryQ(); }
  if (D.lesson) { const [n, i] = D.lesson.split('-'); UI.lesson[n] = +i; return render(); }
  if (D.done) { const [n, i] = D.done.split('-').map(Number), t = C.themes[n - 1]; S.lessons[D.done] = Date.now(); touch(); UI.lesson[n] = Math.min(i + 1, t.lessons.length - 1); save(); render(); $('.lesson .card')?.scrollIntoView({ block: 'start' }); return; }
  if (D.f) { const [k, v] = D.f.split(':'); UI.bank[k] = k === 'n' ? +v : v; if (k === 'dom') UI.bank.topic = 'all'; return render(); }
  if (D.pick) { const id = R.q[R.i]; R.a[id] = R.a[id] === D.pick ? '' : D.pick; R.x[id] = (R.x[id] || []).filter(l => l !== D.pick); persist(); return render(); }
  if (D.cut) { const id = R.q[R.i], l = R.x[id] || []; R.x[id] = l.includes(D.cut) ? l.filter(x => x !== D.cut) : [...l, D.cut]; if (R.a[id] === D.cut) R.a[id] = ''; persist(); return render(); }
  if (D.goto) { R.i = +D.goto; closeModal(); persist(); return render(); }
  if (D.wq != null) { const x = WQ.l[WQ.i]; WQ.picked = +D.wq; if (x.o[WQ.picked] === x.c.uz) { WQ.ok++; S.known[x.c.k] = 1; } else delete S.known[x.c.k]; save(); return wqShow(); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'spr') { R.a[R.q[R.i]] = e.target.value.trim(); persist(); const c = $('[data-act=check]'); if (c) c.disabled = !e.target.value.trim(); }
  if (e.target.id === 'tfind') { TT.q = e.target.value; $('#tlist').innerHTML = studentRows(); }
  if (e.target.id === 'wsearch') { UI.words.q = e.target.value; const k = UI.words.q.trim().toLowerCase(); $('#wlist').innerHTML = wordList(k ? deck(0).filter(x => (x.en + ' ' + x.uz + ' ' + x.ru).toLowerCase().includes(k)) : deck(UI.words.t)); }
});
document.addEventListener('change', e => {
  if (e.target.id === 'tsort') { TT.sort = e.target.value; render(); }
  if (/^hw(kind|due)$/.test(e.target.id)) hwForm();
  if (e.target.id === 'topic') { UI.bank.topic = e.target.value; render(); }
  if (e.target.id === 'wt') { UI.words = { ...UI.words, t: +e.target.value, i: 0, flip: false }; render(); }
});
document.addEventListener('toggle', e => { if (e.target.matches?.('.tr')) UI.terms = e.target.open; }, true);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('.modal')) return closeModal();
  if (e.key === 'Tab' && $('.modal')) { const f = $$('button:not(:disabled),a,summary,input', $('.modal')); if (!f.length) return; const a = f[0], z = f.at(-1);
    if (e.shiftKey && (document.activeElement === a || document.activeElement === $('.modal'))) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  if (e.target.closest?.('.calc')) return;
  if (route() !== 'run' || $('.modal') || !R || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.id === 'spr') { if (e.key === 'Enter') ($('[data-act=check]') || $('[data-act=next]'))?.click(); return; }
  const L = e.key.toUpperCase(); if ('ABCD'.includes(L) && L.length === 1) $(`[data-pick=${L}]`)?.click();
  if (e.key === 'ArrowRight') $('[data-act=next]')?.click(); if (e.key === 'ArrowLeft') $('[data-act=prev]')?.click();
});
addEventListener('hashchange', () => { closeModal(); render(); });
addEventListener('resize', placeDot);
addEventListener('pagehide', () => { if (R && USER) { S.run = R; local.set(userKey(), S); } });
Object.assign(VIEWS, TEACH); Object.assign(ACT, TACT);
Auth.init(() => { render(); });
