/* =============================================================
   Two Frames: wall layout, details panel, clips, menu and theme.
   The page is complete without this file: every frame is a link.
   ============================================================= */
(() => {
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const phone = matchMedia("(max-width: 760px)");
  const lite = () => root.classList.contains("perf-lite");

  /* Runs a change with movement where the browser and the visitor allow it. */
  function morph(change) {
    if (document.startViewTransition && !calm.matches && !lite()) return document.startViewTransition(change);
    change();
    return { ready: Promise.reject(), finished: Promise.resolve() };
  }
  const quiet = (run) => { run.ready.catch(() => {}); return run; };

  /* ---- Theme: light unless this browser chose dark ----------- */

  const themeButton = $("[data-theme-toggle]");
  /* Pages without the inline theme script catch up here. */
  try { if (localStorage.getItem("theme") === "dark") root.dataset.theme = "dark"; } catch { /* storage blocked: light */ }
  function showTheme() {
    const dark = root.dataset.theme === "dark";
    themeButton?.setAttribute("aria-pressed", String(dark));
    $('meta[name="theme-color"]')?.setAttribute("content", dark ? "#121315" : "#f1f2f3");
  }
  themeButton?.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    const box = themeButton.getBoundingClientRect();
    const x = box.left + box.width / 2, y = box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add("theming");
    const run = morph(() => {
      root.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch { /* private mode: not remembered */ }
      showTheme();
    });
    run.ready.then(() => root.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 600, easing: "cubic-bezier(.65,0,.35,1)", pseudoElement: "::view-transition-new(root)" }
    )).catch(() => {});
    run.finished.finally(() => root.classList.remove("theming"));
  });
  showTheme();

  /* The built page holds the year it was made; show the current one. */
  $$("[data-year]").forEach((node) => { node.textContent = new Date().getFullYear(); });

  /* ---- Menu: glides to the edges on a fast scroll down ------- */

  const bar = $(".bar");
  if (bar) {
    const FAST = 1.1, TURN = 12; /* px per ms down, px up */
    let last = scrollY, from = last, since = performance.now(), up = 0;
    addEventListener("scroll", () => {
      const y = Math.min(Math.max(scrollY, 0), root.scrollHeight - innerHeight);
      const now = performance.now(), spent = now - since, still = calm.matches || lite() || phone.matches;
      up = y < last ? up + last - y : 0;
      last = y;
      if (y < 60 || up > TURN || still) bar.classList.remove("wide");
      if (spent < 50) return;
      if (y > 60 && !still && (y - from) / Math.min(spent, 250) > FAST) bar.classList.add("wide");
      from = y;
      since = now;
    }, { passive: true });
  }

  /* ---- The wall ---------------------------------------------- */

  const wall = $(".wall"), panel = $(".panel");
  if (!panel) return;
  const tiles = wall ? $$(".tile", wall) : [];
  const frames = $$(".tile"); /* the wall, then every other picture */
  const moving = frames.filter((tile) => $("video", tile));
  const isSite = (tile) => tile.dataset.kind === "site";
  const ratio = (tile) => parseFloat(tile.style.getPropertyValue("--r"));
  const frameOf = (tile) => $(".frame", tile);
  let filter = "all", turn;

  /* Phones: one wide frame, then two tall ones, until both run out. */
  function phoneOrder() {
    const sites = tiles.filter(isSite), videos = tiles.filter((tile) => !isSite(tile)), order = [];
    while (sites.length || videos.length) order.push(...sites.splice(0, 1), ...videos.splice(0, 2));
    return order;
  }

  /* Splits the frames into rows whose shapes add up as evenly as possible. */
  function rowsOf(list, goal) {
    const best = [{ cost: 0, from: 0 }];
    for (let end = 1; end <= list.length; end++) {
      let sum = 0;
      best[end] = { cost: Infinity };
      for (let start = end; start > 0; start--) {
        sum += ratio(list[start - 1]);
        const cost = best[start - 1].cost + (sum - goal) ** 2;
        if (cost < best[end].cost) best[end] = { cost, from: start - 1 };
      }
    }
    const rows = [];
    for (let end = list.length; end > 0; end = best[end].from) rows.unshift(list.slice(best[end].from, end));
    return rows;
  }

  function layout() {
    if (!wall) return;
    const order = phone.matches ? phoneOrder() : tiles;
    if (order.some((tile, i) => wall.children[i] !== tile)) wall.append(...order);
    order.forEach((tile) => { tile.hidden = filter !== "all" && tile.dataset.kind !== filter; });
    const goal = phone.matches ? 1.55 : innerWidth < 1100 ? 2.9 : 3.9;
    for (const row of rowsOf(order.filter((tile) => !tile.hidden), goal)) {
      const sum = row.reduce((total, tile) => total + ratio(tile), 0);
      row.forEach((tile) => { tile.style.setProperty("--n", row.length); tile.style.setProperty("--sum", sum); });
    }
    wall.classList.add("set");
    playClips();
  }

  function choose(next, move = true) {
    if (filter === next) return;
    filter = next;
    $$("[data-filter]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.filter === next)));
    if (move) {
      root.classList.add("sorting");
      const run = turn = quiet(morph(layout));
      run.finished.finally(() => { if (turn === run) root.classList.remove("sorting"); });
    } else layout();
    const count = tiles.filter((tile) => next === "all" || tile.dataset.kind === next).length;
    $("[data-said-here]").textContent = $(`[data-filter="${next}"]`).dataset.said.replace("{n}", count);
  }
  $$("[data-filter]").forEach((button) => button.addEventListener("click", () => choose(button.dataset.filter)));

  /* ---- Clips: load and play only while on screen -------------- */

  const clips = $("[data-clips]"), seen = new Set();
  let paused = calm.matches || lite();
  function playClips() {
    moving.forEach((tile) => {
      const clip = $("video", tile);
      if (!seen.has(tile) || tile.hidden || paused || panel.open || document.hidden) return clip.pause();
      if (!clip.src) {
        /* Most edits open on a white flash, so the wall starts and loops one second in. */
        clip.src = `${clip.dataset.src}#t=1`;
        clip.onended = () => { clip.currentTime = 1; clip.play().catch(() => {}); };
        clip.ontimeupdate = () => { if (clip.currentTime > 1.05) { clip.classList.add("on"); clip.ontimeupdate = null; } };
      }
      clip.play().catch(() => {});
    });
  }
  function showClips() {
    if (!clips) return;
    clips.classList.toggle("paused", paused);
    $("span", clips).textContent = paused ? clips.dataset.play : clips.dataset.pause;
  }
  clips?.addEventListener("click", () => { paused = !paused; showClips(); playClips(); });
  const watcher = new IntersectionObserver((entries) => {
    entries.forEach((entry) => (entry.isIntersecting ? seen.add(entry.target) : seen.delete(entry.target)));
    playClips();
  }, { threshold: 0.4 });
  moving.forEach((tile) => watcher.observe(tile));
  document.addEventListener("visibilitychange", playClips);

  /* ---- Panel: a frame grows into its details and back --------- */

  const shot = $(".shot", panel), info = $(".info", panel);
  let opened;
  function fillPanel(tile) {
    const image = $("img", tile).cloneNode(), clip = $("video", tile);
    image.loading = "eager";
    if (image.sizes) image.sizes = "90vw";
    shot.replaceChildren(image);
    if (clip) {
      const video = document.createElement("video");
      Object.assign(video, { src: clip.dataset.full || clip.dataset.src, poster: image.src, muted: true, loop: true, playsInline: true, controls: true });
      video.style.objectPosition = image.style.objectPosition;
      video.setAttribute("aria-label", image.alt);
      shot.replaceChildren(video);
      if (!paused) video.play().catch(() => {});
    }
    info.replaceChildren($("template", tile).content.cloneNode(true));
    panel.classList.toggle("is-video", Boolean(clip) && tile.dataset.kind !== "hook");
    panel.classList.toggle("is-proof", "proof" in tile.dataset || tile.dataset.kind === "hook");
    panel.style.setProperty("--r", ratio(tile));
  }
  function show(tile) {
    opened = tile;
    root.classList.remove("sorting");
    const frame = frameOf(tile);
    frame.style.viewTransitionName = "frame";
    quiet(morph(() => {
      frame.style.viewTransitionName = "";
      fillPanel(tile);
      shot.style.viewTransitionName = "frame";
      panel.showModal();
      panel.scrollTop = 0;
      root.style.overflow = "hidden";
      playClips();
    }));
  }
  function hide() {
    const frame = frameOf(opened), back = opened;
    quiet(morph(() => {
      shot.style.viewTransitionName = "";
      frame.style.viewTransitionName = "frame";
      panel.close();
      shot.replaceChildren();
      root.style.overflow = "";
      $("a", back).focus({ preventScroll: true });
      playClips();
    })).finished.finally(() => { frame.style.viewTransitionName = ""; });
  }
  /* The phone's Back button closes the panel instead of leaving the page. */
  if (history.state?.frame !== undefined) history.replaceState(null, "");
  frames.forEach((tile, index) => $(":scope > a", tile).addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.pushState({ frame: index }, "");
    show(tile);
  }));
  addEventListener("popstate", (event) => {
    leaving = false;
    const tile = frames[event.state?.frame];
    if (panel.open && !tile) hide();
    else if (!panel.open && tile?.offsetParent) show(tile);
  });
  /* Going back takes a moment; a second press must not leave the page. */
  let leaving = false;
  const leave = () => {
    if (leaving || history.state?.frame === undefined) return;
    leaving = true;
    history.back();
  };
  $(".close", panel).addEventListener("click", leave);
  panel.addEventListener("cancel", (event) => { event.preventDefault(); leave(); });
  panel.addEventListener("click", (event) => { if (event.target === panel) leave(); });
  /* Browsers may close a dialog by themselves on a second Escape. */
  panel.addEventListener("close", () => {
    root.style.overflow = "";
    shot.style.viewTransitionName = "";
    shot.replaceChildren();
    leave();
    playClips();
  });

  /* ---- Weak devices: slow scrolling switches on lite mode ----- */

  if (!root.dataset.liteForced && !lite()) {
    let slow = 0, busy = false;
    const measure = () => {
      if (busy || document.hidden || panel.open) return;
      busy = true;
      let frames = 0;
      const start = performance.now();
      requestAnimationFrame(function count(now) {
        frames++;
        if (now - start < 600) return requestAnimationFrame(count);
        busy = false;
        slow = frames / ((now - start) / 1000) < 28 ? slow + 1 : 0;
        if (slow < 2) return;
        root.classList.add("perf-lite");
        paused = true;
        showClips();
        playClips();
        removeEventListener("scroll", measure);
      });
    };
    addEventListener("scroll", measure, { passive: true });
  }

  /* Old links to the edits section open the wall on videos. */
  if (location.hash === "#edits" && $("[data-filter]")) { choose("video", false); $("#work").scrollIntoView(); }
  showClips();
  layout();
  let width = innerWidth;
  addEventListener("resize", () => { if (innerWidth !== width) { width = innerWidth; layout(); } });
})();
