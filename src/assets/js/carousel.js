// Peek carousel: the section images that sit in one scroll-snap track. Styles are in case-study.css
// (.cs-carousel). Load this file with `defer` on any page that has a carousel.
// Without JavaScript the track still scrolls by touch, trackpad and keyboard; the dots and buttons
// do nothing.
(function () {
  'use strict';

  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  // The track scrolls with the platform's own scroll-snap, so touch, trackpad and keyboard scrolling all
  // work without this script. The script adds: the dots (aria-current marks the slide you are on), previous
  // and next buttons, arrow keys that move one slide, and a spoken "Image 2 of 3" once the track settles.
  // The buttons use aria-disabled at the ends (not the disabled attribute), so focus is never lost.
  // Reduced motion: no smooth scrolling, here or in the CSS.
  function initCarousels() {
    var carousels = document.querySelectorAll('[data-carousel]');
    Array.prototype.forEach.call(carousels, function (root) {
      var track = root.querySelector('[data-carousel-track]');
      var slides = Array.prototype.slice.call(track.children);
      var dots = Array.prototype.slice.call(root.querySelectorAll('[data-carousel-dot]'));
      var prev = root.querySelector('[data-carousel-prev]');
      var next = root.querySelector('[data-carousel-next]');
      var status = root.querySelector('[data-carousel-status]');
      var last = slides.length - 1;
      var current = 0;
      var spoken = 0;
      var moving = false;
      var timer = null;

      // Where a slide's left edge sits when it is snapped: the track's left edge plus its padding.
      function snapLeft() {
        return track.getBoundingClientRect().left + parseFloat(getComputedStyle(track).paddingLeft || 0);
      }

      // The slide whose left edge is nearest the snap line. At the very end the last slide counts,
      // even though it may not reach the line.
      function nearest() {
        if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 2) return last;
        var line = snapLeft();
        var best = 0;
        var bestDist = Infinity;
        slides.forEach(function (s, i) {
          var d = Math.abs(s.getBoundingClientRect().left - line);
          if (d < bestDist) { bestDist = d; best = i; }
        });
        return best;
      }

      function setDisabled(button, off) {
        if (button) button.setAttribute('aria-disabled', off ? 'true' : 'false');
      }

      function render(i) {
        current = i;
        dots.forEach(function (d, n) {
          if (n === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
        });
        setDisabled(prev, i === 0);
        setDisabled(next, i === last);
      }

      function settle() {
        moving = false;
        var n = nearest();
        render(n);
        if (n !== spoken) {
          spoken = n;
          if (status) status.textContent = 'Image ' + (n + 1) + ' of ' + slides.length;
        }
      }

      function goTo(i) {
        i = Math.max(0, Math.min(last, i));
        moving = true;
        render(i);
        var delta = slides[i].getBoundingClientRect().left - snapLeft();
        track.scrollTo({ left: track.scrollLeft + delta, behavior: reduceQuery.matches ? 'auto' : 'smooth' });
        // If the track is already there it fires no scroll event, so settle on a timer as well.
        clearTimeout(timer);
        timer = setTimeout(settle, 700);
      }

      track.addEventListener('scroll', function () {
        // A swipe or drag updates the dots as it goes. A button or key press has already set them.
        if (!moving) {
          var n = nearest();
          if (n !== current) render(n);
        }
        clearTimeout(timer);
        timer = setTimeout(settle, 120);
      }, { passive: true });

      track.addEventListener('keydown', function (e) {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(current - 1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); goTo(current + 1); }
        else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
        else if (e.key === 'End') { e.preventDefault(); goTo(last); }
      });

      dots.forEach(function (d, n) {
        d.addEventListener('click', function () { goTo(n); });
      });
      if (prev) prev.addEventListener('click', function () {
        if (prev.getAttribute('aria-disabled') !== 'true') goTo(current - 1);
      });
      if (next) next.addEventListener('click', function () {
        if (next.getAttribute('aria-disabled') !== 'true') goTo(current + 1);
      });

      window.addEventListener('resize', function () {
        clearTimeout(timer);
        timer = setTimeout(settle, 150);
      });

      render(0);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initCarousels);
  else initCarousels();
})();
