// Teacher pages. The database gives this data only to the teacher's Google account.
const TT = { list: null, err: false, busy: false, q: '', sort: 'attention', hw: null };
const WEEK = 7 * 864e5, FAST = 20;          // under 20 seconds per question counts as rushed

// Student records are written by students' browsers, so nothing in them is trusted:
// every value is checked, and every score is worked out again here from the answers.
function cleanStudent(uid, d) {
  if (!/^[\w]+$/.test(uid)) return null;
  let p = {}; try { p = JSON.parse(d.progress) || {}; } catch { /* unreadable: show as empty */ }
  const s = EMPTY(), now = Date.now(), t = x => Math.min(now, Math.max(0, +x || 0)), obj = x => x && typeof x === 'object' ? Object.entries(x) : [];
  obj(p.ans).forEach(([k, v]) => { if (QBY[k] && v) s.ans[k] = { ok: v.ok === true, n: +v.n || 1, at: t(v.at) }; });
  obj(p.days).forEach(([k, v]) => { if (/^\d{4}-\d\d-\d\d$/.test(k)) s.days[k] = Math.min(9999, Math.max(0, Math.round(+v) || 0)); });
  obj(p.active).forEach(([k]) => { if (/^\d{4}-\d\d-\d\d$/.test(k)) s.active[k] = 1; });
  obj(p.lessons).forEach(([k, v]) => { if (/^\d+-\d+$/.test(k)) s.lessons[k] = t(v); });
  obj(p.hw).forEach(([k, v]) => { if (/^\w+$/.test(k)) s.hw[k] = t(v); });
  s.attempts = (Array.isArray(p.attempts) ? p.attempts : []).filter(a => a && TESTS[a.id] && /^\w+$/.test(a.k)).map(a => {
    const all = TESTS[a.id].q, one = TESTS[a.id].split, q = one && a.a?.length === one ? all.slice(0, one) : all, ans = q.map((_, i) => String(a.a?.[i] ?? '').slice(0, 12)), r = q.map((id, i) => +correct(QBY[id], ans[i]));
    return { k: a.k, id: a.id, title: TESTS[a.id].title, at: t(a.at), secs: Math.max(0, +a.secs || 0), q, a: ans, t: Array.isArray(a.t) ? q.map((_, i) => Math.round(+a.t[i] || 0)) : null, r, ok: r.reduce((x, y) => x + y, 0), total: q.length };
  }).sort((x, y) => x.at - y.at);
  s.at = Math.max(0, ...Object.values(s.ans).map(x => x.at), ...s.attempts.map(x => x.at), ...Object.values(s.lessons), t(p.at));
  return { uid, name: String(d.name || d.email || 'Student').slice(0, 80), email: String(d.email || '').slice(0, 120), s };
}
const pace = a => Math.round(a.secs / a.total), rushed = a => pace(a) < FAST, blank = a => a.total - answered(a);
const ago = at => { if (!at) return 'Never'; const n = Math.round((today() - new Date(dayKey(new Date(at)) + 'T00:00:00')) / 864e5); return n <= 0 ? 'Today' : n === 1 ? 'Yesterday' : `${n} days ago`; };
const idle = s => s.at ? Math.round((today() - new Date(dayKey(new Date(s.at)) + 'T00:00:00')) / 864e5) : Infinity;
function info({ s }) {
  let week = 0; for (let i = 0; i < 7; i++) week += s.days[dayKey(addDays(today(), -i))] || 0;
  const recent = s.attempts.filter(a => Date.now() - a.at < 2 * WEEK), n = idle(s), hw = HW.map(h => hwState(h, s)), late = hw.filter(x => x.overdue).length, flags = [];
  if (n === Infinity) flags.push('Not started'); else if (n >= 3) flags.push(`Inactive ${n} days`);
  if (late) flags.push(`${late} homework overdue`);
  const f = recent.filter(rushed).length, e = recent.filter(a => blank(a) > a.total / 2).length;
  if (f) flags.push(`${plural(f, 'test')} rushed`); if (e) flags.push(`${plural(e, 'test')} mostly empty`);
  return { week, flags, tests: s.attempts.length, avg: s.attempts.length ? Math.round(100 * s.attempts.reduce((x, a) => x + a.ok / a.total, 0) / s.attempts.length) : null, hw: hw.filter(x => x.done).length };
}
async function loadStudents() {
  if (TT.busy) return; TT.busy = true; TT.err = false;
  try { TT.list = await Auth.students(); } catch { TT.err = true; }
  TT.busy = false; if (/^#(students|student-|check-)/.test(location.hash)) render();
}
const wait = back => shell('students', `<div class="phead"><h1>Students</h1></div><div class="card empty">${TT.err ? `<h2>The student list could not be loaded</h2><p>Check your connection. If this keeps happening, make sure firestore.rules was deployed with your email in it.</p><button class="pill dark" data-act="treload"><span>Try again</span><b>${ICON.go}</b></button>` : '<h2>Loading students…</h2>'}</div>`);
const chips = f => f.length ? f.map(x => `<span class="flag">${esc(x)}</span>`).join('') : '<span class="flag good">On track</span>';
function studentRows() {
  const k = TT.q.trim().toLowerCase(), l = TT.list.filter(x => (x.name + ' ' + x.email).toLowerCase().includes(k)).map(x => ({ x, i: info(x) }));
  const by = { attention: (a, b) => b.i.flags.length - a.i.flags.length || a.x.s.at - b.x.s.at, name: (a, b) => a.x.name.localeCompare(b.x.name), active: (a, b) => b.x.s.at - a.x.s.at, score: (a, b) => (b.i.avg ?? -1) - (a.i.avg ?? -1) };
  return l.sort(by[TT.sort]).map(({ x, i }) => `<a class="srow" href="#student-${x.uid}"><div class="sname"><i class="face">${esc(x.name[0])}</i><div><h3>${esc(x.name)}</h3><p>${ago(x.s.at)}</p></div></div>
    <dl><div><dd>${i.week}</dd><dt>questions, 7 days</dt></div><div><dd>${i.tests}</dd><dt>tests done</dt></div><div><dd>${i.avg == null ? '–' : i.avg + '%'}</dd><dt>average score</dt></div><div><dd>${HW.length ? `${i.hw}/${HW.length}` : '–'}</dd><dt>homework</dt></div></dl><div class="flags">${chips(i.flags)}</div></a>`).join('') || `<div class="card empty"><h2>${TT.list.length ? 'No student matches' : 'No students yet'}</h2><p>${TT.list.length ? 'Try another name or email.' : 'Share your website link. A student appears here after signing in with Google for the first time.'}</p></div>`;
}
const TEACH = {
  students() {
    if (!TT.list) { if (!TT.err) loadStudents(); return wait(); }
    const I_ = TT.list.map(info), act = TT.list.filter(x => idle(x.s) < 7).length, need = I_.filter(i => i.flags.length).length, tw = TT.list.reduce((n, x) => n + x.s.attempts.filter(a => Date.now() - a.at < WEEK).length, 0);
    return shell('students', `<div class="phead trow"><div><h1>Students</h1><p>${USER.preview ? 'These are sample students. Your real ones appear here after the site goes live.' : 'Progress updates a few seconds after a student answers.'}</p></div><button class="pill line" data-act="treload"><span>Refresh</span><b>${ICON.back}</b></button></div>
    <article class="card figs four"><div><b>${TT.list.length}</b><span>students</span></div><div><b>${act}</b><span>active in the last 7 days</span></div><div><b>${tw}</b><span>tests in the last 7 days</span></div><div><b>${need}</b><span>need attention</span></div></article>
    <section class="hwbox card night"><div class="trow"><h2>Homework</h2><button class="pill light" data-act="hwnew"><span>Set homework</span><b>${ICON.go}</b></button></div>
      ${HW.slice().sort((a, b) => a.due < b.due ? 1 : -1).map(h => { const st = TT.list.map(x => hwState(h, x.s)), d = st.filter(x => x.done).length; return `<div class="hwrow"><div><strong>${esc(hwTitle(h))}</strong><span>Due ${fmt(new Date(h.due + 'T00:00:00'))}</span></div><i class="meter"><u style="width:${TT.list.length ? 100 * d / TT.list.length : 0}%"></u></i><b>${d} of ${TT.list.length} done</b><button class="round" data-act="delhw-${h.id}" aria-label="Remove homework: ${esc(hwTitle(h))}">${ICON.close}</button></div>`; }).join('') || '<p>Nothing set yet. Homework appears on every student’s home page, and this list shows how many have finished it.</p>'}</section>
    <div class="wtools"><label class="vh" for="tfind">Find a student</label><input id="tfind" type="search" placeholder="Find by name or email" value="${esc(TT.q)}"><label class="vh" for="tsort">Sort</label><select id="tsort">${[['attention', 'Needs attention first'], ['active', 'Recently active first'], ['score', 'Highest score first'], ['name', 'By name']].map(([v, l]) => `<option value="${v}" ${TT.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div id="tlist">${studentRows()}</div>`);
  },
  student(uid) {
    if (!TT.list) { if (!TT.err) loadStudents(); return wait(); }
    const x = TT.list.find(y => y.uid === uid); if (!x) return TEACH.students();
    const { s } = x, i = info(x), all = stats(undefined, s), rec = Object.entries(s.ans).sort((a, b) => b[1].at - a[1].at).slice(0, 20);
    return shell('students', `<a class="link" href="#students">${ICON.back} Students</a>
    <div class="phead"><h1>${esc(x.name)}</h1><p>${esc(x.email)}. Last active: ${ago(s.at).toLowerCase()}.</p><div class="flags">${chips(i.flags)}</div></div>
    <article class="card figs four"><div><b>${i.week}</b><span>questions in 7 days</span></div><div><b>${all.done}</b><span>of ${all.total} answered in total</span></div><div><b>${all.pct == null ? '–' : all.pct + '%'}</b><span>correct on the latest try</span></div><div><b>${streak(s)}</b><span>${streak(s) === 1 ? 'day' : 'days'} in a row</span></div></article>
    <div class="two"><article class="card"><h2>Homework</h2>${HW.map(h => { const st = hwState(h, s); return `<div class="hwrow"><div><strong>${esc(hwTitle(h))}</strong><span>Due ${fmt(new Date(h.due + 'T00:00:00'))}</span></div><b class="${st.overdue || st.late ? 'bad' : st.done ? 'fine' : ''}">${st.done ? st.late ? 'Done late' : 'Done' : `${st.need > 1 ? `${st.have} of ${st.need}` : 'Not done'}${st.overdue ? ', overdue' : ''}`}</b></div>`; }).join('') || '<p>No homework has been set.</p>'}</article>
      <article class="card"><h2>Last four weeks</h2>${calendar(s)}<p class="key">Darker means more questions that day.</p></article></div>
    <h2 class="sub">Tests</h2><p class="lead">Open a test to see each answer and how long it took. Under ${FAST} seconds a question is marked as rushed.</p>
    <div class="rlist">${s.attempts.slice().reverse().map(a => `<a class="card trun" href="#check-${uid}-${a.k}"><div><h3>${esc(a.title)}</h3><p>${fmt(new Date(a.at))}, ${new Date(a.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}. ${Math.max(1, Math.round(a.secs / 60))} of ${TESTS[a.id].split && !twoMods(a) ? TESTS[a.id].min / 2 : TESTS[a.id].min} min, ${twoMods(a) ? `modules ${[1, 2].map(n => modScore(a, n).join('/')).join(' and ')}, ` : ''}${pace(a)} s per question</p></div><div class="flags">${rushed(a) ? '<span class="flag">Rushed</span>' : ''}${blank(a) ? `<span class="flag ${blank(a) > a.total / 2 ? '' : 'mild'}">${blank(a)} empty</span>` : ''}</div>${scoreNum(a)}</a>`).join('') || '<div class="card"><p>No finished tests.</p></div>'}</div>
    <div class="two"><article class="card"><h2>Accuracy by domain</h2>${bars(s)}</article>
      <article class="card"><h2>Lessons marked as learned</h2>${C.themes.map(t => ({ t, n: t.lessons.filter((_, j) => s.lessons[`${t.n}-${j}`]).length })).filter(y => y.n).map(y => `<div class="hwrow"><div><strong>${esc(y.t.title)}</strong></div><b>${y.n} of ${y.t.lessons.length}</b></div>`).join('') || '<p>None yet.</p>'}</article></div>
    <article class="card latest"><h2>Latest questions</h2>${rec.map(([id, a]) => `<div class="hwrow"><i class="tick ${a.ok ? '' : 'x'}">${a.ok ? ICON.check : ICON.close}</i><div><strong>${esc(QBY[id].t)}</strong><span>${DOM[QBY[id].d]}, ${LEVEL[QBY[id].l]}</span></div><b>${ago(a.at)}</b></div>`).join('') || '<p>No questions answered.</p>'}</article>`);
  },
  check(arg) {
    if (!TT.list) { if (!TT.err) loadStudents(); return wait(); }
    const [uid, k] = arg.split('-'), x = TT.list.find(y => y.uid === uid), a = x?.s.attempts.find(y => y.k === k); if (!a) return TEACH.student(uid);
    return shell('students', `<a class="link" href="#student-${uid}">${ICON.back} ${esc(x.name)}</a><div class="phead"><h1>${esc(a.title)}</h1><p>${esc(x.name)}, ${fmt(new Date(a.at))}. ${satScore(a) ? `Estimated score ${satScore(a)} / 800. ` : ''}${a.ok} of ${a.total} correct in ${plural(Math.max(1, Math.round(a.secs / 60)), 'minute')}, ${pace(a)} seconds per question.</p></div>
    <div class="strip" aria-hidden="true">${a.r.map((r, i) => `<span class="${!a.a[i] ? 'e' : r ? 'g' : 'b'}">${qnum(a, i)}</span>`).join('')}</div><p class="key">Green is correct, red is wrong, grey is empty.</p>
    <div class="review">${a.q.map((id, i) => modHead(a, i) + reviewItem(QBY[id], qnum(a, i) - 1, a.a[i], a.r[i], x.name.split(' ')[0], a.t ? a.t[i] : null)).join('')}</div>`);
  }
};

// ---------- setting homework ----------
function hwForm(first) {
  const w = stepNow() || 1, f = first ? { kind: 'test', due: dayKey(addDays(today(), 7)), ref: w <= 14 ? `topic-${w}` : 'practice-1', topic: Math.min(14, w), n: 10 }
    : { ...TT.hw, kind: $('#hwkind').value, due: $('#hwdue').value, ...($('#hwtest') ? { ref: $('#hwtest').value } : { topic: +$('#hwtopic').value, ...($('#hwn') ? { n: +$('#hwn').value } : {}) }) };
  TT.hw = f; const o = (v, l, s) => `<option value="${v}" ${String(v) === String(s) ? 'selected' : ''}>${esc(l)}</option>`, act = document.activeElement?.id;
  modal(`<h2>Set homework</h2><p>It goes to every student.</p><div class="form"><label for="hwkind">Task</label><select id="hwkind">${o('test', 'Take a test', f.kind)}${o('questions', 'Answer questions on a topic', f.kind)}${o('lessons', 'Read all lessons of a topic', f.kind)}</select>
    ${f.kind === 'test' ? `<label for="hwtest">Test</label><select id="hwtest">${C.tests.map(t => o(t.id, (t.kind === 'topic' ? `Topic ${t.id.slice(6)}: ` : t.kind === 'topic2' ? `Topic ${t.id.slice(7)}, test 2: ` : '') + t.title, f.ref)).join('')}</select>` : `<label for="hwtopic">Topic</label><select id="hwtopic">${C.themes.map(t => o(t.n, `Topic ${t.n}: ${t.title}`, f.topic)).join('')}</select>`}
    ${f.kind === 'questions' ? `<label for="hwn">How many questions</label><select id="hwn">${[5, 10, 15, 20].map(n => o(n, n, f.n)).join('')}</select>` : ''}
    <label for="hwdue">Due</label><input id="hwdue" type="date" min="${dayKey()}" value="${f.due}"></div>
    <p class="key">${f.kind === 'test' ? 'A test counts when at least 80% of its questions are answered.' : f.kind === 'questions' ? 'Only questions answered after you set this will count.' : 'Lessons read earlier count too. Students mark lessons themselves, so a test is stronger proof.'}</p>
    <div class="row"><button class="pill dark" data-act="hwsave"><span>Set homework</span><b>${ICON.check}</b></button><button class="link" data-act="close">Cancel</button></div>`);
  if (act?.startsWith('hw')) $('#' + act)?.focus();
}
const TACT = {
  treload: () => { TT.list = null; TT.err = false; render(); }, hwnew: () => hwForm(true),
  async hwsave() {
    hwForm(); const f = TT.hw; if (!f.due || f.due < dayKey()) return toast('Choose a due date from today onward.');
    const h = { id: Date.now().toString(36), kind: f.kind, ref: f.kind === 'test' ? f.ref : f.topic, n: f.kind === 'questions' ? f.n : 0, at: Date.now(), due: f.due };
    try { await Auth.addHw(h); closeModal(); render(); toast('Homework set.'); } catch { toast('Homework was not saved. Check your connection and try again.'); }
  }
};
const askDel = id => { const h = HW.find(x => x.id === id); modal(`<h2>Remove this homework?</h2><p>“${esc(hwTitle(h))}” will disappear for every student. Their answers and scores stay.</p><div class="row"><button class="pill dark" data-act="dropw-${id}"><span>Remove homework</span><b>${ICON.close}</b></button><button class="link" data-act="close">Keep it</button></div>`); };
async function dropHw(id) { try { await Auth.delHw(id); closeModal(); render(); toast('Homework removed.'); } catch { toast('Homework was not removed. Check your connection and try again.'); } }

// ---------- sample students for the preview ----------
function sampleStudents() {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const make = (uid, name, skill, sec, lastDay, perDay, tests, empty = 0) => {
    const p = { ans: {}, days: {}, lessons: {}, attempts: [], hw: {} };
    const at = d => +addDays(new Date(), -d) - 36e5 * (1 + rnd() * 2);
    tests.forEach(([id, d], j) => { const q = TESTS[id].q, t = q.map(() => Math.round(sec * (.5 + rnd()))), a = q.map(k => { const x = QBY[k]; if (rnd() < empty) return ''; return rnd() < skill ? x.o ? x.a : x.a.split(' (')[0] : x.o ? 'ABCD'[('ABCD'.indexOf(x.a) + 1 + Math.floor(rnd() * 3)) % 4] : '1'; });
      p.attempts.push({ k: 's' + j, id, at: at(d), secs: t.reduce((x, y) => x + y, 0), a, t }); p.days[dayKey(addDays(today(), -d))] = q.length; q.forEach((k, i) => { if (a[i]) p.ans[k] = { ok: correct(QBY[k], a[i]), n: 1, at: at(d) }; }); });
    if (perDay) for (let d = lastDay; d < 24; d++) if (rnd() < .75) { const k = dayKey(addDays(today(), -d)), n = Math.round(perDay * (.5 + rnd())); p.days[k] = (p.days[k] || 0) + n;
      for (let i = 0; i < n; i++) { const q = C.q[Math.floor(rnd() * C.q.length)]; if (!p.ans[q.id]) p.ans[q.id] = { ok: rnd() < skill, n: 1, at: at(d) }; } }
    if (perDay) for (let i = 0; i < 6; i++) p.lessons['1-' + i] = at(lastDay + i);
    return cleanStudent(uid, { name, email: name.toLowerCase().replace(' ', '.') + '@example.com', progress: JSON.stringify(p) });
  };
  return [make('s1', 'Aziza Sample', .86, 82, 0, 14, [['diagnostic', 16], ['topic-1', 6], ['practice-1', 2]]), make('s2', 'Sardor Sample', .27, 9, 5, 0, [['diagnostic', 13], ['topic-1', 5]], .1), make('s3', 'Dilnoza Sample', .7, 74, 1, 9, [['diagnostic', 15], ['topic-1', 4]]), make('s4', 'Murod Sample', .55, 66, 8, 5, [['diagnostic', 14]]), make('s5', 'Kamola Sample', .6, 40, 1, 6, [['diagnostic', 12], ['practice-1', 1]], .6), make('s6', 'Jasur Sample', 0, 0, 0, 0, [])];
}
