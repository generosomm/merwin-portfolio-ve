import { mkdir, writeFile } from "node:fs/promises";
import { pages } from "./frames-page.mjs";

/* The redesign is built here until it replaces the current site.
   next/ is listed in .vercelignore, so it is never published. */
await mkdir("next", { recursive: true });
const all = Object.entries(pages({ base: "../", live: false, top: "/next/" }));
await Promise.all(all.map(async ([file, make]) => writeFile(`next/${file}`, await make())));
console.log(`Built ${all.length} pages in next/`);
