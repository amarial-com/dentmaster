const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function createCarousel(carousel, label) {
  const viewport = carousel?.querySelector('.carousel-viewport');
  const track = viewport?.querySelector('.carousel-track');
  const arrows = carousel?.querySelector('.carousel-arrow')?.parentElement;
  const [previous, next] = arrows?.querySelectorAll('.carousel-arrow') ?? [];
  if (!track || !previous || !next || track.children.length < 3) return null;

  const slides = [...track.children];
  const status = carousel.querySelector('[role="status"]');
  const moves = [];
  let activeIndex = 0;
  let expanded = false;
  let finishMove = null;
  let drag = null;
  let stepWidth = 0;
  let viewportWidth = 0;
  let offset = 0;

  function renderSlides() {
    const visible = Number(getComputedStyle(track).getPropertyValue('--carousel-visible')) || 1;
    [...track.children].forEach((slide, index) => {
      slide.inert = index === 0 || index > visible;
    });
    for (const index of [0, visible + 1]) {
      const image = track.children[index]?.querySelector('img');
      if (image) image.loading = 'eager';
    }
  }

  function measureStep() {
    const [before, first] = track.children;
    viewportWidth = viewport.clientWidth;
    stepWidth = first.getBoundingClientRect().left - before.getBoundingClientRect().left;
  }

  function setOffset(value) {
    offset = value;
    track.style.setProperty('--carousel-offset', `${offset - stepWidth}px`);
  }

  function clampOffset(value) {
    return Math.max(-stepWidth, Math.min(stepWidth, value));
  }

  function playMove() {
    if (expanded || finishMove || drag || !moves.length) return;

    const step = moves.shift();

    function finish() {
      if (finishMove !== finish) return;
      finishMove = null;
      track.classList.remove('is-sliding');
      if (step > 0) track.append(track.firstElementChild);
      if (step < 0) track.prepend(track.lastElementChild);
      setOffset(0);
      renderSlides();
      if (step) {
        activeIndex = slides.indexOf(track.children[1]);
        if (status) status.textContent = `${label} ${activeIndex + 1} из ${slides.length}`;
      }
      playMove();
    }

    finishMove = finish;
    const target = -step * stepWidth;
    if (Math.abs(target - offset) < .1) {
      finish();
      return;
    }

    track.getBoundingClientRect();
    track.classList.add('is-sliding');
    setOffset(target);
    const transition = track.getAnimations().find(animation => animation.transitionProperty === 'transform');
    if (transition) transition.finished.then(finish, finish);
    else finish();
  }

  function queueMove(step) {
    moves.push(step);
    playMove();
  }

  function clearDrag() {
    if (!drag) return;
    const { id } = drag;
    drag = null;
    viewport.classList.remove('is-dragging');
    if (viewport.hasPointerCapture(id)) viewport.releasePointerCapture(id);
  }

  function endDrag(event, cancelled) {
    if (drag?.id !== event.pointerId) return;
    if (!drag.horizontal) {
      clearDrag();
      playMove();
      return;
    }
    const distance = offset;
    const speed = Math.abs(distance) / Math.max(1, event.timeStamp - drag.startTime);
    const swipe = Math.abs(distance) >= Math.min(28, stepWidth * .2) && speed >= .35;
    const advance = !cancelled && (swipe || Math.abs(distance) >= stepWidth / 2);
    clearDrag();
    moves.unshift(advance ? -Math.sign(distance) : 0);
    playMove();
  }

  function setExpanded(showAll) {
    expanded = showAll;
    moves.length = 0;
    finishMove = null;
    clearDrag();
    track.classList.remove('is-sliding');
    carousel.classList.toggle('is-ready', !showAll);
    arrows.hidden = showAll;

    if (showAll) {
      track.append(...slides);
      slides.forEach(slide => { slide.inert = false; });
      return;
    }

    // Keep one slide before the current one so either direction can wrap.
    const start = (activeIndex + slides.length - 1) % slides.length;
    track.append(...slides.slice(start), ...slides.slice(0, start));
    measureStep();
    setOffset(0);
    renderSlides();
  }

  previous.addEventListener('click', () => queueMove(-1));
  next.addEventListener('click', () => queueMove(1));
  viewport.addEventListener('dragstart', event => {
    if (!expanded) event.preventDefault();
  });
  viewport.addEventListener('pointerdown', event => {
    if (expanded || !event.isPrimary || event.button !== 0 || finishMove || drag) return;
    drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, startTime: event.timeStamp, horizontal: false };
  });
  viewport.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const horizontal = event.clientX - drag.startX;
    if (!drag.horizontal) {
      const vertical = event.clientY - drag.startY;
      if (Math.max(Math.abs(horizontal), Math.abs(vertical)) < 8) return;
      if (Math.abs(vertical) >= Math.abs(horizontal)) {
        clearDrag();
        playMove();
        return;
      }
      drag.horizontal = true;
      viewport.setPointerCapture(event.pointerId);
      viewport.classList.add('is-dragging');
    }
    setOffset(clampOffset(horizontal));
  });
  viewport.addEventListener('pointerup', event => endDrag(event, false));
  viewport.addEventListener('pointercancel', event => endDrag(event, true));
  viewport.addEventListener('lostpointercapture', event => {
    if (event.target === viewport) endDrag(event, true);
  });
  viewport.addEventListener('pointerleave', event => {
    if (!drag?.horizontal) endDrag(event, true);
  });

  setExpanded(false);
  new ResizeObserver(() => {
    if (expanded || viewport.clientWidth === viewportWidth) return;
    measureStep();
    if (finishMove) finishMove();
    else {
      setOffset(clampOffset(offset));
      renderSlides();
    }
  }).observe(viewport);

  function showSlide(target) {
    const index = slides.findIndex(slide => slide.contains(target));
    if (index === -1) return null;
    activeIndex = index;
    setExpanded(false);
    return slides[index];
  }

  return { setExpanded, showSlide };
}

const serviceCarousel = createCarousel(document.querySelector('.service-slider'), 'Первая услуга в ряду —');
const doctorCarousel = createCarousel(document.querySelector('.doctor-slider'), 'Первый портрет в ряду —');

function showSlideFromHash() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target) return false;
  const service = target.closest('.service-card');
  const carousel = service ? serviceCarousel : doctorCarousel;
  const slide = carousel?.showSlide(target);
  if (!slide) return false;
  slide.focus({ preventScroll: true });
  slide.scrollIntoView({ block: service ? 'center' : 'start' });
  return true;
}

window.addEventListener('hashchange', showSlideFromHash);
document.addEventListener('click', (event) => {
  const link = event.target.closest('.nav-submenu a');
  if (!link || link.href !== location.href || event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

  if (showSlideFromHash()) event.preventDefault();
}, { capture: true });
showSlideFromHash();
createCarousel(document.querySelector('.technology-slider'), 'Оборудование');

const reviews = document.querySelector('.reviews-slider');
const reviewCarousel = createCarousel(reviews, 'Отзыв');
if (reviewCarousel) {
  const reviewTools = reviews.querySelector('.review-tools');
  const reviewToggle = reviews.querySelector('.reviews-all');

  if (reviewTools) reviewTools.hidden = false;
  reviewToggle?.addEventListener('click', () => {
    const showAll = reviewToggle.getAttribute('aria-expanded') !== 'true';
    reviewToggle.setAttribute('aria-expanded', String(showAll));
    const label = showAll ? 'Свернуть отзывы ' : 'Все отзывы ';
    const text = reviewToggle.firstChild;
    if (text?.nodeType === Node.TEXT_NODE) text.textContent = label;
    else reviewToggle.prepend(label);
    reviewCarousel.setExpanded(showAll);
  });
}

function initFaq(faq) {
  const faqQuestions = faq?.querySelector('.faq-questions');
  if (!faqQuestions) return;

  const faqPanels = [...faq.querySelectorAll('.faq-panel')];
  if (!faqPanels.length || faqPanels.some(panel => !panel.id || !panel.querySelector('h3'))) return;

  let activeQuestion = 0;

  const faqButtons = faqPanels.map((panel, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button faq-button';
    button.id = `${panel.id}-button`;
    button.textContent = panel.querySelector('h3').textContent;
    button.setAttribute('aria-controls', panel.id);
    panel.setAttribute('aria-labelledby', button.id);
    button.addEventListener('click', () => {
      activeQuestion = activeQuestion === index ? -1 : index;
      renderFaq();
      revealFaqButton(button);
    });
    return button;
  });

  function renderFaq() {
    faqPanels.forEach((panel, index) => {
      const open = index === activeQuestion;
      faqButtons[index].setAttribute('aria-expanded', String(open));
      panel.classList.toggle('is-open', open);
      panel.inert = !open;
    });
  }

  function revealFaqButton(button) {
    const rail = faqQuestions.getBoundingClientRect();
    const bounds = button.getBoundingClientRect();
    const left = Math.min(0, bounds.left - rail.left) + Math.max(0, bounds.right - rail.right);
    if (left) faqQuestions.scrollBy({ left, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }

  faqQuestions.append(...faqButtons);
  faqQuestions.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

    const index = faqButtons.indexOf(event.target);
    if (index === -1) return;
    const step = event.key === 'ArrowRight' ? 1 : -1;
    event.preventDefault();
    const button = faqButtons[(index + step + faqButtons.length) % faqButtons.length];
    button.focus({ preventScroll: true });
    revealFaqButton(button);
  });

  renderFaq();
  faq.classList.add('is-ready');
  faqQuestions.hidden = false;
}

initFaq(document.querySelector('.faq'));
