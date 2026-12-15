/**
 * Auto-sliding & Mouse/Touch Draggable 4-Photo Carousel
 * - Auto-advances smoothly every 4.2s (pauses on hover, drag, or focus; disabled under reduced motion)
 * - Supports live horizontal mouse & touch dragging with snap-to-slide threshold
 * - Syncs 4 interactive indicator dots below the frame
 */

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function initIntroCarousel() {
  const root = document.querySelector<HTMLElement>('[data-intro-carousel]');
  if (!root) return;

  const viewport = root.querySelector<HTMLElement>('[data-carousel-viewport]');
  const track = root.querySelector<HTMLElement>('[data-carousel-track]');
  const slides = Array.from(root.querySelectorAll<HTMLElement>('[data-carousel-slide]'));
  const dots = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-carousel-dot]'));

  if (!viewport || !track || slides.length === 0) return;

  const total = slides.length;
  let current = 0;
  let autoTimer = 0;
  let paused = false;

  // Drag state
  let pointerActive = false;
  let pointerId = -1;
  let startX = 0;
  let startY = 0;
  let deltaX = 0;
  let horizontalLocked = false;

  const updateDots = () => {
    for (let i = 0; i < dots.length; i++) {
      const active = i === current;
      dots[i].classList.toggle('is-active', active);
      dots[i].setAttribute('aria-selected', String(active));
    }
  };

  const goTo = (index: number) => {
    current = ((index % total) + total) % total;
    track.style.transform = `translate3d(-${current * 100}%, 0, 0)`;
    updateDots();
  };

  const stopAuto = () => {
    if (autoTimer) {
      window.clearInterval(autoTimer);
      autoTimer = 0;
    }
  };

  const startAuto = () => {
    if (prefersReducedMotion || paused || total <= 1) return;
    stopAuto();
    autoTimer = window.setInterval(() => {
      if (!pointerActive && !paused) {
        goTo(current + 1);
      }
    }, 4200);
  };

  // Interactive dots
  for (let i = 0; i < dots.length; i++) {
    dots[i].addEventListener('click', () => {
      goTo(i);
      startAuto();
    });
  }

  // Pause auto-slide while hovered or focused
  root.addEventListener('mouseenter', () => {
    paused = true;
    stopAuto();
  });
  root.addEventListener('mouseleave', () => {
    paused = false;
    startAuto();
  });
  root.addEventListener('focusin', () => {
    paused = true;
    stopAuto();
  });
  root.addEventListener('focusout', () => {
    paused = false;
    startAuto();
  });

  // Mouse & touch horizontal dragging
  viewport.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointerActive = true;
    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    deltaX = 0;
    horizontalLocked = false;
    stopAuto();
  });

  window.addEventListener('pointermove', (e) => {
    if (!pointerActive || e.pointerId !== pointerId) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (!horizontalLocked) {
      if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
      if (e.pointerType !== 'mouse' && Math.abs(dy) > Math.abs(dx)) {
        pointerActive = false;
        return;
      }
      horizontalLocked = true;
      viewport.classList.add('is-dragging');
    }

    deltaX = dx;
    const width = Math.max(1, viewport.getBoundingClientRect().width);
    const pct = (deltaX / width) * 100;
    track.style.transform = `translate3d(calc(-${current * 100}% + ${pct.toFixed(2)}%), 0, 0)`;
  });

  const endDrag = (e: PointerEvent) => {
    if (!pointerActive || e.pointerId !== pointerId) return;
    pointerActive = false;

    if (horizontalLocked) {
      viewport.classList.remove('is-dragging');
      const width = Math.max(1, viewport.getBoundingClientRect().width);
      const threshold = Math.min(72, width * 0.14);

      if (deltaX <= -threshold) {
        goTo(current + 1);
      } else if (deltaX >= threshold) {
        goTo(current - 1);
      } else {
        goTo(current);
      }
    }

    startAuto();
  };

  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  goTo(0);
  startAuto();
}

initIntroCarousel();
