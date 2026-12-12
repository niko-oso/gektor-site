/* Гектор v2 «карта экспедиции» — поведение страницы */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var STATIC = /static/.test(location.hash) || /[?&]static/.test(location.search);
  root.classList.add(STATIC ? 'static' : 'js');

  /* ---------- шапка: верхняя строка прячется при прокрутке ---------- */
  var hdr = d.getElementById('hdr');
  function onScroll() { hdr.classList.toggle('is-compact', window.scrollY > 60); }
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
  window.addEventListener('resize', function () { if (window.innerWidth > 1080) setMenu(false); });

  /* ---------- слайдеры ---------- */
  var sliders = [];
  d.querySelectorAll('[data-slider]').forEach(function (s) {
    var track = s.querySelector('.slider__track'),
        prev = s.querySelector('[data-prev]'),
        next = s.querySelector('[data-next]');
    function step() {
      var it = [].find.call(track.children, function (c) { return c.offsetWidth; });
      return it ? it.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0) : track.clientWidth;
    }
    function update() {
      var max = track.scrollWidth - track.clientWidth;
      s.classList.toggle('is-static', max < 4);
      prev.disabled = track.scrollLeft < 4;
      next.disabled = track.scrollLeft > max - 4;
    }
    prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
    next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); });
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
    sliders.push({ track: track, update: update });
  });

  /* ---------- фильтр курсов + ссылки из легенды баннера ---------- */
  var fbtns = d.querySelectorAll('.filters button');
  function filter(f) {
    fbtns.forEach(function (o) { o.classList.toggle('is-on', o.dataset.f === f); });
    d.querySelectorAll('.course').forEach(function (c) {
      c.classList.toggle('is-hidden', f !== 'all' && c.dataset.cat !== f);
    });
    sliders.forEach(function (s) { s.track.scrollLeft = 0; s.update(); });
  }
  fbtns.forEach(function (b) { b.addEventListener('click', function () { filter(b.dataset.f); }); });
  d.querySelectorAll('[data-go]').forEach(function (a) {
    a.addEventListener('click', function () { filter(a.dataset.go); });
  });

  /* ---------- FAQ: открыт максимум один ---------- */
  var qas = d.querySelectorAll('.qa');
  qas.forEach(function (q) {
    q.addEventListener('toggle', function () {
      if (q.open) qas.forEach(function (o) { if (o !== q) o.open = false; });
    });
  });

  /* ---------- лента партнёров: дублируем для бесшовного цикла ---------- */
  d.querySelectorAll('.marquee__track').forEach(function (t) {
    var copy = t.innerHTML;
    t.insertAdjacentHTML('beforeend', copy);
    [].slice.call(t.children, t.children.length / 2).forEach(function (c) { c.setAttribute('aria-hidden', 'true'); });
  });

  /* ---------- SEO-текст ---------- */
  var seoBtn = d.getElementById('seoMore'), seoTxt = d.getElementById('seoTxt');
  seoBtn.addEventListener('click', function () {
    var open = seoTxt.classList.toggle('is-open');
    seoBtn.textContent = open ? 'Свернуть' : 'Читать полностью';
  });

  /* ---------- типограф: короткие слова не висят в конце строки ---------- */
  var SHORT = /(?<=^|[\s(«"])(в|во|с|со|к|ко|у|о|об|на|по|за|из|от|до|для|без|под|при|над|про|и|а|но|не|ни|же|ли|бы|или|что|как|это|их|его|её|мы|вы|он|она|то) +/gi;
  var w = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT, null), n;
  while ((n = w.nextNode())) {
    var p = n.parentNode && n.parentNode.nodeName;
    if (p === 'SCRIPT' || p === 'STYLE') continue;
    var t = n.nodeValue.replace(SHORT, "$1 ").replace(SHORT, "$1 ").replace(/ —/g, " —");
    if (t !== n.nodeValue) n.nodeValue = t;
  }
})();
