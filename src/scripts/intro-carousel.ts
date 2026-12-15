/**
 * Auto-sliding, Edge-clickable & Mouse/Touch Draggable 8-Photo Carousel
 * - Cinematic directional glide + soft crossfade + subtle lens zoom-settle (wraps 8 <-> 1 seamlessly)
 * - Calm pure opacity crossfade under prefers-reduced-motion: reduce
 * - Auto-advances smoothly every 3.8s (pauses only while actively dragging or tab is hidden)
 * - Invisible left/right edge click zones navigate previous/next without visible buttons
 * - Supports live horizontal mouse & touch dragging with adjacent slide peek
 * - Syncs 8 interactive indicator dots below the frame
 */

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE_SLIDE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const EASE_FADE = 'cubic-bezier(0.25, 0.8, 0.25, 1)';
const EASE_ZOOM = 'cubic-bezier(0.16, 1, 0.3, 1)';

function initIntroCarousel() {
  const root = document.querySelector<HTMLElement>('[data-intro-carousel]');
  if (!root) return;

  const viewport = root.querySelector<HTMLElement>('[data-carousel-viewport]');
  const slides = Array.from(root.querySelectorAll<HTMLElement>('[data-carousel-slide]'));
  const dots = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-carousel-dot]'));
  const prevZone = root.querySelector<HTMLButtonElement>('[data-carousel-prev]');
  const nextZone = root.querySelector<HTMLButtonElement>('[data-carousel-next]');

  if (!viewport || slides.length === 0) return;

  const total = slides.length;
  const intervalMs = prefersReducedMotion ? 4600 : 3800;
  let current = 0;
  let autoTimer = 0;

  // Drag state
  let pointerActive = false;
  let pointerId = -1;
  let startX = 0;
  let startY = 0;
  let deltaX = 0;
  let horizontalLocked = false;
  let dragNeighbor = -1;
  let dragDir: 1 | -1 = 1;
  let suppressClick = false;
  let suppressTimer = 0;

  const parkSlide = (slide: HTMLElement) => {
    slide.style.transition = 'none';
    slide.style.opacity = '0';
    slide.style.transform = 'translate3d(0, 0, 0)';
    slide.style.zIndex = '1';
    slide.classList.remove('is-active');
    const img = slide.querySelector('img');
    if (img) {
      img.style.transition = 'none';
      img.style.transform = 'scale(1)';
    }
  };

  const updateDots = () => {
    for (let i = 0; i < dots.length; i++) {
      const active = i === current;
      dots[i].classList.toggle('is-active', active);
      dots[i].setAttribute('aria-selected', String(active));
    }
  };

  const goTo = (index: number, explicitDir?: 1 | -1) => {
    const target = ((index % total) + total) % total;
    if (target === current) return;

    const dir: 1 | -1 = explicitDir ?? (target > current ? 1 : -1);
    const outgoing = slides[current];
    const incoming = slides[target];
    const inImg = incoming.querySelector('img');

    // Immediately park any other non-participating slides
    for (let i = 0; i < total; i++) {
      if (i !== current && i !== target) {
        parkSlide(slides[i]);
      }
    }

    if (prefersReducedMotion) {
      incoming.style.transition = 'none';
      incoming.style.transform = 'translate3d(0, 0, 0)';
      incoming.style.opacity = '0';
      incoming.style.zIndex = '3';

      outgoing.style.transition = 'none';
      outgoing.style.transform = 'translate3d(0, 0, 0)';
      outgoing.style.opacity = '1';
      outgoing.style.zIndex = '2';

      void incoming.offsetWidth;

      incoming.style.transition = `opacity 520ms ${EASE_FADE}`;
      incoming.style.opacity = '1';

      outgoing.style.transition = `opacity 520ms ${EASE_FADE}`;
      outgoing.style.opacity = '0';
    } else {
      // Set initial entering position off-edge with gentle lens zoom-in
      incoming.style.transition = 'none';
      incoming.style.zIndex = '3';
      incoming.style.opacity = '0';
      incoming.style.transform = dir > 0 ? 'translate3d(14%, 0, 0)' : 'translate3d(-14%, 0, 0)';

      if (inImg) {
        inImg.style.transition = 'none';
        inImg.style.transform = 'scale(1.07)';
      }

      outgoing.style.transition = 'none';
      outgoing.style.zIndex = '2';
      outgoing.style.opacity = '1';
      outgoing.style.transform = 'translate3d(0, 0, 0)';

      // Commit starting frame before triggering GPU transitions
      void incoming.offsetWidth;

      incoming.style.transition = `transform 780ms ${EASE_SLIDE}, opacity 600ms ${EASE_FADE}`;
      incoming.style.transform = 'translate3d(0, 0, 0)';
      incoming.style.opacity = '1';

      if (inImg) {
        inImg.style.transition = `transform 1050ms ${EASE_ZOOM}`;
        inImg.style.transform = 'scale(1)';
      }

      outgoing.style.transition = `transform 780ms ${EASE_SLIDE}, opacity 600ms ${EASE_FADE}`;
      outgoing.style.transform = dir > 0 ? 'translate3d(-10%, 0, 0)' : 'translate3d(10%, 0, 0)';
      outgoing.style.opacity = '0';
    }

    outgoing.classList.remove('is-active');
    incoming.classList.add('is-active');
    current = target;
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
        goTo(current + 1, 1);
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
    goTo(current - 1, -1);
    startAuto();
  });

  nextZone?.addEventListener('click', () => {
    if (suppressClick) return;
    goTo(current + 1, 1);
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

  // Mouse & touch horizontal dragging with live adjacent slide preview
  viewport.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointerActive = true;
    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    deltaX = 0;
    horizontalLocked = false;
    dragNeighbor = -1;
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
      for (let i = 0; i < total; i++) {
        if (i !== current) parkSlide(slides[i]);
      }
    }

    deltaX = dx;
    const width = Math.max(1, viewport.getBoundingClientRect().width);
    const progress = Math.min(1, Math.abs(deltaX) / width);
    const nextDir: 1 | -1 = deltaX < 0 ? 1 : -1;
    const neighborIdx = ((current + nextDir) % total + total) % total;

    if (dragNeighbor !== -1 && dragNeighbor !== neighborIdx) {
      parkSlide(slides[dragNeighbor]);
    }
    dragNeighbor = neighborIdx;
    dragDir = nextDir;

    const activeSlide = slides[current];
    const neighborSlide = slides[neighborIdx];

    activeSlide.style.transition = 'none';
    activeSlide.style.zIndex = '2';
    activeSlide.style.transform = `translate3d(${deltaX.toFixed(1)}px, 0, 0)`;
    activeSlide.style.opacity = (1 - progress * 0.35).toFixed(3);

    const neighborOffset = nextDir > 0 ? width + deltaX : -width + deltaX;
    neighborSlide.style.transition = 'none';
    neighborSlide.style.zIndex = '3';
    neighborSlide.style.transform = `translate3d(${neighborOffset.toFixed(1)}px, 0, 0)`;
    neighborSlide.style.opacity = (0.35 + progress * 0.65).toFixed(3);
  });

  const endDrag = (e: PointerEvent) => {
    if (!pointerActive || e.pointerId !== pointerId) return;
    pointerActive = false;

    if (horizontalLocked) {
      viewport.classList.remove('is-dragging');
      const width = Math.max(1, viewport.getBoundingClientRect().width);
      const threshold = Math.min(72, width * 0.14);
      const activeSlide = slides[current];

      if (dragNeighbor !== -1 && Math.abs(deltaX) >= threshold) {
        const incoming = slides[dragNeighbor];
        const inImg = incoming.querySelector('img');

        if (!prefersReducedMotion && inImg) {
          inImg.style.transition = 'none';
          inImg.style.transform = 'scale(1.04)';
          void inImg.offsetWidth;
          inImg.style.transition = `transform 760ms ${EASE_ZOOM}`;
          inImg.style.transform = 'scale(1)';
        }

        incoming.style.transition = `transform 540ms ${EASE_SLIDE}, opacity 440ms ${EASE_FADE}`;
        incoming.style.transform = 'translate3d(0, 0, 0)';
        incoming.style.opacity = '1';

        activeSlide.style.transition = `transform 540ms ${EASE_SLIDE}, opacity 440ms ${EASE_FADE}`;
        activeSlide.style.transform = dragDir > 0 ? 'translate3d(-24%, 0, 0)' : 'translate3d(24%, 0, 0)';
        activeSlide.style.opacity = '0';

        activeSlide.classList.remove('is-active');
        incoming.classList.add('is-active');
        current = dragNeighbor;
        updateDots();
      } else {
        activeSlide.style.transition = `transform 420ms ${EASE_SLIDE}, opacity 360ms ${EASE_FADE}`;
        activeSlide.style.transform = 'translate3d(0, 0, 0)';
        activeSlide.style.opacity = '1';

        if (dragNeighbor !== -1) {
          const neighbor = slides[dragNeighbor];
          neighbor.style.transition = `transform 420ms ${EASE_SLIDE}, opacity 360ms ${EASE_FADE}`;
          neighbor.style.transform = dragDir > 0 ? 'translate3d(100%, 0, 0)' : 'translate3d(-100%, 0, 0)';
          neighbor.style.opacity = '0';
        }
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

  // Initialize slide 0 cleanly visible and park the rest
  for (let i = 0; i < total; i++) {
    if (i === 0) {
      slides[i].style.opacity = '1';
      slides[i].style.transform = 'translate3d(0, 0, 0)';
      slides[i].style.zIndex = '2';
      slides[i].classList.add('is-active');
    } else {
      parkSlide(slides[i]);
    }
  }
  updateDots();
  startAuto();
}

initIntroCarousel();
