// Desmos on the test screen.
// Now: the official desmos.com opens in its own window over the left half of the screen, and the question moves to the right half.
// Inside the page: SITE.desmosFrame (desmos.com in a panel) or SITE.desmosKey (its API). Both need an agreement with Desmos first.
const CALC = { open: false, el: null, win: null }, DESMOS = 'https://www.desmos.com/calculator';
const inPage = () => !!(window.SITE.desmosKey || window.SITE.desmosFrame);
const calcButton = () => inPage() ? `<button data-act="calc" aria-pressed="${CALC.open}">Desmos</button>` : `<a href="${DESMOS}" target="_blank" rel="noopener" data-desmos class="${CALC.open ? 'on' : ''}">Desmos</a>`;

function openWindow() {                 // true if the window opened; otherwise the link opens Desmos in a tab
  if (CALC.win && !CALC.win.closed) { CALC.win.focus(); return true; }
  if (innerWidth < 981) return false;
  const s = window.screen, w = Math.round(s.availWidth / 2);
  try { CALC.win = window.open(DESMOS, 'desmos', `popup=yes,left=${s.availLeft || 0},top=${s.availTop || 0},width=${w},height=${s.availHeight}`); } catch { CALC.win = null; }
  if (!CALC.win) return false;
  CALC.open = true; render();
  const t = setInterval(() => { if (CALC.win && !CALC.win.closed) return; clearInterval(t); CALC.win = null; CALC.open = false; if (route() === 'run') render(); }, 500);
  return true;
}
document.addEventListener('click', e => { if (e.target.closest('[data-desmos]') && openWindow()) e.preventDefault(); });

function buildPanel() {
  const E = CALC.el = document.createElement('section'); E.className = 'calc'; E.setAttribute('aria-label', 'Desmos calculator');
  if (!inPage()) { E.innerHTML = `<div class="dnote"><p>Desmos is open in its own window on this side.</p><p>If it is hidden, bring it back. Your graphs are still there.</p><a href="${DESMOS}" target="_blank" rel="noopener" data-desmos>Show Desmos</a></div>`; return; }
  E.innerHTML = `<header><strong>Desmos</strong><button class="round" data-act="calc" aria-label="Close calculator">${ICON.close}</button></header><div class="dbox"><p>Loading Desmos…</p></div>`;
  const box = $('.dbox', E); if (!window.SITE.desmosKey) { box.innerHTML = `<iframe src="${DESMOS}" title="Desmos graphing calculator"></iframe>`; return; }
  const s = document.createElement('script'), fail = () => { box.innerHTML = `<p>Desmos did not load. <a href="${DESMOS}" target="_blank" rel="noopener">Open it on desmos.com</a></p>`; };
  s.src = `https://www.desmos.com/api/v1.11/calculator.js?apiKey=${encodeURIComponent(window.SITE.desmosKey)}`;
  s.onload = () => { try { box.innerHTML = ''; CALC.api = Desmos.GraphingCalculator(box, { border: false }); } catch { fail(); } }; s.onerror = fail; document.head.append(s);
}
// Redraws the test around the panel. The panel itself stays in the page, so its contents are never reloaded.
function paintRun(v) {
  const old = $('#calcslot', v), t = document.createElement('div'); t.innerHTML = runView(); const run = t.firstElementChild, fresh = $('#calcslot', run);
  if (!old || !fresh || !CALC.el) v.innerHTML = t.innerHTML;
  else { const box = old.parentElement; box.className = run.className; [...box.children].forEach(c => c !== old && c.remove()); let before = true; [...run.children].forEach(c => { if (c === fresh) before = false; else before ? box.insertBefore(c, old) : box.append(c); }); }
  if (CALC.open) mountCalc();
}
function mountCalc() { const slot = $('#calcslot'); if (!slot) return; if (!CALC.el) buildPanel(); if (CALC.el.parentElement !== slot) slot.replaceChildren(CALC.el); CALC.api?.resize(); }
function toggleCalc() { CALC.open = !CALC.open; render(); if (!CALC.open) $('[data-act=calc]')?.focus(); }
