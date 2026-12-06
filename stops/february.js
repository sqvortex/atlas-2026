/* Остановка 3 — Февраль: «Безумно ценное время», ночь на 27 февраля 2026 (время Лизы, UTC+3).
   Главное из письма 04:31 она вышивает сама: игла за пальцем, пока небо светлеет. */
(() => {
  'use strict';
  const { animate, utils } = anime;
  const K = window.StopKit, W = window.FEB_WORDS;
  const M = 'media/feb/';
  const V = (n, dur) => ({ src: M + n, words: W[n], dur });
  const LIZA = 'Лиза', VLAD = 'Владислав';

  function open(onClose) {
    const sh = K.Shell({ title: 'Февраль 2026', steps: 5, onClose, cls: 'is-night' });
    const scenes = [cover, voices, embroider, letter, morning];
    let idx = -1, cur = null;
    function go(i) {
      if (cur && cur.leave) cur.leave();
      const prevEl = sh.scenesEl.querySelector('.scene.is-active');
      sh.hideNext(); idx = i; sh.step(i);
      const el = document.createElement('div'); el.className = 'scene';
      sh.scenesEl.appendChild(el);
      cur = scenes[i](el, sh);
      const show = () => { el.classList.add('is-active'); animate(el, { opacity: [0, 1], duration: K.REDUCE ? 0 : 600, ease: 'outQuad' }); cur.enter && cur.enter(); };
      if (prevEl) animate(prevEl, { opacity: [1, 0], duration: K.REDUCE ? 0 : 350, ease: 'inQuad', onComplete: () => { prevEl.remove(); show(); } });
      else show();
    }
    sh.next.addEventListener('click', () => { if (idx < scenes.length - 1) go(idx + 1); else sh.close(); });
    go(0);
  }

  // ---------- 1. обложка (ночь) ----------
  function cover(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="cover">
      <p class="cover__count">Остановка 3 из 12</p>
      <h2 class="cover__name">Безумно ценное время</h2>
      <p class="cover__time">02:54</p>
      <p class="cover__place">27 февраля, ночь</p>
      <p class="cover__lead">Ты написала, что не хочешь терять общение. Мы проговорили почти до пяти утра, и под конец я написал тебе длинное сообщение.</p>
    </div></div>`;
    const parts = el.querySelectorAll('.cover > *'); utils.set(parts, { opacity: 0 });
    return { enter() { sh.snow.set(0.35, false); K.reveal(parts, 150, 260); setTimeout(() => sh.showNext(), K.REDUCE ? 0 : 1800); } };
  }

  // ---------- 2. её голосовые ----------
  function voices(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="quote"><p class="quote__time">Той ночью ты говорила</p><div class="thread"></div></div></div>`;
    const thread = el.querySelector('.thread');
    const msgs = [
      K.message({ who: 'her', name: LIZA, time: '02:54', voice: V('01', 5) }),
      K.message({ who: 'her', name: LIZA, time: '04:04', voice: V('02', 4) }),
    ];
    msgs.forEach((m) => thread.appendChild(m.el));
    msgs[0].voice.onEnd = () => msgs[1].voice.play();
    return {
      enter() { sh.root.classList.remove('on-photo'); sh.snow.set(0.2, false); K.reveal([el.querySelector('.quote__time'), ...msgs.map((m) => m.el)], 200, 700); setTimeout(() => sh.showNext(), K.REDUCE ? 0 : 2200); },
      leave() { K.stopAllVoices(); },
    };
  }

  // ---------- 3. вышить главное из письма: игла за пальцем, небо светлеет ----------
  const SEW = ['безумно', 'ценное время', 'для меня'];
  function embroider(el, sh) {
    el.innerHTML = `<div class="fe">
      <canvas class="fe__cv"></canvas>
      <div class="fe__head"><p class="fe__date">27 февраля 2026 · <b>ночь</b></p><p class="fe__time">04:04</p>
        <p class="fe__pre">«Время, которое мы играем с&nbsp;тобой или просто общаемся, это…»</p></div>
      <p class="fe__hint">Веди иголку по строчке</p></div>`;
    const root = el.querySelector('.fe'), cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
    const hint = el.querySelector('.fe__hint'), clock = el.querySelector('.fe__time'), date = el.querySelector('.fe__date b');
    let W = 0, H = 0, dpr = 1, raf = 0, alive = true, ready = false, done = false, pid = null;
    let fs = 60, lines = [], cur = 0, satin = null, linen = null, stars = [];
    let nx = 0, ny = 0, tnx = 0, tny = 0, ang = -0.6, dawn = 0, dawnT = 0, knot = 0, hinted = false;
    const later = K.later;

    function build() {
      dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      // кегль под ширину экрана
      const FONT = (s) => `700 ${s}px "Old Standard TT", "Times New Roman", serif`;
      ctx.font = FONT(100);
      const widest = Math.max(...SEW.map((t) => ctx.measureText(t).width));
      fs = Math.max(34, Math.min(70, 100 * (W * 0.84) / widest));
      const head = el.querySelector('.fe__head').getBoundingClientRect().bottom - cv.getBoundingClientRect().top;
      const lh = fs * 1.42, block = lh * SEW.length;
      const sb = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-b')) || 0;
      const top = Math.max(head + 30, Math.min((H - block) / 2 + 30, H - sb - 110 - block));
      ctx.font = FONT(fs);
      const keep = lines.map((l) => (l.p - l.x0) / Math.max(1, l.x1 - l.x0));
      lines = SEW.map((t, i) => {
        const w = ctx.measureText(t).width, x0 = (W - w) / 2, base = top + lh * i + fs * 0.92;
        const l = { t, x0, x1: x0 + w, base, under: base + fs * 0.26, p: x0 };
        if (keep[i] != null) l.p = x0 + keep[i] * w;
        return l;
      });
      // гладь: косые стежки в контуре букв, с тенью под нитками
      const mask = document.createElement('canvas'); mask.width = cv.width; mask.height = cv.height;
      const m = mask.getContext('2d'); m.setTransform(dpr, 0, 0, dpr, 0, 0); m.font = FONT(fs);
      m.lineJoin = 'round'; m.lineWidth = fs * 0.05; m.fillStyle = m.strokeStyle = '#000';
      lines.forEach((l) => { m.fillText(l.t, l.x0, l.base); m.strokeText(l.t, l.x0, l.base); });
      const pat = document.createElement('canvas'); pat.width = pat.height = 64;
      const pc = pat.getContext('2d'); pc.fillStyle = '#8E1A30'; pc.fillRect(0, 0, 64, 64);
      const shades = ['#B0213A', '#C8304A', '#A31D35', '#D2445C', '#BC2840'];
      for (let k = -64; k < 128; k += 2) {
        pc.strokeStyle = shades[(Math.random() * shades.length) | 0]; pc.lineWidth = 1.5;
        pc.beginPath(); pc.moveTo(k, 0); pc.lineTo(k - 32, 64); pc.stroke();
        pc.strokeStyle = 'rgba(255,214,220,.28)'; pc.lineWidth = 0.4;
        pc.beginPath(); pc.moveTo(k + 0.5, 0); pc.lineTo(k - 31.5, 64); pc.stroke();
      }
      satin = document.createElement('canvas'); satin.width = cv.width; satin.height = cv.height;
      const s = satin.getContext('2d');
      s.drawImage(mask, 1.4 * dpr, 2 * dpr); s.globalCompositeOperation = 'source-in'; s.fillStyle = 'rgba(20,6,12,.55)'; s.fillRect(0, 0, satin.width, satin.height);
      const top2 = document.createElement('canvas'); top2.width = cv.width; top2.height = cv.height;
      const t2 = top2.getContext('2d'); t2.fillStyle = t2.createPattern(pat, 'repeat'); t2.fillRect(0, 0, top2.width, top2.height);
      t2.globalCompositeOperation = 'destination-in'; t2.drawImage(mask, 0, 0);
      s.globalCompositeOperation = 'source-over'; s.drawImage(top2, 0, 0);
      // фактура ткани
      linen = document.createElement('canvas'); linen.width = linen.height = 6;
      const lc = linen.getContext('2d'); lc.fillStyle = 'rgba(255,255,255,.035)'; lc.fillRect(0, 0, 6, 1); lc.fillRect(0, 3, 6, 1);
      lc.fillStyle = 'rgba(0,0,0,.08)'; lc.fillRect(0, 0, 1, 6); lc.fillRect(3, 0, 1, 6);
      if (!stars.length) for (let i = 0; i < 60; i++) stars.push({ x: Math.random(), y: Math.random() * 0.5, r: 0.4 + Math.random() * 1.1, ph: Math.random() * 6.28 });
      const l = lines[Math.min(cur, lines.length - 1)];
      if (!ready) { nx = tnx = l.p; ny = tny = l.under; }
      ready = true;
    }

    const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
    const total = () => lines.reduce((a, l) => a + (l.p - l.x0) / (l.x1 - l.x0), 0) / lines.length;

    function frame(t) {
      if (!alive) return; raf = requestAnimationFrame(frame);
      if (!ready) return;
      dawnT = done ? 1 : total(); dawn += (dawnT - dawn) * 0.03;
      const mm = 4 + Math.round(27 * Math.min(1, dawnT));
      const txt = '04:' + String(mm).padStart(2, '0'); if (clock.textContent !== txt) clock.textContent = txt;
      // небо: ночь → предрассветная синева → тёплый край
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, rgb(mix([11, 18, 32], [38, 54, 88], dawn)));
      g.addColorStop(0.55, rgb(mix([18, 28, 48], [88, 98, 132], dawn)));
      g.addColorStop(1, rgb(mix([22, 33, 58], [226, 176, 138], dawn)));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const glow = ctx.createRadialGradient(W * 0.5, H * 1.08, 0, W * 0.5, H * 1.08, H * 0.75);
      glow.addColorStop(0, `rgba(255,214,160,${0.42 * dawn})`); glow.addColorStop(1, 'rgba(255,214,160,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
      for (const s of stars) {
        const a = (1 - dawn) * (0.35 + 0.35 * Math.sin(t / 900 + s.ph));
        if (a < 0.02) continue;
        ctx.fillStyle = `rgba(238,242,241,${a.toFixed(3)})`; ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r, 0, 7); ctx.fill();
      }
      ctx.fillStyle = ctx.createPattern(linen, 'repeat'); ctx.fillRect(0, 0, W, H);

      // перевод рисунка: пунктир контура букв (ещё не вышито)
      ctx.font = `700 ${fs}px "Old Standard TT", "Times New Roman", serif`;
      ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
      ctx.strokeStyle = `rgba(238,242,241,${(0.3 - 0.12 * dawn).toFixed(3)})`;
      lines.forEach((l) => { ctx.save(); ctx.beginPath(); ctx.rect(l.p, l.base - fs * 1.2, W, fs * 1.6); ctx.clip(); ctx.strokeText(l.t, l.x0, l.base); ctx.restore(); });
      ctx.setLineDash([]);
      // вышитое
      lines.forEach((l) => {
        if (l.p <= l.x0) return;
        ctx.save(); ctx.beginPath(); ctx.rect(0, l.base - fs * 1.3, l.p, fs * 1.8); ctx.clip();
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(satin, 0, 0); ctx.restore();
      });
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // строчка вперёд иголкой под словами
      lines.forEach((l) => {
        for (let x = l.x0; x < l.x1; x += 19) {
          const e = Math.min(x + 11, l.x1);
          if (x < l.p) {
            ctx.strokeStyle = '#B0213A'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
            const e2 = Math.min(e, l.p); ctx.beginPath(); ctx.moveTo(x, l.under); ctx.lineTo(e2, l.under); ctx.stroke();
          } else {
            ctx.strokeStyle = `rgba(238,242,241,${(0.22 - 0.08 * dawn).toFixed(3)})`; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(x, l.under); ctx.lineTo(e, l.under); ctx.stroke();
          }
        }
      });
      // где продолжать: мягкое кольцо у начала шва
      if (!done && pid === null) {
        const l = lines[cur], k = (Math.sin(t / 380) + 1) / 2;
        ctx.strokeStyle = `rgba(242,154,167,${(0.25 + 0.5 * (1 - k)).toFixed(2)})`; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(l.p, l.under, 10 + k * 12, 0, 7); ctx.stroke();
      }
      // узелок в конце
      if (knot > 0) {
        const l = lines[lines.length - 1];
        ctx.fillStyle = '#8E1A30'; ctx.beginPath(); ctx.arc(l.x1 + 8, l.under, 4.2 * knot, 0, 7); ctx.fill();
        ctx.fillStyle = '#D2445C'; ctx.beginPath(); ctx.arc(l.x1 + 7, l.under - 1, 2.4 * knot, 0, 7); ctx.fill();
      }
      // игла и нитка
      nx += (tnx - nx) * 0.3; ny += (tny - ny) * 0.3;
      const l = lines[Math.min(cur, lines.length - 1)];
      const ex = nx, ey = ny;
      const eye = { x: nx - Math.sin(ang) * -84, y: ny + Math.cos(ang) * -84 };
      ctx.strokeStyle = '#B0213A'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(Math.min(l.p, l.x1), l.under);
      ctx.quadraticCurveTo((Math.min(l.p, l.x1) + eye.x) / 2 - 10, Math.max(l.under, eye.y) + 30, eye.x, eye.y); ctx.stroke();
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(ang);
      const ng = ctx.createLinearGradient(-3, 0, 3, 0); ng.addColorStop(0, '#9AA7B4'); ng.addColorStop(0.45, '#F4F7F9'); ng.addColorStop(1, '#7E8C9A');
      ctx.fillStyle = ng; ctx.strokeStyle = 'rgba(15,23,36,.6)'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(2.6, -16); ctx.lineTo(2.3, -92); ctx.quadraticCurveTo(0, -96, -2.3, -92); ctx.lineTo(-2.6, -16); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = rgb(mix([18, 28, 48], [120, 120, 150], dawn)); ctx.beginPath(); ctx.ellipse(0, -84, 1, 4.2, 0, 0, 7); ctx.fill();
      ctx.restore();
    }

    function sew(p) {
      if (done) return;
      const l = lines[cur];
      tnx = p.x; tny = p.y;
      if (Math.abs(p.y - (l.base - fs * 0.3)) > fs * 1.1) return;
      if (p.x > l.p && (p.x < l.p + 80 || l.p > l.x1 - 60)) {
        const dx = p.x - l.p; l.p = Math.min(l.x1, p.x);
        ang = ang * 0.85 + (-0.5 - Math.min(0.4, dx * 0.02)) * 0.15;
      }
      if (l.p >= l.x1 - 6) {
        l.p = l.x1;
        if (cur < lines.length - 1) { cur++; pid = null; tnx = lines[cur].x0; tny = lines[cur].under; }
        else finish();
      }
    }
    function finish() {
      if (done) return; done = true; pid = null;
      const l = lines[lines.length - 1]; tnx = l.x1 + 40; tny = l.under - 30; ang = -0.25;
      animate(hint, { opacity: 0, duration: K.REDUCE ? 0 : 300 });
      const o = { k: 0 }; animate(o, { k: 1, duration: K.REDUCE ? 0 : 500, delay: K.REDUCE ? 0 : 300, ease: 'outBack(3)', onUpdate: () => { knot = o.k; } });
      date.textContent = 'рассвет';
      animate(el.querySelector('.fe__pre'), { opacity: [1, 0.35], duration: K.REDUCE ? 0 : 1600, ease: 'inOutSine' });
      later(() => sh.showNext('Прочитать письмо'), 1800);
    }
    const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    root.addEventListener('pointerdown', (e) => {
      if (done || pid !== null || !ready) return;
      pid = e.pointerId; try { root.setPointerCapture(pid); } catch (_) {}
      if (!hinted) { hinted = true; animate(hint, { opacity: 0, duration: K.REDUCE ? 0 : 300 }); }
      sew(pos(e));
    });
    root.addEventListener('pointermove', (e) => { if (e.pointerId !== pid) return; sew(pos(e)); });
    const up = (e) => {
      if (e.pointerId !== pid && pid !== null) return; pid = null;
      if (!done) { const l = lines[cur]; tnx = l.p; tny = l.under; }
    };
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    const onResize = () => { if (ready) build(); };
    return {
      enter() {
        window.THREAD && THREAD.yieldScene();   // своя нить сцены: общая игла уходит под бумагу
        sh.root.classList.add('on-photo'); sh.snow.set(0, false);
        const go = () => { if (alive) { build(); raf = requestAnimationFrame(frame); animate(hint, { opacity: [0, 1], translateY: [8, 0], duration: 600, delay: 700, ease: 'outCubic' }); } };
        (document.fonts && document.fonts.load ? document.fonts.load('700 60px "Old Standard TT"').catch(() => {}) : Promise.resolve()).then(go);
        addEventListener('resize', onResize);
      },
      leave() { alive = false; cancelAnimationFrame(raf); removeEventListener('resize', onResize); },
    };
  }

  // ---------- 4. письмо, рассвет ----------
  function letter(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="letter">
      <p class="letter__head">${VLAD}, 04:31</p>
      <div class="letter__body">
        <p>То, что мы с тобой общаемся, это очень круто, мне это очень нравится, мне комфортно с тобой и весело.</p>
        <p class="hl">Время, которое мы играем с тобой или просто общаемся, это безумно ценное время для меня.</p>
        <p>Да, у нас бывают различные недопонимания, обиды, даже чуть до конфликтов не доходит, но всё же время, которое мы проводим вместе, когда нам весело и комфортно, стоит этих конфликтов.</p>
        <p>Я не собираюсь прерывать это общение.</p>
      </div>
      <p class="letter__head" style="margin-top:28px">${VLAD}, 04:46</p>
      <div class="letter__body"><p>Никто никуда не пропадёт и не разорвёт общение.</p></div>
      <p class="letter__sign">Доброй ночи, улыбнись, когда проснёшься&nbsp;😊</p>
    </div></div>`;
    const ps = el.querySelectorAll('.letter__body p'), sign = el.querySelector('.letter__sign');
    return {
      enter() {
        // рассвет: ночная палитра плавно сменяется снежной бумагой
        sh.root.classList.remove('is-night', 'on-photo'); sh.snow.set(0.12, true);
        K.reveal(ps, K.REDUCE ? 0 : 900, 1100);
        animate(sign, { opacity: [0, 1], translateY: [10, 0], duration: K.REDUCE ? 0 : 900, delay: K.REDUCE ? 0 : 900 + ps.length * 1100 + 400, ease: 'outCubic' });
        setTimeout(() => { const pad = el.querySelector('.scene__pad'); pad.scrollTo({ top: pad.scrollHeight, behavior: K.REDUCE ? 'auto' : 'smooth' }); }, K.REDUCE ? 0 : 900 + ps.length * 1100 + 500);
        setTimeout(() => sh.showNext(), K.REDUCE ? 0 : 900 + ps.length * 1100 + 1200);
      },
    };
  }

  // ---------- 5. утро ----------
  function morning(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="final">
      <div class="thread" style="margin-bottom:40px"></div>
      <p class="final__line">Время с тобой</p>
      <p class="final__line">безумно ценное.</p>
      <p class="final__note">Февраль пройден. Нить идёт дальше, к марту.</p>
    </div></div>`;
    const thread = el.querySelector('.thread');
    const msgs = [
      K.message({ who: 'her', name: LIZA, time: '08:09', text: 'Меня отрубило тогда извини' }),
      K.message({ who: 'her', name: LIZA, time: '08:09', text: 'Как по щелчку' }),
    ];
    msgs.forEach((m) => thread.appendChild(m.el));
    const parts = el.querySelectorAll('.final > p'); utils.set(parts, { opacity: 0 });
    return {
      enter() {
        sh.snow.set(0, true);
        K.reveal(msgs.map((m) => m.el), 200, 600);
        K.reveal(parts, K.REDUCE ? 0 : 1800, 600);
        setTimeout(() => sh.showNext('Вернуться к карте'), K.REDUCE ? 0 : 3400);
      },
    };
  }

  window.STOP_PAGES[2] = { open };
})();
