/* Остановка 6 — Май (время Лизы UTC+3). Ночной лист.
   1) Опорные реплики крупно, одна за другой: признание 06.05, «Не пропадем…», «Или я🫣» (07.05).
   2) 20 мая, день рождения: две завязанные коробочки (по макету, вариант Б): вторая сама вздрагивает,
      если подержать её ~0,8 с — дрожит сильнее, бант развязывается, крышка открывается, появляется строчка. */
(() => {
  'use strict';
  const { animate, createTimeline, stagger, utils } = anime;
  const asvg = anime.svg;
  const K = window.StopKit;
  const D = (n) => (K.REDUCE ? 0 : n);

  // ---------- 1. ночь: опорные реплики ----------
  function night(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="page may">
      <section class="may__q may__q1">
        <p class="page__date">6 мая 2026 · <b>00:32</b> · Лиза</p>
        <p class="may__t may__t--long">Не ну правда) на&nbsp;столько комфортик мне с&nbsp;тобой, что когда мы расходимся спать, у&nbsp;меня включается воображение иногда, что <span class="may__hl">я тебя обнимаю (подушку)</span>. Желание сильное какое то прям🥺</p>
      </section>
      <section class="may__q may__q2">
        <p class="page__date">6 мая · <b>00:41</b> · Владислав</p>
        <p class="may__t">Не пропадем, не я, не ты</p>
      </section>
      <section class="may__q may__q3">
        <p class="page__date">7 мая · <b>03:42</b> · Владислав</p>
        <p class="may__pre">И если все хорошо будет, полечу за&nbsp;5к&nbsp;км встретится с&nbsp;тобой</p>
        <p class="page__date may__d3">03:43 · Лиза</p>
        <p class="may__t may__t--big">Или я🫣</p>
      </section>
    </div></div>`;
    const qs = [...el.querySelectorAll('.may__q')];
    utils.set(qs, { opacity: 0 });
    const timers = [];
    return {
      theme: 'night',
      enter() {
        sh.root.classList.remove('on-photo'); sh.root.classList.add('is-night'); sh.snow.set(0.1, false);
        const pad = el.querySelector('.scene__pad');
        // одна за другой: каждая следующая проступает после паузы на чтение, прошлые чуть гаснут
        const show = (i) => {
          if (i > 0) animate(qs[i - 1], { opacity: 0.42, duration: D(700), ease: 'inOutSine' });
          animate(qs[i], { opacity: [0, 1], translateY: [12, 0], duration: D(900), ease: 'outCubic' });
          const r = qs[i].getBoundingClientRect(), pr = pad.getBoundingClientRect();
          if (r.bottom > pr.bottom - 10) pad.scrollTo({ top: pad.scrollTop + (r.bottom - pr.bottom) + 30, behavior: K.REDUCE ? 'auto' : 'smooth' });
          if (i === 0) timers.push(setTimeout(() => K.stitchUnder(el.querySelector('.may__hl'), 0, 1300), D(1300)));
        };
        [0, 4200, 7400].forEach((t, i) => timers.push(setTimeout(() => show(i), D(200 + t))));
        timers.push(setTimeout(() => sh.showNext(), D(8800)));
      },
      leave() { timers.forEach(clearTimeout); },
    };
  }

  // ---------- 2. 20 мая: две коробочки ----------
  function box(id, x, y, w, h) {
    const d = w * 0.28, k = d * 0.55, L = 22, cx = x + w / 2, bx = cx + d / 2, by = y - L - k / 2;
    return { id, x, y, w, h, d, k, bx, by, svg: `
    <g id="${id}" class="bx">
     <ellipse cx="${x + w / 2 + d / 2}" cy="${y + h + 4}" rx="${w * 0.66}" ry="9" fill="#000" opacity=".22"/>
     <g class="body">
      <path class="ink" d="M${x} ${y}h${w}v${h}H${x}Z" fill="#F7F9F8"/>
      <path class="ink" d="M${x + w} ${y}l${d} ${-k}v${h}l${-d} ${k}Z" fill="#C9D2D3"/>
      <path class="th tv" d="M${cx} ${y + h}V${y}"/>
      <path class="th th1" d="M${x + w + d} ${y + h / 2 - k}L${x + w} ${y + h / 2}H${x}"/>
     </g>
     <g class="lid">
      <path class="ink" d="M${x - 6} ${y - L}h${w + 12}v${L}H${x - 6}Z" fill="#F7F9F8"/>
      <path class="ink" d="M${x + w + 6} ${y - L}l${d} ${-k}v${L}l${-d} ${k}Z" fill="#C2CBCC"/>
      <path class="ink" d="M${x - 6} ${y - L}l${d} ${-k}h${w + 12}l${-d} ${k}Z" fill="#FBFCFC"/>
      <path class="th tl" d="M${cx} ${y}V${y - L}l${d} ${-k}"/>
      <g class="bow">
       <path class="th loop" d="M${bx} ${by}C${bx - 34} ${by - 30} ${bx - 44} ${by + 6} ${bx} ${by}"/>
       <path class="th loop" d="M${bx} ${by}C${bx + 34} ${by - 30} ${bx + 44} ${by + 6} ${bx} ${by}"/>
       <path class="th tail" d="M${bx} ${by}q-5 16 -15 28"/>
       <path class="th tail" d="M${bx} ${by}q7 14 19 24"/>
       <circle class="knot" cx="${bx}" cy="${by}" r="3.4" fill="#B0213A"/>
      </g>
     </g>
    </g>` };
  }

  function birthday(el, sh) {
    const A = box('b1', 34, 318, 128, 112), B = box('b2', 238, 352, 88, 76);
    const link = `M${A.bx + 19} ${A.by + 24}C${A.bx + 40} ${A.by + 120} ${B.x - 70} ${B.y + 130} ${B.x - 30} ${B.y + 96}S${B.x + 10} ${B.y + 60} ${B.x} ${B.y + B.h / 2}`;
    const rcx = B.x + B.w / 2 + B.d / 2, rcy = B.y + 20;
    el.innerHTML = `<div class="bday">
      <svg viewBox="0 0 393 600" aria-label="Две коробочки, перевязанные красной нитью">
        <path class="th link" d="${link}" opacity=".9"/>
        ${A.svg}${B.svg}
        <circle class="bday__ring" cx="${rcx}" cy="${rcy}" r="78" transform="rotate(-90 ${rcx} ${rcy})"/>
        <rect class="bday__hit" x="${B.x - 30}" y="${B.y - 70}" width="${B.w + 70}" height="${B.h + 90}" fill="transparent"/>
      </svg>
      <p class="bday__date">20 мая</p>
      <p class="bday__line"></p>
      <p class="bday__cap"></p>
      <p class="bday__hint">подержи вторую</p>
    </div>`;
    const s = el, svgEl = el.querySelector('svg');
    const split = (node, txt) => { node.innerHTML = txt.split(' ').map((w) => `<i class="w">${[...w].map((c) => `<span>${c}</span>`).join('')}</i>`).join(' '); return node.querySelectorAll('span'); };
    const draw0 = (els) => { const d = asvg.createDrawable(els); animate(d, { draw: '0 0', duration: 0 }); return d; };
    const live = [], timers = [];
    const keep = (a) => (live.push(a), a);
    const shake = (sel, amp = 1) => keep(animate(sel, { rotate: [0, -3 * amp, 2.6 * amp, -2 * amp, 1.4 * amp, -0.6 * amp, 0], x: [0, -1.6 * amp, 1.4 * amp, -1 * amp, 0.6 * amp, 0], duration: D(560), ease: 'linear', transformOrigin: '50% 100%', transformBox: 'fill-box' }));
    const $ = (q) => svgEl.querySelector(q), $$ = (q) => svgEl.querySelectorAll(q);
    let started = false, open = false, idleOn = true, press = null, buzz = 0;

    function run() {
      if (started) return; started = true;
      const inks = draw0($$('.ink'));
      const faces = $$('.ink'); faces.forEach((f) => { f.style.fillOpacity = 0; });
      const thA = draw0($$('#b1 .th:not(.loop):not(.tail)')), thB = draw0($$('#b2 .th:not(.loop):not(.tail)'));
      const loopsA = draw0($$('#b1 .loop')), loopsB = draw0($$('#b2 .loop'));
      const tailsA = draw0($$('#b1 .tail')), tailsB = draw0($$('#b2 .tail'));
      const lnk = draw0($('.link')), ring = draw0($('.bday__ring'));
      utils.set($$('.knot'), { scale: 0, transformOrigin: '50% 50%', transformBox: 'fill-box' });
      const cap = split(s.querySelector('.bday__cap'), 'про вторую ты знаешь');
      utils.set(cap, { opacity: 0, y: 8 });
      const hint = s.querySelector('.bday__hint'); utils.set(hint, { opacity: 0 });
      const tl = keep(createTimeline({ defaults: { ease: 'inOutQuad' } }));
      tl.add(inks, { draw: ['0 0', '0 1'], duration: D(900), delay: stagger(60) })
        .add(faces, { fillOpacity: [0, 1], duration: D(500) }, '-=400')
        .add(thA, { draw: ['0 0', '0 1'], duration: D(520), delay: stagger(260) }, '-=100')
        .add(loopsA, { draw: ['0 0', '0 1'], duration: D(560), ease: 'outCubic', delay: stagger(180) })
        .add($('#b1 .knot'), { scale: [0, 1], duration: D(380), ease: 'outBack(3)' }, '-=250')
        .add(tailsA, { draw: ['0 0', '0 1'], duration: D(300), delay: stagger(80) }, '<')
        .add(lnk, { draw: ['0 0', '0 1'], duration: D(900), ease: 'inOutSine' })
        .add(thB, { draw: ['0 0', '0 1'], duration: D(420), delay: stagger(200) }, '-=80')
        .add(loopsB, { draw: ['0 0', '0 1'], duration: D(480), ease: 'outCubic', delay: stagger(150) })
        .add($('#b2 .knot'), { scale: [0, 1], duration: D(340), ease: 'outBack(3)' }, '-=220')
        .add(tailsB, { draw: ['0 0', '0 1'], duration: D(260), delay: stagger(70) }, '<')
        .add($('#b2'), { rotate: [0, -2, 1.5, 0], duration: D(600), ease: 'inOutSine', transformOrigin: '50% 100%', transformBox: 'fill-box' }, '-=200')
        .add(cap, { opacity: [0, 1], y: [8, 0], duration: D(420), delay: stagger(28), ease: 'outQuad' }, '-=300')
        .add(hint, { opacity: [0, 0.7], duration: D(500) });
      // вторая коробочка сама вздрагивает раз в пару секунд
      tl.then(() => { if (K.REDUCE) return; timers.push(setInterval(() => { if (idleOn) shake($('#b2'), 1); }, 2600)); });

      // долгое нажатие ~0,8 с: дрожь сильнее, бант развязывается, крышка открывается
      const hit = $('.bday__hit'), line = s.querySelector('.bday__line');
      const stopBuzz = () => { clearInterval(buzz); keep(animate($('#b2'), { rotate: 0, x: 0, duration: D(300), ease: 'outElastic(1,.5)' })); };
      const start = (e) => {
        if (open) return; e.preventDefault();
        if (press) press.pause();
        keep(animate($('#b2'), { scale: 0.97, duration: D(200), ease: 'outQuad', transformOrigin: '50% 100%', transformBox: 'fill-box' }));
        idleOn = false; const t0 = performance.now(); K.haptic();
        clearInterval(buzz);
        // дрожь работает и без тактильного тика: её делает сама коробочка
        buzz = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / 800); K.haptic();
          utils.set($('#b2'), { rotate: (Math.random() - 0.5) * (2 + 6 * k), x: (Math.random() - 0.5) * (1 + 4 * k) }); }, 70);
        timers.push(buzz);
        press = keep(animate(ring, { draw: '0 1', duration: 800, ease: 'linear', onComplete: untie }));
      };
      const cancel = () => {
        if (open || !press) return; press.pause(); stopBuzz(); idleOn = true;
        keep(animate(ring, { draw: '0 0', duration: D(300), ease: 'outQuad' }));
        keep(animate($('#b2'), { scale: 1, duration: D(300), ease: 'outBack(2)' }));
        press = null;
      };
      function untie() {
        open = true; press = null; stopBuzz(); K.haptic();
        const chars = split(line, 'а девочки тоже этим занимаются?');
        utils.set(chars, { opacity: 0, y: 10 });
        const t = keep(createTimeline({ defaults: { ease: 'inOutQuad' } }));
        t.add(ring, { draw: ['0 1', '1 1'], duration: D(420) })
          .add($('#b2'), { scale: 1, duration: D(300), ease: 'outBack(2)' }, '<')
          .add($('#b2 .knot'), { scale: 0, duration: D(200) }, '<')
          .add(loopsB, { draw: ['0 1', '1 1'], duration: D(520), delay: stagger(90) }, '<')
          .add($$('#b2 .tail'), { y: 30, opacity: 0, duration: D(520), ease: 'inQuad' }, '<+=100')
          .add(thB, { draw: ['0 1', '1 1'], duration: D(420), delay: stagger(120) }, '-=200')
          .add($('#b2 .lid'), { y: -30, x: 8, rotate: -9, duration: D(700), ease: 'outBack(1.6)' }, '-=150')
          .add(hint, { opacity: 0, duration: D(250) }, '<')
          .add(chars, { opacity: [0, 1], y: [10, 0], duration: D(380), delay: stagger(40), ease: 'outQuad' }, '-=300');
        t.then(() => sh.showNext());
      }
      hit.addEventListener('pointerdown', start);
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => hit.addEventListener(ev, cancel));
      hit.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    return {
      theme: 'night',
      enter() { sh.root.classList.remove('on-photo'); sh.root.classList.add('is-night'); sh.snow.set(0, false); run(); K.later(() => sh.showNext(), 9000); },
      leave() { live.forEach((a) => a.pause && a.pause()); timers.forEach(clearInterval); clearInterval(buzz); },
    };
  }

  function open(onClose) {
    const sh = K.Shell({ title: 'Май 2026', steps: 2, onClose, cls: 'is-night' });
    K.run(sh, [night, birthday]);
  }
  window.STOP_PAGES[5] = { open };
})();
