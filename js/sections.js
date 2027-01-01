/* =============================================================
   The lower homepage: Proof choices, Experience, Stack tiles,
   GitHub activity and the site guide. Without this file every
   section still shows its full content.
   ============================================================= */
(() => {
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

  /* ---- Proof: one kind at a time ------------------------------- */

  const choices = $("[data-shows]");
  if (choices) {
    const buttons = $$("[data-show]", choices);
    const pick = (name) => {
      buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.show === name)));
      $$("[data-shown]").forEach((part) => { part.hidden = part.dataset.shown !== name; });
    };
    buttons.forEach((button) => button.addEventListener("click", () => pick(button.dataset.show)));
    $$("[data-shown] > h3").forEach((title) => title.classList.add("sr"));
    choices.hidden = false;
    pick(buttons[0].dataset.show);
    /* Top posts only exist while the live stats answer (js/live-stats.js). */
    document.addEventListener("portfolio:posts", (event) => {
      const button = $('[data-show="posts"]', choices);
      button.hidden = !event.detail.count;
      if (button.hidden && button.getAttribute("aria-pressed") === "true") pick(buttons[0].dataset.show);
    });
  }

  /* ---- Experience: the rest behind one button ------------------ */

  const more = $("[data-more-roles]");
  let fitRoles = () => {};
  if (more) {
    const late = $$("[data-late]");
    late.forEach((role) => { role.hidden = true; });
    more.hidden = false;
    more.addEventListener("click", () => {
      late.forEach((role) => { role.hidden = false; });
      fitRoles();
      $("summary", late[0]).focus();
      more.hidden = true;
    });
  }

  /* With a mouse, a role opens while the pointer is on it. Every description
     gets the tallest one's height and the list keeps that room below, so the
     rows never slide out from under the pointer and the page never moves.
     Touch and keyboard still open and close a role themselves. */

  const rail = $("#experience .rail");
  if (rail && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const roles = $$("details", rail);
    let timer, next, x, y;
    const show = (chosen) => roles.forEach((role) => { role.open = role === chosen; });
    const later = (role, wait) => {
      if (timer && role === next) return;
      clearTimeout(timer);
      next = role;
      timer = setTimeout(() => { timer = 0; show(role); }, wait);
    };

    fitRoles = () => {
      const open = roles.map((role) => role.open);
      rail.classList.remove("hovers");
      rail.style.minHeight = "";
      rail.style.removeProperty("--room");
      roles.forEach((role) => { role.open = true; });
      const room = Math.max(...roles.map((role) => $("p", role).offsetHeight));
      roles.forEach((role) => { role.open = false; });
      rail.style.minHeight = `${rail.offsetHeight + room}px`;
      rail.style.setProperty("--room", `${room}px`);
      roles.forEach((role, index) => { role.open = open[index]; });
      void rail.offsetHeight;
      rail.classList.add("hovers");
    };

    show(null);
    fitRoles();
    let width = rail.clientWidth;
    new ResizeObserver(() => { if (rail.clientWidth !== width) { width = rail.clientWidth; fitRoles(); } }).observe(rail);
    document.fonts?.ready.then(() => fitRoles());

    /* Only a moving mouse opens a role; scrolling past the list does not,
       even in browsers that report a move when the page slides under it. */
    document.addEventListener("pointermove", (event) => {
      const moved = x !== undefined && (event.clientX !== x || event.clientY !== y);
      [x, y] = [event.clientX, event.clientY];
      if (!moved || event.pointerType !== "mouse" || !rail.contains(event.target)) return;
      const role = event.target.closest("li") && $("details", event.target.closest("li"));
      if (role?.open) timer = clearTimeout(timer);
      else later(role, 90);
    }, { passive: true });
    rail.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse") later(roles.find((role) => role.contains(document.activeElement) && document.activeElement.matches(":focus-visible")), 160);
    });
    /* A mouse click on a role that is already open leaves it open. */
    rail.addEventListener("click", (event) => {
      if (event.detail && event.pointerType !== "touch" && event.target.closest("summary")?.parentElement.open) event.preventDefault();
    });
  }

  /* ---- Stack: a tap keeps one description open ----------------- */

  const tools = $$(".tool");
  const openTool = (chosen) => tools.forEach((tool) => tool.setAttribute("aria-expanded", String(tool === chosen)));
  tools.forEach((tool) => tool.addEventListener("click", () => openTool(tool.getAttribute("aria-expanded") === "true" ? null : tool)));
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") openTool(null); });

  /* ---- GitHub: one square per day from the saved snapshot ------ */

  const github = $("[data-snapshot]");
  async function drawGithub() {
    const { tooltip, stats } = JSON.parse(github.dataset.labels);
    const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
    const format = (options) => { const f = new Intl.DateTimeFormat("en", { ...options, timeZone: "UTC" }); return (date) => f.format(date); };
    const day = format({ month: "short", day: "numeric", year: "numeric" }), month = format({ month: "short" });
    const response = await fetch(github.dataset.snapshot);
    if (!response.ok) return;
    const data = await response.json();
    const start = Date.parse(`${data.start}T00:00:00Z`), levels = [...String(data.levels || "")];
    if (!levels.length || Number.isNaN(start) || !Number.isFinite(data.total)) return;
    const dates = levels.map((_, i) => new Date(start + i * 86400000));
    const lead = dates[0].getUTCDay();
    const grid = $(".gh-grid", github), months = $(".gh-months", github), said = $(".gh-said", github);

    grid.style.setProperty("--weeks", Math.ceil((lead + levels.length) / 7));
    months.style.setProperty("--weeks", Math.ceil((lead + levels.length) / 7));
    let last = -9;
    dates.forEach((date, i) => {
      const cell = document.createElement("i");
      const week = Math.floor((lead + i) / 7);
      if (!i) cell.style.gridRow = lead + 1;
      cell.dataset.level = levels[i];
      cell.dataset.i = i;
      grid.append(cell);
      if (date.getUTCDate() === 1 && week - last > 3 && week < (lead + levels.length) / 7 - 3) {
        last = week;
        const name = document.createElement("span");
        name.textContent = month(date);
        name.style.gridColumn = `${week + 1} / span 1`;
        months.append(name);
      }
    });

    const total = [data.total.toLocaleString("en"), fill(stats.total, { from: day(dates[0]), to: day(dates.at(-1)) })];
    const say = ([strong, rest]) => { const b = document.createElement("b"); b.textContent = strong; said.replaceChildren(b, ` ${rest}`); };
    const point = (event) => {
      const i = event.target.dataset?.i;
      if (i === undefined) return;
      const count = Number(data.counts?.[i]);
      const words = !Number.isFinite(count) ? "" : count ? fill(count === 1 ? tooltip.one : tooltip.many, { count }) : tooltip.none;
      say([words, day(dates[i])]);
    };
    grid.addEventListener("pointerover", point);
    grid.addEventListener("pointerdown", point);
    grid.addEventListener("pointerleave", (event) => { if (event.pointerType === "mouse") say(total); });
    say(total);
    $(".gh-chart", github).hidden = false;
  }
  /* Drawn at load, so the page below does not move while someone scrolls to it. */
  if (github) drawGithub().catch(() => { /* no snapshot: the GitHub link still works */ });

  /* ---- Site guide: one line the first time a section is reached -- */

  function initSiteGuide() {
    const guide = document.querySelector(".site-guide");
    if (!guide || !("IntersectionObserver" in window)) return;
    const HIDDEN = "siteGuideHidden";
    const SAID = "siteGuideSaid";
    try {
      if (localStorage.getItem(HIDDEN)) { guide.remove(); return; }
    } catch { /* storage blocked: show it this visit */ }

    let lines = {};
    try { lines = JSON.parse(guide.dataset.lines || "{}"); } catch { return; }
    const bubble = guide.querySelector(".site-guide-bubble");
    const said = new Set();
    try { JSON.parse(sessionStorage.getItem(SAID) || "[]").forEach((id) => said.add(id)); } catch { /* fine */ }

    const autoGuide = window.matchMedia("(hover: hover) and (pointer: fine)");
    let current = "";
    let settle = 0;
    let quiet = 0;

    const talk = (id) => {
      const line = lines[id];
      if (!line) return;
      bubble.textContent = line;
      guide.classList.add("is-talking");
      clearTimeout(quiet);
      quiet = setTimeout(() => guide.classList.remove("is-talking"), 6000);
      said.add(id);
      try { sessionStorage.setItem(SAID, JSON.stringify([...said])); } catch { /* fine */ }
    };

    const sections = [...document.querySelectorAll("main > section[id]")].filter((section) => lines[section.id]);
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        current = entry.target.id;
        clearTimeout(settle);
        if (said.has(current)) return;
        if (autoGuide.matches && current !== "contact") settle = setTimeout(() => talk(current), 700);
        else { clearTimeout(quiet); guide.classList.remove("is-talking"); }
      });
    }, { rootMargin: "-45% 0px -45% 0px" });

    /* Appear after the hero's entrance, then start watching. */
    setTimeout(() => {
      guide.classList.add("is-ready");
      sections.forEach((section) => observer.observe(section));
    }, 1600);

    guide.querySelector(".site-guide-bot").addEventListener("click", () => {
      if (guide.classList.contains("is-talking")) {
        clearTimeout(quiet);
        guide.classList.remove("is-talking");
      } else if (current) {
        talk(current);
      }
    });

    guide.querySelector(".site-guide-hide").addEventListener("click", () => {
      try { localStorage.setItem(HIDDEN, "1"); } catch { /* fine */ }
      observer.disconnect();
      clearTimeout(settle);
      clearTimeout(quiet);
      guide.classList.remove("is-ready", "is-talking");
      setTimeout(() => guide.remove(), 500);
    });
  }
  initSiteGuide();
})();
