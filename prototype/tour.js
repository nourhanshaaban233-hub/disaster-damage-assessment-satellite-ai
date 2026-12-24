/* Guided tour player. It knows nothing about a project: each demo gives it stages and steps.
   Tour({ id, title, text, color, stages:[{name, done}], steps:[{stage, at, title, text, why, before, tap, act, after, side}], reset, button })
   at      the part to point at: a selector, or a function that returns the element
   tap     the step is one click: true for the part itself, or a selector or function for the button inside it.
           The visitor may click it instead of pressing Next
   act     what the pointer does when the visitor goes on; before / after get the page ready   */
window.Tour = function (o) {
  'use strict';
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, N = o.steps.length, KEY = 'tour:' + o.id;
  const L = document.createElement('div');
  L.className = 'gt'; L.style.setProperty('--gt', o.color || '#0E5A5E'); if (o.font) L.style.setProperty('--gt-font', o.font);
  L.innerHTML = `<div class="gt__shade" hidden></div><div class="gt__guard" hidden></div><div class="gt__ring" hidden><i></i></div>
<div class="gt__dock" role="group" aria-label="Stages of the cycle" hidden>${o.stages.map((s, i) => `${i ? '<em></em>' : ''}<button type="button" data-gt="stage" data-i="${i}"><span>${i + 1}</span>${s.name}</button>`).join('')}</div>
<div class="gt__box" role="dialog" aria-label="Guided tour" hidden><div class="gt__in"><div class="gt__top"><span class="gt__stage"></span><span class="gt__count"></span><button type="button" class="gt__x" data-gt="stop" aria-label="Close the tour">✕</button></div>
<div class="gt__segs" aria-hidden="true">${o.stages.map(() => '<span><i></i></span>').join('')}</div><div aria-live="polite"><h2></h2><p class="gt__text"></p><p class="gt__why"></p><p class="gt__try">Click it yourself, or press Next.</p></div>
<div class="gt__btns"><button type="button" class="gt__b" data-gt="back">Back</button><button type="button" class="gt__b" data-gt="play"></button><button type="button" class="gt__b gt__b--main" data-gt="next">Next</button></div></div><div class="gt__time"><i></i></div></div>
<svg class="gt__hand" viewBox="0 0 26 30" aria-hidden="true" style="display:none"><path d="M2 2v21l5.6-5 3.7 9 4-1.700-3.700-8.700H19z" fill="#14212B" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg><div class="gt__wait" role="status" hidden>Getting this step ready…</div><div class="gt__card" role="dialog" aria-label="Guided tour" hidden></div>`;
  const q = (s) => L.querySelector(s), shade = q('.gt__shade'), guard = q('.gt__guard'), ring = q('.gt__ring'), box = q('.gt__box'), dock = q('.gt__dock'), card = q('.gt__card'), wait = q('.gt__wait'), bar = q('.gt__time i');
  /* The hand is a wrapper, so the click circle can sit on it. */
  const hand = document.createElement('div'); { const s = q('svg.gt__hand'); s.removeAttribute('style'); s.removeAttribute('class'); s.setAttribute('width', 26); s.setAttribute('height', 30); hand.className = 'gt__hand'; hand.hidden = true; s.replaceWith(hand); hand.append(s); }
  let n = -1, run = 0, on = false, busy = false, playing = false, fast = false, over = false, spent = 0, need = 0, last = 0, el = null, seen = '', mode = '', tries = 0, fits = true;
  /* A question such as "Send it now?" would stop the tour, so the tour says yes while it runs. */
  const ask = window.confirm, yes = (v) => { window.confirm = v ? () => true : ask; };
  const sleep = (t) => new Promise((r) => setTimeout(r, fast ? 0 : calm ? Math.min(t, 120) : t));
  const shown = (e) => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const find = (at) => { if (typeof at === 'function') { const e = at(); return shown(e) ? e : null; } if (at instanceof Element) return shown(at) ? at : null; const top = [...document.querySelectorAll('dialog[open]')].pop(); return [...(top || document).querySelectorAll(at)].find(shown) || [...document.querySelectorAll(at)].find(shown) || null; };
  /* A title that stays in place while its window scrolls must not cover the part. */
  const head = (e) => { const h = o.sticky && [...document.querySelectorAll(o.sticky)].find((x) => shown(x) && !x.contains(e) && x.parentElement.contains(e) && x.compareDocumentPosition(e) & 4); return h || null; };
  const secs = (s) => Math.max(4, 1.2 + (s.title + ' ' + s.text + ' ' + (s.why || '')).split(/\s+/).length * .22);

  /* ---- What a step can do on the page ---- */
  function tools(id) {
    const alive = () => { if (id !== run) throw new Error('tour stopped'); };
    const T = {
      find, get fast() { return fast; },
      async wait(t) { await sleep(t); alive(); },
      async until(f, t = 6000) { const end = Date.now() + t; for (;;) { alive(); const r = f(); if (r) return r; if (Date.now() > end) return null; await new Promise((k) => setTimeout(k, 30)); } },
      async part(at) { const e = await T.until(() => find(at)); if (!e) throw new Error('part not found: ' + at); return e; },
      async point(at) {
        const e = await T.part(at); if (fast) return e;
        let r = e.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) { e.scrollIntoView({ block: 'center', inline: 'nearest' }); await T.wait(80); r = e.getBoundingClientRect(); }
        if (hand.hidden) { hand.hidden = false; hand.style.transition = 'none'; hand.style.transform = `translate(${innerWidth / 2}px,${innerHeight * .7}px)`; void hand.offsetWidth; hand.style.transition = ''; }
        const x = r.left + Math.min(r.width / 2, Math.max(24, r.width - 24)), y = r.top + Math.min(r.height * .6, r.height - 6);
        hand.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; await T.wait(760); return e;
      },
      async click(at) { const e = await T.point(at); if (!fast) { hand.classList.remove('press'); void hand.offsetWidth; hand.classList.add('press'); await T.wait(220); } alive(); { const k = e.isConnected ? e : await T.part(at); if (k.click) k.click(); else k.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); } await T.wait(320); },
      async type(at, text) {
        const e = await T.point(at), put = (v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
        if (fast || calm) put(text); else for (let i = 1; i <= text.length; i++) { alive(); put(text.slice(0, i)); await T.wait(28); }
        await T.wait(350);
      },
      async choose(at, value) { const e = await T.point(at); alive(); e.value = value; e.dispatchEvent(new Event('change', { bubbles: true })); await T.wait(320); }
    };
    return T;
  }

  /* ---- Layer: always on top, also over an open window of the page ---- */
  function attach() {
    const host = [...document.querySelectorAll('dialog[open]')].pop() || document.body;
    const up = !L.showPopover || L.matches(':popover-open');
    if (L.parentNode === host && up) return;
    const f = L.contains(document.activeElement) ? document.activeElement : null;
    if (L.showPopover) { if (L.isConnected && L.matches(':popover-open')) L.hidePopover(); L.setAttribute('popover', 'manual'); }
    if (L.parentNode !== host) host.append(L);
    if (L.showPopover) L.showPopover();
    if (f) f.focus({ preventScroll: true }); seen = '';
  }
  function detach() { if (L.showPopover && L.isConnected && L.matches(':popover-open')) L.hidePopover(); L.remove(); }

  function place() {
    const W = document.documentElement.clientWidth, H = innerHeight, s = o.steps[n], small = W <= 760;
    if (el && !el.isConnected && !busy) el = find(s.at);
    const r = el && shown(el) ? el.getBoundingClientRect() : null, p = s && s.pad != null ? s.pad : 6;
    let a = r ? [r.left - p, r.top - p, r.right + p, r.bottom + p] : null;
    if (a) { const c = el.closest(o.scroller || '.gt-none'); if (c) { const k = c.getBoundingClientRect(); a = [Math.max(a[0], k.left), Math.max(a[1], k.top), Math.min(a[2], k.right), Math.min(a[3], k.bottom)]; } const t = head(el); if (t) a[1] = Math.max(a[1], t.getBoundingClientRect().bottom + 2); a = [Math.max(a[0], 5), Math.max(a[1], 5), Math.min(a[2], W - 5), Math.min(a[3], H - 5)]; if (a[2] - a[0] < 8 || a[3] - a[1] < 8) a = null; }
    const bh = box.offsetHeight, bw = box.offsetWidth, sig = [a && a.map(Math.round), W, H, bh, busy, box.hidden].join();
    if (sig === seen) return; seen = sig;
    ring.hidden = !a || busy;
    if (a) {
      const [x, y, X, Y] = a.map(Math.round), k = Math.min(12, (X - x) / 2, (Y - y) / 2);
      Object.assign(ring.style, { left: x + 'px', top: y + 'px', width: X - x + 'px', height: Y - y + 'px' }); ring.classList.toggle('edge', x < 14); ring.classList.toggle('top', y < 14);
      shade.style.clipPath = `path(evenodd,"M0 0H${W + 40}V${H + 600}H0Z M${x + k} ${y}H${X - k}Q${X} ${y} ${X} ${y + k}V${Y - k}Q${X} ${Y} ${X - k} ${Y}H${x + k}Q${x} ${Y} ${x} ${Y - k}V${y + k}Q${x} ${y} ${x + k} ${y}Z")`;
    } else shade.style.clipPath = '';
    if (box.hidden) return;
    if (small) { const low = a && (a[1] + a[3]) / 2 > H * .52; box.style.top = (low ? 8 : H - bh - 8) + 'px'; return; }
    const g = 20, foot = H - 68, mid = (v, len, max) => Math.max(12, Math.min(v, max - len - 12));
    let at = [mid((W - bw) / 2, bw, W), mid((foot - bh) / 2, bh, foot)];
    if (a) {
      const [x, y, X, Y] = a, S = { right: X + g + bw <= W - 12 && [X + g, mid((y + Y - bh) / 2, bh, foot)], left: x - g - bw >= 12 && [x - g - bw, mid((y + Y - bh) / 2, bh, foot)], bottom: Y + g + bh <= foot && [mid((x + X - bw) / 2, bw, W), Y + g], top: y - g - bh >= 12 && [mid((x + X - bw) / 2, bw, W), y - g - bh] };
      const side = [s.side, 'right', 'bottom', 'left', 'top'].map((k) => S[k]).find(Boolean); fits = !!side;
      /* No free side: take the corner that hides the least of the part. */
      const hides = ([l, t]) => Math.max(0, Math.min(X, l + bw) - Math.max(x, l)) * Math.max(0, Math.min(Y, t + bh) - Math.max(y, t));
      at = side || [[W - bw - 16, foot - bh - 8], [W - bw - 16, 16], [16, foot - bh - 8], [16, 16]].sort((c, d) => hides(c) - hides(d))[0];
    }
    box.style.left = Math.round(at[0]) + 'px'; box.style.top = Math.round(at[1]) + 'px';
  }
  function tick(t) {
    if (!on) return; const d = Math.min(1500, last ? t - last : 0); last = t;
    attach(); if (mode === 'step') { place(); if (playing && !busy && !over && !document.hidden) { spent += d / 1000; bar.style.transform = `scaleX(${Math.min(1, spent / need)})`; if (spent >= need) next(); } }
    requestAnimationFrame(tick);
  }

  /* ---- Showing a step ---- */
  function paint() {
    const s = o.steps[n], of = (i) => o.steps.filter((x) => x.stage === i), pos = of(s.stage).indexOf(s) + 1;
    q('.gt__stage').textContent = `Stage ${s.stage + 1} of ${o.stages.length}: ${o.stages[s.stage].name}`; q('.gt__count').textContent = `Step ${n + 1} of ${N}`;
    [...L.querySelectorAll('.gt__segs i')].forEach((e, i) => { e.style.width = i < s.stage ? '100%' : i > s.stage ? '0' : Math.round(pos / of(i).length * 100) + '%'; });
    [...dock.querySelectorAll('button')].forEach((b, i) => { b.className = i < s.stage ? 'done' : i === s.stage ? 'on' : ''; if (i === s.stage) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    box.querySelector('h2').textContent = s.title; q('.gt__text').textContent = s.text; q('.gt__why').hidden = !s.why; q('.gt__why').innerHTML = '<b>Why: </b>'; q('.gt__why').append(s.why || '');
    q('.gt__try').hidden = !s.tap; q('[data-gt=back]').disabled = !n; q('[data-gt=next]').textContent = n === N - 1 ? 'Finish' : 'Next'; ring.querySelector('i').textContent = n + 1; playText();
  }
  function playText() { q('[data-gt=play]').textContent = playing ? 'Pause' : 'Play'; q('[data-gt=play]').setAttribute('aria-label', playing ? 'Pause the tour' : 'Play the tour'); }
  function view(m) { mode = m; shade.hidden = m === 'invite'; dock.hidden = m !== 'step'; box.hidden = m !== 'step'; card.hidden = m === 'step'; card.classList.toggle('gt__card--end', m === 'end'); if (m !== 'step') { guard.hidden = ring.hidden = hand.hidden = true; shade.style.clipPath = ''; } seen = ''; }
  async function enter(i, T) {
    n = i; const s = o.steps[i]; if (s.before) await s.before(T); el = await T.part(s.at); if (fast) return;
    paint(); view('step'); box.hidden = true; place();
    const r = el.getBoundingClientRect(), small = innerWidth <= 760, tall = r.height > innerHeight * (small ? .4 : .55), m = el.style.scrollMarginTop;
    const hd = head(el); el.style.scrollMarginTop = (small ? 28 : hd ? 14 : 40) + (hd ? hd.offsetHeight - (small ? 14 : 0) : 0) + 'px'; el.scrollIntoView({ block: small || tall ? 'start' : 'center', inline: 'nearest', behavior: calm ? 'auto' : 'smooth' });
    const still = async () => { let y = NaN; await T.wait(140); await T.until(() => { const k = el.isConnected ? el.getBoundingClientRect().top : NaN, same = Math.abs(k - y) < 1; y = k; return same; }, 1200); };
    await still();
    if (!el.isConnected) el = find(s.at);
    { const k = el && el.getBoundingClientRect(); if (k && (k.top > innerHeight - 60 || k.bottom < 60)) el.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'instant' }); }
    /* Not enough room beside the part: move the part up, so the box fits below it. */
    box.hidden = false; box.style.visibility = 'hidden'; seen = ''; place(); if (!small && !fits && el) { el.scrollIntoView({ block: 'start', inline: 'nearest', behavior: calm ? 'auto' : 'smooth' }); await still(); }
    box.style.visibility = ''; if (el) el.style.scrollMarginTop = m; spent = 0; need = secs(s); bar.style.transform = 'scaleX(0)'; busy = false; tries = 0; guard.hidden = !!s.tap; L.classList.toggle('gt--tap', !!s.tap); L.classList.remove('gt--act'); seen = ''; attach(); place();
    if (!playing || !L.contains(document.activeElement)) q(playing ? '[data-gt=play]' : '[data-gt=next]').focus({ preventScroll: true });
  }
  async function leave(T, self) {
    const s = o.steps[n];
    if (!self) { if (s.tap) await T.click(s.tap === true ? s.at : s.tap); if (s.act) await s.act(T); }
    if (s.after) await s.after(T); hand.hidden = true;
  }
  const guardRun = async (f) => { const id = run; try { await f(tools(id)); } catch (e) { if (id === run) { console.warn('Guided tour:', e.message); if (tries++ < 1) go(n); else stop(true); } } };
  function next(self) {
    if (busy || mode !== 'step') return; busy = true; guard.hidden = false; L.classList.remove('gt--tap'); L.classList.add('gt--act'); seen = ''; if (!self) box.hidden = !!(o.steps[n].tap || o.steps[n].act);
    guardRun(async (T) => { await leave(T, self); if (n + 1 < N) await enter(n + 1, T); else finish(); });
  }
  /* Back, or a jump to a stage: start again and do the steps before it at once, so the page is always right. */
  function go(i) {
    yes(true); if (!on) { on = true; last = 0; requestAnimationFrame(tick); }
    run++; busy = true; view('step'); box.hidden = ring.hidden = hand.hidden = true; guard.hidden = false; wait.hidden = false; shade.style.clipPath = ''; L.classList.remove('gt--act');
    n = i; paint(); el = null; attach();
    guardRun(async (T) => { fast = window.TOUR_FAST = true; if (o.reset) await o.reset(T); for (let k = 0; k < i; k++) { await enter(k, T); await leave(T); } fast = window.TOUR_FAST = false; wait.hidden = true; await enter(i, T); });
  }
  function start(auto) { playing = auto !== false; try { localStorage.setItem(KEY, '1'); } catch (e) { /* private mode */ } go(0); }
  function finish() {
    busy = false; playing = false; L.classList.remove('gt--act'); card.innerHTML = `<h2>${o.endTitle || 'That is the whole cycle'}</h2><p>${o.endText || ''}</p><ol>${o.stages.map((s) => `<li><span><b>${s.name}.</b> ${s.done}</span></li>`).join('')}</ol><div class="gt__btns"><button type="button" class="gt__b gt__b--main" data-gt="stop">Try it yourself</button><button type="button" class="gt__b" data-gt="again">Watch again</button></div>`;
    view('end'); attach(); card.querySelector('button').focus({ preventScroll: true });
  }
  /* The tour leaves the page as it found it. */
  function stop(quiet) {
    const was = mode; run++; on = false; busy = false; playing = false; fast = window.TOUR_FAST = false; wait.hidden = true; mode = ''; yes(false); detach();
    if (was !== 'invite' && o.reset) { const id = ++run; Promise.resolve(o.reset(tools(id))).catch(() => {}); }
    try { localStorage.setItem(KEY, '1'); } catch (e) { /* private mode */ }
    const b = o.button && document.querySelector(o.button); if (b && !quiet) b.focus({ preventScroll: true });
  }
  function invite() {
    const t = Math.max(1, Math.round(o.steps.reduce((a, s) => a + secs(s) + 2.5, 0) / 60));
    card.innerHTML = `<button type="button" class="gt__x" data-gt="stop" aria-label="Close">✕</button><h2>${o.title}</h2><p>${o.text}</p><div class="gt__btns"><button type="button" class="gt__b gt__b--main" data-gt="auto">Play the tour</button><button type="button" class="gt__b" data-gt="manual">Step by step</button></div><p class="gt__try">${N} steps, about ${t} ${t === 1 ? 'minute' : 'minutes'}</p>`;
    on = true; view('invite'); attach(); requestAnimationFrame(tick);
  }

  L.addEventListener('click', (e) => {
    const b = e.target.closest('[data-gt]'); if (!b) return; const a = b.dataset.gt;
    if (a === 'next') next(); else if (a === 'back') { playing = false; go(n - 1); } else if (a === 'stop') stop(); else if (a === 'auto' || a === 'again') start(true); else if (a === 'manual') start(false); else if (a === 'stage') go(o.steps.findIndex((s) => s.stage === +b.dataset.i));
    else if (a === 'play') { playing = !playing; if (playing) spent = need; else { spent = 0; bar.style.transform = 'scaleX(0)'; } playText(); }
  });
  ['click', 'input', 'change', 'keydown', 'pointerdown', 'pointerover', 'mousedown'].forEach((k) => L.addEventListener(k, (e) => e.stopPropagation()));
  box.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') over = true; }); box.addEventListener('pointerleave', () => { over = false; });
  document.addEventListener('click', (e) => { if (on && mode === 'step' && !busy && e.isTrusted && o.steps[n].tap && el && el.contains(e.target) && (o.steps[n].tap === true || e.target.closest('button,a'))) setTimeout(() => next(true), 0); }, true);
  window.addEventListener('keydown', (e) => {
    if (!on || mode === 'invite') return; const k = e.key, hit = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (k === 'Escape') { hit(); stop(); } else if (mode === 'step' && k === 'ArrowRight') { hit(); next(); } else if (mode === 'step' && k === 'ArrowLeft') { hit(); if (n && !busy) { playing = false; go(n - 1); } }
    else if (k === 'Tab') { const f = [...L.querySelectorAll('button')].filter((b) => shown(b) && !b.disabled); if (!f.length) return; hit(); const i = f.indexOf(document.activeElement); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
  }, true);
  if (o.button) document.querySelector(o.button).addEventListener('click', () => start(true));
  const u = new URLSearchParams(location.search); let old = null; try { old = localStorage.getItem(KEY); } catch (e) { /* private mode */ }
  if (u.has('tour')) start(true); else if (!old && !u.has('notour') && !location.hash && !(o.skip && o.skip(u))) setTimeout(() => { if (!on) invite(); }, 900);
  return { start, stop, go, next, state: () => ({ n, N, get el() { return el; }, busy, on, mode, playing, need }) };
};
