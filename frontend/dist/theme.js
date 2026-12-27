// Runs before first paint so a saved dark theme does not flash light.
(function () {
  var saved = null;
  try {
    saved = localStorage.getItem('numinfo-theme');
  } catch (e) {}
  var dark = saved !== 'light';
  document.documentElement.classList.toggle('dark', dark);
})();
