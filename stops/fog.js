/* Глава «Туман»: июль — август — сентябрь одним листом, без выхода на карту (время Лизы UTC+3).
   Один живой туман на всю главу: наползает в июле, стоит в августе (букет 7 августа), в сентябре Лиза протирает его пальцем. */
(() => {
  'use strict';
  const { animate, utils, createTimeline } = anime;
  const K = window.StopKit, { T } = K;

  // живой туман: пелена + три слоя шума плывут навстречу.
  // d — плотность 0..1, edge — насколько он наполз с краёв (1 — весь лист), holes — протёртые места (маска).
  function Fog(host) {
    const cv = document.createElement('canvas'); cv.className = 'fogcv'; host.appendChild(cv);
    const ctx = cv.getContext('2d');
    const t1 = K.noiseCanvas(256, [222, 228, 232], 0.25, 0.6), t2 = K.noiseCanvas(256, [246, 248, 249], 0.35, 0.5);
    const p1 = ctx.createPattern(t1, 'repeat'), p2 = ctx.createPattern(t2, 'repeat');
    const holes = document.createElement('canvas'), hx = holes.getContext('2d');
    let raf = 0, w = 0, h = 0, dpr = 1, alive = true;
    const st = { d: 0, edge: 1, glow: 0, gx: 0, gy: 0 };
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 1.5); w = cv.clientWidth; h = cv.clientHeight;
      cv.width = holes.width = Math.round(w * dpr); cv.height = holes.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); hx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    function frame(t) {
      if (!alive) return;
      ctx.clearRect(0, 0, w, h);
      if (st.d > 0.005) {
        const s = K.REDUCE ? 0 : t / 1000;
        ctx.globalAlpha = Math.min(1, st.d); ctx.fillStyle = 'rgb(206,213,219)'; ctx.fillRect(0, 0, w, h);
        [[3.2, p1, 0.95, 7], [1.6, p2, 0.8, -5], [0.9, p1, 0.5, 3]].forEach(([sc, pat, a, sp]) => {
          ctx.save(); ctx.globalAlpha = st.d * a; ctx.scale(sc, sc); ctx.translate((s * sp) % 256, (s * sp * 0.35) % 256);
          ctx.fillStyle = pat; ctx.fillRect(-256, -256, w / sc + 512, h / sc + 512); ctx.restore();
        });
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'destination-out';
        // туман ползёт с краёв: середина ещё чистая
        if (st.edge < 1) {
          const R = Math.hypot(w, h) / 2, r0 = R * (1 - st.edge) * 1.05;
          const g = ctx.createRadialGradient(w / 2, h * 0.42, r0 * 0.35, w / 2, h * 0.42, Math.max(r0, 1));
          g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        }
        // свечение сквозь туман (её «привет»): плавный градиент каждый кадр, без ступеней
        if (st.glow > 0.01) { const g = ctx.createRadialGradient(st.gx, st.gy, 0, st.gx, st.gy, 130); [[0, 1], [0.3, 0.8], [0.6, 0.35], [1, 0]].forEach(([o, k]) => g.addColorStop(o, `rgba(0,0,0,${st.glow * k})`)); ctx.fillStyle = g; ctx.fillRect(st.gx - 130, st.gy - 130, 260, 260); }
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(holes, 0, 0); ctx.restore();
        ctx.globalCompositeOperation = 'source-over';
      }
      raf = requestAnimationFrame(frame);
    }
    size(); raf = requestAnimationFrame(frame);
    return {
      st, cv, holes: hx, size,
      to: (d, dur = 2500, ease = 'inOutSine') => animate(st, { d, duration: K.REDUCE ? 0 : dur, ease }),
      dab(x, y, r, a) { const g = hx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.7, `rgba(0,0,0,${a * 0.8})`); g.addColorStop(1, 'rgba(0,0,0,0)'); hx.fillStyle = g; hx.fillRect(x - r, y - r, 2 * r, 2 * r); },
      // мягкое свечение: без ступеней, гаснет к краю плавно
      glow(x, y, r, a) { const g = hx.createRadialGradient(x, y, 0, x, y, r); [[0, 1], [0.25, 0.85], [0.5, 0.5], [0.75, 0.18], [1, 0]].forEach(([o, k]) => g.addColorStop(o, `rgba(0,0,0,${a * k})`)); hx.fillStyle = g; hx.fillRect(x - r, y - r, 2 * r, 2 * r); },
      cleared() { const d = hx.getImageData(0, 0, holes.width, holes.height).data; let c = 0, n = 0; for (let i = 3; i < d.length; i += 4 * 97) { n++; if (d[i] > 150) c++; } return c / n; },
      stop() { alive = false; cancelAnimationFrame(raf); },
    };
  }

  // 07.12: два экрана — туман (июль, август, счёт дней) и, на следующей точке, сентябрь: «привет» под туманом
  const chapter = (part) => (el, sh) => {
    el.innerHTML = `
      <div class="fc-night" aria-hidden="true"></div>
      <div class="scene__pad fc-july"><div class="quote"><p class="datesep" style="margin-top:0">9 июля</p><div class="thread"></div></div></div>
      <p class="fc-after">12 июля мы перестали общаться</p>
      <div class="fogwalk">
        <div class="fogwalk__count"><span class="fw-n">0</span><span class="fw-l">дней тишины</span></div>
        <div class="fogwalk__date"></div>
        <div class="bouquet"><img class="bq-photo" src="media/aug/flowers.jpg" alt="Букет: белые хризантемы и персиковые гвоздики"><img class="bq-note" src="media/aug/note.jpg" alt="Записка: Любимой Лизе. В выходной день нужно любоваться цветочками, а не машинку крутить"><p class="bq-cap">7 августа. Мы не разговаривали, а&nbsp;я&nbsp;всё равно хотел сделать тебе приятно.</p></div>
      </div>
      <div class="scene__pad fc-sep"><div class="quote"><p class="datesep" style="margin-top:0">30 сентября, 01:00</p><div class="thread"></div></div></div>
      <div class="hint fc-hint">Протри туман пальцем</div>`;
    const $ = (s) => el.querySelector(s);
    const night = $('.fc-night'), julyPad = $('.fc-july'), after = $('.fc-after'), walk = $('.fogwalk'), sepPad = $('.fc-sep'), hint = $('.fc-hint');
    const n = $('.fw-n'), date = $('.fogwalk__date'), bq = $('.bouquet'), hud = [$('.fogwalk__count'), date];

    // июль: последние реплики перед тишиной
    const jul = [T('his', '18:28', 'когда мы уже посидим'), T('his', '18:28', 'я соскучился')];
    jul.forEach((m) => $('.fc-july .thread').appendChild(m.el));
    const julSeq = [$('.fc-july .datesep'), ...jul.map((m) => m.el)];
    // сентябрь: её «привет» и разговор, проступают под пальцем
    const sep = [
      T('her', '01:00', 'привет'), T('his', '01:00', 'Привет'),
      T('her', '01:06', 'Я начну не с типичного начала. Влад, прости меня пожалуйста. Я увидела себя с твоей стороны…'),
      T('her', '01:11', 'А еще я посмотрела наши откаты, где мы фильмы смотрели и ты презентации показывал. До сих пор забавно с твоей скромности)'),
      T('his', '01:12', 'Мы можем просто общаться'),
      T('her', '01:13', 'Я рада) спасибо большое'),
    ];
    const disc = [T('her', '01:24', 'Можно тебя в дискорд пригласить? Пообщаемся, может сходим куда нибудь'), T('his', '01:40', 'Приглашай'), T('her', '01:41', 'приглашаю')];
    const sepThread = $('.fc-sep .thread');
    sep.forEach((m) => { sepThread.appendChild(m.el); m.el.style.opacity = 1; });
    sep[0].el.classList.add('fc-hello');
    disc.forEach((m) => { sepThread.appendChild(m.el); });
    const cd = K.coda('Восемьдесят дней тишины. А потом одно «привет» — и оказалось, что нить никуда не делась.');
    $('.fc-sep .quote').appendChild(cd);
    utils.set(julSeq, { opacity: 0 }); utils.set([after, walk, sepPad, hint, bq, night], { opacity: 0 });
    utils.set(disc.map((m) => m.el), { opacity: 0 });

    if (part === 'sep') { julyPad.remove(); after.remove(); walk.remove(); sh.step(2); } else { sepPad.remove(); hint.remove(); }
    let fog, alive = true, idleT = 0, pulse = null;
    const later = (fn, ms) => K.later(() => alive && fn(), ms);

    // ---------- июль: проявляются и тают, туман наползает ----------
    function july() {
      sh.step(0);
      K.reveal(julSeq, 300, 900);
      later(() => { fog.st.edge = 0; fog.st.d = 1; animate(fog.st, { edge: 1, duration: K.REDUCE ? 0 : 5200, ease: 'inOutSine' }); }, 3000);
      later(() => animate(julSeq, { opacity: 0, filter: ['blur(0px)', 'blur(7px)'], translateY: [0, -6], duration: K.REDUCE ? 0 : 2600, delay: utils.stagger(260), ease: 'inQuad' }), 4600);
      later(() => { sh.root.classList.add('is-fog'); animate(after, { opacity: [0, 1], translateY: [8, 0], duration: K.REDUCE ? 0 : 1400, ease: 'outCubic' }); }, 7800);
      later(() => animate(after, { opacity: 0, filter: ['blur(0px)', 'blur(5px)'], duration: K.REDUCE ? 0 : 1600, ease: 'inQuad' }), 11000);
      later(august, 12400);
    }

    // ---------- август: дни идут сами, 7 августа проступает букет ----------
    const start = new Date(2026, 6, 12);
    const fmt = (d) => d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
    const STOPS = [9, 18, 26, 40, 55, 70, 80];
    let k = 0, day = 0;
    const setDay = (v) => { day = v; n.textContent = v; const d = new Date(start); d.setDate(d.getDate() + v); date.textContent = fmt(d); };
    function august() {
      julyPad.remove(); after.remove();
      sh.step(1); setDay(0);
      animate(walk, { opacity: [0, 1], duration: K.REDUCE ? 0 : 1200, ease: 'outQuad' });
      later(step, 1400);
    }
    function step() {
      if (k >= STOPS.length) return;
      const to = STOPS[k++], o = { d: day };
      if (to >= 55) sh.step(2);   // счёт перешёл в сентябрь
      animate(o, { d: to, duration: K.REDUCE ? 0 : 400 + (to - day) * 160, ease: 'inOutSine', onUpdate: () => alive && setDay(Math.round(o.d)), onComplete: () => alive && arrived(to) });
    }
    function arrived(to) {
      if (to === 26) {   // 7 августа: туман редеет, букет с подписью стоит около 10 секунд
        fog.to(0.25, 1400);
        animate(hud, { opacity: 0, duration: 600 });
        animate(bq, { opacity: [0, 1], scale: [0.96, 1], duration: K.REDUCE ? 0 : 1400, ease: 'outCubic' });
        later(() => { fog.to(1, 2600); animate(bq, { opacity: 0, duration: K.REDUCE ? 0 : 2600, ease: "inQuad" }); }, 11000);
        later(() => { animate(hud, { opacity: 1, duration: 1200 }); step(); }, 13600);
        return;
      }
      if (to === 80) { later(() => { animate(hud, { opacity: 0, duration: K.REDUCE ? 0 : 1400, ease: 'inQuad' }); sh.showNext('К сентябрю'); }, 900); return; }
      later(step, 700);
    }

    // ---------- сентябрь: ночь под туманом, «привет», Лиза протирает ----------
    function september() {
      // лист под туманом темнеет до ночи
      animate(night, { opacity: [0, 1], duration: K.REDUCE ? 0 : 2600, ease: 'inOutSine' });
      later(() => {
        sh.root.classList.remove('is-fog'); sh.root.classList.add('is-night', 'fc-fogtop');
        // «привет» светится сквозь туман: над ним туман тоньше
        const hr = sep[0].el.getBoundingClientRect(), fr = fog.cv.getBoundingClientRect();
        const hx = hr.left + hr.width / 2 - fr.left, hy = hr.top + hr.height / 2 - fr.top;
                animate(sepPad, { opacity: [0, 1], duration: K.REDUCE ? 0 : 600 });
        fog.st.gx = hx; fog.st.gy = hy;
        animate(fog.st, { glow: [0, 0.6], duration: K.REDUCE ? 0 : 2200, ease: 'inOutSine' });
        later(() => { animate(hint, { opacity: [0, 1], scale: [0.94, 1], duration: K.REDUCE ? 0 : 600, ease: 'outCubic' }); armWipe(); armIdle(); demo(); }, 2400);
      }, 2700);
    }
    // подсказка жестом: призрачный палец сам протирает полоску тумана, пока Лиза не коснётся
    let demoT = 0, demoOn = true, finger = null;
    function demo() {
      if (!alive || cleared || !demoOn || K.REDUCE) return;
      const cv = fog.cv, w = cv.clientWidth || 393, h = cv.clientHeight || 700;
      if (!finger) { finger = document.createElement('i'); finger.className = 'fc-finger'; el.appendChild(finger); }
      const x0 = w * 0.28, x1 = w * 0.72, y0 = h * 0.62, o = { t: 0 };
      utils.set(finger, { left: x0 + 'px', top: y0 + 'px', opacity: 0, scale: 1.25 });
      createTimeline()
        .add(finger, { opacity: [0, 0.9], scale: [1.25, 1], duration: 450, ease: 'outCubic' })
        .add(o, { t: 1, duration: 1700, ease: 'inOutSine', onUpdate: () => {
          if (!demoOn) return;
          const x = x0 + (x1 - x0) * o.t, y = y0 + Math.sin(o.t * Math.PI * 2) * 26;
          finger.style.left = x + 'px'; finger.style.top = y + 'px';
          fog.dab(x, y, 16, 0.22);
        } })
        .add(finger, { opacity: 0, scale: 1.2, duration: 400, ease: 'inQuad' });
      demoT = setTimeout(demo, 6500);
    }
    function stopDemo() { demoOn = false; clearTimeout(demoT); if (finger) { animate(finger, { opacity: 0, duration: 200 }); } }
    // подсказка мягко дышит, если Лиза 8 секунд не трогает туман; сам туман без касания не уходит
    function armIdle() {
      clearTimeout(idleT); if (pulse) { pulse.pause(); pulse = null; }
      idleT = setTimeout(() => { if (!alive || cleared) return; utils.set(hint, { opacity: 1 }); pulse = animate(hint, { scale: [1, 1.06, 1], opacity: [1, 0.75, 1], duration: 1800, ease: 'inOutSine', loop: true }); }, K.REDUCE ? 0 : 8000);
    }
    let cleared = false;
    function armWipe() {
      const cv = fog.cv; cv.classList.add('is-wipe');
      let down = false, last = null, cnt = 0, hintGone = false;
      const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      const rub = (x, y) => {
        const steps = last ? Math.max(1, Math.ceil(Math.hypot(x - last.x, y - last.y) / 7)) : 1;
        for (let s = 1; s <= steps; s++) {
          const px = last ? last.x + (x - last.x) * s / steps : x, py = last ? last.y + (y - last.y) * s / steps : y;
          fog.dab(px, py, 30 + Math.random() * 8, 0.8 + Math.random() * 0.15);
        }
        last = { x, y }; if (++cnt % 10 === 0) check();
      };
      // касание: круг расходится по туману, подсказка тает
      const ripple = (x, y) => {
        const r = document.createElement('i'); r.className = 'fc-touch'; r.style.left = x + 'px'; r.style.top = y + 'px'; el.appendChild(r);
        animate(r, { scale: [0.3, 2.2], opacity: [0.7, 0], duration: K.REDUCE ? 0 : 700, ease: 'outQuart', onComplete: () => r.remove() });
      };
      cv.addEventListener('pointerdown', (e) => {
        if (cleared) return;
        down = true; last = null; cv.setPointerCapture(e.pointerId);
        if (pulse) { pulse.pause(); pulse = null; }
        stopDemo();
        if (!hintGone) { hintGone = true; animate(hint, { opacity: 0, scale: 0.96, duration: K.REDUCE ? 0 : 400, ease: 'inQuad' }); }
        const p = pos(e); ripple(p.x, p.y); rub(p.x, p.y); clearTimeout(idleT);
      });
      cv.addEventListener('pointermove', (e) => { if (down && !cleared) { const p = pos(e); rub(p.x, p.y); } });
      const up = () => { if (!down) return; down = false; last = null; check(); if (!cleared) { hintGone = false; armIdleSoft(); } };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      const armIdleSoft = () => { clearTimeout(idleT); idleT = setTimeout(() => { if (!alive || cleared) return; animate(hint, { opacity: [0, 1], duration: 500 }); armIdle(); }, K.REDUCE ? 0 : 8000); };
    }
    function check() {
      if (cleared || fog.cleared() < 0.4) return;
      cleared = true; clearTimeout(idleT); sh.root.classList.remove('fc-fogtop'); if (pulse) { pulse.pause(); pulse = null; }
      utils.set(hint, { opacity: 0 });
      // туман уходит весь, за ним — продолжение разговора
      animate(fog.cv, { opacity: 0, duration: K.REDUCE ? 0 : 1800, ease: 'inOutSine', onComplete: () => { fog.stop(); fog.cv.remove(); } });
      later(() => {
        K.reveal(disc.map((m) => m.el), 0, 900);
        disc.forEach((m, i) => later(() => { const r = m.el.getBoundingClientRect(), pr = sepPad.getBoundingClientRect(), over = r.bottom + 14 - pr.bottom; if (over > 0) K.glide(sepPad, sepPad.scrollTop + over); }, i * 900 + 80));
        K.codaIn(cd, sepPad, disc.length * 900 + 1200);
        sh.showNext('К октябрю');
      }, 1600);
    }

    return {
      enter() {
        sh.snow.set(0, true);
        if (part === 'sep') {
          sh.step(2); sh.root.classList.add('is-fog');
          fog = Fog(el); fog.st.d = 1; fog.st.edge = 1;
          later(september, 700);
        } else {
          fog = Fog(el); fog.st.d = 0; fog.st.edge = 0;
          july();
        }
      },
      leave() { alive = false; clearTimeout(idleT); if (pulse) pulse.pause(); fog && fog.stop(); },
    };
  };

  window.STOP_PAGES[7] = { open(onClose) {
    const sh = K.Shell({ title: 'Июль — сентябрь 2026', steps: 3, onClose });
    K.run(sh, [chapter('walk'), chapter('sep')]);
  } };
})();
