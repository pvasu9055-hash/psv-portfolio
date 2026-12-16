// Runs synchronously in <head>, before first paint, so the page never
// reflows when the deferred modules arrive:
//  1. apply a stored theme choice (otherwise CSS follows the system);
//  2. apply recruiter mode (stored, or ?view=recruiter for shared links),
//     so a recruiter never sees the artwork flash in and out;
//  3. mark the document as JS-capable, so the final layout is used from
//     the first frame;
//  4. own the mobile menu and the recruiter-mode toggle via event
//     delegation, so both keep working even if the module bundle fails.
(function () {
  var root = document.documentElement;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* private mode: not persisted */ } }
  };
  var t = store.get('theme');
  if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t);

  var view = null;
  try { view = new URLSearchParams(location.search).get('view'); } catch (e) { /* very old browser */ }
  if (view === 'recruiter') store.set('mode', 'recruiter');
  else if (view === 'workshop') store.set('mode', null);
  if (store.get('mode') === 'recruiter') root.classList.add('mode-recruiter');
  root.classList.add('js');

  function setMenu(open) {
    var toggle = document.querySelector('.nav-toggle');
    var list = document.getElementById('nav-list');
    if (!toggle || !list) return;
    list.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    return toggle;
  }

  function syncMode() {
    var on = root.classList.contains('mode-recruiter');
    var toggles = document.querySelectorAll('[data-mode-toggle]');
    for (var i = 0; i < toggles.length; i++) toggles[i].textContent = on ? 'Leave recruiter mode' : 'Recruiter mode';
  }
  // Keep the reader on the same content when the section order changes.
  function setMode(on) {
    var sections = document.querySelectorAll('main > section');
    var anchor = null;
    for (var i = 0; i < sections.length; i++) {
      var r = sections[i].getBoundingClientRect();
      if (r.bottom > 80 && (!anchor || r.top < anchor.getBoundingClientRect().top)) anchor = sections[i];
    }
    root.classList.toggle('mode-recruiter', on);
    store.set('mode', on ? 'recruiter' : null);
    syncMode();
    return anchor;
  }

  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var toggle = e.target.closest('.nav-toggle');
    if (toggle) { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); return; }
    if (e.target.closest('#nav-list a')) setMenu(false);
    var modeToggle = e.target.closest('[data-mode-toggle]');
    var exit = e.target.closest('[data-mode-exit]');
    if (modeToggle && !root.classList.contains('mode-recruiter')) {
      setMode(true); // the link itself then scrolls to #recruiter, now first on the page
    } else if (modeToggle || exit) {
      e.preventDefault();
      var anchor = setMode(false);
      if (anchor) anchor.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  });
  document.addEventListener('keydown', function (e) {
    var toggle = document.querySelector('.nav-toggle');
    if (e.key === 'Escape' && toggle && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
  });
  document.addEventListener('DOMContentLoaded', syncMode);
})();
