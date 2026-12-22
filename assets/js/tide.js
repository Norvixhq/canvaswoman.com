/* Native scrolling and fragment links keep every view reachable without scripting. */
(() => {
  'use strict';
  const gallery = document.querySelector('.tide-gallery');
  if (!gallery) return;
  const rail = gallery.querySelector('.tide-track');
  const slides = Array.from(rail.children);
  const thumbs = Array.from(gallery.querySelectorAll('.tide-thumbs a'));
  const toolbar = gallery.querySelector('.tide-toolbar');
  const caption = toolbar.querySelector('[data-caption]');
  const count = toolbar.querySelector('[data-position]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pause = slide => slide.querySelector('video')?.pause();
  let active = -1;
  let settleTimer;

  const select = index => {
    if (index === active || !slides[index]) return;
    active = index;
    slides.forEach((slide, i) => {
      if (i === index) thumbs[i].setAttribute('aria-current', 'true');
      else {
        thumbs[i].removeAttribute('aria-current');
        pause(slide);
      }
    });
    caption.textContent = slides[index].querySelector('figcaption').textContent;
    count.textContent = (index + 1) + ' / ' + slides.length;
  };

  const go = (index, instant = false) => {
    clearTimeout(settleTimer);
    const next = (index + slides.length) % slides.length;
    const left = slides[next].getBoundingClientRect().left - rail.getBoundingClientRect().left;
    rail.scrollBy({ left, behavior: instant || reduced.matches ? 'instant' : 'smooth' });
    select(next);
  };
  const fromFragment = () => {
    const index = slides.findIndex(slide => '#' + slide.id === location.hash);
    if (index >= 0) go(index, true);
    else select(0);
  };

  thumbs.forEach((thumb, i) => {
    thumb.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      go(i);
    });
  });
  toolbar.querySelector('[data-back]').addEventListener('click', () => go(active - 1));
  toolbar.querySelector('[data-forward]').addEventListener('click', () => go(active + 1));
  gallery.addEventListener('keydown', event => {
    if (event.target.closest('video') || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    go(active + (event.key === 'ArrowRight' ? 1 : -1));
    if (event.target.closest('.tide-thumbs')) thumbs[active].focus({ preventScroll: true });
    else if (rail.contains(event.target)) rail.focus({ preventScroll: true });
  });
  // Read the settled position after a swipe. Scrolling through a long run
  // of slides should announce just the chosen caption.
  rail.addEventListener('scroll', () => {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      if (rail.clientWidth) select(Math.round(rail.scrollLeft / rail.clientWidth));
    }, 100);
  }, { passive: true });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (!entry.isIntersecting) entry.target.pause();
    });
    gallery.querySelectorAll('video').forEach(video => observer.observe(video));
  }
  window.addEventListener('pagehide', () => slides.forEach(pause));
  window.addEventListener('hashchange', fromFragment);
  slides.forEach(slide => slide.querySelector('figcaption').classList.add('vh'));
  toolbar.hidden = false;
  fromFragment();
})();
