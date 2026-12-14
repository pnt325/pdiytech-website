(function () {
  'use strict';

  /* ---------- footer year ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- theme ---------- */
  var root = document.documentElement;
  var themeBtn = document.getElementById('theme-toggle');

  function effectiveTheme() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }
  function syncThemeSwitch() {
    // The knob position and icon are driven by CSS; only the a11y state needs JS.
    themeBtn.setAttribute('aria-checked', String(effectiveTheme() === 'dark'));
  }
  themeBtn.addEventListener('click', function () {
    var next = effectiveTheme() === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('pdiy-theme', next); } catch (e) {}
    syncThemeSwitch();
  });
  syncThemeSwitch();

  /* ---------- mobile menu ---------- */
  var menuBtn = document.getElementById('menu-toggle');
  var menuPanel = document.getElementById('menu-panel');

  function setMenu(open) {
    menuPanel.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
  }
  menuBtn.addEventListener('click', function () { setMenu(menuPanel.hidden); });
  menuPanel.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  if (typeof matchMedia === 'function') {
    matchMedia('(max-width: 940px)').addEventListener('change', function () { setMenu(false); });
  }

  /* ---------- draggable marquees ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.marquee'), function (rail) {
    var drag = rail.querySelector('.marquee-drag');
    var track = rail.querySelector('.marquee-track');
    if (!drag || !track) return;

    var THRESHOLD = 6; // px of travel before this counts as a drag rather than a click
    var startX = 0, baseX = 0, x = 0, third = 0, pressed = false, captured = false, moved = 0;

    rail.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pressed = true;
      captured = false;
      moved = 0;
      startX = e.clientX;
      baseX = x;
      // one copy of the content; dragging wraps within it so the rail never runs out
      third = track.scrollWidth / 3;
      // deliberately no setPointerCapture here: capturing on press retargets the
      // click to the rail, which would stop links inside the marquee from opening
    });

    rail.addEventListener('pointermove', function (e) {
      if (!pressed) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > moved) moved = Math.abs(dx);
      if (!captured) {
        if (moved <= THRESHOLD) return; // still a potential click; leave it alone
        captured = true;
        rail.classList.add('is-dragging');
        try { rail.setPointerCapture(e.pointerId); } catch (err) {}
      }
      x = baseX + dx;
      if (third > 0) x = ((x % third) + third) % third - third;
      drag.style.transform = 'translateX(' + x + 'px)';
    });

    function endDrag(e) {
      if (!pressed) return;
      pressed = false;
      rail.classList.remove('is-dragging');
      if (captured && e && e.pointerId != null && rail.hasPointerCapture(e.pointerId)) {
        rail.releasePointerCapture(e.pointerId);
      }
      captured = false;
    }
    rail.addEventListener('pointerup', endDrag);
    rail.addEventListener('pointercancel', endDrag);

    // a native link drag would fire pointercancel and kill ours; block just that,
    // rather than preventDefault on pointerdown, which would also swallow the click
    rail.addEventListener('dragstart', function (e) { e.preventDefault(); });

    // a drag that happens to finish on a link must not navigate
    rail.addEventListener('click', function (e) {
      if (moved > THRESHOLD) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  });

})();
