// Signed-in pages: dashboard, course, topic, tests, question bank, words, results.
const NAV = [['dashboard', 'Home', 'home'], ['course', 'Course', 'climb'], ['tests', 'Tests', 'test'], ['bank', 'Bank', 'bank'], ['words', 'Words', 'words'], ['results', 'Results', 'results']];
function shell(tab, body, cls = '') {
  const n = USER.name || 'Student';
  return `<div class="app ${cls}">
  <header class="bar"><a class="brand" href="#dashboard">${LOGO}</a>
    <div class="who">${USER.preview ? '<span class="chip">Preview</span>' : ''}${USER.photo ? `<img src="${esc(USER.photo)}" alt="" referrerpolicy="no-referrer">` : `<i class="face">${esc(n[0])}</i>`}<span class="nm">${esc(n)}</span><button class="round" data-act="signout" aria-label="Sign out" title="Sign out">${ICON.out}</button></div></header>
  <nav class="dock" aria-label="Student area">${(USER.teacher ? [['students', 'Students', 'people'], ...NAV] : NAV).map(([h, l, i]) => `<a href="#${h}" ${h === tab ? 'aria-current="page"' : ''}>${ICON[i]}<span>${l}</span></a>`).join('')}</nav>
  <div class="page">${body}</div></div>`;
}
const best = id => S.attempts.filter(a => a.id === id).reduce((b, a) => !b || a.ok / a.total > b.ok / b.total ? a : b, null);
const lessonDone = (n, i) => !!S.lessons[`${n}-${i}`];
const topicPct = t => { const L = t.lessons.filter((_, i) => lessonDone(t.n, i)).length, T = best(`topic-${t.n}`) ? 1 : 0; return Math.round(100 * (L + T) / (t.lessons.length + 1)); };
const weekPct = w => w.t ? topicPct(w.t) : Math.round(100 * PRACTICE[w.n].filter(i => best(`practice-${i}`)).length / 2);
const bars = (S_ = S) => Object.entries(DOM).map(([k, l]) => { const s = stats(q => q.d === k, S_); return `<div class="barrow"><span>${l}</span><i class="meter"><u style="width:${s.pct ?? 0}%"></u></i><b>${s.pct == null ? 'Not yet' : s.pct + '%'}</b></div>`; }).join('');

function weakTopics() {
  const by = {}; C.q.forEach(q => { const a = S.ans[q.id]; if (!a || !q.h) return; (by[q.h] ??= { n: 0, ok: 0 }).n++; by[q.h].ok += a.ok; });
  return Object.entries(by).filter(([, v]) => v.n >= 3 && v.ok / v.n < .8).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n).slice(0, 3).map(([h, v]) => ({ t: C.themes[h - 1], pct: Math.round(100 * v.ok / v.n) }));
}
const calm = s => { s = s.replace(/\S+/g, w => /^[(]?(SAT|SD|MOE|GCF|SSS|SAS|ASA|AAS|AA|HL|SSA|D|MISOL)\b/.test(w) || /[a-z]/.test(w) ? w : w.toLowerCase()); return s[0].toUpperCase() + s.slice(1); };
const calendar = (s = S) => { const first = addDays(today(), -((today().getDay() + 6) % 7) - 21);
  return `<div class="days">${'MTWTFSS'.split('').map(x => `<small>${x}</small>`).join('')}${Array.from({ length: 28 }, (_, i) => { const x = addDays(first, i), k = dayKey(x), n = s.days[k] || 0; return `<span class="${n ? n > 19 ? 'd3' : n > 7 ? 'd2' : 'd1' : s.active[k] ? 'd0' : ''} ${k === dayKey() ? 'now' : ''}" title="${fmt(x)}: ${plural(n, 'question')}">${x.getDate()}</span>`; }).join('')}</div>`; };
const hwOpen = h => h.kind === 'test' ? `data-act="open-${h.ref}"` : h.kind === 'questions' ? `data-act="hwset-${h.id}"` : `data-act="topicgo-${h.ref}"`;
const homework = () => { const l = HW.map(h => ({ h, s: hwState(h) })).filter(x => !x.s.done || x.h.due >= dayKey()).sort((a, b) => a.s.done - b.s.done || (a.h.due < b.h.due ? -1 : 1));
  return l.length ? `<article class="card hw"><h2>Homework</h2>${l.map(({ h, s }) => `<div class="hwrow"><div><strong>${esc(hwTitle(h))}</strong><span class="${s.overdue ? 'bad' : ''}">${s.done ? 'Done' : `${s.overdue ? 'Was due' : 'Due'} ${fmt(new Date(h.due + 'T00:00:00'))}`}${s.need > 1 ? `, ${s.have} of ${s.need}` : ''}</span></div>${s.done ? `<i class="tick">${ICON.check}</i>` : `<button class="pill line" ${hwOpen(h)}><span>Open</span><b>${ICON.go}</b></button>`}</div>`).join('')}</article>` : ''; };
const VIEWS = {
  dashboard() {
    const s = stats(), d = daysToStart(), w = STEPS[(stepNow() || 1) - 1], cls = nextClass(), left = daysToExam(), miss = C.q.filter(q => S.ans[q.id] && !S.ans[q.id].ok).length, diag = best('diagnostic');
    const nextLesson = w.t ? w.t.lessons.findIndex((_, i) => !lessonDone(w.t.n, i)) : -1;
    const h = new Date().getHours(), hi = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    const Qs = C.q.filter(q => q.o && q.w && q.h), qod = Qs[Math.floor(today() / 864e5) * 7 % Qs.length];
    const task = S.run ? { t: TESTS[S.run.id]?.title || S.run.title, p: `${Object.values(S.run.a).filter(Boolean).length} of ${S.run.q.length} answered.`, b: 'Continue', act: 'resume' }
      : !diag ? { t: 'Take the diagnostic', p: '30 questions, 60 minutes. It shows which group to start in.', b: 'Open the test', act: 'open-diagnostic' }
      : nextLesson >= 0 ? { t: w.t.lessons[nextLesson].t, p: `Step ${w.n}, part ${nextLesson + 1} of ${w.t.lessons.length}.`, b: 'Open the lesson', href: `#topic-${w.t.n}` }
      : w.t ? { t: `${w.title} test`, p: '40 questions, 60 minutes. All lessons are done.', b: 'Open the test', act: 'open-topic-' + w.t.n }
      : { t: w.title, p: 'Full timed tests before the exam.', b: 'See the tests', href: '#tests' };
    return shell('dashboard', `
    <section class="welcome"><img src="img/stairs.svg" alt=""><div><p>${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1>${hi}${USER.name ? ', ' + esc(USER.name.split(' ')[0]) : ''}</h1><p>${cls ? `${+cls.date === +today() ? 'Today' : cls.n === 1 ? `Starts in ${plural(d, 'day')}` : `Next, ${cls.date.toLocaleDateString('en-GB', { weekday: 'long' })}`}: lesson ${cls.n} of ${LESSONS.length}, ${cls.title.toLowerCase()}${cls.parts > 1 ? ` (${cls.part} of ${cls.parts})` : ''}.` : ''}${left > 0 ? ` SAT in ${plural(left, 'day')}.` : left === 0 ? 'Today is the SAT. Good luck!' : ''}</p></div></section>
    <div class="dash">
      <article class="card night next"><h2>${m(task.t)}</h2><p>${esc(task.p)}</p>${task.href ? `<a class="pill light" href="${task.href}"><span>${task.b}</span><b>${ICON.go}</b></a>` : `<button class="pill light" data-act="${task.act}"><span>${task.b}</span><b>${ICON.go}</b></button>`}</article>
      <article class="card figs"><div><b>${s.done}</b><span>of ${s.total} questions answered</span></div><div><b>${s.pct == null ? '0' : s.pct}%</b><span>correct on the latest try</span></div><div><b>${streak()}</b><span>${streak() === 1 ? 'day' : 'days'} in a row</span></div></article>
      ${homework()}
      <article class="card dom"><h2>Accuracy by domain</h2>${bars()}</article>
      <article class="card cal"><h2>Last four weeks</h2>${calendar()}</article>
      <article class="card qod"><h2>Question of the day</h2>${lines(qod.s)}<button class="pill line" data-act="one-${qod.id}"><span>${S.ans[qod.id] ? 'Solve again' : 'Answer it'}</span><b>${ICON.go}</b></button></article>
      <article class="card weak"><h2>${miss ? `${plural(miss, 'mistake')} to fix` : 'Mistakes to fix'}</h2>${weakTopics().map(x => `<a href="#topic-${x.t.n}"><span>${esc(x.t.title)}</span><b>${x.pct}%</b></a>`).join('') || `<p>${miss ? 'Solve them again until the list is empty.' : 'Questions you miss will collect here, so you can solve them again.'}</p>`}${miss ? `<button class="pill line" data-act="fix"><span>Practice mistakes</span><b>${ICON.go}</b></button>` : ''}</article>
    </div>`);
  },

  course() {
    const now = stepNow();
    return shell('course', `<div class="phead"><h1>Course</h1><p>${LESSONS.length} lessons, Monday to Friday, ${window.SITE.minutes} minutes each. You can open any topic early.</p></div>
    ${STAGES.map(s => `<section class="stage"><div><h2>${s.name}</h2><p>${s.about}</p><span class="chip">Target ${s.goal}</span></div><div class="wlist">${STEPS.filter(w => w.stage === s).map(w => `<a href="${w.t ? '#topic-' + w.n : '#tests'}" class="wrow ${w.n === now ? 'now' : ''}"><div class="curve">${curve(w.n)}</div><div><h3>${esc(w.title)}</h3><p>Step ${w.n}, ${span(w)}, ${plural(w.ls.length, 'lesson')}</p></div><i class="meter"><u style="width:${weekPct(w)}%"></u></i><b>${weekPct(w)}%</b></a>`).join('')}</div></section>`).join('')}
    <h2 class="sub">Lesson calendar</h2><div class="card">${timetable(true)}</div>`);
  },

  topic(n) {
    const t = C.themes[n - 1]; if (!t) return VIEWS.course();
    const T = TESTS['topic-' + n], b = best(T.id), T2 = TESTS['topic2-' + n], b2 = T2 && best(T2.id), at = UI.lesson[n] ?? Math.max(0, t.lessons.findIndex((_, i) => !lessonDone(n, i))), L = t.lessons[at];
    const known = t.terms.filter(x => S.known[n + ':' + x[0]]).length;
    return shell('course', `<a class="link" href="#course">${ICON.back} Course</a>
    <div class="phead topic"><div class="curve">${curve(+n)}</div><div><h1>${esc(t.title)}</h1><p lang="uz">${m(t.sub)}</p></div></div>
    <div class="lesson">
      <ol class="llist" lang="uz">${t.lessons.map((l, i) => `<li><button data-lesson="${n}-${i}" ${i === at ? 'aria-current="true"' : ''}><i class="${lessonDone(n, i) ? 'done' : ''}">${lessonDone(n, i) ? ICON.check : i + 1}</i><span>${m(l.t)}</span></button></li>`).join('')}</ol>
      <article class="card" lang="uz"><h2>${m(L.t)}</h2>${lines(L.intro)}
        <div class="rules">${L.rules.map(r => `<div><h3>${m(calm(r[0]))}</h3>${r.slice(1).map(x => /^Misol:/.test(x) ? `<p class="ex">${m(x.slice(6))}</p>` : `<p>${m(x)}</p>`).join('')}</div>`).join('')}</div>
        <div class="row"><button class="pill dark" data-done="${n}-${at}"><span>${lessonDone(n, at) ? at < t.lessons.length - 1 ? 'Next lesson' : 'All lessons read' : 'Mark as learned'}</span><b>${ICON.check}</b></button><button class="pill line" data-act="topicset-${n}"><span lang="en">Practice 5 questions</span><b>${ICON.go}</b></button></div></article>
    </div>
    <div class="two"><article class="card" lang="uz"><h2>Desmos va tezkor usullar</h2>${t.tips.map(x => `<h3>${m(x[0])}</h3><p>${m(x[1])}</p>`).join('')}</article>
    <article class="card" lang="uz"><h2>Ko‘p uchraydigan xatolar</h2>${t.traps.map(x => `<h3>${m(x[0])}</h3><p>${m(x[1])}</p>`).join('')}</article></div>
    <div class="two"><article class="card night next"><h2>Topic test</h2><p>40 questions, 60 minutes. ${b ? `Your best: ${b.ok} of ${b.total}.` : 'With 32 correct you are ready for the next topic.'}</p><button class="pill light" data-act="open-${T.id}"><span>${b ? 'Take it again' : 'Open the test'}</span><b>${ICON.go}</b></button></article>
    <article class="card next"><h2>Words for this topic</h2><p>${t.terms.length + t.phrases.length} terms and SAT phrases. You know ${known} of ${t.terms.length} terms.</p><button class="pill line" data-act="cards-${n}"><span>Open flashcards</span><b>${ICON.go}</b></button></article></div>
    ${T2 ? `<article class="card next more"><h2>Topic test 2</h2><p>20 new questions, 30 minutes, mostly medium and hard. ${b2 ? `Your best: ${b2.ok} of ${b2.total}.` : 'Extra practice after the first topic test.'}</p><button class="pill line" data-act="open-${T2.id}"><span>${b2 ? 'Take it again' : 'Open the test'}</span><b>${ICON.go}</b></button></article>` : ''}`);
  },

  tests() {
    const card = t => { const b = best(t.id), run = S.run?.id === t.id, w = t.kind === 'topic' ? +t.id.slice(6) : t.kind === 'topic2' ? +t.id.slice(7) : 0;
      return `<article class="tbox ${t.kind}">${w ? `<div class="curve">${curve(w)}</div>` : ''}<h3>${esc(t.title)}</h3><p>${size(t)}</p>${b ? `<p class="best"><i class="meter"><u style="width:${100 * b.ok / b.total}%"></u></i>Best ${satScore(b) ? `${satScore(b)} / 800` : `${b.ok} of ${b.total}`}</p>` : ''}<button class="pill ${t.kind === 'diag' ? 'light' : run ? 'dark' : 'line'}" data-act="${run ? 'resume' : 'open-' + t.id}"><span>${run ? 'Continue' : b ? 'Take again' : 'Start'}</span><b>${ICON.go}</b></button></article>`; };
    const by = k => C.tests.filter(t => t.kind === k).map(card).join('');
    return shell('tests', `<div class="phead"><h1>Tests</h1><p>All tests are timed and save as you go, so you can close the page and continue later.</p></div>
    <div class="diagband"><img src="img/stairs.svg" alt="">${by('diag')}</div>
    <h2 class="sub">Practice tests</h2><p class="lead">Full SAT Math size, all four domains: two modules of 22 questions, 35 minutes each. Module 2 is harder, as on the real test for a high score.</p><div class="tgrid three">${by('practice')}</div>
    <h2 class="sub">Hard tests</h2><p class="lead">All four domains in both modules. Tests 1–2 are at 700+ level, and tests 3–9 are at 750–800 level. Take one after you score 36 or more of 44 on a practice test.</p><div class="tgrid three">${by('hard')}</div>
    <h2 class="sub">Topic tests</h2><p class="lead">One for each topic, from basic to 700+.</p><div class="tgrid">${by('topic')}</div>
    <h2 class="sub">Topic tests 2</h2><p class="lead">20 new questions for each topic, mostly medium and hard. Take one after topic test 1 for extra practice.</p><div class="tgrid">${by('topic2')}</div>`);
  },

  bank() {
    const f = UI.bank, pool = bankPool(), seg = (k, o) => `<div class="seg" role="group">${o.map(([v, l]) => `<button data-f="${k}:${v}" aria-pressed="${String(f[k]) === String(v)}">${l}</button>`).join('')}</div>`;
    const inDom = C.q.filter(q => f.dom === 'all' || q.d === f.dom), topics = [...new Set(inDom.map(q => q.t))].sort();
    return shell('bank', `<div class="phead"><h1>Question bank</h1><p>Build a set and see the solution after each answer.</p></div>
    <div class="bank"><div class="card"><h2>Domain</h2><div class="picks"><button data-f="dom:all" aria-pressed="${f.dom === 'all'}"><span>All domains</span><b>${C.q.length}</b></button>${Object.entries(DOM).map(([k, l]) => { const s = stats(q => q.d === k); return `<button data-f="dom:${k}" aria-pressed="${f.dom === k}"><span>${l}</span><small>${s.done} answered</small><b>${s.total}</b></button>`; }).join('')}</div>
      <label for="topic">Question type</label><select id="topic"><option value="all">All types (${topics.length})</option>${topics.map(t => `<option ${f.topic === t ? 'selected' : ''} value="${esc(t)}">${esc(t)}</option>`).join('')}</select></div>
    <div class="card"><h2>Level</h2>${seg('lv', [['all', 'All'], ['E', 'Easy'], ['M', 'Medium'], ['H', '700+']])}<h2>Show</h2>${seg('st', [['all', 'All'], ['new', 'New'], ['miss', 'Missed'], ['mark', 'Marked']])}<h2>How many</h2>${seg('n', [[5, '5'], [10, '10'], [20, '20'], [999, 'All']])}
      <div class="ready"><p><b>${Math.min(pool.length, f.n)}</b> ${pool.length ? `of ${pool.length} matching questions` : 'questions match. Try another level or “All”.'}</p><button class="pill dark" data-act="startbank" ${pool.length ? '' : 'disabled'}><span>Start practice</span><b>${ICON.go}</b></button></div></div></div>`);
  },

  words() {
    const w = UI.words, all = deck(w.t), left = all.filter(x => !S.known[x.k]), c = (w.all ? all : left)[w.i % Math.max(1, (w.all ? all : left).length)];
    const key = w.q.trim().toLowerCase(), list = key ? deck(0).filter(x => (x.en + ' ' + x.uz + ' ' + x.ru).toLowerCase().includes(key)) : all;
    return shell('words', `<div class="phead"><h1>Words</h1><p>${deck(0).length} terms and SAT phrases, from English to Uzbek and Russian. You know ${deck(0).filter(x => S.known[x.k]).length}.</p></div>
    <div class="wtools"><label class="vh" for="wt">Topic</label><select id="wt"><option value="0">All topics</option>${C.themes.map(t => `<option value="${t.n}" ${w.t === t.n ? 'selected' : ''}>Topic ${t.n}: ${esc(t.title)}</option>`).join('')}</select>
      <button class="pill line" data-act="wquiz"><span>Quiz me on 10</span><b>${ICON.go}</b></button></div>
    ${c ? `<div class="flash"><button class="fcard ${w.flip ? 'flip' : ''}" data-act="flip" aria-live="polite"><small>${w.flip ? 'O‘zbekcha · Русский' : 'English'}</small><strong lang="${w.flip ? 'uz' : 'en'}">${m(w.flip ? c.uz : c.en)}</strong>${w.flip && c.ru ? `<em lang="ru">${m(c.ru)}</em>` : ''}${w.flip && c.note ? `<span lang="uz">${m(c.note)}</span>` : `<span>${w.flip ? '' : 'Tap to see the meaning'}</span>`}</button>
      <div class="row"><button class="pill line" data-act="again"><span>Still learning</span><b>${ICON.back}</b></button><button class="pill dark" data-act="know"><span>I know it</span><b>${ICON.check}</b></button></div><p class="cnt">${left.length} left in this deck</p></div>`
      : `<div class="flash"><div class="fcard"><strong>You know this whole deck</strong><span>Choose another topic, or go through these cards again.</span></div><div class="row"><button class="pill dark" data-act="wreset"><span>Start this deck again</span><b>${ICON.back}</b></button></div></div>`}
    <h2 class="sub">Word list</h2><label class="vh" for="wsearch">Search words</label><input id="wsearch" type="search" placeholder="Search in English, Uzbek or Russian" value="${esc(w.q)}">
    <div id="wlist">${wordList(list)}</div>`);
  },

  results() {
    const l = S.attempts.slice().reverse();
    return shell('results', `<div class="phead"><h1>Results</h1><p>Open any test to see each question with its solution.</p></div>
    ${l.length ? `<div class="two"><article class="card"><h2>Accuracy by domain</h2>${bars()}</article><article class="card"><h2>Scores over time</h2><div class="trend">${S.attempts.slice(-12).map(a => `<a href="#result-${a.k}" title="${esc(a.title)}, ${a.ok} of ${a.total}"><b>${Math.round(100 * a.ok / a.total)}%</b><i style="height:${Math.max(4, 100 * a.ok / a.total)}%"></i><small>${fmt(new Date(a.at))}</small></a>`).join('')}</div></article></div>
    <div class="rlist">${l.map(a => `<a class="card" href="#result-${a.k}"><div><h3>${esc(a.title)}</h3><p>${fmt(new Date(a.at))}, ${Math.max(1, Math.round(a.secs / 60))} min${satScore(a) ? `, ${plural(a.total - a.ok, 'mistake')}` : ''}</p></div><div class="misses">${a.q.map((id, i) => a.r[i] ? '' : `<span>${qlabel(a, i)}</span>`).filter(Boolean).slice(0, 8).join('')}${a.total - a.ok > 8 ? `<span class="more">+${a.total - a.ok - 8}</span>` : ''}</div>${scoreNum(a)}</a>`).join('')}</div>`
      : `<div class="card empty"><div class="curve">${curve(16)}</div><h2>No finished tests yet</h2><p>Your scores, mistakes and solutions will appear here after your first test.</p><button class="pill dark" data-act="open-diagnostic"><span>Take the diagnostic</span><b>${ICON.go}</b></button></div>`}`);
  },

  result(k) {
    const a = S.attempts.find(x => x.k === k); if (!a) return VIEWS.results();
    const by = {}; a.q.forEach((id, i) => { const d = QBY[id].d; (by[d] ??= [0, 0])[1]++; by[d][0] += a.r[i]; });
    let place = '';
    if (a.id === 'diagnostic') { const A = a.q.filter((id, i) => QBY[id].p === 'A' && a.r[i]).length;
      const [g, p] = A < 6 ? ['Foundation', 'Start with extra lessons on the basics, then join lesson 1.'] : a.ok < 20 ? ['Core', 'Take the main course from lesson 1.'] : ['Advanced', 'Move faster through the basics and spend more time on 700+ questions.'];
      place = `<article class="card night next"><h2>Your group: ${g}</h2><p>${p} This is a starting estimate, not an SAT score.</p><a class="pill light" href="#course"><span>Open the course</span><b>${ICON.go}</b></a></article>`; }
    const only = UI.onlyWrong, miss = a.total - a.ok;
    return shell('results', `<a class="link" href="#results">${ICON.back} Results</a><div class="phead"><h1>${esc(a.title)}</h1><p>${fmt(new Date(a.at))}, ${plural(Math.max(1, Math.round(a.secs / 60)), 'minute')}</p></div>
    ${report(a)}<div class="two"><article class="card score ${satScore(a) ? 'plain' : ''}">${satScore(a) ? '' : `<b>${a.ok}<small> of ${a.total}</small></b>`}<div>${twoMods(a) ? `<div class="mods">${[1, 2].map(n => { const [x, y] = modScore(a, n); return `<div class="barrow"><span>Module ${n}</span><i class="meter"><u style="width:${100 * x / y}%"></u></i><b>${x}/${y}</b></div>`; }).join('')}</div>` : ''}${Object.entries(by).map(([d, [x, y]]) => `<div class="barrow"><span>${DOM[d]}</span><i class="meter"><u style="width:${100 * x / y}%"></u></i><b>${x}/${y}</b></div>`).join('')}</div></article>
    ${place || `<article class="card night next"><h2>${miss ? `Fix ${plural(miss, 'mistake')}` : 'Nothing to fix'}</h2><p>${miss ? 'Solve the questions you missed again, without the clock.' : 'Every answer was correct. Move on to the next test.'}</p>${miss ? `<button class="pill light" data-act="redo-${a.k}"><span>Practice these</span><b>${ICON.go}</b></button>` : `<a class="pill light" href="#tests"><span>See the tests</span><b>${ICON.go}</b></a>`}</article>`}</div>
    <div class="seg filter" role="group"><button data-act="allq" aria-pressed="${!only}">All ${a.total}</button><button data-act="wrongq" aria-pressed="${only}">Missed ${miss}</button></div>
    <div class="review">${a.q.map((id, i) => modHead(a, i) + (only && a.r[i] ? '' : reviewItem(QBY[id], qnum(a, i) - 1, a.a[i], a.r[i]))).join('')}</div>`);
  }
};
// The score card of a full test, on the 200 to 800 scale.
function report(a) {
  const s = satScore(a); if (!s) return '';
  const miss = a.total - a.ok, empty = a.a.filter(x => !x).length;
  return `<article class="card report"><div><h2>SAT Math score</h2><b class="big">${s}<small> / 800</small></b><div class="scale" aria-hidden="true"><i style="width:${(s - 200) / 6}%"></i></div><p class="ends" aria-hidden="true"><span>200</span><span>800</span></p></div>
  <dl><div><dt>Questions</dt><dd>${a.total}</dd></div><div><dt>Correct</dt><dd class="good">${a.ok}</dd></div><div><dt>${miss === 1 ? 'Mistake' : 'Mistakes'}</dt><dd class="${miss ? 'wrong' : ''}">${miss}</dd>${empty ? `<small>${empty} left empty</small>` : ''}</div></dl>
  <p class="note">This is an estimated score. The real SAT also looks at how difficult each question is, so your real score can be a little higher or lower.</p></article>`;
}
function reviewItem(q, i, given, ok, who = 'You', secs) {
  return `<article class="card"><header><b class="${ok ? 'ok' : 'no'}">${i + 1}</b><span>${esc(q.t)}</span><small>${secs == null ? '' : secs + ' s, '}${LEVEL[q.l]}</small></header>${lines(q.s)}
  ${q.o ? `<ul class="opts small">${q.o.map((o, j) => { const L = 'ABCD'[j]; return `<li class="${L === q.a ? 'ok' : L === given ? 'no' : ''}"><div><b>${L}</b><span>${m(o)}</span></div></li>`; }).join('')}</ul>` : ''}
  <p class="given">${given ? q.o ? `${esc(who)} chose ${esc(given)}.` : `${esc(who)} wrote ${esc(given)}.` : 'No answer.'} ${ok ? '' : `Correct answer: ${q.o ? q.a : m(q.a)}.`}</p><details ${ok ? '' : 'open'}><summary>Solution</summary><div class="exp">${expl(q)}</div></details></article>`;
}
function bankPool() {
  const f = UI.bank;
  return C.q.filter(q => (f.dom === 'all' || q.d === f.dom) && (f.topic === 'all' || q.t === f.topic) && (f.lv === 'all' || q.l === f.lv) &&
    (f.st === 'all' || (f.st === 'new' ? !S.ans[q.id] : f.st === 'miss' ? S.ans[q.id] && !S.ans[q.id].ok : S.marks[q.id])));
}
const DECKS = {};
const deck = n => DECKS[n] ??= C.themes.filter(t => !n || t.n === n).flatMap(t => [...t.terms.map(x => ({ k: t.n + ':' + x[0], en: x[0], uz: x[1], ru: ru(x[0]), note: x[2], n: t.n })), ...t.phrases.map(x => ({ k: t.n + ':' + x[0], en: x[0], uz: x[1], ru: ru(x[0]), n: t.n }))]);
const wordList = l => l.length ? `<dl class="wl">${l.map(x => `<div class="${S.known[x.k] ? 'known' : ''}"><dt>${m(x.en)}</dt><dd><b lang="uz">${m(x.uz)}</b>${x.ru ? `<em lang="ru">${m(x.ru)}</em>` : ''}${x.note ? `<span>${m(x.note)}</span>` : ''}</dd></div>`).join('')}</dl>` : '<p>No words match your search.</p>';
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
