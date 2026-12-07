/* Общие детали остановок: оверлей, голосовые с субтитрами, снегопад, текстуры. */
(() => {
  'use strict';
  const { animate, utils, stagger } = anime;
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.STOP_PAGES = window.STOP_PAGES || {};

  // ---------- шум (для снега, тумана, инея) ----------
  function noiseCanvas(N, color, lo = 0.32, span = 0.5) {
    const c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d'), img = x.createImageData(N, N);
    const oct = [4, 8, 16, 32, 64].map((g) => { const a = new Float32Array(g * g); for (let i = 0; i < a.length; i++) a[i] = Math.random(); return { g, a }; });
    const sm = (t) => t * t * (3 - 2 * t);
    for (let yy = 0; yy < N; yy++) for (let xx = 0; xx < N; xx++) {
      let v = 0, amp = 0.55, tot = 0;
      for (const o of oct) {
        const fx = xx / N * o.g, fy = yy / N * o.g, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0);
        const i = (X, Y) => o.a[((Y % o.g) * o.g) + (X % o.g)];
        const a = i(x0, y0) + (i(x0 + 1, y0) - i(x0, y0)) * tx, b = i(x0, y0 + 1) + (i(x0 + 1, y0 + 1) - i(x0, y0 + 1)) * tx;
        v += (a + (b - a) * ty) * amp; tot += amp; amp *= 0.5;
      }
      const al = Math.max(0, Math.min(1, (v / tot - lo) / span)), k = (yy * N + xx) * 4;
      img.data[k] = color[0]; img.data[k + 1] = color[1]; img.data[k + 2] = color[2]; img.data[k + 3] = Math.round(sm(al) * 255);
    }
    x.putImageData(img, 0, 0); return c;
  }
  function grainURL() {
    const c = document.createElement('canvas'); c.width = c.height = 220;
    const x = c.getContext('2d'), img = x.createImageData(220, 220);
    for (let i = 0; i < img.data.length; i += 4) { const v = 200 + Math.random() * 55; img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v + 4; img.data[i + 3] = 26; }
    x.putImageData(img, 0, 0); return c.toDataURL();
  }

  // ---------- снегопад ----------
  function Snow(canvas) {
    const ctx = canvas.getContext('2d'); let W, H, dpr, flakes = [], raf = 0, target = 0, density = 0, tint = 'rgba(255,255,255,';
    const resize = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; };
    const make = () => ({ x: Math.random() * W, y: Math.random() * H - H, z: 0.3 + Math.random() * 0.7, ph: Math.random() * 6.28 });
    function frame(t) {
      density += (target - density) * 0.04;
      const want = Math.round(density * 160);
      while (flakes.length < want) flakes.push(make());
      if (flakes.length > want) flakes.length = want;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      for (const f of flakes) {
        f.y += (0.35 + f.z * 1.1); f.x += Math.sin(t / 1400 + f.ph) * 0.35 * f.z + 0.25;
        if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
        if (f.x > W + 6) f.x = -6;
        ctx.fillStyle = tint + (0.35 + f.z * 0.55) + ')';
        ctx.beginPath(); ctx.arc(f.x, f.y, 0.6 + f.z * 1.9, 0, 6.283); ctx.fill();
      }
      raf = (density > 0.01 || target > 0) ? requestAnimationFrame(frame) : 0;
    }
    addEventListener('resize', resize); resize();
    return {
      set(d, ink) { target = REDUCE ? 0 : d; tint = ink ? 'rgba(154,167,180,' : 'rgba(255,255,255,'; if (!raf && target > 0) raf = requestAnimationFrame(frame); },
      stop() { target = 0; density = 0; flakes = []; cancelAnimationFrame(raf); raf = 0; ctx.clearRect(0, 0, canvas.width, canvas.height); },
    };
  }

  // ---------- голосовые с субтитрами ----------
  let playing = null;
  function voice({ src, words, dur, time }) {
    const el = document.createElement('div'); el.className = 'voice';
    const C = 2 * Math.PI * 21;
    el.innerHTML = `
      <button class="voice__btn" type="button" aria-label="Слушать голосовое">
        <svg viewBox="0 0 46 46" aria-hidden="true"><circle class="voice__ring" cx="23" cy="23" r="21"/><circle class="voice__prog" cx="23" cy="23" r="21" stroke-dasharray="${C}" stroke-dashoffset="${C}"/><path class="voice__icon" d="M18.5 14.5v17l13-8.5z"/></svg>
      </button>
      <div class="voice__body"><p class="voice__sub">${words.map((w) => `<span>${w[0]}</span>`).join(' ')}</p><span class="voice__dur">${time}, ${Math.round(dur)} с</span></div>`;
    const audio = new Audio(); audio.preload = 'none';
    const s1 = document.createElement('source'); s1.src = src + '.mp3'; s1.type = 'audio/mpeg';
    const s2 = document.createElement('source'); s2.src = src + '.ogg'; s2.type = 'audio/ogg';
    audio.append(s1, s2);
    const spans = [...el.querySelectorAll('.voice__sub span')], prog = el.querySelector('.voice__prog'), icon = el.querySelector('.voice__icon');
    let raf = 0;
    const PLAY = 'M18.5 14.5v17l13-8.5z', PAUSE = 'M17 15h4v16h-4zM25 15h4v16h-4z';
    const tick = () => {
      const t = audio.currentTime, d = audio.duration || dur;
      prog.setAttribute('stroke-dashoffset', C * (1 - Math.min(1, t / d)));
      spans.forEach((s, i) => s.classList.toggle('is-said', t >= words[i][1] - 0.05));
      if (!audio.paused) raf = requestAnimationFrame(tick);
    };
    const api = {
      el, audio,
      play() { if (playing && playing !== api) playing.pause(); playing = api; audio.play().then(() => { icon.setAttribute('d', PAUSE); tick(); }).catch(() => {}); },
      pause() { audio.pause(); icon.setAttribute('d', PLAY); cancelAnimationFrame(raf); },
      onEnd: null,
    };
    // фоновая музыка (stops/music.js) затихает, пока звучит голос
    audio.addEventListener('play', () => window.BGM && window.BGM.duck(true));
    audio.addEventListener('pause', () => window.BGM && window.BGM.duck(false));
    audio.addEventListener('ended', () => { icon.setAttribute('d', PLAY); spans.forEach((s) => s.classList.add('is-said')); prog.setAttribute('stroke-dashoffset', 0); if (playing === api) playing = null; api.onEnd && api.onEnd(); });
    el.querySelector('button').addEventListener('click', (e) => { e.stopPropagation(); audio.paused ? api.play() : api.pause(); });
    return api;
  }
  const stopAllVoices = () => { if (playing) playing.pause(); playing = null; };

  // сообщение переписки: {who:'his'|'her', name, time, text} или {voice:...}
  function message(m) {
    const el = document.createElement('div'); el.className = 'msg ' + m.who;
    el.innerHTML = `<p class="msg__who">${m.name}${m.voice ? '' : ', ' + m.time}</p>`;
    let v = null;
    if (m.voice) { v = voice({ ...m.voice, time: m.time }); el.appendChild(v.el); }
    else { const p = document.createElement('p'); p.className = 'msg__text'; p.textContent = m.text; el.appendChild(p); }
    return { el, voice: v };
  }
  // «Дальше» ждёт последнего сообщения: каждое проявление запоминает, когда закончится,
  // и кнопка листа не выходит раньше (а если уже вышла, уходит и возвращается после него)
  const gate = { until: 0, shell: null };
  // одна сцена — одно появление: больше трёх элементов не выезжают поштучно, а проявляются вместе
  const reveal = (els, delay = 0, gap = 450) => {
    const n = Array.isArray(els) ? els.filter(Boolean).length : (els && els.length !== undefined ? els.length : 1);
    if (n > 3) gap = 0;
    if (!REDUCE && n) gate.until = Math.max(gate.until, performance.now() + delay + gap * (n - 1) + 600);
    if (gate.shell) gate.shell._regate();
    return animate(els, { opacity: [0, 1], translateY: [10, 0], duration: REDUCE ? 0 : 700, delay: stagger(gap, { start: delay }), ease: 'outCubic' });
  };

  // ---------- оверлей остановки ----------
  function Shell({ title, steps, onClose, cls }) {
    const root = document.createElement('section'); root.className = 'stop' + (cls ? ' ' + cls : ''); root.setAttribute('aria-label', title);
    root.innerHTML = `
      <div class="stop__scenes"></div>
      <canvas class="stop__snow" aria-hidden="true"></canvas>
      <div class="stop__grain" aria-hidden="true"></div>
      <header class="stop__top">
        <button class="stop__close" type="button" aria-label="Вернуться к карте"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        <div class="stop__title">${title}</div><span></span>
        <ol class="stop__steps" aria-hidden="true">${'<li></li>'.repeat(steps)}</ol>
      </header>
      <footer class="stop__foot"><button class="btn-next" type="button">Дальше</button></footer>`;
    document.body.appendChild(root);
    root.querySelector('.stop__grain').style.backgroundImage = `url(${grainURL()})`;
    const scenesEl = root.querySelector('.stop__scenes'), next = root.querySelector('.btn-next');
    const snow = Snow(root.querySelector('.stop__snow'));
    const lis = [...root.querySelectorAll('.stop__steps li')];
    let want = null, waitT = 0;
    // переход с карты (app.js): лист раскрывается из виньетки и сворачивается обратно в маркер
    const fx = window.StopKit && window.StopKit.nextFx; if (window.StopKit) window.StopKit.nextFx = null;
    const shell = {
      root, scenesEl, snow, next,
      step(i) { lis.forEach((li, j) => { li.classList.toggle('is-done', j < i); li.classList.toggle('is-current', j === i); }); },
      showNext(label = 'Дальше') {
        want = label; clearTimeout(waitT);
        const wait = gate.until + 250 - performance.now();
        if (wait > 0) { waitT = setTimeout(() => shell.showNext(label), wait); return; }
        if (next.classList.contains('is-on') && next.textContent === label) return;
        next.textContent = label; next.classList.add('is-on');
        animate(next, { opacity: [0, 1], translateY: [10, 0], duration: REDUCE ? 0 : 500, ease: 'outCubic' });
      },
      hideNext() { want = null; clearTimeout(waitT); gate.until = 0; next.classList.remove('is-on'); utils.set(next, { opacity: 0, translateY: 10 }); },
      // новое сообщение пришло, когда кнопка уже попрошена: кнопка уходит и ждёт его
      _regate() {
        if (want === null || gate.until <= performance.now()) return;
        const label = want;
        if (next.classList.contains('is-on')) { next.classList.remove('is-on'); animate(next, { opacity: 0, translateY: 10, duration: REDUCE ? 0 : 250, ease: 'inQuad' }); }
        shell.showNext(label);
      },
      done: false,
      close() {
        stopAllVoices(); clearTimeout(waitT); want = null;
        if (gate.shell === shell) { gate.shell = null; gate.until = 0; }
        // сначала уходит сцена (текст, нить, снег), потом сам лист: карта не проступает сквозь текст
        const inner = [scenesEl, root.querySelector('.stop__top'), root.querySelector('.stop__foot'), root.querySelector('.stop__snow'), ...root.querySelectorAll(':scope > svg.th-paper')];
        animate(inner, { opacity: 0, duration: REDUCE ? 0 : 300, ease: 'inQuad' });
        const finish = () => { snow.stop(); root.remove(); onClose && onClose(shell.done); };
        if (fx && fx.close && !REDUCE) setTimeout(() => fx.close(root).then(finish, finish), 280);
        else animate(root, { opacity: [1, 0], duration: REDUCE ? 0 : 380, delay: REDUCE ? 0 : 240, ease: 'inQuad', onComplete: finish });
      },
    };
    // остановка пройдена до конца («Вернуться к карте» на последней сцене): карта сама поведёт дальше
    next.addEventListener('click', () => { if (next.textContent === 'Вернуться к карте') shell.done = true; }, true);
    root.querySelector('.stop__close').addEventListener('click', () => shell.close());
    gate.shell = shell; gate.until = 0;
    if (fx && fx.open && !REDUCE) fx.open(root);
    else { utils.set(root, { opacity: 0 }); animate(root, { opacity: 1, duration: REDUCE ? 0 : 500, ease: 'outQuad' }); }
    // одна нить (stops/thread.js): игла из карты выходит на этом листе и ведёт к «Дальше»
    if (window.THREAD) window.THREAD.attachShell(shell);
    return shell;
  }


  // ---------- смена сцен без серого «ничего» ----------
  // Сцена может заранее сказать, какой ей нужен лист: theme 'night' | 'day' и bg — свой тёмный фон под фото.
  // Тогда фон листа меняется сразу и быстро, пока на экране нет текста, а новая сцена проявляется уже на готовом фоне.
  // Между двумя тёмными сценами фон темнеет ещё под старой сценой, чтобы светлый лист не мелькал.
  const lookKey = (r) => r.classList.contains('is-night') + '|' + r.style.backgroundColor;
  function look(sh, c) {
    const r = sh.root;
    if (c.theme === 'night') r.classList.add('is-night'); else if (c.theme === 'day') r.classList.remove('is-night');
    r.style.backgroundColor = c.bg || '';
  }
  const darkScene = (c) => !!c && (c.theme === 'night' || !!c.bg);
  function swap(sh, prevEl, prev, cur, el) {
    const r = sh.root;
    // быстрый перекрас только на время смены: свой медленный рассвет сцена делает уже обычным темпом
    const show = () => { clearTimeout(r._swapT); r.classList.remove('is-swap'); el.classList.add('is-active'); animate(el, { opacity: [0, 1], duration: REDUCE ? 0 : 700, ease: 'outCubic' }); cur.enter && cur.enter(); };
    const fast = () => { r.classList.add('is-swap'); clearTimeout(r._swapT); r._swapT = setTimeout(() => r.classList.remove('is-swap'), REDUCE ? 0 : 700); };
    if (!prevEl) { look(sh, cur); show(); return; }
    const k0 = lookKey(r), early = darkScene(prev) && darkScene(cur);
    if (early) { fast(); look(sh, cur); }
    // сцена уже ушла сама (декабрь: уезжает влево) — не ждём её затухания
    const gone = +getComputedStyle(prevEl).opacity < 0.05;
    animate(prevEl, { opacity: 0, duration: REDUCE || gone ? 0 : 350, ease: 'inQuad', onComplete: () => {
      prevEl.remove();
      if (early) { show(); return; }
      fast(); look(sh, cur);
      setTimeout(show, lookKey(r) !== k0 && !REDUCE ? 320 : 0);
    } });
  }

  // ---------- сценарий остановки: сцены по очереди ----------
  // Обложек и экранов «месяц пройден» нет: лист начинается с первой сцены,
  // а кнопка последней сцены возвращает на карту, и карта сама ведёт к следующему месяцу.
  function run(sh, scenes) {
    let idx = -1, cur = null;
    const show = sh.showNext;
    sh.showNext = (label) => show(label || (idx === scenes.length - 1 ? 'Вернуться к карте' : 'Дальше'));
    function go(i) {
      if (cur && cur.leave) cur.leave();
      const prevEl = sh.scenesEl.querySelector('.scene.is-active'), prev = cur;
      sh.hideNext(); idx = i; sh.step(i);
      const el = document.createElement('div'); el.className = 'scene';
      sh.scenesEl.appendChild(el);
      cur = scenes[i](el, sh);
      swap(sh, prevEl, prev, cur, el);
    }
    sh.next.addEventListener('click', () => { if (idx < scenes.length - 1) go(idx + 1); else { sh.done = true; sh.close(); } });
    go(0);
  }
  // ---------- переписка вещами: полоска бумаги, пришитая к листу двумя стежками ----------
  // lines — строка или массив строк (несколько её сообщений подряд на одной полоске); voice — {src, words, dur}
  let slipN = 0;
  function slip(who, time, lines, voiceOpt) {
    const el = document.createElement('div'); el.className = 'slip ' + who;
    el.style.setProperty('--r', ((slipN++ % 2 ? 1 : -1) * (0.4 + (slipN % 3) * 0.25)).toFixed(2) + 'deg');
    const name = who === 'his' ? 'Владислав' : 'Лиза';
    el.innerHTML = `<p class="slip__who">${name}${time ? ', ' + time : ''}</p>`;
    let v = null;
    if (voiceOpt) { v = voice({ ...voiceOpt, time: 'голосовое' }); el.appendChild(v.el); }
    (Array.isArray(lines) ? lines : lines ? [lines] : []).forEach((t) => { const p = document.createElement('p'); p.className = 'slip__text'; p.textContent = t; el.appendChild(p); });
    return { el, voice: v };
  }
  // строка, прошитая красной нитью: стежки под словами проступают слева направо (по всем строкам переноса)
  function stitchUnder(span, delay = 0, dur = 1300) {
    const host = span.offsetParent || span.parentElement; if (!host) return;
    const hr = host.getBoundingClientRect(), rects = [...span.getClientRects()].filter((r) => r.width > 2);
    if (!rects.length) return;
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'stitch-svg'); svg.setAttribute('aria-hidden', 'true');
    const id = 'stm' + Math.random().toString(36).slice(2, 8);
    const mask = document.createElementNS(NS, 'mask'); mask.setAttribute('id', id); svg.appendChild(mask);
    const g = document.createElementNS(NS, 'g'); g.setAttribute('mask', `url(#${id})`); svg.appendChild(g);
    const segs = rects.map((r) => {
      const x1 = r.left - hr.left + host.scrollLeft, x2 = r.right - hr.left + host.scrollLeft, y = r.bottom - hr.top + host.scrollTop + 2;
      const d = `M${x1.toFixed(1)} ${y.toFixed(1)}H${x2.toFixed(1)}`;
      const st = document.createElementNS(NS, 'path'); st.setAttribute('d', d); st.setAttribute('class', 'stitch-svg__st'); g.appendChild(st);
      const m = document.createElementNS(NS, 'path'); m.setAttribute('d', d); m.setAttribute('stroke', '#fff'); m.setAttribute('stroke-width', '10'); mask.appendChild(m);
      const L = x2 - x1; m.style.strokeDasharray = `${L} ${L + 20}`; m.style.strokeDashoffset = L;
      return { m, L };
    });
    host.appendChild(svg);
    const total = segs.reduce((a, b) => a + b.L, 0), o = { k: 0 };
    const draw = () => { let left = o.k; segs.forEach((sg) => { const v = Math.max(0, Math.min(sg.L, left)); sg.m.style.strokeDashoffset = sg.L - v; left -= sg.L; }); };
    animate(o, { k: total, duration: REDUCE ? 0 : dur, delay: REDUCE ? 0 : delay, ease: 'inOutSine', onUpdate: draw, onComplete: draw });
    return svg;
  }
  // тактильный «тик»: Android — vibrate, iOS 18 — клик по скрытому переключателю (input switch)
  const hapLabel = (() => { const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.id = 'kitHap'; i.tabIndex = -1; i.setAttribute('aria-hidden', 'true');
    const l = document.createElement('label'); l.htmlFor = 'kitHap'; l.setAttribute('aria-hidden', 'true');
    i.style.cssText = l.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;pointer-events:none';
    document.addEventListener('DOMContentLoaded', () => document.body.append(i, l)); if (document.body) document.body.append(i, l); return l; })();
  const haptic = () => { try { navigator.vibrate && navigator.vibrate(12); } catch (e) { /* нет вибро */ } try { hapLabel.click(); } catch (e) { /* нет */ } };

  const T = (who, time, text) => message({ who, name: who === 'his' ? 'Владислав' : 'Лиза', time, text });
  const TV = (who, time, voice) => message({ who, name: who === 'his' ? 'Владислав' : 'Лиза', time, voice });
  const later = (fn, ms) => setTimeout(fn, REDUCE ? 0 : ms);

  // типовая сцена: переписка
  // groups: [{ sep: 'дата', msgs: [message, ...] }]
  const chatScene = (c) => (el, sh) => {
    el.innerHTML = `<div class="scene__pad"><div class="quote">${c.title ? `<p class="quote__time">${c.title}</p>` : ''}</div></div>`;
    const box = el.querySelector('.quote'); const seq = [];
    if (c.title) seq.push(box.firstChild);
    c.groups().forEach((g, gi) => {
      if (g.sep) { const p = document.createElement('p'); p.className = 'datesep'; if (gi === 0 && !c.title) p.style.marginTop = '0'; p.textContent = g.sep; box.appendChild(p); seq.push(p); }
      const th = document.createElement('div'); th.className = 'thread'; box.appendChild(th);
      g.msgs.forEach((m) => { th.appendChild(m.el); seq.push(m.el); });
    });
    const cd = c.coda ? coda(c.coda) : null; if (cd) box.appendChild(cd);
    utils.set(seq, { opacity: 0 });
    // больше трёх сообщений — проявляются вместе (см. reveal), потом лист медленно докручивается
    const many = seq.length > 3, gap = many ? 0 : (c.gap || 650);
    return {
      theme: c.night === false ? 'day' : c.night ? 'night' : undefined,
      enter() {
        if (c.night === false) sh.root.classList.remove('is-night'); else if (c.night) sh.root.classList.add('is-night');
        sh.root.classList.remove('on-photo'); sh.snow.set(c.snow ?? 0, !!c.ink);
        reveal(seq, 200, gap);
        // длинная переписка: лист плавно докручивается за каждым новым сообщением, последнее видно целиком над кнопкой
        const pad = el.querySelector('.scene__pad');
        if (!many) seq.forEach((m, i) => later(() => {
          const r = m.getBoundingClientRect(), pr = pad.getBoundingClientRect(), over = r.bottom + 14 - pr.bottom;
          if (over > 0) glide(pad, pad.scrollTop + over);
        }, 200 + i * gap + 80));
        // много сообщений сразу: пауза на чтение верха, потом лист медленно едет вниз до последнего
        else later(() => glide(pad, pad.scrollHeight, Math.min(9000, Math.max(2000, (pad.scrollHeight - pad.clientHeight) * 14))), 3200);
        if (cd) codaIn(cd, pad, many ? 3200 + Math.min(9000, Math.max(2000, (pad.scrollHeight - pad.clientHeight) * 14)) : 200 + seq.length * gap + 900);
        sh.showNext(c.next);
      },
      leave() { stopAllVoices(); },
    };
  };
  // плавная докрутка: медленно, чтобы успеть прочитать; касание или колесо её останавливает
  function glide(pad, top, ms) {
    if (!pad) return null;
    top = Math.max(0, Math.min(top, pad.scrollHeight - pad.clientHeight));
    const dist = Math.abs(top - pad.scrollTop); if (dist < 2) return null;
    if (REDUCE) { pad.scrollTop = top; return null; }
    const o = { y: pad.scrollTop };
    const a = animate(o, { y: top, duration: ms || Math.min(4200, Math.max(1100, dist * 9)), ease: 'inOutSine', onUpdate: () => { pad.scrollTop = o.y; } });
    const stop = () => { a.pause(); pad.removeEventListener('pointerdown', stop); pad.removeEventListener('wheel', stop); };
    pad.addEventListener('pointerdown', stop, { once: true }); pad.addEventListener('wheel', stop, { once: true, passive: true });
    return a;
  }
  // ---------- итог месяца (07.12): короткая карточка с тёплыми словами в конце каждого месяца ----------
  // coda(text) → элемент; показывать через codaIn(el, pad): проступает, стежки над ним прошиваются, лист доезжает
  function coda(text, sub) {
    const el = document.createElement('div'); el.className = 'coda';
    el.innerHTML = `<svg class="coda__st" viewBox="0 0 120 8" aria-hidden="true">${Array.from({ length: 8 }, (_, i) => `<line x1="${4 + i * 15}" y1="4.4" x2="${13 + i * 15}" y2="4"/>`).join('')}</svg><p class="coda__t">${text}</p>${sub ? `<p class="coda__s">${sub}</p>` : ''}`;
    el.style.opacity = 0;
    return el;
  }
  function codaIn(el, pad, delay = 0) {
    later(() => {
      animate(el, { opacity: [0, 1], translateY: [12, 0], duration: REDUCE ? 0 : 1100, ease: 'outCubic' });
      animate(el.querySelectorAll('.coda__st line'), { opacity: [0, 1], scaleX: [0, 1], duration: REDUCE ? 0 : 240, delay: stagger(REDUCE ? 0 : 90), ease: 'outQuad' });
      if (pad) later(() => { const r = el.getBoundingClientRect(), pr = pad.getBoundingClientRect(), over = r.bottom + 24 - pr.bottom; if (over > 0) glide(pad, pad.scrollTop + over); }, 300);
    }, delay);
  }
  // ---------- история месяца (07.12): начало → событие → итог; реплики карточками, она справа, он слева ----------
  // c: { date, h, groups: [{ sep, msgs: [[who, time, lines], ...] }], coda, night }
  const storyScene = (c) => (el, sh) => {
    el.innerHTML = `<div class="scene__pad"><div class="page story">${c.date ? `<p class="page__date">${c.date}</p>` : ''}${c.h ? `<h2 class="page__h">${c.h}</h2>` : ''}</div></div>`;
    const page = el.querySelector('.story'), seq = [...page.children];
    c.groups.forEach((g) => {
      if (g.sep) { const p = document.createElement('p'); p.className = 'datesep'; p.textContent = g.sep; page.appendChild(p); seq.push(p); }
      if (g.cap) { const p = document.createElement('p'); p.className = 'page__cap story__cap'; p.innerHTML = g.cap; page.appendChild(p); seq.push(p); }
      const box = document.createElement('div'); box.className = 'slips'; page.appendChild(box);
      (g.msgs || []).forEach(([who, time, lines]) => { const m = slip(who, time, lines); box.appendChild(m.el); seq.push(m.el); });
    });
    const cd = c.coda ? coda(c.coda) : null; if (cd) page.appendChild(cd);
    utils.set(seq, { opacity: 0 });
    const timers = [];
    return {
      theme: c.night ? 'night' : 'day',
      enter() {
        if (c.night) sh.root.classList.add('is-night'); else sh.root.classList.remove('is-night');
        sh.root.classList.remove('on-photo'); sh.snow.set(c.night ? 0.1 : 0, !c.night);
        const pad = el.querySelector('.scene__pad');
        // по одной: короткая пауза на чтение, длинным сообщениям — больше; лист медленно едет следом
        let t = 200;
        seq.forEach((n) => {
          const len = (n.textContent || '').length;
          timers.push(setTimeout(() => {
            animate(n, { opacity: [0, 1], translateY: [10, 0], duration: REDUCE ? 0 : 700, ease: 'outCubic' });
            const r = n.getBoundingClientRect(), pr = pad.getBoundingClientRect(), over = r.bottom + 16 - pr.bottom;
            if (over > 0) glide(pad, pad.scrollTop + over);
          }, REDUCE ? 0 : t));
          t += n.classList.contains('slip') ? Math.min(2600, 700 + len * 22) : 380;
        });
        if (cd) codaIn(cd, pad, REDUCE ? 0 : t + 400);
        timers.push(setTimeout(() => sh.showNext(c.next), REDUCE ? 0 : t + (cd ? 1400 : 0)));
      },
      leave() { timers.forEach(clearTimeout); stopAllVoices(); },
    };
  };
  window.StopKit = { glide, nextFx: null, slip, stitchUnder, haptic, Shell, voice, message, reveal, noiseCanvas, stopAllVoices, REDUCE, run, swap, T, TV, later, chatScene, coda, codaIn, storyScene };
})();
