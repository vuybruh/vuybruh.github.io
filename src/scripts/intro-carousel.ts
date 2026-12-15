/**
 * Auto-sliding, Edge-clickable & Mouse/Touch Draggable 8-Photo Carousel
 * - Auto-advances smoothly every 3.8s (pauses only while actively dragging or tab is hidden)
 * - Invisible left/right edge click zones navigate previous/next without visible buttons
 * - Supports live horizontal mouse & touch dragging with snap-to-slide threshold
 * - Syncs 8 interactive indicator dots below the frame
 */

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function initIntroCarousel() {
  const root = document.querySelector<HTMLElement>('[data-intro-carousel]');
  if (!root) return;

  const viewport = root.querySelector<HTMLElement>('[data-carousel-viewport]');
  const track = root.querySelector<HTMLElement>('[data-carousel-track]');
  const slides = Array.from(root.querySelectorAll<HTMLElement>('[data-carousel-slide]'));
  const dots = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-carousel-dot]'));
  const prevZone = root.querySelector<HTMLButtonElement>('[data-carousel-prev]');
  const nextZone = root.querySelector<HTMLButtonElement>('[data-carousel-next]');

  if (!viewport || !track || slides.length === 0) return;

  const total = slides.length;
  const intervalMs = prefersReducedMotion ? 4800 : 3800;
  let current = 0;
  let autoTimer = 0;

  // Drag state
  let pointerActive = false;
  let pointerId = -1;
  let startX = 0;
  let startY = 0;
  let deltaX = 0;
  let horizontalLocked = false;
  let suppressClick = false;
  let suppressTimer = 0;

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
    if (total <= 1 || document.hidden) return;
    stopAuto();
    autoTimer = window.setInterval(() => {
      if (!pointerActive && !document.hidden) {
        goTo(current + 1);
      }
    }, intervalMs);
  };

  // Interactive dots
  for (let i = 0; i < dots.length; i++) {
    dots[i].addEventListener('click', () => {
      goTo(i);
      startAuto();
    });
  }

  // Invisible left & right edge click zones
  prevZone?.addEventListener('click', () => {
    if (suppressClick) return;
    goTo(current - 1);
    startAuto();
  });

  nextZone?.addEventListener('click', () => {
    if (suppressClick) return;
    goTo(current + 1);
    startAuto();
  });

  // Pause auto-slide only when browser tab is hidden
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopAuto();
    } else {
      startAuto();
    }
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
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (e.pointerType !== 'mouse' && Math.abs(dy) > Math.abs(dx)) {
        pointerActive = false;
        startAuto();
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

      suppressClick = true;
      if (suppressTimer) window.clearTimeout(suppressTimer);
      suppressTimer = window.setTimeout(() => {
        suppressClick = false;
      }, 80);
    }

    startAuto();
  };

  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  goTo(0);
  startAuto();
}

initIntroCarousel();
