/**
 * Orchestrated scroll-driven & interactive motion for Vuyfoto:
 * 1. Global reading hairline progress (--scroll-progress)
 * 2. Hero layered photographic parallax & gentle scale
 * 3. Atmospheric banner subtle drift in the About chapter
 * 4. Infinite-loop dual-row Fleeting Hours ribbons:
 *    - Top 6 & bottom 6 loop seamlessly in both directions
 *    - Freely draggable via mouse or touch with inertial glide
 *    - Scroll deltas accumulate onto the current offset, so releasing the mouse
 *      and continuing to scroll moves smoothly from that exact point
 * 5. Opposing-column parallax in the "Let it happen" woodland story band
 * 6. Gentle scroll-triggered entrance glides
 *
 * Uses a calmer motion scale when `prefers-reduced-motion: reduce` is enabled
 * at the OS level so scroll-linked portfolio motion stays responsive and smooth.
 */

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const motionScale = prefersReducedMotion ? 0.72 : 1;
const rootEl = document.documentElement;

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function initHeaderScrollState() {
  const header = document.querySelector<HTMLElement>('[data-site-header]');
  if (!header) return;

  const lightSections = Array.from(
    document.querySelectorAll<HTMLElement>('[data-light-section], #archive, #notes'),
  );

  const update = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 36);
    const inLight = lightSections.some((sec) => {
      const rect = sec.getBoundingClientRect();
      return rect.top <= 68 && rect.bottom > 68;
    });
    header.classList.toggle('is-on-light', inLight);
  };

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
}

interface InfiniteTrack {
  viewport: HTMLElement;
  row: HTMLElement;
  firstSet: HTMLElement;
  dir: number;
  setWidth: number;
  offset: number;
  velocity: number;
  dragging: boolean;
  initialized: boolean;
  stagger: number;
}

function wrapInfinite(offset: number, setWidth: number): number {
  if (setWidth <= 0) return offset;
  let x = offset;
  while (x >= -setWidth) x -= setWidth;
  while (x < -2 * setWidth) x += setWidth;
  return x;
}

function initScrollAndReelMotion() {
  const heroSection = document.querySelector<HTMLElement>('[data-hero-stage]');
  const heroLayers = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax-speed]'));

  const introSection = document.querySelector<HTMLElement>('#about');
  const introBannerImg = document.querySelector<HTMLElement>('[data-banner-parallax]');

  const reelSection = document.querySelector<HTMLElement>('[data-reel-section]');
  const reelBar = document.querySelector<HTMLElement>('[data-reel-progress]');

  const storySection = document.querySelector<HTMLElement>('[data-story-band]');
  const storyColLeft = document.querySelector<HTMLElement>('[data-story-col="left"]');
  const storyColRight = document.querySelector<HTMLElement>('[data-story-col="right"]');

  // Set up infinite draggable tracks
  const tracks: InfiniteTrack[] = [];
  const viewports = Array.from(document.querySelectorAll<HTMLElement>('[data-reel-viewport]'));

  for (const viewport of viewports) {
    const row = viewport.querySelector<HTMLElement>('[data-reel-row]');
    const firstSet = viewport.querySelector<HTMLElement>('[data-reel-set="0"]');
    if (!row || !firstSet) continue;

    const dir = Number(row.dataset.reelDir || '-1');
    const stagger = dir < 0 ? 48 : -160;
    const track: InfiniteTrack = {
      viewport,
      row,
      firstSet,
      dir,
      setWidth: 0,
      offset: 0,
      velocity: 0,
      dragging: false,
      initialized: false,
      stagger,
    };
    tracks.push(track);
  }

  let targetScrollY = window.scrollY;
  let currentScrollY = window.scrollY;
  let prevScrollY = window.scrollY;
  let rafId = 0;

  const measureTracks = () => {
    for (const track of tracks) {
      const w = track.firstSet.getBoundingClientRect().width;
      if (w > 0) {
        track.setWidth = w;
        if (!track.initialized) {
          track.offset = wrapInfinite(-w + track.stagger, w);
          track.initialized = true;
        } else {
          track.offset = wrapInfinite(track.offset, w);
        }
        track.row.style.transform = `translate3d(${track.offset.toFixed(2)}px, 0, 0)`;
      }
    }
  };

  if ('ResizeObserver' in window && tracks.length > 0) {
    const ro = new ResizeObserver(() => {
      measureTracks();
    });
    for (const track of tracks) {
      ro.observe(track.firstSet);
    }
  }

  const requestTick = () => {
    if (!rafId) {
      rafId = window.requestAnimationFrame(renderFrame);
    }
  };

  // Pointer drag + momentum on each infinite track
  for (const track of tracks) {
    let pointerActive = false;
    let activePointerId = -1;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let totalDragX = 0;
    let horizontalLocked = false;
    let suppressClickUntil = 0;

    // Prevent clicking a photo from opening Lightbox right after a drag gesture
    track.viewport.addEventListener(
      'click',
      (e) => {
        if (performance.now() < suppressClickUntil) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true,
    );

    track.viewport.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (track.setWidth <= 0) measureTracks();
      pointerActive = true;
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      totalDragX = 0;
      horizontalLocked = false;
      track.velocity = 0;
    });

    window.addEventListener('pointermove', (e) => {
      if (!pointerActive || e.pointerId !== activePointerId) return;

      const dxFromStart = e.clientX - startX;
      const dyFromStart = e.clientY - startY;

      if (!horizontalLocked) {
        if (Math.abs(dxFromStart) < 5 && Math.abs(dyFromStart) < 5) return;
        // Let vertical touch scrolling win on phones if gesture is primarily vertical
        if (e.pointerType !== 'mouse' && Math.abs(dyFromStart) > Math.abs(dxFromStart)) {
          pointerActive = false;
          return;
        }
        horizontalLocked = true;
        track.dragging = true;
        track.viewport.classList.add('is-dragging');
      }

      const stepX = e.clientX - lastX;
      lastX = e.clientX;
      totalDragX += Math.abs(stepX);

      track.offset = wrapInfinite(track.offset + stepX, track.setWidth);
      track.velocity = stepX * 0.85;
      track.row.style.transform = `translate3d(${track.offset.toFixed(2)}px, 0, 0)`;
    });

    const endDrag = (e: PointerEvent) => {
      if (!pointerActive || e.pointerId !== activePointerId) return;
      pointerActive = false;
      if (track.dragging) {
        track.dragging = false;
        track.viewport.classList.remove('is-dragging');
        if (totalDragX > 6) {
          suppressClickUntil = performance.now() + 200;
        }
        if (Math.abs(track.velocity) > 0.25) {
          requestTick();
        }
      }
    };

    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
  }

  const SCROLL_REEL_SPEED = 0.58 * motionScale;

  const renderFrame = () => {
    currentScrollY += (targetScrollY - currentScrollY) * 0.16;
    if (Math.abs(targetScrollY - currentScrollY) < 0.15) {
      currentScrollY = targetScrollY;
    }

    const scrollDelta = currentScrollY - prevScrollY;
    prevScrollY = currentScrollY;

    const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const globalProgress = clamp(currentScrollY / docHeight, 0, 1);
    rootEl.style.setProperty('--scroll-progress', globalProgress.toFixed(4));

    let keepAnimating = Math.abs(targetScrollY - currentScrollY) >= 0.15;

    // 1. Hero parallax layers
    if (heroSection && currentScrollY < window.innerHeight * 1.6) {
      const heroProgress = clamp(currentScrollY / Math.max(1, heroSection.offsetHeight), 0, 1.2);
      for (const el of heroLayers) {
        const speed = Number(el.dataset.parallaxSpeed || '0');
        const scaleAmt = Number(el.dataset.parallaxScale || '0');
        const shiftY = heroProgress * speed * 130 * motionScale;
        const scale = 1 + heroProgress * scaleAmt * motionScale;
        el.style.transform = `translate3d(0, ${shiftY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      }
    }

    // 2. Subtle atmospheric banner parallax in About section
    if (introSection && introBannerImg) {
      const rect = introSection.getBoundingClientRect();
      const vh = window.innerHeight;
      if (rect.top < vh * 1.15 && rect.bottom > -vh * 0.15) {
        const p = clamp((vh - rect.top) / (vh + rect.height), 0, 1);
        const driftY = (p - 0.5) * 44 * motionScale;
        introBannerImg.style.transform = `translate3d(0, ${driftY.toFixed(2)}px, 0) scale(1.08)`;
      }
    }

    // 3. Infinite dual-row Fleeting Hours: inertial drag + incremental scroll continuation
    if (reelSection && tracks.length > 0) {
      const rect = reelSection.getBoundingClientRect();
      const vh = window.innerHeight;
      const inScrollZone = rect.top < vh * 1.3 && rect.bottom > -vh * 0.3;

      if (reelBar) {
        const p = clamp((vh - rect.top) / (vh + rect.height), 0, 1);
        reelBar.style.transform = `scaleX(${Math.max(0.08, p).toFixed(4)})`;
      }

      for (const track of tracks) {
        if (track.setWidth <= 0) measureTracks();
        if (track.setWidth <= 0) continue;

        let changed = false;

        // Continue seamlessly from current offset when scrolling (never snaps back!)
        if (!track.dragging && inScrollZone && Math.abs(scrollDelta) > 0.01) {
          track.offset += track.dir * scrollDelta * SCROLL_REEL_SPEED;
          changed = true;
        }

        // Smooth inertial glide after releasing a manual drag
        if (!track.dragging && Math.abs(track.velocity) > 0.15) {
          track.offset += track.velocity;
          track.velocity *= 0.92;
          changed = true;
          keepAnimating = true;
        } else if (!track.dragging && track.velocity !== 0) {
          track.velocity = 0;
        }

        if (changed) {
          track.offset = wrapInfinite(track.offset, track.setWidth);
          track.row.style.transform = `translate3d(${track.offset.toFixed(2)}px, 0, 0)`;
        }
      }
    }

    // 4. Opposing-column parallax in "Let it happen" woodland band
    if (storySection && storyColLeft && storyColRight) {
      const rect = storySection.getBoundingClientRect();
      const vh = window.innerHeight;
      if (rect.top < vh * 1.15 && rect.bottom > -vh * 0.15) {
        const p = clamp((vh - rect.top) / (vh + rect.height), 0, 1);
        const offset = (p - 0.5) * 64 * motionScale;
        storyColLeft.style.transform = `translate3d(0, ${(-offset).toFixed(2)}px, 0)`;
        storyColRight.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
      }
    }

    if (keepAnimating) {
      rafId = window.requestAnimationFrame(renderFrame);
    } else {
      rafId = 0;
    }
  };

  const onScroll = () => {
    targetScrollY = window.scrollY;
    requestTick();
  };

  rootEl.classList.add('js-motion');

  // Gentle scroll-triggered glide reveals
  const revealEls = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-reveal', 'visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.05 },
    );

    for (const el of revealEls) {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        el.setAttribute('data-reveal', 'visible');
      } else {
        el.setAttribute('data-reveal', 'pending');
        observer.observe(el);
      }
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    measureTracks();
    requestTick();
  });

  measureTracks();
  // Re-measure once web fonts / images finalize layout
  window.addEventListener('load', () => {
    measureTracks();
    requestTick();
  }, { once: true });
  renderFrame();
}

initHeaderScrollState();
initScrollAndReelMotion();
