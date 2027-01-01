"use strict";

window.portfolioContentReady.then(() => {
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  const pinned = new WeakSet();
  document.querySelectorAll('.experience-entry').forEach(entry => {
    const summary = entry.querySelector('summary');
    entry.addEventListener('pointerenter', () => { if (hover.matches) entry.open = true; });
    entry.addEventListener('pointerleave', () => {
      if (!pinned.has(entry) && !entry.contains(document.activeElement)) entry.open = false;
    });
    entry.addEventListener('focusin', () => { entry.open = true; });
    entry.addEventListener('focusout', event => {
      if (!entry.contains(event.relatedTarget) && !pinned.has(entry) && !entry.matches(':hover')) entry.open = false;
    });
    summary.addEventListener('click', event => {
      event.preventDefault();
      if (pinned.has(entry)) { pinned.delete(entry); entry.open = false; }
      else { pinned.add(entry); entry.open = true; }
    });
    entry.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      summary.focus();
      pinned.delete(entry);
      entry.open = false;
    });
  });
});

window.portfolioContentReady.then(() => {
  const deck = document.querySelector('.project-deck');
  if (!deck) return;
  const cards = [...deck.querySelectorAll('.deck-card')];
  const descriptions = [...deck.querySelectorAll('.deck-info')];
  const stage = deck.querySelector('.deck-stage');
  const controls = deck.querySelector('.deck-controls');
  const position = deck.querySelector('.deck-position');
  let index = 0;
  let pointer = null;
  let suppressClick = false;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const cue = document.createElement('span');
  cue.className = 'project-cursor-cue';
  cue.textContent = deck.dataset.visitLabel;
  cue.setAttribute('aria-hidden', 'true');
  cue.hidden = true;
  document.body.append(cue);
  let cueFrame = 0;
  let cueX = 0;
  let cueY = 0;
  function hideCue() {
    /* Runs on every scroll event: touch the DOM only when it is showing. */
    if (cue.hidden && !cueFrame) return;
    cancelAnimationFrame(cueFrame);
    cueFrame = 0;
    cue.hidden = true;
  }
  stage.querySelectorAll('.studio-project-image a').forEach(link => {
    link.addEventListener('pointermove', event => {
      if (!finePointer.matches || event.pointerType !== 'mouse' || link.closest('.deck-card').dataset.position !== 'front') return;
      cueX = event.clientX;
      cueY = event.clientY;
      if (cueFrame) return;
      cueFrame = requestAnimationFrame(() => {
        cueFrame = 0;
        cue.textContent = link.dataset.visitLabel || deck.dataset.visitLabel;
        cue.hidden = false;
        const x = Math.max(8, Math.min(cueX + 16, innerWidth - cue.offsetWidth - 8));
        const y = Math.max(8, Math.min(cueY + 16, innerHeight - cue.offsetHeight - 8));
        cue.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      });
    }, { passive: true });
    link.addEventListener('pointerleave', hideCue);
    link.addEventListener('pointerdown', hideCue, { passive: true });
  });
  finePointer.addEventListener('change', hideCue);
  document.addEventListener('keydown', hideCue);
  document.addEventListener('visibilitychange', hideCue);
  document.addEventListener('scroll', hideCue, { passive: true });
  window.addEventListener('blur', hideCue);

  /* The cards sit in a fan, like a hand. The first project takes a middle seat. */
  const seat = i => (i + Math.floor((cards.length - 1) / 2)) % cards.length;

  stage.style.setProperty('--half', Math.max(.5, (cards.length - 1) / 2));

  function show(next) {
    hideCue();
    index = (next + cards.length) % cards.length;
    cards.forEach((card, i) => {
      const away = seat(i) - seat(index);
      card.dataset.position = away ? 'side' : 'front';
      card.style.setProperty('--seat', seat(i) - (cards.length - 1) / 2);
      card.style.setProperty('--side', Math.sign(away));
      card.style.zIndex = cards.length - Math.abs(away);
      card.setAttribute('aria-hidden', String(away !== 0));
      card.querySelector('a').tabIndex = away ? -1 : 0;
      descriptions[i].hidden = i !== index;
    });
    position.textContent = `${index + 1} / ${cards.length}`;
  }
  show(0);
  deck.classList.add('is-enhanced');
  controls.hidden = false;

  /* Resting the mouse on a card brings it forward. A mouse that is only
     passing over, on its way to the details, changes nothing. */
  let waiting = 0;
  let wanted = null;
  let last = null;
  const forget = () => { clearTimeout(waiting); wanted = null; last = null; };
  stage.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !finePointer.matches || event.buttons) return;
    /* Scrolling the page under a still mouse also fires this: only a mouse that moved counts. */
    const moved = last ? Math.hypot(event.clientX - last.x, event.clientY - last.y) : 0;
    const speed = moved / Math.max(1, event.timeStamp - (last?.time || 0));
    last = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    if (!moved) return;
    const card = event.target.closest('.deck-card');
    if (card === wanted && speed < .5) return;
    clearTimeout(waiting);
    wanted = card;
    if (card && card.dataset.position !== 'front') waiting = setTimeout(() => show(cards.indexOf(card)), 130);
  }, { passive: true });
  stage.addEventListener('pointerleave', forget);

  /* The fan opens once, the first time it comes into view. */
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !window.portfolio?.lite && 'IntersectionObserver' in window) {
    deck.classList.add('is-gathered');
    const opener = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      opener.disconnect();
      deck.classList.remove('is-gathered');
    }, { threshold: .35 });
    opener.observe(stage);
  }
  controls.querySelectorAll('button').forEach(button => { button.disabled = cards.length < 2; });
  stage.querySelectorAll('img').forEach(image => { image.draggable = false; });

  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-deck-step]');
    if (button && !button.disabled) show(index + Number(button.dataset.deckStep));
  });
  deck.addEventListener('keydown', event => {
    if (event.target.closest('a') || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    show(event.key === 'Home' ? 0 : event.key === 'End' ? cards.length - 1 : index + (event.key === 'ArrowRight' ? 1 : -1));
  });
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }, { passive: true });
  window.addEventListener('pointerup', event => {
    if (!pointer || event.pointerId !== pointer.id) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    pointer = null;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    suppressClick = true;
    show(index + (dx < 0 ? 1 : -1));
  });
  window.addEventListener('pointercancel', () => { pointer = null; });
  stage.addEventListener('click', event => {
    const card = event.target.closest('.deck-card');
    const behind = card && card.dataset.position !== 'front';
    if (!suppressClick && !behind) return;
    event.preventDefault();
    event.stopPropagation();
    /* A tap on a card behind brings it forward; the next tap opens it. */
    if (!suppressClick) show(cards.indexOf(card));
    suppressClick = false;
  }, true);

  /* Phones: "Behind the build" opens a sheet with the preview, the
     summary and the case rows instead of unfolding inside the deck. */
  const phone = matchMedia('(max-width: 767px)');
  const sheet = document.createElement('dialog');
  if (typeof sheet.showModal !== 'function') return;
  sheet.className = 'case-sheet';
  sheet.setAttribute('data-lenis-prevent', '');
  document.body.append(sheet);
  const closeLabel = document.querySelector('.lightbox-close')?.getAttribute('aria-label') || 'Close';

  deck.addEventListener('click', event => {
    const summary = event.target.closest('.project-case > summary');
    if (!summary || !phone.matches) return;
    event.preventDefault();
    const info = summary.closest('.deck-info');
    const picture = cards[descriptions.indexOf(info)]?.querySelector('.studio-project-image picture, .studio-project-image img');
    const title = info.querySelector('h3');
    const body = document.createElement('div');
    body.className = 'case-sheet-body';
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'case-sheet-close';
    close.setAttribute('aria-label', closeLabel);
    close.textContent = '×';
    close.addEventListener('click', () => sheet.close());
    if (picture) {
      const figure = document.createElement('div');
      figure.className = 'case-sheet-image';
      figure.append(picture.cloneNode(true));
      body.append(figure);
    }
    for (const part of [title, info.querySelector(':scope > p:not(.project-status)'), info.querySelector('.project-case dl')]) {
      if (part) body.append(part.cloneNode(true));
    }
    sheet.setAttribute('aria-label', title?.textContent.trim() || summary.textContent.trim());
    sheet.replaceChildren(close, body);
    sheet.showModal();
    sheet.scrollTop = 0;
    document.documentElement.classList.add('dialog-open');
    window.portfolio?.lenis?.stop();
  });
  /* A click on the sheet itself, not its content, is a click on the backdrop. */
  sheet.addEventListener('click', event => { if (event.target === sheet) sheet.close(); });
  sheet.addEventListener('close', () => {
    document.documentElement.classList.remove('dialog-open');
    window.portfolio?.lenis?.start();
  });
  phone.addEventListener('change', () => { if (!phone.matches && sheet.open) sheet.close(); });
});

/* Services: the 3D object turns toward a fine pointer, then settles. */
window.portfolioContentReady.then(() => {
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('.service-item').forEach(item => {
    const shape = item.querySelector('.shape');
    if (!shape) return;
    let frame = 0;
    item.addEventListener('pointermove', event => {
      if (!finePointer.matches || reduce.matches || event.pointerType !== 'mouse' || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const box = item.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width - .5;
        const y = (event.clientY - box.top) / box.height - .5;
        shape.style.setProperty('--tx', `${(x * 40).toFixed(1)}deg`);
        shape.style.setProperty('--ty', `${(-y * 24).toFixed(1)}deg`);
      });
    }, { passive: true });
    item.addEventListener('pointerleave', () => {
      cancelAnimationFrame(frame);
      frame = 0;
      shape.style.removeProperty('--tx');
      shape.style.removeProperty('--ty');
    });
  });
});

/* Navbar pill: the glass capsule follows the section being read (js/site.js
   sets aria-current), and the pill stretches into a full-width bar while scrolling down. */
window.portfolioContentReady.then(() => {
  const nav = document.querySelector('.pill-nav');
  const indicator = nav?.querySelector('.pill-indicator');
  if (!nav || !indicator) return;
  const root = document.documentElement;

  /* CSS can't animate to a width it doesn't know, so give it the pill's. */
  const bar = nav.closest('.chrome-top');
  function place() {
    bar.style.setProperty('--pill-w', `${nav.offsetWidth + 12}px`);
    const link = [...nav.querySelectorAll('.chrome-nav-link[aria-current="true"]')].find(item => item.offsetParent);
    nav.classList.toggle('has-active', Boolean(link));
    if (!link) return;
    indicator.style.setProperty('--x', `${link.offsetLeft}px`);
    indicator.style.setProperty('--w', `${link.offsetWidth}px`);
  }
  new MutationObserver(place).observe(nav, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });
  new ResizeObserver(place).observe(nav);
  place();

  /* Lift the site guide above browser toolbars and the software keyboard. */
  const viewport = window.visualViewport;
  if (viewport) {
    /* A variable on <html> restyles the whole page, so only on change. */
    let liftedBy = -1;
    const lift = () => {
      const covered = Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop));
      if (covered === liftedBy) return;
      liftedBy = covered;
      root.style.setProperty('--vv-bottom', `${covered}px`);
    };
    viewport.addEventListener('resize', lift);
    viewport.addEventListener('scroll', lift);
    lift();
  }

  /* It becomes the bar after ~24px of scrolling down and the pill again
     after ~16px back up, however slowly the scroll moves. */
  let last = window.scrollY;
  let turn = last;
  let down = true;
  let frame = 0;
  window.addEventListener('scroll', () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const y = window.scrollY;
      if ((y > last) !== down) { down = y > last; turn = last; }
      const docked = root.classList.contains('nav-docked');
      if (docked && (y < 120 || (!down && turn - y > 16))) root.classList.remove('nav-docked');
      else if (!docked && y >= 120 && down && y - turn > 24) root.classList.add('nav-docked');
      last = y;
    });
  }, { passive: true });
});
