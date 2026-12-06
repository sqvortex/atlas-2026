/* Остановка 2 — Январь: «Спичка в метель», 8 января 2026 (время Лизы, UTC+3). */
(() => {
  'use strict';
  const { animate, utils, stagger } = anime;
  const K = window.StopKit, W8 = window.JAN_WORDS;
  const M = 'media/jan/';
  const V = (n, dur) => ({ src: M + n, words: W8[n], dur });
  const LIZA = 'Лиза', VLAD = 'Владислав';

  function open(onClose) {
    const sh = K.Shell({ title: 'Январь 2026', steps: 5, onClose });
    const scenes = [cover, blizzard, alive, heater, final];
    let idx = -1, cur = null;

    function go(i) {
      if (cur && cur.leave) cur.leave();
      const prevEl = sh.scenesEl.querySelector('.scene.is-active'), prev = cur;
      sh.hideNext(); idx = i; sh.step(i);
      const el = document.createElement('div'); el.className = 'scene';
      sh.scenesEl.appendChild(el);
      cur = scenes[i](el, sh);
      K.swap(sh, prevEl, prev, cur, el);   // фон листа меняется до появления сцены, без серого перехода
    }
    sh.next.addEventListener('click', () => { if (idx < scenes.length - 1) go(idx + 1); else sh.close(); });
    go(0);
  }

  // ---------- 1. обложка ----------
  function cover(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="cover">
      <p class="cover__count">Остановка 2 из 12</p>
      <h2 class="cover__name">Метель на&nbsp;остановке</h2>
      <p class="cover__time">05:30</p>
      <p class="cover__place">8 января, Нижний Новгород</p>
      <p class="cover__lead">Ночью мы играли почти до пяти. А в половине шестого ты уже ехала на работу, в метель.</p>
    </div></div>`;
    const parts = el.querySelectorAll('.cover > *');
    utils.set(parts, { opacity: 0 });
    return {
      enter() {
        sh.root.classList.remove('on-photo'); sh.snow.set(0.55, true);
        K.reveal(parts, 150, 260);
        setTimeout(() => sh.showNext(), K.REDUCE ? 0 : 1800);
      },
    };
  }

  // ---------- 2. спичка в метель: чиркнуть, держать огонёк, найти дорогу ----------
  function blizzard(el, sh) {
    el.innerHTML = `<div class="jm">
      <canvas class="jm__cv"></canvas>
      <div class="jm__head"><p class="jm__date">8 января 2026 · <b>Нижний Новгород</b></p><p class="jm__time">05:30</p>
        <p class="jm__sub">Ты проспала остановку. Метель, и ничего не видно.</p></div>
      <div class="jm__msg"><small>Владислав</small><p>А сейчас ты где? Дотопала то?</p><i>06:39</i></div>
      <div class="jm__foot"><p class="jm__hint">Чиркни спичкой по коробку</p><div class="jm__box"><span>8 · I · 2026</span></div></div>
      <div class="sheet"><div class="thread"></div></div></div>`;
    const root = el.querySelector('.jm'), cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
    const hint = el.querySelector('.jm__hint'), box = el.querySelector('.jm__box'), msgEl = el.querySelector('.jm__msg');
    const sheet = el.querySelector('.sheet'), thread = el.querySelector('.thread');
    const msgs = [K.message({ who: 'her', name: LIZA, time: '06:40', voice: V('02', 2.8) }), K.message({ who: 'her', name: LIZA, time: '06:40', voice: V('03', 2) })];
    msgs.forEach((m) => thread.appendChild(m.el));
    msgs[0].voice.onEnd = () => msgs[1].voice.play();

    const img = new Image(); img.src = M + 'stop.jpg';
    let W = 0, H = 0, dpr = 1, photo = null, route = [], samples = [], raf = 0, alive = true;
    let lit = false, done = false, strikeLen = 0, strikeX = null, matches = 0;
    let fx = 0, fy = 0, tx = 0, ty = 0, vx = 0, life = 0, progress = 0, msgShown = false, playPending = false;
    let dark = 0.94, R = 0;
    const flakes = [], sparks = [], smoke = [];

    function layout() {
      dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      R = Math.min(W, H) * 0.42;
      if (!img.complete || !img.naturalWidth) return;
      const k = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
      // показываем правую часть кадра: тропинку и остановку
      const ox = Math.min(0, Math.max(W - w, W * 0.74 - 985 * k)), oy = (H - h) * 0.5;
      photo = document.createElement('canvas'); photo.width = cv.width; photo.height = cv.height;
      const p = photo.getContext('2d'); p.setTransform(dpr, 0, 0, dpr, 0, 0); p.drawImage(img, ox, oy, w, h);
      // петляющая тропинка (она тогда заблудилась): от коробка к остановке на фото
      const sb = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-b')) || 0;
      const stop = [ox + 985 * k, oy + 395 * k];
      route = [[W * 0.5, H - 150 - sb], [W * 0.3, H * 0.7], [W * 0.38, H * 0.61], [W * 0.62, H * 0.62], [W * 0.5, H * 0.54], [stop[0] - 4, Math.max(H * 0.47, stop[1] + 20)]];
      samples = []; let acc = 0;
      for (let i = 0; i < route.length - 1; i++) {
        const [x1, y1] = route[i], [x2, y2] = route[i + 1], L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(L / 6));
        for (let j = 0; j < n; j++) samples.push({ x: x1 + (x2 - x1) * j / n, y: y1 + (y2 - y1) * j / n, d: acc + L * j / n });
        acc += L;
      }
      samples.push({ x: route[route.length - 1][0], y: route[route.length - 1][1], d: acc });
      samples.forEach((s) => { s.t = s.d / acc; });
      const hb = el.querySelector('.jm__head').getBoundingClientRect().bottom - cv.getBoundingClientRect().top;
      msgEl.style.top = Math.round(Math.max(hb + 14, Math.min(route[route.length - 1][1] - 190, H * 0.4))) + 'px';
    }
    for (let i = 0; i < 110; i++) flakes.push({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7 });

    function drawFlame(x, y, t, s) {
      const fl = 1 + Math.sin(t / 70) * 0.06 + Math.sin(t / 37 + 1.3) * 0.05 + (Math.random() - 0.5) * 0.05;
      const lean = Math.max(-0.5, Math.min(0.5, -vx * 0.04));
      ctx.save(); ctx.translate(x, y); ctx.rotate(-0.16);
      // палочка (вниз от огня, к пальцу)
      const st = ctx.createLinearGradient(-3, 0, 3, 0); st.addColorStop(0, '#C9A57A'); st.addColorStop(0.5, '#E8CFA6'); st.addColorStop(1, '#A9845A');
      ctx.fillStyle = st; ctx.fillRect(-2.6, 2, 5.2, 70);
      ctx.fillStyle = '#2A1A16'; ctx.fillRect(-2.6, 0, 5.2, 4 + (1 - s) * 2);
      ctx.fillStyle = '#5A1420'; ctx.beginPath(); ctx.ellipse(0, -1, 4.6, 6.2, 0, 0, 7); ctx.fill();
      if (s > 0.02) {
        const h0 = 50 * s * fl;
        const flame = (h, w, col) => {
          const tipX = lean * h; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(tipX, -h);
          ctx.bezierCurveTo(tipX * 0.6 + w * 0.55, -h * 0.62, w, -h * 0.2, w * 0.62, 2);
          ctx.bezierCurveTo(w * 0.3, 8, -w * 0.3, 8, -w * 0.62, 2);
          ctx.bezierCurveTo(-w, -h * 0.2, tipX * 0.6 - w * 0.45, -h * 0.58, tipX, -h); ctx.fill();
        };
        ctx.globalCompositeOperation = 'lighter';
        flame(h0, 14 * s, 'rgba(224,86,60,.5)'); flame(h0 * 0.8, 11 * s, 'rgba(243,160,80,.85)');
        flame(h0 * 0.58, 7.5 * s, 'rgba(255,214,140,.95)'); flame(h0 * 0.33, 4.6 * s, 'rgba(255,246,222,1)');
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = `rgba(90,130,220,${0.5 * s})`; ctx.beginPath(); ctx.ellipse(0, 1, 4.2 * s, 3 * s, 0, 0, 7); ctx.fill();
      }
      ctx.restore();
    }

    function frame(t) {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      if (!photo) { layout(); if (!photo) return; }
      // огонь догоняет палец, жизнь пламени
      const px = fx; fx += (tx - fx) * 0.35; fy += (ty - fy) * 0.35; vx = vx * 0.8 + (fx - px) * 0.2;
      life += ((lit ? 1 : 0) - life) * (lit ? 0.12 : 0.18);
      // путь: сколько пройдено
      if (lit && !done) {
        for (const s of samples) if (s.t > progress && s.t < progress + 0.12 && Math.hypot(s.x - fx, s.y - (fy - 20)) < 64) progress = s.t;
        if (!msgShown && progress > 0.42) { msgShown = true; animate(msgEl, { opacity: [0, 1], translateY: [10, 0], duration: K.REDUCE ? 0 : 700, ease: 'outCubic' }); }
        if (progress > 0.985) finish();
      }
      if (done) { dark += (0.42 - dark) * 0.02; R += (Math.max(W, H) * 0.9 - R) * 0.015; }
      const ctr = { x: fx, y: fy - 24 }, rad = R * (0.25 + 0.75 * life) * (1 + Math.sin(t / 90) * 0.015);

      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(photo, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // темнота с дырой света вокруг огня
      const g = ctx.createRadialGradient(ctr.x, ctr.y, 0, ctr.x, ctr.y, Math.max(rad, 1));
      const a = done ? dark : 0.95;
      g.addColorStop(0, `rgba(12,20,32,${(a * (1 - life * 0.97)).toFixed(3)})`); g.addColorStop(0.5, `rgba(12,20,32,${(a * (1 - life * 0.7)).toFixed(3)})`); g.addColorStop(1, `rgba(12,20,32,${a})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (life > 0.02) {
        const wg = ctx.createRadialGradient(ctr.x, ctr.y, 0, ctr.x, ctr.y, rad * 1.1);
        wg.addColorStop(0, `rgba(243,181,98,${0.22 * life})`); wg.addColorStop(1, 'rgba(243,181,98,0)');
        ctx.fillStyle = wg; ctx.fillRect(0, 0, W, H);
      }
      // нить: пройденное вышито, впереди — едва видная намётка в свете
      ctx.lineCap = 'round';
      for (let i = 0; i < samples.length - 2; i += 2) {
        const s = samples[i], n = samples[i + 1];
        if (Math.floor(s.d / 13) % 2) continue;
        const near = Math.max(0, 1 - Math.hypot(s.x - ctr.x, s.y - ctr.y) / (rad * 0.9));
        const al = s.t <= progress ? 0.95 : near * 0.35 * life;
        if (al < 0.02) continue;
        ctx.strokeStyle = `rgba(176,33,58,${al.toFixed(2)})`; ctx.lineWidth = s.t <= progress ? 2.6 : 1.6;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(n.x, n.y); ctx.stroke();
      }
      // косая метель
      const wind = done ? 0.6 : 2.2;
      for (const f of flakes) {
        f.x += (wind * f.z) / W * 2.2; f.y += (1.8 + f.z * 2.6) / H;
        if (f.y > 1) { f.y = 0; f.x = Math.random(); } if (f.x > 1) f.x = 0;
        const x = f.x * W, y = f.y * H, near = Math.max(0, 1 - Math.hypot(x - ctr.x, y - ctr.y) / rad) * life;
        ctx.strokeStyle = `rgba(238,242,241,${(0.22 + 0.5 * f.z + near * 0.3).toFixed(2)})`; ctx.lineWidth = 0.8 + f.z * 1.4;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - wind * f.z * 2.4, y - 3 - f.z * 4); ctx.stroke();
      }
      // искры и дымок
      for (let i = sparks.length - 1; i >= 0; i--) { const p = sparks[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.l -= 0.04; if (p.l <= 0) { sparks.splice(i, 1); continue; }
        ctx.fillStyle = `rgba(255,${180 + (p.l * 60 | 0)},120,${p.l})`; ctx.beginPath(); ctx.arc(p.x, p.y, 1.3, 0, 7); ctx.fill(); }
      for (let i = smoke.length - 1; i >= 0; i--) { const p = smoke[i]; p.x += p.vx + Math.sin(t / 300 + p.ph) * 0.3; p.y -= 0.7; p.r += 0.25; p.l -= 0.012; if (p.l <= 0) { smoke.splice(i, 1); continue; }
        const sg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); sg.addColorStop(0, `rgba(190,198,206,${(p.l * 0.18).toFixed(3)})`); sg.addColorStop(1, 'rgba(190,198,206,0)');
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
      if (lit || life > 0.05) drawFlame(fx, fy, t, life);
    }

    function setHint(text) {
      if (hint.textContent === text) return;
      animate(hint, { opacity: [1, 0], duration: K.REDUCE ? 0 : 200, onComplete: () => { hint.textContent = text; animate(hint, { opacity: [0, 1], duration: K.REDUCE ? 0 : 300 }); } });
    }
    function ignite(x, y) {
      lit = true; matches++; tx = fx = x; ty = fy = y - 46;
      for (let i = 0; i < 18; i++) sparks.push({ x, y: y - 40, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 4, l: 1 });
      setHint(progress > 0.02 ? 'Иди дальше по нитке' : 'Держи огонёк и найди дорогу');
    }
    function blowOut() {
      if (!lit || done) return; lit = false;
      for (let i = 0; i < 6; i++) smoke.push({ x: fx + (Math.random() - 0.5) * 4, y: fy - 10 - i * 6, vx: (Math.random() - 0.3) * 0.5, r: 6 + Math.random() * 6, l: 1, ph: Math.random() * 6 });
      setHint(matches > 1 ? 'Ветер. Чиркни ещё одну' : 'Погасло. Чиркни ещё раз');
    }
    function finish() {
      if (done) return; done = true; root.classList.add('is-done'); sh.snow.set(0.25, false);
      animate(el.querySelector('.jm__head'), { opacity: 0, duration: K.REDUCE ? 0 : 1200, ease: 'inOutSine' });
      // коробок не тает на месте (оставался серый прямоугольник), а уезжает вниз за край
      animate(hint, { opacity: 0, translateY: 6, duration: K.REDUCE ? 0 : 300, ease: 'inQuad' });
      animate(box, { translateY: [0, 120], rotate: [0, -4], opacity: [1, 0], duration: K.REDUCE ? 0 : 650, ease: 'inCubic' });
      playPending = true; msgs[0].voice.play();
      later(() => {
        // карточка сразу в своём цвете: короткое проявление и выезд снизу, сообщения внутри — следом
        sheet.style.visibility = 'visible';
        animate(sheet, { opacity: [0, 1], duration: K.REDUCE ? 0 : 160, ease: 'linear' });
        animate(sheet, { translateY: [40, 0], duration: K.REDUCE ? 0 : 700, ease: 'outCubic' });
        K.reveal(msgs.map((m) => m.el), K.REDUCE ? 0 : 250, 600);
      }, 1400);
      later(() => sh.showNext(), 3400);
    }
    const later = K.later;
    const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    let pid = null;
    root.addEventListener('pointerdown', (e) => {
      if (done || pid !== null) return;
      const onBox = box.contains(e.target);
      if (!lit && !onBox) { animate(box, { translateX: [0, -4, 4, 0], duration: 360, ease: 'inOutSine' }); return; }
      pid = e.pointerId; try { root.setPointerCapture(pid); } catch (_) {}
      const p = pos(e); strikeX = p.x; strikeLen = 0;
    });
    root.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pid) return;
      const p = pos(e);
      if (!lit) {
        strikeLen += Math.abs(p.x - strikeX); strikeX = p.x;
        if (strikeLen > 8 && Math.random() < 0.3) sparks.push({ x: p.x, y: p.y - 10, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2, l: 0.7 });
        if (strikeLen > 70) ignite(p.x, p.y);
      } else { tx = p.x; ty = p.y - 46; }
    });
    const up = (e) => {
      if (e.pointerId !== pid) return; pid = null;
      if (done) { if (playPending) { playPending = false; msgs[0].voice.play(); } return; }
      // жест отнял браузер (pointercancel) — это не она отпустила спичку: огонёк не гаснет, можно взять снова
      if (e.type === 'pointercancel') return;
      blowOut();
    };
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    const onResize = () => { photo = null; };
    return {
      bg: '#0F1724',
      enter() {
        window.THREAD && THREAD.yieldScene();   // своя нить сцены: общая игла уходит под бумагу
        sh.root.classList.add('on-photo'); sh.snow.set(0, false);
        if (img.complete) layout(); else img.onload = layout;
        addEventListener('resize', onResize);
        raf = requestAnimationFrame(frame);
        animate(box, { translateY: [0, -3, 0], duration: 700, delay: 900, loop: 2, ease: 'inOutSine' });
      },
      leave() { alive = false; cancelAnimationFrame(raf); removeEventListener('resize', onResize); K.stopAllVoices(); },
    };
  }

  // ---------- 3. «голос стал живым» ----------
  function alive(el, sh) {
    const text = 'голос у тебя стал каким-то живым даже, не как всегда';
    el.innerHTML = `<div class="scene__pad"><div class="quote">
      <p class="quote__time">06:41</p>
      <p class="quote__text">${text.split(' ').map((w) => `<span>${w}</span>`).join(' ')}</p>
      <p class="quote__by">${VLAD}</p>
      <div class="thread"></div>
    </div></div>`;
    const thread = el.querySelector('.thread');
    const msgs = [
      K.message({ who: 'her', name: LIZA, time: '06:43', voice: V('05', 21) }),
      K.message({ who: 'his', name: VLAD, time: '06:44', text: 'бедняжка 🥺' }),
    ];
    msgs.forEach((m) => { thread.appendChild(m.el); });
    msgs[0].voice.onEnd = () => K.reveal([msgs[1].el], 300);
    return {
      theme: 'night',
      enter() {
        sh.root.classList.remove('on-photo'); sh.root.classList.add('is-night'); sh.snow.set(0.18, false);
        const words = el.querySelectorAll('.quote__text span');
        animate(words, { opacity: [0, 1], translateY: [8, 0], filter: ['blur(4px)', 'blur(0px)'], duration: K.REDUCE ? 0 : 700, delay: stagger(K.REDUCE ? 0 : 140, { start: 300 }), ease: 'outCubic' });
        animate(el.querySelector('.quote__by'), { opacity: [0, 1], duration: 600, delay: K.REDUCE ? 0 : 300 + words.length * 140 + 300 });
        K.reveal([msgs[0].el], K.REDUCE ? 0 : 300 + words.length * 140 + 900);
        setTimeout(() => { K.reveal([msgs[1].el], 0); }, K.REDUCE ? 0 : 300 + words.length * 140 + 9000);
        setTimeout(() => sh.showNext(), K.REDUCE ? 0 : 300 + words.length * 140 + 1400);
      },
      leave() { K.stopAllVoices(); },
    };
  }

  // ---------- 4. вечер: лобовое стекло, иней тает под тёплым огоньком ----------
  function heater(el, sh) {
    el.innerHTML = `<div class="jw">
      <img class="jw__img" src="${M}stop.jpg" alt="Остановка вечером 8 января"><canvas class="jw__cv"></canvas>
      <div class="jw__head"><p class="jm__date">8 января 2026 · <b>вечер</b></p><p class="jm__time">20:25</p>
        <p class="jm__sub">Печку ты починила сама. Отогрей стекло.</p></div>
      <p class="jw__hint">Веди огоньком по стеклу</p>
      <div class="sheet"><div class="thread"></div></div></div>`;
    const root = el.querySelector('.jw'), cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
    const hint = el.querySelector('.jw__hint'), sheet = el.querySelector('.sheet'), thread = el.querySelector('.thread');
    const msgs = [
      K.message({ who: 'her', name: LIZA, time: '20:25', voice: V('11', 3.5) }),
      K.message({ who: 'his', name: VLAD, time: '20:29', text: 'У тебя вообще другой голос)' }),
      K.message({ who: 'his', name: VLAD, time: '20:30', text: 'Тут какой-то дединсайдик, а тут радостный' }),
      K.message({ who: 'her', name: LIZA, time: '20:31', voice: V('14', 6.4) }),
    ];
    msgs.forEach((m) => thread.appendChild(m.el));
    let W = 0, H = 0, dpr = 1, frost = null, fctx = null, raf = 0, alive = true, done = false, pid = null, last = null, strokes = 0;
    let gx = -100, gy = -100, glow = 0, drips = [];

    function makeFrost() {
      dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      frost = document.createElement('canvas'); frost.width = cv.width; frost.height = cv.height;
      fctx = frost.getContext('2d'); fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fctx.fillStyle = 'rgba(214,226,232,0.95)'; fctx.fillRect(0, 0, W, H);
      const tex = K.noiseCanvas(256, [250, 252, 253], 0.3, 0.55);
      fctx.globalAlpha = 0.85; fctx.fillStyle = fctx.createPattern(tex, 'repeat'); fctx.fillRect(0, 0, W, H); fctx.globalAlpha = 1;
      fctx.strokeStyle = 'rgba(255,255,255,.8)'; fctx.lineCap = 'round';
      const branch = (x, y, a, len, wd, d) => {
        if (d > 5 || len < 4) return;
        const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
        fctx.lineWidth = wd; fctx.beginPath(); fctx.moveTo(x, y); fctx.lineTo(x2, y2); fctx.stroke();
        const n = 2 + (Math.random() * 2 | 0);
        for (let k = 0; k < n; k++) { const t = 0.4 + Math.random() * 0.6; branch(x + (x2 - x) * t, y + (y2 - y) * t, a + (Math.random() - 0.5) * 1.6, len * (0.45 + Math.random() * 0.25), wd * 0.7, d + 1); }
      };
      for (let k = 0; k < 40; k++) {
        const e = Math.random() * 4 | 0, x = e === 1 ? W : e === 3 ? 0 : Math.random() * W, y = e === 0 ? 0 : e === 2 ? H : Math.random() * H;
        branch(x, y, Math.atan2(H * 0.4 - y, W / 2 - x) + (Math.random() - 0.5) * 1.2, 50 + Math.random() * 70, 1.5, 0);
      }
    }
    function melt(x, y, r) {
      fctx.globalCompositeOperation = 'destination-out';
      const steps = last ? Math.ceil(Math.hypot(x - last.x, y - last.y) / 8) : 1;
      for (let s = 1; s <= steps; s++) {
        const px = last ? last.x + (x - last.x) * s / steps : x, py = last ? last.y + (y - last.y) * s / steps : y;
        const g = fctx.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(0.6, 'rgba(0,0,0,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        fctx.fillStyle = g; fctx.fillRect(px - r, py - r, r * 2, r * 2);
      }
      fctx.globalCompositeOperation = 'source-over';
      last = { x, y };
      if (Math.random() < 0.12) drips.push({ x: x + (Math.random() - 0.5) * r, y: y + r * 0.6, l: 0, max: 14 + Math.random() * 30, a: 1 });
      if (++strokes % 14 === 0) check();
    }
    function check() {
      const d = fctx.getImageData(0, 0, frost.width, frost.height).data; let clear = 0, n = 0;
      for (let i = 3; i < d.length; i += 4 * 101) { n++; if (d[i] < 110) clear++; }
      if (clear / n > 0.4) finish();
    }
    function frame(t) {
      if (!alive) return; raf = requestAnimationFrame(frame);
      glow += ((pid !== null && !done ? 1 : 0) - glow) * 0.15;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(frost, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // тёплый воздух снизу и огонёк под пальцем
      const wa = ctx.createLinearGradient(0, H, 0, H * 0.45); wa.addColorStop(0, 'rgba(243,181,98,.16)'); wa.addColorStop(1, 'rgba(243,181,98,0)');
      ctx.fillStyle = wa; ctx.fillRect(0, 0, W, H);
      if (glow > 0.02) {
        const r = 70 * (1 + Math.sin(t / 110) * 0.05);
        const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, r);
        g.addColorStop(0, `rgba(255,236,200,${0.75 * glow})`); g.addColorStop(0.25, `rgba(243,181,98,${0.4 * glow})`); g.addColorStop(1, 'rgba(243,181,98,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gx, gy, r, 0, 7); ctx.fill();
      }
      for (let i = drips.length - 1; i >= 0; i--) {
        const p = drips[i]; p.l = Math.min(p.max, p.l + 0.5); if (p.l >= p.max) p.a -= 0.01; if (p.a <= 0) { drips.splice(i, 1); continue; }
        ctx.strokeStyle = `rgba(255,255,255,${0.5 * p.a})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 0.4, p.y + p.l); ctx.stroke();
        ctx.fillStyle = `rgba(255,255,255,${0.65 * p.a})`; ctx.beginPath(); ctx.arc(p.x + 0.4, p.y + p.l, 1.8, 0, 7); ctx.fill();
      }
    }
    function finish() {
      if (done) return; done = true; pid = null;
      sh.root.classList.add('on-photo');
      animate(hint, { opacity: 0, duration: K.REDUCE ? 0 : 300 });
      // печка дотапливает: иней уходит от центра к краям
      const o = { r: 0 }, cx = W / 2, cy = H * 0.38, R = Math.hypot(W, H) * 0.7;
      animate(o, { r: R, duration: K.REDUCE ? 0 : 2600, ease: 'inOutSine', onUpdate: () => {
        fctx.globalCompositeOperation = 'destination-out';
        const g = fctx.createRadialGradient(cx, cy, o.r * 0.5, cx, cy, Math.max(1, o.r));
        g.addColorStop(0, 'rgba(0,0,0,.2)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        fctx.fillStyle = g; fctx.fillRect(0, 0, W, H); fctx.globalCompositeOperation = 'source-over';
      } });
      if (!headGone) { headGone = true; animate(el.querySelector('.jw__head'), { opacity: 0, duration: K.REDUCE ? 0 : 500, ease: 'inOutSine' }); }
      msgs[0].voice.play();
      // карточка выезжает, когда иней уже сошёл (а не поверх его остатков), и сразу непрозрачной
      K.later(() => {
        sheet.style.visibility = 'visible';
        animate(sheet, { opacity: [0, 1], duration: K.REDUCE ? 0 : 160, ease: 'linear' });
        animate(sheet, { translateY: [40, 0], duration: K.REDUCE ? 0 : 700, ease: 'outCubic' });
        K.reveal(msgs.map((m) => m.el), K.REDUCE ? 0 : 250, 900);
      }, 2500);
      K.later(() => sh.showNext(), 5600);
    }
    const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    let headGone = false;
    root.addEventListener('pointerdown', (e) => {
      if (done || pid !== null || sheet.contains(e.target)) return;
      pid = e.pointerId; try { root.setPointerCapture(pid); } catch (_) {}
      last = null; const p = pos(e); gx = p.x; gy = p.y; melt(p.x, p.y, 54);
      animate(hint, { opacity: 0, duration: K.REDUCE ? 0 : 300 });
      // тёмный заголовок «20:25» не остаётся поверх тёмного фото: уходит, как только она начала тереть стекло
      if (!headGone) { headGone = true; animate(el.querySelector('.jw__head'), { opacity: 0, translateY: -8, duration: K.REDUCE ? 0 : 700, ease: 'inOutSine' }); }
    });
    root.addEventListener('pointermove', (e) => { if (e.pointerId !== pid || done) return; const p = pos(e); gx = p.x; gy = p.y; melt(p.x, p.y, 54); });
    const up = (e) => { if (e.pointerId !== pid) return; pid = null; last = null; if (!done) check(); };
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    return {
      theme: 'day', bg: '#0F1724',
      enter() {
        sh.root.classList.remove('is-night'); sh.root.classList.remove('on-photo'); sh.snow.set(0, false); makeFrost(); raf = requestAnimationFrame(frame);
        animate(hint, { opacity: [0, 1], translateY: [8, 0], duration: 600, delay: 600, ease: 'outCubic' });
      },
      leave() { alive = false; cancelAnimationFrame(raf); K.stopAllVoices(); },
    };
  }

  // ---------- 5. финал: тёмное стекло, тёплые строки ----------
  function final(el, sh) {
    el.innerHTML = `<div class="jf"><img class="jw__img" src="${M}stop.jpg" alt=""><div class="jf__veil"></div>
      <div class="jf__text"><p class="jf__l">Утром голос стал живым.</p><p class="jf__l jf__l--warm">Вечером&nbsp;— радостным.</p>
      <p class="jf__note">Огонёк из декабря дожил до января.</p><p class="jf__next">Нить идёт дальше, к февралю</p></div></div>`;
    const parts = el.querySelectorAll('.jf__text > *'); utils.set(parts, { opacity: 0 });
    return {
      bg: '#0F1724',
      enter() {
        sh.root.classList.add('on-photo'); sh.snow.set(0.35, false);
        K.reveal(parts, 300, 800);
        K.later(() => sh.showNext('Вернуться к карте'), 2600);
      },
    };
  }

  window.STOP_PAGES[1] = { open };
})();
