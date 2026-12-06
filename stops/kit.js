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
  const reveal = (els, delay = 0, gap = 450) => animate(els, { opacity: [0, 1], translateY: [10, 0], duration: REDUCE ? 0 : 600, delay: stagger(gap, { start: delay }), ease: 'outCubic' });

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
    const shell = {
      root, scenesEl, snow, next,
      step(i) { lis.forEach((li, j) => { li.classList.toggle('is-done', j < i); li.classList.toggle('is-current', j === i); }); },
      showNext(label = 'Дальше') {
        next.textContent = label; next.classList.add('is-on');
        animate(next, { opacity: [0, 1], translateY: [10, 0], duration: REDUCE ? 0 : 500, ease: 'outCubic' });
      },
      hideNext() { next.classList.remove('is-on'); utils.set(next, { opacity: 0, translateY: 10 }); },
      done: false,
      close() {
        stopAllVoices();
        // сначала уходит сцена (текст, нить, снег), потом сам лист: карта не проступает сквозь текст
        const inner = [scenesEl, root.querySelector('.stop__top'), root.querySelector('.stop__foot'), root.querySelector('.stop__snow'), ...root.querySelectorAll(':scope > svg.th-paper')];
        animate(inner, { opacity: 0, duration: REDUCE ? 0 : 280, ease: 'inQuad' });
        animate(root, { opacity: [1, 0], duration: REDUCE ? 0 : 380, delay: REDUCE ? 0 : 240, ease: 'inQuad', onComplete: () => { snow.stop(); root.remove(); onClose && onClose(shell.done); } });
      },
    };
    // остановка пройдена до конца («Вернуться к карте» на последней сцене): карта сама поведёт дальше
    next.addEventListener('click', () => { if (next.textContent === 'Вернуться к карте') shell.done = true; }, true);
    root.querySelector('.stop__close').addEventListener('click', () => shell.close());
    utils.set(root, { opacity: 0 });
    animate(root, { opacity: 1, duration: REDUCE ? 0 : 500, ease: 'outQuad' });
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
    const show = () => { clearTimeout(r._swapT); r.classList.remove('is-swap'); el.classList.add('is-active'); animate(el, { opacity: [0, 1], duration: REDUCE ? 0 : 600, ease: 'outQuad' }); cur.enter && cur.enter(); };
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
  function run(sh, scenes) {
    let idx = -1, cur = null;
    function go(i) {
      if (cur && cur.leave) cur.leave();
      const prevEl = sh.scenesEl.querySelector('.scene.is-active'), prev = cur;
      sh.hideNext(); idx = i; sh.step(i);
      const el = document.createElement('div'); el.className = 'scene';
      sh.scenesEl.appendChild(el);
      cur = scenes[i](el, sh);
      swap(sh, prevEl, prev, cur, el);
    }
    sh.next.addEventListener('click', () => { if (idx < scenes.length - 1) go(idx + 1); else sh.close(); });
    go(0);
  }
  const T = (who, time, text) => message({ who, name: who === 'his' ? 'Владислав' : 'Лиза', time, text });
  const TV = (who, time, voice) => message({ who, name: who === 'his' ? 'Владислав' : 'Лиза', time, voice });
  const later = (fn, ms) => setTimeout(fn, REDUCE ? 0 : ms);

  // типовые сцены
  const coverScene = (c) => (el, sh) => {
    el.innerHTML = `<div class="scene__pad"><div class="cover">
      <p class="cover__count">${c.count}</p><h2 class="cover__name">${c.name}</h2>
      <p class="cover__time">${c.time}</p><p class="cover__place">${c.place}</p>
      <p class="cover__lead">${c.lead}</p></div></div>`;
    const parts = el.querySelectorAll('.cover > *'); utils.set(parts, { opacity: 0 });
    return { enter() { sh.root.classList.remove('on-photo'); sh.snow.set(c.snow ?? 0.2, c.white ? false : true); reveal(parts, 150, 260); later(() => sh.showNext(), 1800); } };
  };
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
    utils.set(seq, { opacity: 0 });
    const gap = c.gap || 650;
    return {
      theme: c.night === false ? 'day' : c.night ? 'night' : undefined,
      enter() {
        if (c.night === false) sh.root.classList.remove('is-night'); else if (c.night) sh.root.classList.add('is-night');
        sh.root.classList.remove('on-photo'); sh.snow.set(c.snow ?? 0, !!c.ink);
        reveal(seq, 200, gap);
        later(() => { const pad = el.querySelector('.scene__pad'); pad.scrollTo({ top: pad.scrollHeight, behavior: REDUCE ? 'auto' : 'smooth' }); }, 200 + seq.length * gap);
        later(() => sh.showNext(c.next), 400 + Math.min(seq.length, 6) * gap);
      },
      leave() { stopAllVoices(); },
    };
  };
  const finalScene = (c) => (el, sh) => {
    el.innerHTML = `<div class="scene__pad"><div class="final"><p class="final__line">${c.l1}</p><p class="final__line">${c.l2}</p><p class="final__note">${c.note}</p></div></div>`;
    const parts = el.querySelectorAll('.final > *'); utils.set(parts, { opacity: 0 });
    return { theme: c.night === false ? 'day' : undefined, enter() { if (c.night === false) sh.root.classList.remove('is-night'); sh.root.classList.remove('on-photo'); sh.snow.set(c.snow ?? 0, true); reveal(parts, 200, 700); later(() => sh.showNext('Вернуться к карте'), 2000); } };
  };

  window.StopKit = { Shell, voice, message, reveal, noiseCanvas, stopAllVoices, REDUCE, run, swap, T, TV, later, coverScene, chatScene, finalScene };
})();
