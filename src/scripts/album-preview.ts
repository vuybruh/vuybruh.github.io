/**
 * Interactive Album Cover Hover Preview
 * When hovering or focusing a square album card, smoothly cycles the cover
 * through the album's inner frames and highlights the active frame inside the
 * floating filmstrip preview banner (also supports horizontal pointer scrubbing).
 */

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function initAlbumPreviews() {
  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-album-card]'));
  if (cards.length === 0) return;

  const preloaded = new Set<string>();

  for (const card of cards) {
    const raw = card.dataset.albumPreviews;
    const stage = card.querySelector<HTMLImageElement>('[data-album-stage]');
    if (!raw || !stage) continue;

    let urls: string[] = [];
    try {
      urls = JSON.parse(raw) as string[];
    } catch {
      continue;
    }
    if (urls.length <= 1) continue;

    const dots = Array.from(card.querySelectorAll<HTMLElement>('[data-preview-dot]'));
    const coverUrl = stage.getAttribute('src') || urls[0];
    let activeIdx = 0;
    let timerId = 0;
    let pointerControlled = false;

    const preloadAll = () => {
      for (const u of urls) {
        if (preloaded.has(u)) continue;
        preloaded.add(u);
        const img = new Image();
        img.src = u;
      }
    };

    const showIndex = (idx: number) => {
      const next = ((idx % urls.length) + urls.length) % urls.length;
      if (next === activeIdx && stage.src.endsWith(urls[next])) return;
      activeIdx = next;

      stage.classList.add('is-swapping');
      stage.src = urls[next];
      window.setTimeout(() => stage.classList.remove('is-swapping'), 120);

      for (let i = 0; i < dots.length; i++) {
        dots[i].classList.toggle('is-active', i === next);
      }
    };

    const stopCycle = () => {
      if (timerId) {
        window.clearInterval(timerId);
        timerId = 0;
      }
    };

    const startCycle = () => {
      preloadAll();
      if (prefersReducedMotion) return;
      stopCycle();
      // Quickly advance to frame 2 so hover feedback feels immediate, then glide through the rest
      timerId = window.setInterval(() => {
        if (!pointerControlled) {
          showIndex(activeIdx + 1);
        }
      }, 900);
    };

    card.addEventListener('mouseenter', () => {
      pointerControlled = false;
      preloadAll();
      if (!prefersReducedMotion) {
        showIndex(1);
        startCycle();
      }
    });

    card.addEventListener('mousemove', (e) => {
      if (prefersReducedMotion) return;
      const rect = card.getBoundingClientRect();
      const relX = Math.max(0, Math.min(0.999, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const targetIdx = Math.floor(relX * urls.length);
      if (targetIdx !== activeIdx) {
        pointerControlled = true;
        showIndex(targetIdx);
      }
    });

    card.addEventListener('mouseleave', () => {
      stopCycle();
      pointerControlled = false;
      showIndex(0);
      stage.src = coverUrl;
    });

    card.addEventListener('focus', () => {
      preloadAll();
      if (!prefersReducedMotion) startCycle();
    });

    card.addEventListener('blur', () => {
      stopCycle();
      showIndex(0);
      stage.src = coverUrl;
    });
  }
}

initAlbumPreviews();
