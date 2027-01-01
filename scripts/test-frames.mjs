import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { homePage, pages } from "./frames-page.mjs";

/* The built page matches its data, and everything it points to exists. */
const page = (await readFile("next/index.html", "utf8")).replace(/\r\n/g, "\n");
const ageless = html => html.replace(/(data-year>)\d{4}/g, "$1");
assert.equal(ageless(page), ageless(await homePage({ base: "../", live: false })), "next/index.html is stale; run npm run build:next");

const { wall } = JSON.parse(await readFile("data/frames.json", "utf8"));
assert.equal(page.match(/<li class="tile" data-kind/g).length, wall.items.length, "every chosen frame is on the wall");
assert.equal(page.match(/<h1/g).length, 1);
assert.match(page, /<h1><span class="sr">Merwin Generoso: <\/span>/, "the main heading keeps the name");
assert.match(page, /name="robots" content="noindex"/, "unfinished pages stay out of search");
assert.match(await homePage(), /name="robots" content="index, follow"/, "the published page can be found");
assert.doesNotMatch(page, /undefined|\[object Object\]|NaN/);
assert.match(await readFile(".vercelignore", "utf8"), /^next\r?$/m, "unfinished pages are never published");

/* Every service button and frame matches a choice in the form. */
const options = [...page.matchAll(/<option value="(\w+)"/g)].map(match => match[1]);
const chosen = [...page.matchAll(/data-(?:service|pick)="(\w+)"/g)].map(match => match[1]);
assert.equal(chosen.length, 5);
for (const service of chosen) assert.ok(options.includes(service), service);
assert.match(page, /<form id="project-brief" action="https:\/\/[^"]+" method="post"/, "without JavaScript the form never puts details in the address");
assert.doesNotMatch(page, /Ã|â€|\{\{/, "no garbled text");

/* Certificates come only from the redacted folder files, never revenue screenshots. */
assert.doesNotMatch(page, /revenue\.(?:png|webp)|private-certificates/);
assert.equal(page.match(/<li class="tile" data-proof/g).length, 9);
assert.equal(page.match(/class="tool"/g).length, 43);
for (const line of Object.keys(JSON.parse(page.match(/data-lines="([^"]+)"/)[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")))) assert.ok(page.includes(`id="${line}"`), `guide line for ${line}`);

/* The other pages match their data, and everything they point to exists. */
const others = Object.entries(pages({ base: "../", live: false, top: "/next/" })).filter(([file]) => file !== "index.html");
assert.equal(others.length, 7);
const text = html => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
for (const [file, make] of others) {
  const html = (await readFile(`next/${file}`, "utf8")).replace(/\r\n/g, "\n");
  assert.equal(ageless(html), ageless(await make()), `next/${file} is stale; run npm run build:next`);
  assert.equal(html.match(/<h1/g).length, 1, file);
  assert.match(html, /name="robots" content="noindex"/, file);
  assert.doesNotMatch(html, /undefined|\[object Object\]|NaN|Ã|â€|\{\{|revenue\.(?:png|webp)|private-certificates/, file);
  for (const [, path] of html.matchAll(/(?:href|src|data-src|data-full)="((?:\.\.\/|\.\/|\/)[^"#?]*)/g)) {
    const real = path.startsWith("../") ? path.slice(3) : path.startsWith("./") ? `next/${path.slice(2)}` : path.slice(1);
    await access(real || "next/index.html");
  }
  for (const [, id] of html.matchAll(/href="(?:\.\/|\/next\/)#([\w-]+)"/g)) assert.ok(page.includes(`id="${id}"`), `${file}: #${id} exists on the homepage`);
}
const live = pages({ base: "", live: true, top: "/" });
for (const file of ["privacy.html", "terms.html"]) {
  const current = text((await readFile(file, "utf8")).split("<h1")[1].split("</main>")[0]);
  assert.equal(text((await live[file]()).split("<h1")[1].split("</article>")[0]), current, `${file} keeps its words`);
}
assert.match(await live["404.html"](), /href="\/css\/frames\.css/, "the missing page works at any address");
assert.match(await live["404.html"](), /content="noindex"/);
const admin = await live["notes-admin.html"]();
assert.match(admin, /content="noindex, nofollow"/);
assert.doesNotMatch(admin, /<script>/, "the approval page's security header blocks inline scripts");
for (const file of ["work.html", "edits.html", "experience.html"]) assert.match(await live[file](), new RegExp(`rel="canonical" href="https://generosomm.dev/${file}"`));
const { items: projects } = JSON.parse(await readFile("data/07-work.json", "utf8"));
const work = await live["work.html"]();
assert.equal(work.match(/<li class="project"/g).length, projects.length, "every project is listed");

const local = [...page.matchAll(/(?:href|src|data-src)="(\.\.\/[^"#?]+)/g), ...page.matchAll(/(\.\.\/\S+) \d+w/g)].map(match => match[1]);
assert.ok(local.length > 30);
for (const file of new Set(local)) await access(file.slice(3));
for (const [, id] of page.matchAll(/href="#([\w-]+)"/g)) assert.ok(page.includes(`id="${id}"`), `#${id} exists on the page`);

console.log("Two Frames page checks passed.");
