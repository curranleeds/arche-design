// The image viewer: a native <dialog> that opens from any .cs-tile__open button and steps through
// the buttons that share its data-gallery value. Load it with defer on a page that has the dialog
// (the lightbox() macro in components.njk). With reduced motion set on the device, an animated
// GIF shows its still poster until Play is pressed. Without JavaScript the pictures stay in the page.
(function () {
  'use strict';

  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- 1. Motion control (an animated GIF in the viewer) ----------
  // A GIF cannot pause, so "paused" shows its still poster instead. Motion() gives the viewer's
  // pause and play button its behavior and keeps the button's label true.
  function Motion(media, button, labelText) {
    var playing = false;

    function paint() {
      button.setAttribute('data-playing', playing ? 'true' : 'false');
      button.setAttribute('aria-label', (playing ? 'Pause animation: ' : 'Play animation: ') + labelText);
    }

    function play() {
      media.src = media.getAttribute('data-gif');
      playing = true;
      paint();
    }

    function pause() {
      media.src = media.getAttribute('data-poster');
      playing = false;
      paint();
    }

    button.hidden = false;
    button.addEventListener('click', function (e) {
      e.stopPropagation();
      if (playing) pause(); else play();
    });
    paint();
    return { play: play, pause: pause };
  }

  // ---------- 2. Lightbox ----------
  function initLightbox() {
    var box = document.querySelector('[data-lightbox]');
    if (!box) return;
    var media = box.querySelector('[data-lightbox-media]');
    var captionEl = box.querySelector('[data-lightbox-caption]');
    var longEl = box.querySelector('[data-lightbox-long]');
    var counter = box.querySelector('[data-lightbox-counter]');
    var closeBtn = box.querySelector('[data-lightbox-close]');
    var prevBtn = box.querySelector('[data-lightbox-prev]');
    var nextBtn = box.querySelector('[data-lightbox-next]');
    var stage = box.querySelector('[data-lightbox-stage]');
    var figure = box.querySelector('.cs-lightbox__figure');
    var openers = Array.prototype.slice.call(document.querySelectorAll('.cs-tile__open'));
    var set = [];
    var index = 0;
    var opener = null;
    var lightMotion = null;

    function clearMedia() {
      media.textContent = '';
      lightMotion = null;
    }

    function render() {
      var el = set[index];
      var kind = el.getAttribute('data-kind');
      clearMedia();
      figure.classList.toggle('cs-lightbox__figure--contain', el.getAttribute('data-fit') === 'contain');
      // A portrait picture: tell the CSS its width / height so the button and caption can line up with it.
      if (el.getAttribute('data-ratio')) figure.style.setProperty('--arche-lb-ratio', el.getAttribute('data-ratio'));
      else figure.style.removeProperty('--arche-lb-ratio');
      // A picture smaller than the viewer is shown no wider than its own width, so it stays sharp.
      if (el.getAttribute('data-maxw')) figure.style.setProperty('--arche-lb-max', el.getAttribute('data-maxw') + 'px');
      else figure.style.removeProperty('--arche-lb-max');

      if (kind === 'gif') {
        var g = document.createElement('img');
        g.alt = el.getAttribute('data-alt');
        g.src = el.getAttribute('data-poster');
        g.setAttribute('data-gif', el.getAttribute('data-gif'));
        g.setAttribute('data-poster', el.getAttribute('data-poster'));
        media.appendChild(g);
        addMotionButton(g, el);
      } else {
        var img = document.createElement('img');
        img.alt = el.getAttribute('data-alt');
        img.src = el.getAttribute('data-src');
        media.appendChild(img);
      }

      captionEl.textContent = el.getAttribute('data-caption');
      longEl.textContent = el.getAttribute('data-long') || '';
      counter.textContent = (index + 1) + ' / ' + set.length;
      var single = set.length < 2;
      prevBtn.hidden = single;
      nextBtn.hidden = single;
    }

    function addMotionButton(mediaEl, el) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cs-motion';
      b.hidden = true;
      b.innerHTML = '<span class="cs-motion__pause"></span><span class="cs-motion__play"></span>';
      // The icons come from the template inside the viewer.
      var icons = box.querySelector('[data-motion-icons]');
      if (icons) b.innerHTML = icons.innerHTML;
      media.appendChild(b);
      lightMotion = Motion(mediaEl, b, el.getAttribute('data-caption'));
      if (!reduceQuery.matches) lightMotion.play();
    }

    function go(step) {
      // If focus is on the pause button, render() removes it. Keep the keyboard in the viewer:
      // move focus to the new picture's pause button, or to the Next button if there is none.
      var hadFocus = media.contains(document.activeElement);
      index = (index + step + set.length) % set.length;
      render();
      if (hadFocus) {
        var again = media.querySelector('.cs-motion');
        (again || (nextBtn.hidden ? closeBtn : nextBtn)).focus();
      }
    }

    function open(from) {
      opener = from;
      var name = from.getAttribute('data-gallery');
      set = openers.filter(function (o) { return o.getAttribute('data-gallery') === name; });
      index = set.indexOf(from);
      render();
      box.showModal();
      requestAnimationFrame(function () { box.classList.add('is-open'); });
      closeBtn.focus();
    }

    function close() {
      box.classList.remove('is-open');
      var finish = function () {
        if (box.open) box.close();
        clearMedia();
        if (opener) opener.focus();
      };
      if (reduceQuery.matches) finish(); else setTimeout(finish, 200);
    }

    openers.forEach(function (o) {
      o.addEventListener('click', function () { open(o); });
    });
    closeBtn.addEventListener('click', close);
    prevBtn.addEventListener('click', function () { go(-1); });
    nextBtn.addEventListener('click', function () { go(1); });
    // Esc: take over from the browser so the fade-out runs.
    box.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
    // A click on the dark area (not the picture, caption or buttons) closes.
    stage.addEventListener('click', function (e) {
      if (e.target === stage) close();
    });
    box.addEventListener('keydown', function (e) {
      if (set.length < 2) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    });

    // Swipe on touch screens.
    var startX = null;
    stage.addEventListener('touchstart', function (e) {
      startX = e.touches.length === 1 ? e.touches[0].clientX : null;
    }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (startX === null || set.length < 2) return;
      var dx = e.changedTouches[0].clientX - startX;
      startX = null;
      if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initLightbox);
  else initLightbox();
})();
