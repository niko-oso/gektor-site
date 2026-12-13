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
  if (slides.length && dirs.length) {
    dirs.forEach(function (h, k) {
      h.addEventListener('mouseenter', function () { if (k !== cur) show(k); });
      h.addEventListener('focus', function () { if (k !== cur) show(k); });
    });
    show(0);
  }

  /* ---------- выпадающие списки: фильтры каталога и форма ---------- */
  var dds = [].slice.call(d.querySelectorAll('.fsel, .csel'));
  var ddClose = function (s) {
    s.classList.remove('is-open');
    s.querySelector('button').setAttribute('aria-expanded', 'false');
    s.querySelectorAll('li').forEach(function (li) { li.classList.remove('is-focus'); });
  };
  var ddPick = function (s, li) {
    var v = li.getAttribute('data-value'), inp = s.querySelector('input[type="hidden"]');
    s.querySelectorAll('li').forEach(function (o) {
      o.classList.toggle('is-on', o === li);
      o.setAttribute('aria-selected', o === li ? 'true' : 'false');
    });
    s.querySelector('.fsel__val, .csel__val').textContent = li.textContent;
    s.classList.toggle('is-set', !!v);
    if (inp) inp.value = v;
    if (s.onPick) s.onPick(v);
  };
  dds.forEach(function (s) {
    var btn = s.querySelector('button'), items = [].slice.call(s.querySelectorAll('li'));
    btn.addEventListener('click', function () {
      var open = !s.classList.contains('is-open');
      dds.forEach(ddClose);
      if (open) { s.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
    });
    items.forEach(function (li) {
      li.addEventListener('click', function () { ddPick(s, li); ddClose(s); btn.focus(); });
    });
    /* клавиатура: стрелки, Enter, Esc */
    s.addEventListener('keydown', function (e) {
      var k = e.key, cur = items.indexOf(s.querySelector('li.is-focus'));
      if (k === 'Escape') { ddClose(s); btn.focus(); return; }
      if (k !== 'ArrowDown' && k !== 'ArrowUp' && k !== 'Enter') return;
      if (!s.classList.contains('is-open')) {
        if (k === 'Enter') return;
        btn.click(); cur = -1;
      }
      e.preventDefault();
      if (k === 'Enter') { if (cur > -1) items[cur].click(); return; }
      if (cur < 0) cur = items.indexOf(s.querySelector('li.is-on'));
      else cur = (cur + (k === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach(function (li, i) { li.classList.toggle('is-focus', i === cur); });
      items[cur].scrollIntoView({ block: 'nearest' });
    });
  });
  d.addEventListener('click', function (e) {
    dds.forEach(function (s) { if (!s.contains(e.target)) ddClose(s); });
  });

  /* ---------- каталог курсов: фильтры и «показать ещё» ---------- */
  var grid = d.getElementById('catGrid');
  if (grid) {
    var PAGE = 6, limit = PAGE, state = { dir: '', format: '', level: '' };
    var cards = [].slice.call(grid.children),
        sels = [].slice.call(d.querySelectorAll('.fsel')),
        count = d.getElementById('catCount'),
        countW = d.getElementById('catCountW'),
        countV = d.getElementById('catCountV'),
        reset = d.getElementById('catReset'),
        empty = d.getElementById('catEmpty'),
        more = d.getElementById('catMore'),
        moreN = d.getElementById('catMoreN');
    var plural = function (n) {
      var a = n % 10, b = n % 100;
      return a === 1 && b !== 11 ? 'курс' : (a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'курса' : 'курсов');
    };
    var render = function () {
      var hits = cards.filter(function (c) {
        return Object.keys(state).every(function (g) {
          return !state[g] || (' ' + c.getAttribute('data-' + g) + ' ').indexOf(' ' + state[g] + ' ') > -1;
        });
      });
      cards.forEach(function (c) { c.hidden = true; });
      hits.forEach(function (c, i) { c.hidden = i >= limit; });
      count.textContent = hits.length;
      countW.textContent = plural(hits.length);
      countV.textContent = plural(hits.length) === 'курс' ? 'Найден' : 'Найдено';
      empty.hidden = hits.length > 0;
      grid.hidden = hits.length === 0;
      reset.hidden = !(state.dir || state.format || state.level);
      var rest = hits.length - limit;
      more.parentNode.hidden = rest <= 0;
      if (rest > 0) { var n = Math.min(rest, PAGE); moreN.textContent = n + ' ' + plural(n); }
    };
    sels.forEach(function (s) {
      s.onPick = function (v) { state[s.getAttribute('data-group')] = v; limit = PAGE; render(); };
    });
    var resetAll = function () {
      state = { dir: '', format: '', level: '' };
      sels.forEach(function (s) { ddPick(s, s.querySelector("li")); ddClose(s); });
      limit = PAGE; render();
    };
    reset.addEventListener('click', resetAll);
    d.querySelectorAll('[data-reset]').forEach(function (b) { b.addEventListener('click', resetAll); });
    more.addEventListener('click', function () { limit += PAGE; render(); });
    /* фильтр из адреса: courses.html?dir=diving */
    var q = new URLSearchParams(location.search);
    sels.forEach(function (s) {
      var g = s.getAttribute('data-group'), v = q.get(g),
          li = v && s.querySelector('li[data-value="' + v + '"]');
      if (li) ddPick(s, li);
    });
    render();
  }

  /* ---------- форма заявки: проверка и сообщение об отправке ---------- */
  var cform = d.getElementById('cform');
  if (cform) {
    cform.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      cform.querySelectorAll('[required]').forEach(function (f) {
        var box = f.closest('.field, .check'),
            bad = f.type === 'checkbox' ? !f.checked : (f.type === 'tel' ? f.value.replace(/\D/g, '').length < 10 : !f.value.trim());
        box.classList.toggle('is-err', bad);
        if (bad && ok) { ok = false; f.focus(); }
      });
      if (ok) cform.querySelector('.cform__ok').hidden = false;
    });
    cform.addEventListener('input', function (e) {
      var box = e.target.closest('.field, .check');
      if (box) box.classList.remove('is-err');
    });
  }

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

  /* ---------- страница курса: подсветка раздела в навигации ---------- */
  var cnav = d.querySelector('.cinfo__nav');
  if (cnav) {
    var links = [].slice.call(cnav.querySelectorAll('a')),
        blocks = links.map(function (a) { return d.querySelector(a.getAttribute('href')); });
    var spy = function () {
      var cur = 0, line = window.innerHeight * 0.35;
      blocks.forEach(function (b, k) { if (b && b.getBoundingClientRect().top <= line) cur = k; });
      links.forEach(function (a, k) {
        var on = k === cur;
        if (on !== a.classList.contains('is-on')) {
          a.classList.toggle('is-on', on);
          /* на планшете меню прокручивается вбок: держим активный пункт в поле зрения */
          if (on && cnav.scrollWidth > cnav.clientWidth) cnav.scrollTo({ left: a.offsetLeft - 20, behavior: 'smooth' });
        }
      });
    };
    window.addEventListener('scroll', spy, { passive: true }); spy();
  }

  /* ---------- появление при прокрутке ---------- */
  if (!STATIC && 'IntersectionObserver' in window) {
    var sel = '.sec__head, .about__poster, .about__body > *, .num, .advc, .adv__photo, .slider, .mintro, .mtile, .scard, .social__txt, .qa, .faq__side, .seo__card, .ftr__cta, .catalog__head, .filters, .consult__card, .why__txt, .why__photo, .why__stat, .cpath, .cdocs, .cblock, .tcard, .gal__it, .price, .enroll .cform';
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
