// Public page.
// Where each of the sixteen steps sits in img/stairs.svg, in % of the full image.
const STEP_AT = [[80.24,71.53],[79.09,65.88],[78.05,61.03],[77.1,56.86],[76.25,53.25],[75.48,50.06],[74.78,47.17],[74.15,44.56],[73.58,42.2],[73.06,40.06],[72.59,38.12],[72.16,36.37],[71.78,34.78],[71.43,33.35],[71.12,32.05],[70.83,30.88]];
const long = d => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
let heroWeek = 1, climbWeek = 1;
const cta = (label, act, cls = '') => `<button class="pill dark ${cls}" data-act="${act}"><span>${label}</span><b>${ICON.go}</b></button>`;

function landing() {
  heroWeek = climbWeek = stepNow() || 1;
  const d = daysToStart(), terms = C.themes.reduce((n, t) => n + t.terms.length + t.phrases.length, 0);
  return `
<section class="hero" id="top">
  <img class="scene" src="img/stairs.svg" alt="A sixteen-step stone staircase rising out of still water toward the moon at dusk" fetchpriority="high">
  <button class="step-dot" data-act="hero-next" aria-label="Go to the next step"><i></i><span></span></button>
  <header class="top">
    <a class="brand" href="#home">${LOGO}</a>
    <nav aria-label="Main"><a class="on" href="#home" data-jump="top">Home</a><a href="#home" data-jump="path">Course</a><a href="#home" data-jump="try">Try it</a><a href="#home" data-jump="tests">Tests</a></nav>
    ${cta(USER ? 'My course' : 'Sign in', 'enter')}
  </header>
  <div class="hero-copy">
    <h1>SAT Math in sixteen steps</h1>
    <p>Five lessons a week for nine weeks, from the first exponent rule to full timed tests. Ready for the SAT on ${fmt(EXAM)}. Rules are explained in Uzbek; questions stay in exam English.</p>
    <div class="row">${cta(USER ? 'Open my course' : 'Start learning', 'enter')}<button class="ghost" data-jump="try"><b>${ICON.up}</b>Try a question</button></div>
  </div>
  <div class="deck">
    <article class="glass week" aria-live="polite" id="heroWeek"></article>
    <dl class="glass nums">
      <div>${ICON.bank}<dd>${C.q.length}</dd><dt>Practice questions</dt></div>
      <div>${ICON.test}<dd>${C.tests.length}</dd><dt>Timed tests</dt></div>
      <div>${ICON.words}<dd>${terms}</dd><dt>Terms in two languages</dt></div>
    </dl>
    <button class="night start" data-act="enter-diagnostic"><b class="corner">${ICON.up}</b><strong>${d > 0 ? `Starts ${fmt(START)}` : 'Find your level'}</strong><span>${d > 0 ? `${plural(d, 'day')} left. Take the 30-question diagnostic first.` : 'Take the 30-question diagnostic to find your starting point.'}</span></button>
  </div>
</section>

<section class="sheet" id="path">
  <div class="head"><h2>Every topic is one step up</h2><p>${LESSONS.length} lessons between ${long(START)} and ${long(LESSONS.at(-1).date)}, then the SAT on ${long(EXAM)}. Choose a step to see what it covers.</p></div>
  <div class="stair" role="group" aria-label="Sixteen course steps">${STEPS.map(w => `<button data-week="${w.n}" style="--h:${18 + w.n * 5.1}%" class="s${STAGES.indexOf(w.stage)}" aria-label="Step ${w.n}: ${esc(w.title)}"><i></i><span>${w.n}</span></button>`).join('')}</div>
  <div class="stages">${STAGES.map((s, i) => `<div style="--w:${s.to - s.from + 1}" class="s${i}"><strong>${s.name}</strong><span>Target ${s.goal}</span></div>`).join('')}</div>
  <div class="detail" id="climb" aria-live="polite"></div>
</section>

<section class="sheet" id="calendar">
  <div class="head"><h2>The nine weeks</h2><p>Monday to Friday, ${window.SITE.minutes} minutes each lesson. Weekends are for topic tests and mistakes.</p></div>
  ${timetable(false)}
</section>

<section class="sheet try" id="try">
  <div class="head"><h2>Try one now</h2><p>This is question B4 from the topic 2 test. Every topic question comes with its key words translated and a worked solution.</p></div>
  <div id="tryq"></div>
</section>

<section class="sheet" id="week">
  <div class="head"><h2>How each topic works</h2><p>The same rhythm each time, so you always know what comes next.</p></div>
  <ol class="rhythm">
    <li><h3>Words first</h3><p>About 20 key terms and the phrases the SAT uses to ask about them, in English and Uzbek.</p><em>Before the lesson</em></li>
    <li><h3>Six short lessons</h3><p>Rule, example, practice. Then the Desmos shortcuts and the traps that cost points.</p><em>In class, two or three lessons</em></li>
    <li><h3>Topic test</h3><p>40 questions in three levels: basic, 550–650 and 700+. With 32 correct you are ready to move on.</p><em>At home, after the last lesson</em></li>
    <li><h3>Fix the mistakes</h3><p>Every wrong answer waits in your bank with its solution until you solve it.</p><em>At the weekend</em></li>
  </ol>
</section>

<section class="sheet" id="tests">
  <div class="head"><h2>Tests that feel like test day</h2><p>A running clock, mark for review, answer elimination, a formula sheet and a question map, as in the Digital SAT.</p></div>
  <div class="testrow">
    <button class="tcard photo" data-act="enter-diagnostic"><strong>Diagnostic</strong><span>30 questions, 60 minutes. Tells you which group to start in.</span></button>
    <button class="tcard night" data-act="enter-tests"><i class="curve">${curve(15)}</i><strong>Eleven practice tests, two hard tests</strong><span>Two modules of 22 questions, 35 minutes each: the size and pace of the real SAT Math section. The hard tests are at 700+ level.</span></button>
    <button class="tcard clay" data-act="enter-tests"><i class="curve">${curve(8)}</i><strong>Fourteen topic tests</strong><span>40 questions each, one for each topic.</span></button>
  </div>
</section>

<section class="last">
  <img src="img/stairs.svg" alt="" loading="lazy">
  <div><h2>${d > 0 ? `The first lesson is on ${fmt(START)}` : 'Your first step takes one hour'}</h2><p>Sign in with Google, take the diagnostic and see where to start.</p>${cta(USER ? 'Open my course' : 'Sign in with Google', 'enter')}</div>
</section>
<footer><a class="brand" href="#home">${LOGO}</a><p>${window.SITE.contact ? `<a href="${esc(window.SITE.contact.url)}">${esc(window.SITE.contact.label)}</a>. ` : ''}SAT is a trademark of the College Board, which is not affiliated with this course and does not endorse it.</p></footer>`;
}

function weekCard() {
  const w = STEPS[heroWeek - 1], e = $('#heroWeek'); if (!e) return;
  e.innerHTML = `<div class="curve">${curve(w.n)}</div><div class="wtext"><small>Step ${w.n} of 16</small><h2>${esc(w.title)}</h2><p>${span(w)}, ${plural(w.ls.length, 'lesson')}</p>
    <div class="row"><i class="meter"><u style="width:${w.n / 16 * 100}%"></u></i><button class="round" data-act="hero-prev" aria-label="Previous step">${ICON.back}</button><button class="round dark" data-act="hero-next" aria-label="Next step">${ICON.go}</button></div></div>`;
  placeDot();
}
function placeDot() {
  const img = $('.hero .scene'), dot = $('.step-dot'); if (!img || !dot || !img.naturalWidth) return;
  const W = img.clientWidth, H = img.clientHeight, k = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
  const [px, py] = getComputedStyle(img).objectPosition.split(' ').map(parseFloat), [sx, sy] = STEP_AT[heroWeek - 1];
  dot.style.left = img.offsetLeft + (W - w) * px / 100 + w * sx / 100 + 'px'; dot.style.top = img.offsetTop + (H - h) * py / 100 + h * sy / 100 + 'px';
  $('span', dot).textContent = heroWeek;
}
// A small drawing for each step: the graph or figure that belongs to its topic.
function curve(n) {
  const ax = '<path class="ax" d="M10 90H112M24 104V12"/>', g = (...p) => `<svg viewBox="0 0 120 112" aria-hidden="true">${p.join('')}</svg>`, p = (d, c = '') => `<path class="${c}" d="${d}"/>`, dot = (x, y) => `<circle cx="${x}" cy="${y}" r="3.600"/>`;
  return g(...{
    1: [ax, p('M24 88C60 86 84 66 98 16'), dot(24, 88)], 2: [ax, p('M16 96 104 20'), dot(24, 89)], 3: [ax, p('M18 26 106 84'), p('M18 88 106 20', 'thin'), dot(63, 55)],
    4: [ax, '<path class="fill" d="M24 82 108 30V90H24z"/>', p('M18 86 108 30')], 5: ['<rect class="fill" x="18" y="20" width="26" height="76" rx="4"/><rect class="fill" x="50" y="44" width="26" height="52" rx="4"/><rect class="fill" x="82" y="64" width="26" height="32" rx="4"/>'],
    6: ['<rect class="fill" x="18" y="16" width="54" height="54"/>', p('M18 16h84v80H18zM72 16v80M18 70h84')], 7: [ax, p('M30 18C46 118 82 118 98 18'), dot(40.500, 90 - 18), p('M34 90h60', 'thin')],
    8: [ax, p('M28 88C44 2 82 2 98 88'), dot(63, 24), p('M63 24v66', 'thin')], 9: [ax, p('M24 24C34 74 60 84 108 87')], 10: [ax, p('M32 18C34 60 50 76 108 80'), p('M30 12v84', 'thin')],
    11: [ax, ...[[36, 78], [44, 70], [52, 74], [60, 58], [70, 60], [78, 44], [88, 40], [98, 28]].map(a => dot(...a)), p('M28 84 106 24', 'thin')], 12: [p('M18 92h84L40 20z'), p('M29 56h42', 'thin')],
    13: ['<ellipse class="fill" cx="60" cy="26" rx="34" ry="11"/>', p('M26 26v58c0 15 68 15 68 0V26M26 26c0 15 68 15 68 0s-68-15-68 0')], 14: ['<circle class="ln" cx="60" cy="56" r="42"/>', p('M60 56 90 27V56z'), dot(90, 27)],
    15: [p('M14 96h22V74h22V52h22V30h24')], 16: [p('M14 96h22V74h22V52h22V30h24'), dot(92, 20)]
  }[n]);
}
function climb() {
  const w = STEPS[climbWeek - 1], e = $('#climb'); if (!e) return;
  $$('.stair button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.week === climbWeek));
  e.innerHTML = `<div><small>Step ${w.n}, ${span(w)}, ${plural(w.ls.length, 'lesson')}</small><h3>${esc(w.title)}</h3><p>${w.t ? DOM[w.t.d] : 'All four domains'}</p></div>
  <ul>${(w.t ? w.t.lessons.map(l => l.t) : PRACTICE[w.n].map(n => `Practice test ${n}: 2 modules, 44 questions, 70 minutes`)).map(x => `<li>${m(x)}</li>`).join('')}</ul>`;
}
let tryPick = null;
function tryQ() {
  const q = QBY.t2B4, e = $('#tryq'); if (!e) return;
  const done = tryPick != null;
  e.innerHTML = `<div class="qcard"><div>${lines(q.s)}<ul class="opts">${q.o.map((o, i) => { const L = 'ABCD'[i], c = done ? L === q.a ? 'ok' : L === tryPick ? 'no' : '' : ''; return `<li class="${c}"><button data-try="${L}" ${done ? 'disabled' : ''}><b>${L}</b><span>${m(o)}</span></button></li>`; }).join('')}</ul></div>
  <aside><h3>${done ? tryPick === q.a ? 'Correct' : `The answer is ${q.a}` : 'Key words'}</h3>${done ? `<div class="exp">${expl(q)}</div><button class="link" data-try="">Try again</button>` : `<dl class="gloss">${q.w.map(w => `<div><dt>${esc(w[0])}</dt><dd><span lang="uz">${esc(w[1])}</span>${ru(w[0]) ? `<span lang="ru">${esc(ru(w[0]))}</span>` : ''}</dd></div>`).join('')}</dl>`}</aside></div>`;
}
const expl = q => q.e.split('\n').map(l => { const k = l.match(/^(Algebraik|Tez usul|Desmos|Kalkulyator): ?(.*)/s); return k ? `<p><strong>${k[1]}.</strong> ${m(k[2])}</p>` : `<p>${m(l)}</p>`; }).join('');
