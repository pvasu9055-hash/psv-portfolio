// Runs before first paint: apply a stored theme choice (otherwise the CSS follows the system).
(function () {
  try {
    var t = localStorage.getItem('theme');
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
  } catch (e) { /* storage unavailable: follow system theme */ }
})();
