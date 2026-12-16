// Runs synchronously in <head>, before first paint, so the page never
// reflows when the deferred modules arrive:
//  1. apply a stored theme choice (otherwise CSS follows the system);
//  2. mark the document as JS-capable, so the final layout is used from
//     the first frame;
//  3. own the mobile menu toggle via event delegation, so navigation keeps
//     working even if the module bundle fails to load.
(function () {
  var root = document.documentElement;
  try {
    var t = localStorage.getItem('theme');
    if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t);
  } catch (e) { /* storage unavailable: follow system theme */ }
  root.classList.add('js');

  function setMenu(open) {
    var toggle = document.querySelector('.nav-toggle');
    var list = document.getElementById('nav-list');
    if (!toggle || !list) return;
    list.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    return toggle;
  }
  document.addEventListener('click', function (e) {
    var toggle = e.target.closest && e.target.closest('.nav-toggle');
    if (toggle) { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); return; }
    if (e.target.closest && e.target.closest('#nav-list a')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    var toggle = document.querySelector('.nav-toggle');
    if (e.key === 'Escape' && toggle && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
  });
})();
