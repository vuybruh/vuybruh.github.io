/**
 * Interactive Concept Filter, Thumbnail Skeleton Fade, & Full-Screen Lightbox
 * - Filters the justified archive smoothly by concept shoot
 * - Shows a warm woodland shimmer skeleton sized to the exact photo aspect ratio
 *   until the full-resolution WebP finishes loading
 * - Full keyboard navigation (Escape, ArrowLeft, ArrowRight), touch swipe, focus restoration
 */

interface LightboxPhoto {
  id: string;
  fullSrc: string;
  thumbSrc: string;
  title: string;
  conceptEn: string;
  displayDate: string;
  lens: string;
  focalLength: string;
  aperture: string;
  shutter: string;
  iso: string;
  width: number;
  height: number;
}

function initImageSkeletons() {
  const imgs = Array.from(document.querySelectorAll<HTMLImageElement>('[data-fade-img]'));
  for (const img of imgs) {
    const parent = img.closest('.img-skeleton-dark, .img-skeleton-light');
    if (img.complete && img.naturalWidth > 0) {
      parent?.classList.add('is-loaded');
      continue;
    }
    const markReady = () => {
      parent?.classList.add('is-loaded');
    };
    img.addEventListener('load', markReady, { once: true });
    img.addEventListener('error', markReady, { once: true });
  }
}

function initGalleryAndLightbox() {
  initImageSkeletons();

  const dataScript = document.getElementById('vuyfoto-catalog-data');
  if (!dataScript?.textContent) return;

  let catalog: LightboxPhoto[] = [];
  try {
    catalog = JSON.parse(dataScript.textContent) as LightboxPhoto[];
  } catch {
    return;
  }

  const byId = new Map<string, LightboxPhoto>(catalog.map((p) => [p.id, p]));
  const loadedFullUrls = new Set<string>();

  // --- Concept Filter & Progressive Show-More Logic ---
  const filterBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-concept-filter]'));
  const archiveGrid = document.querySelector<HTMLElement>('[data-archive-grid]');
  const archiveItems = Array.from(document.querySelectorAll<HTMLElement>('[data-archive-item]'));
  const conceptNoteEl = document.querySelector<HTMLElement>('[data-concept-note]');
  const showAllWrap = document.querySelector<HTMLElement>('[data-archive-more-wrap]');
  const showAllBtn = document.querySelector<HTMLButtonElement>('[data-archive-show-all]');
  const initialLimit = Number(archiveGrid?.dataset.initialLimit || '18');

  let activeConcept = 'all';
  let allExpanded = false;

  const applyFilter = (slug: string) => {
    activeConcept = slug;
    let totalMatching = 0;

    for (const btn of filterBtns) {
      const isMatch = btn.dataset.conceptFilter === slug;
      btn.setAttribute('aria-pressed', String(isMatch));
      btn.classList.toggle('is-active', isMatch);
      if (isMatch && conceptNoteEl) {
        conceptNoteEl.textContent = btn.dataset.conceptDesc || '';
      }
    }

    for (const item of archiveItems) {
      const match = slug === 'all' || item.dataset.concept === slug;
      if (match) {
        totalMatching++;
        const idx = Number(item.dataset.index || '0');
        const shouldHide = slug === 'all' && !allExpanded && idx >= initialLimit;
        item.hidden = shouldHide;
      } else {
        item.hidden = true;
      }
    }

    if (showAllWrap) {
      showAllWrap.hidden = slug !== 'all' || allExpanded || totalMatching <= initialLimit;
    }
  };

  for (const btn of filterBtns) {
    btn.addEventListener('click', () => {
      const slug = btn.dataset.conceptFilter || 'all';
      applyFilter(slug);
    });
  }

  showAllBtn?.addEventListener('click', () => {
    allExpanded = true;
    applyFilter(activeConcept);
  });

  // --- Lightbox Controller with Aspect-Matched Full-Image Skeleton ---
  const dialog = document.getElementById('vuyfoto-lightbox') as HTMLDialogElement | null;
  if (!dialog) return;

  const boxEl = dialog.querySelector<HTMLElement>('[data-lb-box]');
  const imgEl = dialog.querySelector<HTMLImageElement>('[data-lb-img]');
  const titleEl = dialog.querySelector<HTMLElement>('[data-lb-title]');
  const conceptEl = dialog.querySelector<HTMLElement>('[data-lb-concept]');
  const exifEl = dialog.querySelector<HTMLElement>('[data-lb-exif]');
  const prevBtn = dialog.querySelector<HTMLButtonElement>('[data-lb-prev]');
  const nextBtn = dialog.querySelector<HTMLButtonElement>('[data-lb-next]');
  const closeBtn = dialog.querySelector<HTMLButtonElement>('[data-lb-close]');

  let currentSequence: LightboxPhoto[] = catalog;
  let currentIndex = 0;
  let lastTrigger: HTMLElement | null = null;
  let loadToken = 0;

  const sizeFrameBox = (item: LightboxPhoto) => {
    if (!boxEl) return;
    const ratio = item.width / Math.max(1, item.height);
    const maxW = Math.max(240, window.innerWidth - (window.innerWidth > 700 ? 180 : 32));
    const maxH = Math.max(240, window.innerHeight - 172);
    let w = maxW;
    let h = w / ratio;
    if (h > maxH) {
      h = maxH;
      w = h * ratio;
    }
    boxEl.style.width = `${Math.round(w)}px`;
    boxEl.style.height = `${Math.round(h)}px`;
  };

  const renderLightbox = () => {
    const item = currentSequence[currentIndex];
    if (!item || !imgEl || !boxEl) return;

    const myToken = ++loadToken;
    sizeFrameBox(item);

    if (titleEl) {
      titleEl.textContent = item.title || item.conceptEn;
    }
    if (conceptEl) {
      conceptEl.textContent = item.conceptEn;
    }
    if (exifEl) {
      const parts = [
        item.lens,
        [item.focalLength, item.aperture, item.shutter, item.iso].filter(Boolean).join(' · '),
        item.displayDate,
      ].filter(Boolean);
      exifEl.textContent = parts.join('  /  ');
    }

    // If full-res already cached in this session, show immediately
    if (loadedFullUrls.has(item.fullSrc)) {
      imgEl.src = item.fullSrc;
      imgEl.width = item.width;
      imgEl.height = item.height;
      imgEl.alt = `${item.conceptEn} — ${item.title || 'Vuyfoto'}`;
      boxEl.classList.remove('is-loading');
      return;
    }

    // Show warm shimmer skeleton until full-resolution WebP finishes loading
    boxEl.classList.add('is-loading');

    const preloader = new Image();
    preloader.onload = () => {
      if (myToken !== loadToken) return;
      loadedFullUrls.add(item.fullSrc);
      imgEl.src = item.fullSrc;
      imgEl.width = item.width;
      imgEl.height = item.height;
      imgEl.alt = `${item.conceptEn} — ${item.title || 'Vuyfoto'}`;
      boxEl.classList.remove('is-loading');
    };
    preloader.onerror = () => {
      if (myToken !== loadToken) return;
      imgEl.src = item.thumbSrc;
      boxEl.classList.remove('is-loading');
    };
    preloader.src = item.fullSrc;
  };

  const openLightbox = (photoId: string, group?: string, trigger?: HTMLElement) => {
    lastTrigger = trigger ?? null;

    if (group === 'featured') {
      const featuredTriggers = Array.from(document.querySelectorAll<HTMLElement>('[data-photo-group="featured"]'));
      const seen = new Set<string>();
      const seq: LightboxPhoto[] = [];
      for (const el of featuredTriggers) {
        const pid = el.dataset.photoId || '';
        if (!pid || seen.has(pid)) continue;
        const found = byId.get(pid);
        if (found) {
          seen.add(pid);
          seq.push(found);
        }
      }
      currentSequence = seq.length > 0 ? seq : catalog;
    } else if (group === 'archive' && activeConcept !== 'all') {
      currentSequence = catalog.filter((p) => {
        const el = document.querySelector<HTMLElement>(`[data-archive-item][data-photo-id="${p.id}"]`);
        return el && !el.hidden;
      });
      if (currentSequence.length === 0) currentSequence = catalog;
    } else {
      currentSequence = catalog;
    }

    const foundIdx = currentSequence.findIndex((p) => p.id === photoId);
    currentIndex = foundIdx >= 0 ? foundIdx : 0;

    if (!dialog.open) {
      dialog.showModal();
      document.body.style.overflow = 'hidden';
    }
    renderLightbox();
  };

  const closeLightbox = () => {
    if (dialog.open) {
      dialog.close();
    }
    document.body.style.overflow = '';
    lastTrigger?.focus();
  };

  const step = (delta: number) => {
    if (currentSequence.length === 0) return;
    currentIndex = (currentIndex + delta + currentSequence.length) % currentSequence.length;
    renderLightbox();
  };

  document.addEventListener('click', (e) => {
    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-open-photo]');
    if (!target) return;
    const id = target.dataset.photoId;
    if (!id) return;
    e.preventDefault();
    openLightbox(id, target.dataset.photoGroup, target);
  });

  window.addEventListener('resize', () => {
    if (dialog.open && currentSequence[currentIndex]) {
      sizeFrameBox(currentSequence[currentIndex]);
    }
  });

  prevBtn?.addEventListener('click', () => step(-1));
  nextBtn?.addEventListener('click', () => step(1));
  closeBtn?.addEventListener('click', closeLightbox);

  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) closeLightbox();
  });

  dialog.addEventListener('close', () => {
    document.body.style.overflow = '';
  });

  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeLightbox();
    }
  });

  let touchStartX = 0;
  dialog.addEventListener(
    'touchstart',
    (e) => {
      touchStartX = e.changedTouches[0]?.clientX ?? 0;
    },
    { passive: true },
  );
  dialog.addEventListener(
    'touchend',
    (e) => {
      const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX;
      if (Math.abs(dx) > 48) {
        step(dx < 0 ? 1 : -1);
      }
    },
    { passive: true },
  );
}

initGalleryAndLightbox();
