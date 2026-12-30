// Shared helpers, student progress, and Google sign-in.
const C = window.COURSE, QBY = Object.fromEntries(C.q.map(q => [q.id, q]));
const TESTS = Object.fromEntries(C.tests.map(t => [t.id, t]));
// A full test has two modules: the first t.split questions, then the rest. Attempts made before this change have one module.
const twoMods = a => !!TESTS[a.id]?.split && a.q.length > TESTS[a.id].split;
const modOf = (a, i) => twoMods(a) && i >= TESTS[a.id].split ? 2 : 1, qnum = (a, i) => modOf(a, i) === 2 ? i - TESTS[a.id].split + 1 : i + 1;
const qlabel = (a, i) => twoMods(a) ? `M${modOf(a, i)}-${qnum(a, i)}` : i + 1;
const modHead = (a, i) => twoMods(a) && (i === 0 || i === TESTS[a.id].split) ? (([x, y]) => `<h2 class="sub modh">Module ${modOf(a, i)}<small>${x} of ${y} correct</small></h2>`)(modScore(a, modOf(a, i))) : '';
const modScore = (a, n) => { const r = a.r.filter((_, i) => modOf(a, i) === n); return [r.reduce((x, y) => x + y, 0), r.length]; };
// Estimated SAT Math score by number of mistakes (wrong or empty): 0 = 800, 1 = 790, ... 7 = 720, ... 44 = 200.
// College Board does not publish an exact table for the digital SAT. Change the numbers here for a stricter or softer scale.
const SCORES = [800, 790, 780, 770, 750, 740, 730, 720, 710, 700, 690, 680, 670, 660, 650,
  640, 630, 620, 610, 600, 590, 580, 570, 550, 540, 520, 510, 490, 480, 460,
  450, 430, 410, 400, 380, 360, 340, 320, 300, 280, 260, 240, 220, 200, 200];
const satScore = a => twoMods(a) ? SCORES[a.total - a.ok] : null;      // null = not a full test, so no SAT score
const scoreNum = a => satScore(a) ? `<b>${satScore(a)}<small> / 800</small></b>` : `<b>${a.ok}<small> of ${a.total}</small></b>`;
const size = t => t.split ? `2 modules, ${t.q.length} questions, ${t.min} minutes` : `${t.q.length} questions, ${t.min} minutes`;
const DOM = { alg: 'Algebra', adv: 'Advanced Math', psda: 'Problem-Solving and Data', geo: 'Geometry and Trigonometry' };
const LEVEL = { E: 'Easy', M: 'Medium', H: '700+' };
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// Turns plain text such as x^(2/3), x⟦3x⟧, x² or (x + 1)/(x - 2) into real superscripts and stacked fractions.
const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ᵃᵇⁿᵐᵗˣ', PLAIN = '0123456789+−abnmtx';
const PAREN = '\\((?:[^()]|\\((?:[^()]|\\([^()]*\\))*\\))*\\)';
const ATOM = `(?:\\d+(?:[.,]\\d+)*π?|\\d*√(?:\\d+|${PAREN})|[a-zA-Zπ]|${PAREN})(?:⟦[^⟧]*⟧)?`;
const FRAC = new RegExp(`(?<![\\w⟧)√.])(${ATOM})\\s?/\\s?(${ATOM})(?![\\w.]\\w|\\w|⟦)`, 'g');
const strip = s => /^\(.*\)$/.test(s) && new RegExp(`^${PAREN}$`).test(s) ? s.slice(1, -1) : s;
function m(s) {
  s = esc(s)
    .replace(/\^\(([^()]*)\)/g, '⟦$1⟧').replace(/\^([\w.]+)/g, '⟦$1⟧')
    .replace(new RegExp(`[${SUPS}]+`, 'g'), t => '⟦' + [...t].map(c => PLAIN[SUPS.indexOf(c)]).join('') + '⟧')
    .replace(/⟦([^⟧]*)⟧/g, (_, x) => '⟦' + x.replace(/\//g, '∕') + '⟧')
    .replace(FRAC, (_, a, b) => `<span class="fr"><span>${strip(a)}</span><i>/</i><span>${strip(b)}</span></span>`)
    .replace(/⟦([^⟧]*)⟧/g, '<sup>$1</sup>').replace(/⟨([^⟩]*)⟩/g, '<sub>$1</sub>');
  return s;
}
const isRow = l => /^\|.*\|$/.test(l) && l.split('|').length > 3;
function lines(ls) {              // question or lesson text: paragraphs, centred equations, tables
  let out = '', tb = [];
  const flush = () => { if (!tb.length) return;
    out += '<div class="scroll"><table><tbody>' + tb.map((r, i) => '<tr>' + r.map(c => i ? `<td>${m(c)}</td>` : `<th>${m(c)}</th>`).join('') + '</tr>').join('') + '</tbody></table></div>'; tb = []; };
  ls.forEach(l => {
    if (isRow(l)) { const r = l.replace(/\*\*/g, '').split('|').slice(1, -1).map(x => x.trim()); if (tb.length && r.length !== tb[0].length) flush(); tb.push(r); return; }
    flush();
    out += !/[A-Za-z‘’]{3}/.test(l) && /[=<>≤≥]/.test(l) ? `<p class="eq">${m(l)}</p>` : `<p>${m(l)}</p>`;
  });
  flush(); return out;
}

// ---------- answers ----------
const num = s => {
  s = String(s).replace(/−/g, '-').replace(/[,$%°\s]/g, '');
  const f = s.match(/^(-?[\d.]+)\/([\d.]+)$/);
  return f ? +f[1] / +f[2] : /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? +s : NaN;
};
function correct(q, a) {
  if (a == null || a === '') return false;
  if (q.o) return a === q.a;
  const given = num(a), want = num(q.a.split(' (')[0]);
  if (Number.isNaN(given)) return false;
  if (Math.abs(given - want) < 1e-9) return true;
  const dec = (String(a).split('.')[1] || '').length;      // 13.33 is accepted for 40/3, as on the real test
  return /\//.test(q.a) && dec >= 2 && String(a).replace(/[-−]/, '').length >= 4 && Math.abs(given - want) < 10 ** -dec;
}
const answerText = q => q.o ? q.o['ABCD'.indexOf(q.a)] : q.a.split(' (')[0];

// ---------- dates ----------
const pad = n => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const START = new Date(window.SITE.courseStart + 'T00:00:00');
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const fmt = d => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const today = () => new Date(dayKey() + 'T00:00:00');
const daysToStart = () => Math.round((START - today()) / 864e5);
const EXAM = new Date(window.SITE.examDate + 'T00:00:00'), daysToExam = () => Math.round((EXAM - today()) / 864e5);
const STAGES = [
  { name: 'Foundation', from: 1, to: 4, goal: '450–520', about: 'Expressions, linear equations, systems and lines.' },
  { name: 'Algebra core', from: 5, to: 10, goal: '550–620', about: 'Percent, factoring, quadratics, functions, exponents and rational expressions.' },
  { name: 'Data and geometry', from: 11, to: 14, goal: '630–680', about: 'Statistics, probability, triangles, volume, circles and trigonometry.' },
  { name: 'Full practice', from: 15, to: 16, goal: '700+', about: 'Four timed practice tests, then work on every mistake.' }];
const SHORT = ['Exponents', 'Linear equations', 'Systems', 'Lines', 'Percent and ratio', 'Factoring', 'Quadratics', 'Parabolas', 'Exponential functions', 'Rational expressions', 'Statistics', 'Triangles', 'Volume', 'Circles'];
// Every lesson with its date (Monday to Friday) and what it covers.
const LESSONS = window.SITE.plan.map((x, i) => {
  const topic = typeof x === 'number' ? x : 0, date = addDays(START, Math.floor(i / 5) * 7 + i % 5), l = { n: i + 1, x, topic, date, week: Math.floor(i / 5) + 1 };
  if (topic) { const all = window.SITE.plan.filter(y => y === x).length, k = window.SITE.plan.slice(0, i).filter(y => y === x).length, per = Math.ceil(6 / all);
    l.title = SHORT[x - 1]; l.part = k + 1; l.parts = all; l.rules = Array.from({ length: per }, (_, j) => k * per + j).filter(j => j < C.themes[x - 1].lessons.length); }
  else l.title = x === 'start' ? 'Diagnostic test' : x === 'ready' ? 'Light review' : `Practice test ${x.slice(1)}`;
  return l;
});
const PRACTICE = { 15: [3, 4], 16: [5, 6] };
const STEPS = Array.from({ length: 16 }, (_, i) => {
  const n = i + 1, t = C.themes[i], ls = t ? LESSONS.filter(l => l.topic === n) : LESSONS.filter(l => l.x === 'P' + PRACTICE[n][0] || l.x === 'P' + PRACTICE[n][1] || (n === 16 && l.x === 'ready'));
  return { n, t, ls, title: t ? t.title : `Practice tests ${PRACTICE[n][0]} and ${PRACTICE[n][1]}`, from: ls[0].date, to: ls.at(-1).date, stage: STAGES.find(s => n >= s.from && n <= s.to) };
});
const stepNow = () => STEPS.filter(s => s.from <= today()).length;            // 0 = the first topic has not started
const nextClass = () => LESSONS.find(l => l.date >= today());
const span = s => +s.from === +s.to ? fmt(s.from) : `${fmt(s.from)} – ${fmt(s.to)}`;
const tiny = l => l.x === 'start' ? 'First test' : l.x === 'ready' ? 'Light review' : l.topic ? { 9: 'Expo.', 11: 'Stats' }[l.topic] || l.title : 'Test ' + l.x.slice(1);   // for narrow phone cells
// Calendar: one row per week, lessons of the same topic joined.
function timetable(link) {
  const rows = []; LESSONS.forEach(l => { const r = rows[l.week - 1] ??= []; const p = r.at(-1); if (p && p.x === l.x) p.len++; else r.push({ ...l, len: 1 }); });
  return `<div class="tt"><div class="tthead"><span></span>${['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(d => `<span>${d}</span>`).join('')}</div>${rows.map((r, i) => `<div class="ttrow"><b>${fmt(r[0].date)}</b>${r.map(c => { const st = c.topic ? STAGES.indexOf(STEPS[c.topic - 1].stage) : 'p', now = today() >= c.date && today() <= addDays(c.date, c.len - 1), tag = link ? `a href="${c.topic ? '#topic-' + c.topic : '#tests'}"` : 'div'; return `<${tag} class="s${st} ${now ? 'now' : ''}" style="grid-column:span ${c.len}">${c.len === 1 ? `<span class="lg">${c.title}</span><span class="sm" aria-hidden="true">${tiny(c)}</span>` : c.title}</${tag.split(' ')[0]}>`; }).join('')}</div>`).join('')}<p class="ttexam"><strong>${EXAM.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}: SAT</strong><span>Register by ${fmt(new Date(window.SITE.registerBy + 'T00:00:00'))}</span></p></div>`;
}

// ---------- progress ----------
const KEY = 'sat-komiljon-v1';
const EMPTY = () => ({ ans: {}, attempts: [], marks: {}, known: {}, lessons: {}, days: {}, active: {}, hw: {}, run: null, at: 0 });
const local = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: keep going in memory */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* nothing to remove */ } }
};
let S = EMPTY(), USER = null;
const userKey = () => KEY + ':' + (USER?.uid || 'preview');
let cloudTimer;
function save(soon) {
  S.at = Date.now(); stampHw(); local.set(userKey(), S);
  if (Auth.live && USER) { clearTimeout(cloudTimer); cloudTimer = setTimeout(() => Auth.push(S), soon ? 200 : 3000); }
}
function record(q, a) {
  const ok = correct(q, a), p = S.ans[q.id];
  S.ans[q.id] = { ok, n: (p?.n || 0) + 1, at: Date.now() };
  S.days[dayKey()] = (S.days[dayKey()] || 0) + 1;
  return ok;
}
const touch = () => { S.active[dayKey()] = 1; };          // a day with lessons or words but no questions
function streak(s = S) {
  const on = d => s.days[dayKey(d)] || s.active[dayKey(d)];
  let n = 0, d = today(); if (!on(d)) d = addDays(d, -1);
  while (on(d)) { n++; d = addDays(d, -1); } return n;
}
function stats(filter = () => true, s = S) {
  const l = C.q.filter(q => filter(q)), a = l.filter(q => s.ans[q.id]), ok = a.filter(q => s.ans[q.id].ok).length;
  return { total: l.length, done: a.length, ok, pct: a.length ? Math.round(100 * ok / a.length) : null };
}
// Joins two copies of one student's progress (two devices, or a copy made offline).
function merge(a, b) {
  if (!a || !b) return { ...EMPTY(), ...(a || b) };
  const [o, n] = (a.at || 0) > (b.at || 0) ? [b, a] : [a, b], r = { ...EMPTY(), ...n };
  r.ans = { ...o.ans }; for (const k in n.ans) if (!r.ans[k] || n.ans[k].at >= r.ans[k].at) r.ans[k] = n.ans[k];
  r.attempts = [...new Map([...(o.attempts || []), ...(n.attempts || [])].map(x => [x.k, x])).values()].sort((x, y) => x.at - y.at);
  r.days = { ...o.days }; for (const k in n.days) r.days[k] = Math.max(r.days[k] || 0, n.days[k]);
  for (const k of ['lessons', 'active', 'hw']) r[k] = { ...o[k], ...n[k] };
  return r;
}

// ---------- homework ----------
// { id, kind: 'test' | 'questions' | 'lessons', ref: test id or topic number, n: how many questions, at: when it was set, due: 'YYYY-MM-DD' }
let HW = [];
const hwTitle = h => h.kind === 'test' ? (TESTS[h.ref]?.kind === 'topic' ? `Topic test: ${TESTS[h.ref].title}` : TESTS[h.ref]?.kind === 'topic2' ? `Topic test 2: ${TESTS[h.ref].title}` : TESTS[h.ref]?.title) : h.kind === 'questions' ? `${h.n} questions: ${C.themes[h.ref - 1].title}` : `All lessons: ${C.themes[h.ref - 1].title}`;
const answered = a => a.a.filter(Boolean).length;
function hwState(h, s = S) {
  let have = 0, need = 1;
  if (h.kind === 'test') have = s.attempts.some(a => a.id === h.ref && a.at >= h.at && answered(a) >= a.total * .8) ? 1 : 0;   // a mostly empty test does not count
  else if (h.kind === 'questions') { need = h.n; have = Math.min(need, C.q.filter(q => q.h === h.ref && s.ans[q.id]?.at >= h.at).length); }
  else { need = C.themes[h.ref - 1].lessons.length; have = C.themes[h.ref - 1].lessons.filter((_, i) => s.lessons[`${h.ref}-${i}`]).length; }
  const done = have >= need, end = +addDays(new Date(h.due + 'T00:00:00'), 1), when = s.hw[h.id];
  return { have, need, done, late: done && when > end, overdue: !done && Date.now() >= end };
}
function stampHw() { HW.forEach(h => { if (!S.hw[h.id] && hwState(h).done) S.hw[h.id] = Date.now(); }); }
const validHw = h => h && /^[a-z0-9]+$/i.test(h.id) && /^\d{4}-\d\d-\d\d$/.test(h.due) && +h.at > 0 && (h.kind === 'test' ? !!TESTS[h.ref] : ['questions', 'lessons'].includes(h.kind) && !!C.themes[h.ref - 1] && (h.kind === 'lessons' || h.n > 0));

// ---------- Google sign-in (Firebase) ----------
const FB = 'https://www.gstatic.com/firebasejs/10.14.1/';
const Auth = {
  live: !!window.SITE.firebase, fb: null, synced: false,
  async init(onUser) {
    if (!this.live) { const r = local.get(KEY + ':open'); if (r) this.openPreview(r === 'teacher'); return onUser(); }
    try {
      const [app, au, fs] = await Promise.all([import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-firestore.js')]);
      const a = app.initializeApp(window.SITE.firebase);
      this.fb = { au, fs, auth: au.getAuth(a), db: fs.getFirestore(a) };
      au.onAuthStateChanged(this.fb.auth, async u => {
        if (!u) { USER = null; S = EMPTY(); HW = []; return onUser(); }
        USER = { uid: u.uid, name: u.displayName || '', email: u.email, photo: u.photoURL, teacher: false };
        S = merge(local.get(userKey()), null); this.synced = false;
        await Promise.all([
          this.pull().then(() => this.push(S)).catch(() => toast('Your saved progress could not be loaded. Check your connection, then refresh.')),
          fs.getDocs(fs.collection(this.fb.db, 'homework')).then(d => { HW = d.docs.map(x => ({ ...x.data(), id: x.id })).filter(validHw); }).catch(() => {}),
          // Only the teacher's account may read this path (see firestore.rules), so a successful read means "teacher".
          fs.getDoc(fs.doc(this.fb.db, 'teacher', 'access')).then(() => { USER.teacher = true; }).catch(() => {})]);
        onUser();
      });
    } catch { this.failed = true; onUser(); }
  },
  async pull() {
    const { fs, db } = this.fb, d = await fs.getDoc(fs.doc(db, 'students', USER.uid));
    if (d.exists()) S = merge(S, JSON.parse(d.data().progress));
    this.synced = true;
  },
  async signIn() {
    const { au, auth } = this.fb;
    const p = new au.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    await au.signInWithPopup(auth, p);
  },
  openPreview(teacher) {
    USER = { uid: 'preview', name: teacher ? 'Teacher' : '', preview: true, teacher }; S = merge(local.get(userKey()), null);
    HW = (local.get(KEY + ':hw') || []).filter(validHw); local.set(KEY + ':open', teacher ? 'teacher' : 1);
  },
  async signOut() {
    if (this.live) { clearTimeout(cloudTimer); await this.push(S); await this.fb.au.signOut(this.fb.auth); }
    else { local.del(KEY + ':open'); USER = null; S = EMPTY(); }
  },
  async push() {
    try {
      if (!this.synced) await this.pull();               // never overwrite saved progress we have not read yet
      const { fs, db } = this.fb;
      await fs.setDoc(fs.doc(db, 'students', USER.uid), { name: USER.name, email: USER.email, progress: JSON.stringify(S), updated: fs.serverTimestamp() });
    } catch { toast('Progress is saved on this device. It will sync when you are back online.'); }
  },
  // ----- teacher only; the database refuses these for everyone else -----
  async students() {
    if (!this.live) return sampleStudents();
    const { fs, db } = this.fb, d = await fs.getDocs(fs.collection(db, 'students'));
    return d.docs.filter(x => x.id !== USER.uid).map(x => cleanStudent(x.id, x.data())).filter(Boolean);
  },
  async addHw(h) {
    if (this.live) { const { fs, db } = this.fb, { id, ...rest } = h; await fs.setDoc(fs.doc(db, 'homework', id), rest); }
    HW.push(h); if (!this.live) local.set(KEY + ':hw', HW);
  },
  async delHw(id) {
    if (this.live) { const { fs, db } = this.fb; await fs.deleteDoc(fs.doc(db, 'homework', id)); }
    HW = HW.filter(h => h.id !== id); if (!this.live) local.set(KEY + ':hw', HW);
  }
};
let toastTimer;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.remove('on'), 4200); }

// ---------- icons ----------
const I = (d, x = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${x}>${d}</svg>`;
const ICON = {
  home: I('<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>'),
  climb: I('<path d="M3 20h4.5v-4.5H12V11h4.5V6.5H21"/>'),
  test: I('<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="m8.5 9 1.2 1.2L12 8M14 9.3h2M8.5 15l1.2 1.2L12 14M14 15.3h2"/>'),
  bank: I('<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>'),
  words: I('<rect x="3.5" y="6.5" width="12" height="14" rx="2.5"/><path d="M8 3.5h10A2.5 2.5 0 0 1 20.500 6v11M7 11h5M7 14.500h3"/>'),
  people: I('<circle cx="9" cy="8" r="3.500"/><path d="M3 20c0-4 2.500-6.500 6-6.500s6 2.500 6 6.500M15.500 5a3.300 3.300 0 0 1 0 6.200M17.500 14c2.300.8 3.500 3 3.500 6"/>'),
  results: I('<path d="M4 20V10M10 20V4M16 20v-8M21 20H3"/>'),
  go: I('<path d="M5 12h14M13 6l6 6-6 6"/>'), back: I('<path d="M19 12H5M11 6l-6 6 6 6"/>'), up: I('<path d="M7 17 17 7M8.500 7H17v8.500"/>'),
  mark: I('<path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/>'), close: I('<path d="m6 6 12 12M18 6 6 18"/>'), check: I('<path d="m5 12.500 4.500 4.500L19 7.500"/>'),
  clock: I('<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>'), out: I('<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 8l-4 4 4 4M6 12h9"/>')
};
// The wordmark: SAT, with a parabola as the letter A.
const LOGO = `<span class="mark"><span class="sat" aria-hidden="true">S<svg viewBox="0 0 100 100"><path d="M6 100Q50-92 94 100" fill="none" stroke="currentColor" stroke-width="10.500"/></svg>T</span><small aria-hidden="true">with Komiljon</small><span class="vh">SAT Preparation with Komiljon</span></span>`;
