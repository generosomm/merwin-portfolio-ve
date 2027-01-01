import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

/* =============================================================
   Two Frames pages, written as plain HTML from data/*.json.
   Every word is in the page before any script runs; js/frames.js
   only adds the wall layout, the panel and the menu movement.
   ============================================================= */

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
const json = async name => JSON.parse(await readFile(`data/${name}.json`, "utf8"));
const external = 'target="_blank" rel="noopener noreferrer"';

const icons = {
  theme: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>',
  sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500z"/><path class="on" d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/><path class="off" d="m16 9.500 5 5m0-5-5 5"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path class="on" d="M7 5h4v14H7zM13 5h4v14h-4z"/><path class="off" d="M8 5v14l11-7z"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};

/* The guide bot; its face takes the page colour. */
const bot = '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><path d="M16 3v4M9 30h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="3" r="2" fill="currentColor"/><rect x="5" y="8" width="22" height="18" rx="6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="17" r="2.2" fill="currentColor"/><circle cx="20" cy="17" r="2.2" fill="currentColor"/></svg>';

const find = (list, title) => list.find(item => item.title === title) ?? (() => { throw new Error(`data/frames.json: no item called "${title}"`); })();

/* The wall's rows, written into the page so nothing jumps while scripts load.
   Same sums as rowsOf in js/frames.js, which takes over for filters. */
function rowSizes(ratios, goal) {
  const best = [{ cost: 0, from: 0 }];
  for (let end = 1; end <= ratios.length; end++) {
    let sum = 0;
    best[end] = { cost: Infinity };
    for (let start = end; start > 0; start--) {
      sum += ratios[start - 1];
      const cost = best[start - 1].cost + (sum - goal) ** 2;
      if (cost < best[end].cost) best[end] = { cost, from: start - 1 };
    }
  }
  const sizes = [];
  for (let end = ratios.length; end > 0; end = best[end].from) {
    const row = ratios.slice(best[end].from, end);
    sizes.unshift(...row.map(() => [row.length, +row.reduce((a, b) => a + b, 0).toFixed(3)]));
  }
  return sizes;
}

/* What every page needs. base leads to assets/, css/ and js/; home leads to the
   homepage and its neighbours ("" on the homepage itself). */
async function kit({ base = "", live = true, home = "" } = {}) {
  const [frames, meta, chrome, hero, contact, ui] = await Promise.all(["frames", "00-meta", "01-chrome", "02-hero", "11-contact", "12-ui"].map(json));
  const { nav, wall } = frames;
  const url = path => /^(https?:|mailto:|#)/.test(path) ? path : (/\.html(#|$)/.test(path) ? home : base) + path;
  const stamp = async path => `${url(path)}?v=${createHash("sha256").update((await readFile(path, "utf8")).replace(/\r\n/g, "\n")).digest("hex").slice(0, 10)}`;
  const section = id => `${home}#${id}`;

  const tile = (pick, index, { work, edits }) => {
    const site = Boolean(pick.work);
    const item = site ? find(work, pick.work) : find(edits, pick.edit);
    const image = pick.image ? { src: pick.image, width: pick.width, height: pick.height }
      : site ? item.image : { src: item.image, width: item.imageWidth, height: item.imageHeight };
    const title = pick.title || item.title;
    const focus = `object-position:${pick.focus || "50%"} 50%`;
    const action = pick.action || (site ? wall.visit : fill(wall.watch, item));
    const about = site ? item.summary : fill(pick.result || wall.result, item);
    const notes = (site && item.caseStudy || []).map(note => `<details><summary>${esc(note.label)}</summary><p>${esc(note.text)}</p></details>`).join("");
    const clip = site ? "" : `<video muted playsinline preload="none" data-src="${esc(url(item.video))}" style="${focus}" aria-hidden="true" tabindex="-1"></video>`;
    return `<li class="tile" data-kind="${site ? "site" : "video"}" style="--r:${site ? 1.6 : 0.75};--vt:tile-${index}">
        <a href="${esc(item.href)}"><span class="frame"><img src="${esc(url(image.src))}" alt="${esc(site ? item.image.alt : item.alt)}" width="${esc(image.width)}" height="${esc(image.height)}" style="${focus}"${index > 2 ? ' loading="lazy"' : ""} decoding="async">${clip}</span>
        <span class="cap"><b>${esc(site ? title : item.badge)}</b> <span>${esc(site ? pick.detail : title)}</span></span></a>
        <template><h2 id="panel-title">${esc(title)}</h2><p>${esc(about)}</p><a class="btn" href="${esc(item.href)}" ${external}>${esc(action)}</a>${notes}</template>
      </li>`;
  };

  const link = (item, extra = "") => `<a href="${esc(section(item.section))}"${extra}>${esc(item.label)}</a>`;
  const footer = contact.footer;

  /* Proof: every picture is a real screenshot or a redacted certificate. */
  const shot = (item, { title, note, about }) => {
    const ratio = (item.thumb.width / item.thumb.height).toFixed(3);
    const sources = (item.thumb.srcset || []).map(source => `${url(source.src)} ${source.width}w`).join(", ");
    return `<li class="tile" data-proof style="--r:${ratio}"><a href="${esc(url(item.full))}"><span class="frame"><img src="${esc(url(item.thumb.src))}"${sources ? ` srcset="${esc(sources)}" sizes="(max-width: 760px) 50vw, 33vw"` : ""} alt="${esc(item.alt)}" width="${item.thumb.width}" height="${item.thumb.height}" loading="lazy" decoding="async"></span>
          <span class="cap"><b>${esc(title)}</b> <span>${esc(note)}</span></span></a>
          <template><h2 id="panel-title">${esc(title)}</h2><p>${esc(about)}</p><a class="quiet" href="${esc(url(item.full))}" ${external}>${esc(frames.proof.full)}</a>${item.link?.href ? ` <a class="quiet" href="${esc(item.link.href)}" ${external}>${esc(item.link.label)}</a>` : ""}</template></li>`;
  };
  /* One frame for every page: head, menu, footer and the picture panel.
     The approval page allows no inline scripts, so quiet leaves them out. */
  const shell = async ({ title, description, address, robots = "index, follow", scripts = [], body, main = "", extra = "", panel = false, quiet = false, measure = true, schema, social = true }) => `<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
${quiet ? "" : `  <script>
    (function (root, n) {
      try { if (localStorage.getItem("theme") === "dark") root.dataset.theme = "dark"; } catch (e) {}
      /* Lite mode for weak devices. ?lite=1 or ?lite=0 forces it. Core counts
         are only trusted where memory is reported too (Chromium). */
      var forced = /[?&]lite=([01])/.exec(location.search), cores = n.hardwareConcurrency || 8, memory = n.deviceMemory || 8;
      if (forced ? forced[1] === "1" : (n.connection && n.connection.saveData) || ("deviceMemory" in n && (cores <= 2 || memory <= 2 || (cores <= 4 && memory <= 4)))) root.classList.add("perf-lite");
      if (forced) root.dataset.liteForced = forced[1];
    })(document.documentElement, navigator);
  </script>
`}  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#f1f2f3">
  <meta name="robots" content="${live ? robots : "noindex"}">
  <title>${esc(title)}</title>
${description ? `  <meta name="description" content="${esc(description)}">
` : ""}${quiet ? `  <meta name="referrer" content="no-referrer">
` : ""}${address ? `  <link rel="canonical" href="${esc(address)}">
  <meta property="og:title" content="${esc(social.title ?? title)}">
  <meta property="og:description" content="${esc(social.description ?? description)}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${esc(address)}">
  <meta property="og:image" content="${esc(meta.canonicalUrl + frames.preview.src)}">
  <meta property="og:image:alt" content="${esc(frames.preview.alt)}">
  <meta property="og:image:width" content="${esc(frames.preview.width)}">
  <meta property="og:image:height" content="${esc(frames.preview.height)}">
  <meta name="twitter:card" content="summary_large_image">
${schema ? `  <script type="application/ld+json">${JSON.stringify(schema).replace(/</g, "\\u003c")}</script>
` : ""}` : ""}  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='22' fill='%230c0d0e'/><rect x='14' y='30' width='44' height='28' rx='6' fill='%23f1f2f3'/><rect x='64' y='30' width='22' height='40' rx='6' fill='%23f1f2f3'/></svg>">
  <link rel="preload" href="${base}assets/fonts/satoshi-700.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${await stamp("css/frames.css")}">
  <script src="${await stamp("js/frames.js")}" defer></script>
  <script src="${await stamp("js/sound.js")}" defer></script>
${(await Promise.all(scripts.map(async name => `  <script src="${await stamp(`js/${name}.js`)}" defer></script>`))).join("\n")}${live && measure ? `
  <script>window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };</script>
  <script defer src="/_vercel/insights/script.js"></script>` : ""}
</head>
<body>
  <a class="skip" href="#main">${esc(ui.skipLink)}</a>
  <header class="bar">
    <a class="name" href="${home || "#top"}">${esc(chrome.brand.name)}</a>
    <nav class="links" aria-label="${esc(nav.label)}">${nav.links.filter(item => item.bar !== false).map(item => link(item)).join("")}</nav>
    <button class="icon sound-toggle" type="button" aria-label="${esc(nav.sound)}" aria-pressed="true">${icons.sound}</button>
    <button class="icon" type="button" data-theme-toggle aria-label="${esc(nav.theme)}" aria-pressed="false">${icons.theme}</button>
    <a class="btn" href="${esc(section("contact"))}">${esc(frames.start)}</a>
  </header>
  <nav class="dock" aria-label="${esc(nav.quickLabel)}">${nav.links.filter(item => item.phone).map(item => link(item)).join("")}</nav>

  <main id="main" tabindex="-1"${main}>
${body}  </main>

  <footer class="foot">
    <nav aria-label="${esc(frames.footer.socials)}">${chrome.socials.links.map(item => `<a href="${esc(item.href)}" ${external}>${esc(item.label)}</a>`).join("")}<a href="${esc(url(hero.ctas.secondary.href))}">${esc(frames.footer.cv)}</a></nav>
    <p class="big" aria-hidden="true">${esc(footer.name)}</p>
    <div class="fine"><span>&copy; <span data-year>${new Date().getFullYear()}</span> ${esc(footer.name)}</span><span data-visits data-template="${esc(footer.visits)}" hidden></span>${footer.legal.map(item => `<a href="${esc(url(item.href))}">${esc(item.label)}</a>`).join("")}<a href="#top">${esc(footer.backToTop)}</a></div>
  </footer>

${extra}${panel ? `  <dialog class="panel" aria-labelledby="panel-title"><button class="icon close" type="button" aria-label="${esc(wall.close)}">${icons.close}</button><div class="sheet"><div class="shot"></div><div class="info"></div></div></dialog>
` : ""}</body>
</html>
`;

  return { frames, meta, chrome, hero, contact, url, section, tile, shot, shell };
}

export async function homePage(options = {}) {
  const [{ frames, meta, chrome, hero, contact, url, section, tile, shot, shell }, work, edits, numbers, about, services, social, proof, experience, stack, notes] = await Promise.all(
    [kit(options), ...["07-work", "08-edits", "04-numbers", "03-about", "06-practice", "social", "09-proof", "05-experience", "10-stack", "notes"].map(json)]);
  const { wall } = frames;
  const portrait = hero.portrait;
  const ratios = wall.items.map(pick => pick.work ? 1.6 : 0.75);
  const wide = rowSizes(ratios, 3.9), middle = rowSizes(ratios, 2.9);
  const sizes = "(max-width: 760px) 26vw, 21vw";
  const set = kind => portrait.sources.map(source => `${url(source[kind])} ${source.width}w`).join(", ");
  const heading = id => esc(chrome.sections.find(item => item.id === id).title);

  /* Track record: the saved figures, replaced by js/live-stats.js when live ones arrive. */
  const views = numbers.items.find(item => item.live === "views");
  const shipped = work.items.filter(item => item.title && item.shipped !== false).length;
  const facts = numbers.items.filter(item => !item.live)
    .map(item => `<li><b>${item.from === "work" ? shipped : item.value}</b> ${esc(frames.track.facts[item.label])}</li>`).join("");
  const { columns, names } = social.display;
  const compact = value => {
    const [size, unit] = [[1e9, "B"], [1e6, "M"], [1e3, "K"]].find(([least]) => value >= least) ?? [1, ""];
    const share = value / size;
    return (size > 1 && share < 100 ? Math.floor(share * 10) / 10 : Math.floor(share)) + unit;
  };
  const cells = saved => ["followers", "views", "posts"].map(field =>
    `<td class="live-cell" data-field="${field}"><data class="live-value" value="${saved[field]}" title="${saved[field].toLocaleString("en")}">${compact(saved[field])}</data></td>`).join("") + '<td class="live-cell live-trend" aria-hidden="true"></td>';
  const rows = social.showPlatforms.filter(name => social.saved.platforms[name]).map(name => {
    const platform = social.platforms[name];
    return `<tr class="live-row" data-platform="${name}"><th scope="row" class="live-platform"><a class="live-platform-link" href="${esc(platform.url)}" ${external}><span class="live-name">${esc(names[name])}</span> <span class="live-handle">${esc(platform.handle)}</span></a></th>${cells(social.saved.platforms[name])}</tr>`;
  }).join("");

  const offers = frames.services.order.map(service => find(services.items, services.items.find(item => item.service === service)?.title)).map((item, index) =>
    `<li class="offer"><h3>${esc(item.title)}</h3><p>${esc(item.text)}</p><ul>${item.includes.map(line => `<li>${esc(line)}</li>`).join("")}</ul><a class="${index ? "quiet" : "btn"}" href="#contact" data-service="${esc(item.service)}">${esc(services.cta.label)}<span class="sr">: ${esc(item.title)}</span></a></li>`).join("\n        ");

  const analytics = proof.analytics.items.map(item => shot(item, { title: item.value, note: item.label, about: item.alt })).join("");
  const certificates = proof.certifications.items.map(item => shot(item, { title: item.title, note: `${item.issuer}, ${item.year}`, about: [item.caption, `${item.issuer}, ${item.year}`].filter(Boolean).join(". ") })).join("");
  const { topPosts } = social.display;

  const { shown } = frames.experience;
  const roles = experience.items.map((item, index) => `<li${index >= shown ? " data-late" : ""}><span class="when">${esc(item.period)}</span><details${index ? "" : " open"}><summary><span><b>${esc(item.role)}</b> <span>${esc(item.organization)}</span></span></summary><p>${esc(item.summary)}${item.link?.href ? ` <a href="${esc(item.link.href)}" ${external}>${esc(item.link.label)}</a>` : ""}</p></details></li>`).join("\n        ");

  const tools = stack.groups.map(group => `<section class="kit"><h3>${esc(group.label)}</h3>${group.items.map(item =>
    `<button class="tool" type="button" aria-expanded="false"><b>${esc(item.name)}</b>${item.icon ? `<img${item.mono ? ' class="mono"' : item.pale ? ' class="pale"' : ""} src="${esc(url(item.icon))}" alt="" width="36" height="36" loading="lazy" decoding="async">` : ""}<span>${esc(item.description)}</span></button>`).join("")}</section>`).join("\n        ");
  const { github } = stack;

  const note = notes.form;
  const guide = Object.fromEntries(["top", "work", "numbers", "about", "services", "proof", "experience", "stack", "notes", "contact"].map(id => [id, frames.guide[id] || chrome.guide.lines[id]]).filter(([, line]) => line));

  /* Contact: without JavaScript the form posts straight to the form service. */
  const form = contact.form;
  const first = frames.contact.frames[0].service;
  const messages = Object.fromEntries(["sending", "sent", "gmailOpened", "gmailRetry", "mobileOpened", "mobileRetry", "failed", "subject", "name", "replyTo", "service", "deadline", "message"].map(key => [key, form[key]]));
  const optionLabel = service => find(form.options.map(option => ({ ...option, title: option.value })), service).label;
  const detail = row => {
    if (row.email) return `<a href="mailto:${esc(contact.email.address)}?subject=${encodeURIComponent(contact.email.subject)}" data-email="${esc(contact.email.address)}" data-subject="${esc(contact.email.subject)}">${esc(contact.email.address)}</a>`;
    if (row.link) return `<a href="${esc(url(row.link.href))}">${esc(row.link.label)}</a>`;
    if (row.links) return row.links.map(item => `<a href="${esc(item.href)}" ${external}>${esc(item.label)}</a>`).join(" ");
    if (row.timeZone) return `<span class="contact-time" data-time-zone="${esc(row.timeZone)}" data-time-label="${esc(row.timeLabel)}">${esc(row.timeLabel)}</span>`;
    return esc(row.value);
  };

  return shell({
    title: meta.title, description: meta.description, address: meta.canonicalUrl, schema: meta.structuredData, panel: true,
    social: { title: meta.socialTitle, description: meta.socialDescription },
    scripts: ["visits", "live-stats", "contact", "sections", "notes"],
    extra: `  <aside class="site-guide" aria-label="${esc(chrome.guide.label)}" data-lines="${esc(JSON.stringify(guide))}">
    <p class="site-guide-bubble" role="status"></p>
    <button class="site-guide-bot" type="button" aria-label="${esc(chrome.guide.label)}">${bot}</button>
    <button class="site-guide-hide" type="button" aria-label="${esc(chrome.guide.hideLabel)}">${icons.close}</button>
  </aside>

`,
    body: `    <section class="hero" id="top">
      <h1><span class="sr">${esc(frames.hero.name)} </span>${frames.hero.lines.map(line => `<span class="line">${esc(line)}</span>`).join(" ")}</h1>
      <div class="say">
        <p>${esc(frames.hero.intro)}</p>
        <div class="go"><a class="btn" href="${esc(section("contact"))}">${esc(frames.start)}</a><a class="quiet" href="${esc(url(hero.ctas.secondary.href))}">${esc(hero.ctas.secondary.label)}</a></div>
      </div>
      <div class="me"><span><picture>
        <source type="image/avif" srcset="${set("avif")}" sizes="${sizes}">
        <source type="image/webp" srcset="${set("src")}" sizes="${sizes}">
        <img src="${esc(url(portrait.src))}" width="${portrait.width}" height="${portrait.height}" alt="${esc(portrait.alt)}" fetchpriority="high">
      </picture></span></div>
    </section>

    <section id="work" aria-labelledby="work-title">
      <h2 class="sr" id="work-title">${esc(wall.title)}</h2>
      <div class="tools" role="group" aria-label="${esc(wall.filterLabel)}">
        ${Object.entries(wall.filters).map(([key, label], i) => `<button class="pill" type="button" data-filter="${key}" data-said="${esc(wall.showing[key])}" aria-pressed="${i === 0}">${esc(label)}</button>`).join("")}
        <button class="pill" type="button" data-clips data-pause="${esc(wall.pause)}" data-play="${esc(wall.play)}">${icons.pause}<span>${esc(wall.pause)}</span></button>
      </div>
      <p class="sr" role="status" data-said-here></p>
      <ul class="wall rows">
      ${wall.items.map((pick, index) => tile(pick, index, { work: work.items, edits: edits.items }).replace("--vt:", `--wn:${wide[index][0]};--ws:${wide[index][1]};--mn:${middle[index][0]};--ms:${middle[index][1]};--vt:`)).join("\n      ")}
      </ul>
      <p class="more">${wall.more.map(item => `<a class="quiet" href="${esc(url(item.href))}">${esc(item.label)}</a>`).join("")}</p>
    </section>

    <section class="part track" id="numbers" aria-labelledby="track-title">
      <h2 class="sr" id="track-title">${heading("numbers")}</h2>
      <p class="say-big number" data-live="views">${esc(frames.track.views).replace("{n}", `<span class="number-figure"><span class="number-value" data-count-to="${views.value}">${views.value}</span><span class="number-suffix">${esc(views.suffix)}</span></span>`)} <span class="where">${esc(frames.track.where)}</span></p>
      <div class="live" data-live-stats>
        <p class="live-status is-documented" data-live-status><span class="live-dot" aria-hidden="true"></span><span data-live-status-text>${esc(social.display.status.documented)}</span></p>
        <table class="live-table">
          <caption class="sr">${esc(social.display.caption)}</caption>
          <thead><tr><th scope="col">${esc(columns.platform)}</th><th scope="col">${esc(columns.followers)}</th><th scope="col">${esc(columns.views)}</th><th scope="col">${esc(columns.posts)}</th><th scope="col" class="live-trend"><span class="sr">${esc(columns.trend)}</span></th></tr></thead>
          <tbody data-live-rows>${rows}</tbody>
          <tfoot><tr class="live-row live-row-total" data-platform="total"><th scope="row" class="live-platform"><span class="live-name">${esc(social.display.total)}</span></th>${cells(social.saved.total)}</tr></tfoot>
        </table>
      </div>
      <ul class="facts">${facts}</ul>
    </section>

    <section class="part about" id="about" aria-labelledby="about-title">
      <h2 class="sr" id="about-title">${heading("about")}</h2>
      <p class="say-big">${esc(about.text.replace(/\{\{|\}\}/g, ""))}</p>
    </section>

    <section class="part" id="services" aria-labelledby="services-title">
      <h2 class="title" id="services-title">${heading("services")}</h2>
      <ul class="offers">
        ${offers}
      </ul>
    </section>

    <section class="part" id="proof" aria-labelledby="proof-title">
      <h2 class="title" id="proof-title">${heading("proof")}</h2>
      <div class="tools" role="group" aria-label="${esc(frames.proof.choose)}" data-shows hidden>${["analytics", "posts", "certificates"].map((name, i) => `<button class="pill" type="button" data-show="${name}" aria-pressed="${!i}"${name === "posts" ? " hidden" : ""}>${esc(frames.proof[name])}</button>`).join("")}</div>
      <div data-shown="analytics"><h3>${esc(frames.proof.analytics)}</h3><p class="lead">${esc(proof.analytics.intro)}</p><ul class="shots">${analytics}</ul></div>
      <div data-shown="posts" data-live-posts hidden><h3>${esc(topPosts.heading)}</h3><p class="lead">${esc(topPosts.intro)}</p><ul class="posts live-posts-list"></ul></div>
      <div data-shown="certificates"><h3>${esc(frames.proof.certificates)}</h3><ul class="shots certs">${certificates}</ul><p class="after"><a class="quiet" href="${esc(proof.certifications.viewAll.href)}" ${external}>${esc(proof.certifications.viewAll.label)}</a></p></div>
    </section>

    <section class="part" id="experience" aria-labelledby="experience-title">
      <h2 class="title" id="experience-title">${heading("experience")}</h2>
      <ol class="rail">
        ${roles}
      </ol>
      <p class="after"><button class="pill" type="button" data-more-roles hidden>${esc(fill(frames.experience.more, { n: experience.items.length - shown }))}</button><a class="quiet" href="${esc(url(experience.all.href))}">${esc(experience.all.label)}</a></p>
    </section>

    <section class="part" id="stack" aria-labelledby="stack-title">
      <h2 class="title" id="stack-title">${heading("stack")}</h2>
      <div class="kits">
        ${tools}
      </div>
      <div class="github" data-snapshot="${esc(url(github.snapshot))}" data-labels="${esc(JSON.stringify({ tooltip: github.tooltip, stats: github.stats }))}">
        <div class="gh-head"><h3>${esc(github.heading)}</h3><a class="quiet" href="${esc(github.link.href)}" ${external}>${esc(github.link.label)}</a></div>
        <div class="gh-chart" hidden><div role="img" aria-label="${esc(github.graphLabel)}"><div class="gh-months"></div><div class="gh-grid"></div></div><p class="gh-said"></p></div>
      </div>
    </section>

    <section class="part" id="notes" data-section="notes" data-copy="${esc(JSON.stringify({ form: { counter: note.counter, sending: note.sending, sent: note.sent, errors: note.errors } }))}" aria-labelledby="notes-title">
      <h2 class="title" id="notes-title">${heading("notes")}</h2>
      <p class="lead">${esc(notes.intro)}</p>
      <div class="board">
      <div data-notes hidden><ul class="notes" data-notes-list aria-label="${esc(notes.listLabel)}"></ul><p data-notes-empty hidden>${esc(notes.empty)}</p></div>
      <details class="write" data-notes-fold hidden><summary>${esc(note.heading)}</summary>
        <form data-notes-form novalidate aria-label="${esc(note.heading)}">
          <label><span>${esc(note.name)}</span><input name="name" type="text" autocomplete="name" required minlength="2" maxlength="60" placeholder="${esc(note.namePlaceholder)}"></label>
          <label><span>${esc(note.role)}</span><input name="role" type="text" autocomplete="organization-title" maxlength="80" placeholder="${esc(note.rolePlaceholder)}"></label>
          <label class="all"><span>${esc(note.message)}</span><textarea name="message" rows="4" required minlength="10" maxlength="500" placeholder="${esc(note.messagePlaceholder)}"></textarea><small data-notes-counter aria-hidden="true"></small></label>
          <label class="trap" aria-hidden="true"><span>${esc(note.trap)}</span><input name="website" type="text" tabindex="-1" autocomplete="off"></label>
          <small class="all">${esc(note.rules)}</small>
          <div class="all send"><button class="btn" type="submit">${esc(note.submit)}</button><p class="brief-status" data-notes-status role="status" aria-live="polite"></p></div>
        </form>
      </details>
      </div>
    </section>

    <section class="part" id="contact" aria-labelledby="contact-title">
      <h2 class="title" id="contact-title">${esc(contact.statement)}</h2>
      <div class="talk">
        <div class="ask">
          <div class="choose" role="group" aria-labelledby="choose-title" data-choose hidden>
            <h3 id="choose-title">${esc(frames.contact.choose)}</h3>
            <div>${frames.contact.frames.map(item => `<button type="button" class="pick" data-pick="${esc(item.service)}" style="--r:${item.kind === "site" ? 1.6 : 0.75}" aria-pressed="${item.service === first}">${esc(optionLabel(item.service))}</button>`).join("")}</div>
          </div>
          <form id="project-brief" action="${esc(form.endpoint)}" method="post" aria-labelledby="form-title"
            data-endpoint="${esc(form.endpoint)}" data-key="${esc(form.accessKey)}" data-address="${esc(contact.email.address)}" data-messages="${esc(JSON.stringify(messages))}">
            <h3 id="form-title">${esc(form.heading)}</h3>
            <input type="hidden" name="access_key" value="${esc(form.accessKey)}">
            <label><span>${esc(form.name)}</span><input name="name" type="text" autocomplete="name" required></label>
            <label><span>${esc(form.replyTo)}</span><input name="email" type="email" autocomplete="email" required></label>
            <label><span>${esc(form.service)}</span><select name="service">${form.options.map(option => `<option value="${esc(option.value)}"${option.value === first ? " selected" : ""}>${esc(option.label)}</option>`).join("")}</select></label>
            <label><span>${esc(form.deadline)}</span><input name="deadline" type="text"></label>
            <label class="all"><span>${esc(form.message)}</span><textarea name="message" rows="5" required aria-describedby="message-hint"></textarea><small id="message-hint">${esc(form.messageHint)}</small></label>
            <div class="all send"><button class="btn" type="submit">${esc(form.submit)}</button><p class="brief-status" role="status" aria-live="polite"></p></div>
          </form>
        </div>
        <dl class="details">${[...contact.rows, ...contact.pair].map(row => `<div><dt>${esc(row.label)}</dt><dd>${detail(row)}</dd></div>`).join("")}${contact.booking.href ? `<div><dt></dt><dd><a href="${esc(contact.booking.href)}" ${external}>${esc(contact.booking.label)}</a></dd></div>` : ""}</dl>
      </div>
    </section>
`
  });
}

/* ---- The other pages ----------------------------------------- */

const plain = html => html.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

/* Titles, descriptions and the legal text are edited in the pages themselves. */
async function words(file) {
  const html = (await readFile(file, "utf8")).replace(/\r\n/g, "\n");
  const pick = pattern => html.match(pattern)?.[1].trim() ?? "";
  return {
    title: plain(pick(/<title>([\s\S]*?)<\/title>/)),
    description: plain(pick(/<meta name="description" content="([^"]*)"/)),
    heading: pick(/<h1[^>]*>([\s\S]*?)<\/h1>/),
    date: pick(/<p class="legal-meta">([\s\S]*?)<\/p>/),
    text: pick(/<!-- words:start -->([\s\S]*?)<!-- words:end -->/) || pick(/<p class="legal-meta">[\s\S]*?<\/p>([\s\S]*?)<\/main>/),
  };
}
const headOf = page => `    <header class="head"><h1>${esc(page.title)}</h1><p class="lead">${esc(page.intro)}</p></header>\n`;
const invite = ({ frames, section }) => `    <section class="part invite"><h2 class="title">${esc(frames.invite)}</h2><a class="btn" href="${esc(section("contact"))}">${esc(frames.start)}</a></section>\n`;
const visitLink = link => `<a class="quiet" href="${esc(link.href)}" ${external}>${esc(link.label)}</a>`;

/* Every project with its text on the page; the notes fold under one toggle. */
export async function workPage(options) {
  const [k, work, head] = await Promise.all([kit(options), json("07-work"), words("work.html")]);
  const { page, viewer } = work;
  const linked = work.items.filter(item => item.href).sort((a, b) => (b.title === viewer.defaultProject) - (a.title === viewer.defaultProject));
  const others = work.items.filter(item => !item.href);
  const tags = item => `<p class="soft"><span class="sr">Technologies used: </span>${esc(item.tags.join(", "))}</p>`;
  const project = (item, index) => `<li class="project"><a class="frame" style="--r:1.6" href="${esc(item.href)}" ${external} tabindex="-1" aria-hidden="true"><img src="${esc(k.url(item.image.src))}" alt="" width="${item.image.width}" height="${item.image.height}"${index ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async"></a>
        <div><h3>${esc(item.title)}</h3>${item.status ? `<p class="soft">${esc(item.status)}</p>` : ""}<p>${esc(item.summary)}</p>
        <a class="quiet" href="${esc(item.href)}" ${external}>${esc(item.visitLabel || viewer.visit)}<span class="sr"> (${esc(item.title)})</span></a>
        <details><summary>${esc(viewer.caseLabel)}<span class="sr">: ${esc(item.title)}</span></summary><dl class="case">${(item.caseStudy || []).map(row => `<div><dt>${esc(row.label)}</dt><dd>${esc(row.text)}</dd></div>`).join("")}</dl>${tags(item)}</details></div></li>`;
  return k.shell({
    ...head, address: "https://generosomm.dev/work.html",
    body: `${headOf(page)}    <section class="part" aria-labelledby="live-title"><h2 class="sr" id="live-title">${esc(page.liveHeading)}</h2><ul class="projects">
      ${linked.map(project).join("\n      ")}
    </ul></section>
    <section class="part" aria-labelledby="other-title"><h2 class="title" id="other-title">${esc(viewer.archiveTitle)}</h2><ul class="projects others">
      ${others.map(item => `<li class="project"><div class="frame words" style="--r:1.6"><h3>${esc(item.title)}</h3></div><div><p>${esc(item.summary)}</p>${tags(item)}</div></li>`).join("\n      ")}
    </ul></section>
${invite(k)}`
  });
}

/* Every edit as a tall frame, every AI hook as a wide one. */
export async function editsPage(options) {
  const [k, edits, head] = await Promise.all([kit(options), json("08-edits"), words("edits.html")]);
  const { page, delivery, hooks } = edits;
  const { wall } = k.frames;
  const picks = edits.items.map(item => wall.items.find(pick => pick.edit === item.title) ?? { edit: item.title });
  const hook = item => `<li class="tile" data-kind="hook" style="--r:1.778"><a href="${esc(k.url(item.video))}"><span class="frame"><img src="${esc(k.url(item.image.replace(".webp", "-wide.webp")))}" alt="${esc(k.frames.hooks[item.title])}" width="1024" height="576" loading="lazy" decoding="async"><video muted playsinline preload="none" data-src="${esc(k.url(item.preview))}" data-full="${esc(k.url(item.video))}" aria-hidden="true" tabindex="-1"></video></span>
        <span class="cap"><b>${esc(item.title)}</b> <span>${esc(item.badge)}</span></span></a>
        <template><h2 id="panel-title">${esc(item.title)}</h2><p>${esc(item.badge)}. ${esc(hooks.platform)}.</p></template></li>`;
  return k.shell({
    ...head, address: "https://generosomm.dev/edits.html", panel: true,
    body: `${headOf({ ...page, intro: k.frames.editsIntro })}    <section aria-labelledby="edits-title"><h2 class="sr" id="edits-title">${esc(page.editsHeading)}</h2>
      <div class="tools"><ul class="facts" aria-label="${esc(delivery.label)}">${delivery.items.map(item => `<li><b>${esc(item.value)}</b> ${esc(item.label.toLowerCase())}</li>`).join("")}</ul><button class="pill" type="button" data-clips data-pause="${esc(wall.pause)}" data-play="${esc(wall.play)}">${icons.pause}<span>${esc(wall.pause)}</span></button></div>
      <ul class="wall set even">
      ${picks.map((pick, index) => k.tile(pick, index, { work: [], edits: edits.items })).join("\n      ")}
      </ul>
    </section>
    <section class="part hooks" aria-labelledby="hooks-title"><h2 class="title" id="hooks-title">${esc(page.hooksHeading)}</h2><ul class="shots">
      ${hooks.items.map(hook).join("\n      ")}
    </ul></section>
${invite(k)}`
  });
}

/* Every role in full, then studies, other work and certificates. */
export async function experiencePage(options) {
  const [k, experience, proof, head] = await Promise.all([kit(options), json("05-experience"), json("09-proof"), words("experience.html")]);
  const { page } = experience;
  const { education } = page;
  const role = item => `<li><span class="when">${esc(item.period)}</span><div class="role"><h3>${esc(item.role)}</h3><p class="soft">${esc(item.organization)}</p><p>${esc(item.summary)}</p>${item.link?.href ? visitLink(item.link) : ""}</div></li>`;
  const certificate = item => {
    const cert = page.certifications.find(entry => entry.name.startsWith(item.title)) ?? { name: item.title, issuer: item.issuer, year: item.year };
    const note = `${cert.issuer}, ${cert.year}`;
    return k.shot(item, { title: cert.name, note, about: [item.caption, note].filter(Boolean).join(". ") });
  };
  return k.shell({
    ...head, address: "https://generosomm.dev/experience.html", panel: true,
    body: `${headOf(page)}    <section class="part" aria-labelledby="roles-title"><h2 class="sr" id="roles-title">${esc(page.rolesHeading)}</h2><ol class="rail">
      ${experience.items.map(role).join("\n      ")}
    </ol></section>
    <div class="part board">
      <section aria-labelledby="school-title"><h2 class="title" id="school-title">${esc(page.educationHeading)}</h2><div class="role"><h3>${esc(education.degree)}</h3><p class="soft">${esc(education.school)}<br>${esc(education.period)}</p><ul>${education.notes.map(line => `<li>${esc(line)}</li>`).join("")}</ul><p>${esc(page.languages)}</p></div></section>
      <section aria-labelledby="also-title"><h2 class="title" id="also-title">${esc(page.moreHeading)}</h2>${page.more.map(item => `<div class="role"><h3>${esc(item.role)}</h3><p class="soft">${esc(item.organization)}<br>${esc(item.period)}</p><p>${esc(item.summary)}</p></div>`).join("")}</section>
    </div>
    <section class="part" aria-labelledby="certs-title"><h2 class="title" id="certs-title">${esc(page.certificationsHeading)}</h2><ul class="shots certs">${proof.certifications.items.map(certificate).join("")}</ul><p class="after">${visitLink(proof.certifications.viewAll)}</p></section>
${invite(k)}`
  });
}

/* Privacy and terms: same words, new look. */
export async function legalPage(file, options) {
  const [k, page] = await Promise.all([kit(options), words(file)]);
  return k.shell({
    title: page.title, description: page.description, address: `https://generosomm.dev/${file}`, measure: false,
    body: `    <article class="part legal"><header><h1>${page.heading}</h1><p class="legal-meta">${page.date}</p></header><div class="prose"><!-- words:start -->
    ${page.text}
    <!-- words:end --></div></article>\n`
  });
}

/* Shown at any address, so every link starts from the top of the site. */
export async function missingPage(options) {
  const k = await kit(options);
  const { missing } = k.frames;
  return k.shell({
    title: missing.title, robots: "noindex", measure: false,
    body: `    <section class="part missing"><h1>${esc(missing.heading)}</h1><p class="lead">${esc(missing.text)}</p>
      <div class="choose"><div><a class="pick" style="--r:1.6" href="${esc(k.section("work"))}">${esc(missing.work)}</a><a class="pick" style="--r:.75" href="${esc(k.section("contact"))}">${esc(missing.contact)}</a></div></div>
      <a class="btn" href="${esc(options.home)}">${esc(missing.home)}</a></section>\n`
  });
}

/* Private approval page. It does nothing without the admin secret, which
   /api/feedback checks again on every request. */
export async function notesAdminPage(options) {
  const [k, page] = await Promise.all([kit(options), words("notes-admin.html")]);
  return k.shell({
    title: page.title, robots: "noindex, nofollow", quiet: true, measure: false, scripts: ["notes-admin"],
    body: `    <section class="part admin"><h1>${page.heading}</h1><p class="legal-meta">${page.date}</p><!-- words:start -->
    <form class="admin-key" id="admin-key"><label for="key">Admin secret</label><input id="key" name="key" type="password" autocomplete="current-password" required><button class="btn" type="submit">Load notes</button></form>
    <p class="admin-status" id="admin-status" role="status" aria-live="polite"></p>
    <ul class="admin-list" id="admin-list"></ul><!-- words:end --></section>\n`
  });
}

/* Every page of the site: where it is saved and how it is made. */
export const pages = ({ base, live, top }) => ({
  "index.html": () => homePage({ base, live }),
  "work.html": () => workPage({ base, live, home: "./" }),
  "edits.html": () => editsPage({ base, live, home: "./" }),
  "experience.html": () => experiencePage({ base, live, home: "./" }),
  "privacy.html": () => legalPage("privacy.html", { base, live, home: "./" }),
  "terms.html": () => legalPage("terms.html", { base, live, home: "./" }),
  "404.html": () => missingPage({ base: "/", live, home: top }),
  "notes-admin.html": () => notesAdminPage({ base, live, home: "./" }),
});
