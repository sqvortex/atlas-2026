/* Остановка 6 — Май (время Лизы UTC+3). Ночной лист.
   1) Опорные реплики перепиской (она справа, он слева): признание 06.05, «Не пропадем…», «Или я🫣» (07.05).
   2) 20 мая, день рождения: две завязанные коробочки «твои подарочки»: большая пульсирует, маленькая вибрирует (07.12). */
(() => {
  'use strict';
  const { animate, createTimeline, stagger, utils } = anime;
  const asvg = anime.svg;
  const K = window.StopKit;
  const D = (n) => (K.REDUCE ? 0 : n);

  // ---------- 1. ночь: опорные реплики, как переписка (07.12): она справа, он слева ----------
  function night(el, sh) {
    el.innerHTML = `<div class="scene__pad"><div class="page may">
      <p class="page__date">Май 2026</p>
      <p class="datesep" style="margin-top:14px">6 мая</p><div class="slips may__s1"></div>
      <p class="datesep">7 мая</p><div class="slips may__s2"></div>
    </div></div>`;
    const m1 = [
      K.slip('her', '00:32', ['Не ну правда) на столько комфортик мне с тобой, что когда мы расходимся спать, у меня включается воображение иногда, что я тебя обнимаю (подушку). Желание сильное какое то прям🥺']),
      K.slip('his', '00:41', ['Не пропадем, не я, не ты']),
    ];
    const m2 = [
      K.slip('his', '03:42', ['И если все хорошо будет, полечу за 5к км встретится с тобой']),
      K.slip('her', '03:43', ['Или я🫣']),
    ];
    m1.forEach((m) => el.querySelector('.may__s1').appendChild(m.el));
    m2.forEach((m) => el.querySelector('.may__s2').appendChild(m.el));
    // в её первом сообщении прошиваем «я тебя обнимаю (подушку)»
    const t0 = m1[0].el.querySelector('.slip__text');
    t0.innerHTML = t0.textContent.replace('я тебя обнимаю (подушку)', '<span class="may__hl">я тебя обнимаю (подушку)</span>');
    const seps = [...el.querySelectorAll('.page__date, .datesep')];
    const seq = [seps[0], seps[1], m1[0].el, m1[1].el, seps[2], m2[0].el, m2[1].el];
    utils.set(seq, { opacity: 0 });
    const timers = [];
    return {
      theme: 'night',
      enter() {
        sh.root.classList.remove('on-photo'); sh.root.classList.add('is-night'); sh.snow.set(0.1, false);
        const pad = el.querySelector('.scene__pad');
        // одна за другой, с паузой на чтение; лист плавно докручивается до нового сообщения
        const at = [0, 150, 400, 4600, 7200, 7500, 9600];
        seq.forEach((n, i) => timers.push(setTimeout(() => {
          animate(n, { opacity: [0, 1], translateY: [10, 0], duration: D(800), ease: 'outCubic' });
          const r = n.getBoundingClientRect(), pr = pad.getBoundingClientRect(), over = r.bottom + 16 - pr.bottom;
          if (over > 0) K.glide(pad, pad.scrollTop + over);
          if (n === m1[0].el) timers.push(setTimeout(() => K.stitchUnder(el.querySelector('.may__hl'), 0, 1300), D(1400)));
        }, D(200 + at[i]))));
        timers.push(setTimeout(() => sh.showNext(), D(10800)));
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
    el.innerHTML = `<div class="bday">
      <svg viewBox="0 0 393 600" aria-label="Две коробочки, перевязанные красной нитью">
        <path class="th link" d="${link}" opacity=".9"/>
        ${A.svg}${B.svg}
      </svg>
      <p class="bday__date">20 мая</p>
      <p class="bday__line"></p>
      <p class="bday__cap"></p>
    </div>`;
    const s = el, svgEl = el.querySelector('svg');
    const split = (node, txt) => { node.innerHTML = txt.split(' ').map((w) => `<i class="w">${[...w].map((c) => `<span>${c}</span>`).join('')}</i>`).join(' '); return node.querySelectorAll('span'); };
    const draw0 = (els) => { const d = asvg.createDrawable(els); animate(d, { draw: '0 0', duration: 0 }); return d; };
    const live = [], timers = [];
    const keep = (a) => (live.push(a), a);
    const $ = (q) => svgEl.querySelector(q), $$ = (q) => svgEl.querySelectorAll(q);
    let started = false, buzz = 0;

    function run() {
      if (started) return; started = true;
      const inks = draw0($$('.ink'));
      const faces = $$('.ink'); faces.forEach((f) => { f.style.fillOpacity = 0; });
      const thA = draw0($$('#b1 .th:not(.loop):not(.tail)')), thB = draw0($$('#b2 .th:not(.loop):not(.tail)'));
      const loopsA = draw0($$('#b1 .loop')), loopsB = draw0($$('#b2 .loop'));
      const tailsA = draw0($$('#b1 .tail')), tailsB = draw0($$('#b2 .tail'));
      const lnk = draw0($('.link'));
      utils.set($$('.knot'), { scale: 0, transformOrigin: '50% 50%', transformBox: 'fill-box' });
      const cap = split(s.querySelector('.bday__cap'), 'твои подарочки');
      utils.set(cap, { opacity: 0, y: 8 });
      const line = s.querySelector('.bday__line');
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
        .add(cap, { opacity: [0, 1], y: [8, 0], duration: D(420), delay: stagger(28), ease: 'outQuad' }, '-=100');
      // 07.12: без нажатий и надписей-намёков. Большая коробочка пульсирует, маленькая вибрирует.
      tl.then(() => {
        sh.showNext();
        const chars = split(line, 'а девочки тоже этим занимаются?');
        utils.set(chars, { opacity: 0, y: 10 });
        keep(animate(chars, { opacity: [0, 1], y: [10, 0], duration: D(380), delay: stagger(40, { start: D(1400) }), ease: 'outQuad' }));
        if (K.REDUCE) return;
        // пульс: два удара и пауза, как сердце
        keep(animate($('#b1'), { scale: [1, 1.055, 1, 1.035, 1], duration: 1300, ease: 'inOutSine', loop: true, loopDelay: 500, transformOrigin: '50% 100%', transformBox: 'fill-box' }));
        // вибрация: частая мелкая дрожь сериями
        const buzzOn = () => { let n = 0; clearInterval(buzz); buzz = setInterval(() => {
          if (++n > 14) { clearInterval(buzz); utils.set($('#b2'), { rotate: 0, x: 0 }); return; }
          utils.set($('#b2'), { rotate: (Math.random() - 0.5) * 3.2, x: (Math.random() - 0.5) * 2.4 }); }, 45); };
        buzzOn(); timers.push(setInterval(buzzOn, 1500));
      });
      // тап по коробочке: телефон в руке тоже дрогнет
      ['#b1', '#b2'].forEach((q) => $(q).addEventListener('pointerdown', () => K.haptic()));
    }
    return {
      theme: 'night',
      enter() { sh.root.classList.remove('on-photo'); sh.root.classList.add('is-night'); sh.snow.set(0, false); run(); },
      leave() { live.forEach((a) => a.pause && a.pause()); timers.forEach(clearInterval); clearInterval(buzz); },
    };
  }

  function open(onClose) {
    const sh = K.Shell({ title: 'Май 2026', steps: 2, onClose, cls: 'is-night' });
    K.run(sh, [night, birthday]);
  }
  window.STOP_PAGES[5] = { open };
})();
