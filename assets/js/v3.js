/* Гектор v3 — поведение страницы */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var STATIC = /static/.test(location.hash) || /[?&]static/.test(location.search);
  root.classList.add(STATIC ? 'static' : 'js');

  /* ---------- шапка: стекло и свёрнутая верхняя строка после прокрутки ---------- */
  var hdr = d.getElementById('hdr');
  function onScroll() { hdr.classList.toggle('is-solid', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- мобильное меню ---------- */
  var burger = d.getElementById('burger'), mnav = d.getElementById('mnav');
  function setMenu(open) {
    d.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    mnav.setAttribute('aria-hidden', !open);
  }
  burger.addEventListener('click', function () { setMenu(!d.body.classList.contains('menu-open')); });
  mnav.querySelectorAll('.mnav__btn').forEach(function (b) {
    b.addEventListener('click', function () { b.parentNode.classList.toggle('is-open'); });
  });
  mnav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  window.addEventListener('resize', function () { if (window.innerWidth > 1120) setMenu(false); });

  /* ---------- баннер: фото сменяются по направлениям ---------- */
  var slides = d.querySelectorAll('.hero__slide'), dirs = d.querySelectorAll('.hdir'),
      num = d.getElementById('heroNum'), cur = 0, timer;
  function show(i) {
    cur = i;
    slides.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
    dirs.forEach(function (h) { h.classList.remove('is-on'); });
    void dirs[i].offsetWidth;                 // перезапуск полоски прогресса
    dirs[i].classList.add('is-on');
    num.textContent = '0' + (i + 1);
    clearTimeout(timer);
    if (!STATIC) timer = setTimeout(function () { show((cur + 1) % slides.length); }, 7000);
  }
  dirs.forEach(function (h, k) {
    h.addEventListener('mouseenter', function () { if (k !== cur) show(k); });
    h.addEventListener('focus', function () { if (k !== cur) show(k); });
  });
  show(0);

  /* ---------- слайдеры ---------- */
  d.querySelectorAll('[data-slider]').forEach(function (s) {
    var track = s.querySelector('.slider__track'),
        bar = s.querySelector('.slider__bar i'),
        prev = s.querySelector('[data-prev]'),
        next = s.querySelector('[data-next]');
    function step() {
      var it = track.children[0];
      return it ? it.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0) : track.clientWidth;
    }
    function update() {
      var max = track.scrollWidth - track.clientWidth;
      s.classList.toggle('is-static', max < 4);
      var vis = track.clientWidth / Math.max(track.scrollWidth, 1);
      var p = max > 0 ? track.scrollLeft / max : 0;
      bar.style.width = (vis * 100) + '%';
      bar.style.transform = 'translateX(' + (p * (1 / vis - 1) * 100) + '%)';
      prev.disabled = track.scrollLeft < 4;
      next.disabled = track.scrollLeft > max - 4;
    }
    prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
    next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); });
    track.addEventListener('scroll', update, { passive: true });
    /* перетаскивание мышью: зажать карточку и тянуть (на тач-экранах работает родной свайп) */
    var drag = null, moved = false;
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, left: track.scrollLeft, id: e.pointerId, t: Date.now() };
      moved = false;
    });
    track.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (!moved && Math.abs(dx) < 6) return;
      if (!moved) { moved = true; try { track.setPointerCapture(drag.id); } catch (er) {} s.classList.add('is-drag'); }
      track.scrollLeft = drag.left - dx;
    });
    function endDrag(e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, fast = Math.abs(dx) / Math.max(Date.now() - drag.t, 1) > 0.4, w = step();
      if (moved) {
        try { track.releasePointerCapture(drag.id); } catch (er) {}
        /* доводим до ближайшей карточки; короткий быстрый рывок листает на одну в сторону движения */
        var i = fast ? (dx < 0 ? Math.ceil(track.scrollLeft / w) : Math.floor(track.scrollLeft / w)) : Math.round(track.scrollLeft / w);
        var from = track.scrollLeft;
        s.classList.remove('is-drag'); s.classList.add('is-settle');
        track.scrollLeft = from;
        var to = Math.min(Math.max(0, i * w), track.scrollWidth - track.clientWidth), t0 = performance.now();
        (function anim() {
          var k = Math.min(Math.max((performance.now() - t0) / 380, 0), 1), e2 = 1 - Math.pow(1 - k, 3);
          track.scrollLeft = from + (to - from) * e2;
          if (k < 1) setTimeout(anim, 16); else s.classList.remove('is-settle');
        })();
      }
      drag = null;
    }
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
    /* после перетаскивания клик по ссылке внутри карточки не срабатывает */
    track.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    track.addEventListener('dragstart', function (e) { e.preventDefault(); });
    window.addEventListener('resize', update);
    update();
  });

  /* ---------- FAQ: открыт максимум один ---------- */
  var qas = d.querySelectorAll('.qa');
  qas.forEach(function (q) {
    q.addEventListener('toggle', function () {
      if (q.open) qas.forEach(function (o) { if (o !== q) o.open = false; });
    });
  });

  /* ---------- бегущая строка: дублируем ленту ---------- */
  d.querySelectorAll('.marquee__track').forEach(function (t) { t.innerHTML += t.innerHTML; });

  /* ---------- появление при прокрутке ---------- */
  if (!STATIC && 'IntersectionObserver' in window) {
    var sel = '.sec__head, .about__poster, .about__body > *, .num, .advc, .adv__photo, .slider, .mintro, .mtile, .scard, .social__txt, .qa, .faq__side, .seo__card, .ftr__cta';
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    d.querySelectorAll(sel).forEach(function (el, i) {
      el.classList.add('rv');
      el.style.transitionDelay = ((i % 3) * 70) + 'ms';
      io.observe(el);
    });
  }

  /* ---------- типограф: короткие слова не висят в конце строки ---------- */
  var SHORT = /(?<=^|[\s(«"])(в|во|с|со|к|ко|у|о|об|на|по|за|из|от|до|для|без|под|при|над|про|и|а|но|не|ни|же|ли|бы|или|что|как|это|их|его|её|мы|вы|он|она|то) +/gi;
  var w = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT, null), n;
  while ((n = w.nextNode())) {
    var p = n.parentNode && n.parentNode.nodeName;
    if (p === 'SCRIPT' || p === 'STYLE') continue;
    var t = n.nodeValue.replace(SHORT, "$1 ").replace(SHORT, "$1 ").replace(/ —/g, " —");
    if (t !== n.nodeValue) n.nodeValue = t;
  }

  /* ---------- кнопка «наверх» ---------- */
  var up = d.querySelector('.totop');
  if (up) {
    var upTick = function () { up.classList.toggle('is-on', window.scrollY > window.innerHeight * 0.9); };
    window.addEventListener('scroll', upTick, { passive: true }); upTick();
    up.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }
})();
