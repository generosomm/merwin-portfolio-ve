# Two Frames redesign: plan

Phase: shelved. On 30 December 2026, after seeing Two Frames and One Frame, Merwin said the first design (the current site: `index.html` and the pages beside it) is still much better. It stays. Nothing from this plan was switched in, and the switch and `docs/OLD-FILES.md` are cancelled. Proposed next, waiting for a yes: a small calmer pass on the first design, keeping its look (social icons only on the first screen, guide speaks only when hovered or tapped, Proof one part at a time, Stack groups open on hover). Done on 30 December 2026 at Merwin's request: Selected work is a fan of desktop views instead of the 3D deck and thumbnail strip, and Universal Web Dev points to uwd.generosomm.dev, the phone menu bar sits at the top, and the pill stretches into a full-width bar while scrolling down
Approved by Merwin on 29 December 2026: blueprint
Risk: low for the pages; the existing API, sign-ins and stored data are not changed

**Decided** means Merwin chose it. **Recommended** means it is proposed here.

## Open requests, 30 December 2026

- The homepage feels overwhelming: too many things are visible on one screen. Show one thing at a time. Reference for the calm feel: lazystudio.lazyspace.cloud, not to be copied.
- Keep the SEO as it is: titles, descriptions, addresses, structured data, and the name in the main heading. Moved content stays in the page or on a page that already exists. Links to old sections keep working, including `#edits`, `#hero` and `#services`.
- Everything reacts to the mouse without being annoying. Experience opens while the mouse is on a role and closes when it leaves (built). Touch uses a tap.

Measured at 1440 by 900 on the first screen: 32 things, 19 of them clickable. The reference shows 8 and 3. Target for each screen: at most 10 things and 3 clickable.

## Goal

- Decided: the approved look in `docs/DESIGN.md`, on every page.
- Recommended: a client or recruiter sees real work on the first screen and can start a project from any point.
- Page addresses, facts, figures and forms stay as they are. No invented content.

## Homepage, in order

| Section | What it becomes | What it replaces |
| --- | --- | --- |
| First screen and work wall | As approved: 6 websites and 8 videos, filter, tap to open. Links to all projects and all edits | Name hero, 3D project deck, edits carousel |
| Track record | One large sentence with the live view total, then the live platform table with its status line, then projects, years and credentials in one row of text | Four number cards |
| About | The current text alone, at large size | Word-by-word blur effect |
| Services | One wide panel for business websites; tall panels for promotion and video editing. Each button opens Contact with that service chosen. No pictures | Three columns with 3D shapes |
| Proof | Three choices: Analytics, Top posts, Certificates. Pictures open in the same panel as the work | Screenshot carousels |
| Experience | The timeline rail, restyled. Newest three first, the rest behind one button | Same rail, old look |
| Stack | Logo tiles by group; a tap or hover shows the short description. GitHub activity below | Same tiles, old look |
| Visitor notes | Same approved notes and form | Same, old look |
| Contact | The current form, always open. Above it, "Which frame do you need?": the wide frame chooses "A business website", the tall one "Video editing". Promotion and "Something else" stay in the list | Same form, old look |
| Footer | Socials, CV, visitor count, privacy and terms | Side rail of social icons |

Menu: Work, Services, About, Proof, theme, sound and the Start a project button. Phones: Work, Services, About and Contact in the bottom bar, theme and sound at the top. Services is added to the approved preview because clients look for it.

## Other pages

- `work.html`: all projects as wide frames, including the ones with no public link. Goodness Gracious has no picture, so its title fills the frame as type.
- `edits.html`: all edits and AI hooks as frames, with the freelance and campaign counts. The AI hooks were made wide, so they use wide frames.
- `experience.html`: the full timeline, studies and certificates.
- `privacy.html`, `terms.html`, `404.html`, `notes-admin.html`: new colours and type, same words.
- New social preview picture from the new first screen.

## Kept

Live stats and saved fallbacks, visitor counter, visitor notes, contact form, theme switch, click sounds, site guide (black and white), redacted certificates, CV, analytics, `perf-lite` mode for weak devices.

## Goes away (recommended)

These change something Merwin asked for or chose earlier:

| Change | Why |
| --- | --- |
| 3D project deck | The wall shows the same projects without clicking through them |
| Loading screen | It covered the wait for live numbers. The view total now sits below the wall, so the saved number shows first and updates in place |
| About blur effect | It needs the scroll libraries and is the heaviest effect on the page |
| Side rail of social icons | Moves to the footer and Contact |
| Three typefaces | Satoshi alone, as in the approved look |
| Name in large type on the first screen | The approved headline takes its place; the name leads the menu and the intro line |
| 3D shapes in Services | The wide and tall panels take over |
| Roaming bot in Stack | The description shows on the tile itself; the docked site guide stays |

Also removed: the custom cursor and the scroll libraries (Lenis, GSAP, ScrollTrigger).

Dark mode stays. New visitors start in light mode; people who already chose a theme keep it.

## How it is built

- Stack: unchanged. Static HTML, CSS and JavaScript on Vercel, content from `data/*.json`, no new packages or accounts, no new cost.
- The build writes every section into the HTML, so text shows before scripts run and search engines can read it. Today only the first screen and a few links are in the HTML.
- New shared files: one stylesheet, one script for the wall and panel, one page renderer in `scripts/`. `live-stats.js`, `notes.js`, `visits.js` and `sound.js` are reused and adjusted only where their markup changes.
- The new pages are built in `next/`. `next/` and `design-options/` are added to `.vercelignore`, so an unfinished page can't go live even if it is committed. The current site keeps working until the switch.

| Part | Source | License and upkeep |
| --- | --- | --- |
| Panel | The browser's own `dialog` | Not needed |
| Moving frames | The browser's View Transitions; without it the wall changes at once | Not needed |
| Contact form | Current Web3Forms form | Already in use; terms not rechecked |
| Stats, notes, visitor count | Current API and Redis | Already in use |
| Typeface | Satoshi, already in the project | Already in use; see `assets/fonts/CREDITS.txt` |

**Built just for this site:** wall layout, frame chooser and gliding menu, because they carry the idea.

**Weak devices (`perf-lite`):** clips don't start by themselves, the menu is solid and stays still, and frames change without moving.

**Search:** the main heading becomes "Merwin Generoso: Websites, wide. Videos, tall." with the name hidden visually but read by search engines and screen readers. Titles, descriptions, structured data and sitemap addresses stay.

## Steps

Each step ends with something to look at and approve. Times are guesses at working time, without the reviews.

1. Shared parts, menu, first screen, wall, footer. About 25 minutes.
2. Track record, About, Services, Contact. About 25 minutes.
3. Proof, Experience, Stack, GitHub activity, Notes, site guide. About 30 minutes.
4. Work, Edits and Experience pages; the small pages; social preview. About 25 minutes.
5. Full check, switch to the new pages, then remove unused old files after a list is approved. About 30 minutes.

Total: about 2 to 2.5 hours, plus reviews.

**The switch changes:** `../` paths, the `?v=` stamps, the headers in `vercel.json`, the guide lines tied to old section names, and links to old sections such as `#edits`, which will lead to the wall. Pages in `next/` also carry `noindex`.

## Checks

- Every step: content check, all 8 test files, phone and desktop screenshots in both themes, keyboard use, automated accessibility check, no sideways scroll at 320px.
- Tests that describe the old layout are rewritten for the new one; tests for the API, forms and live stats keep their meaning.
- Forced failures: live stats down, notes down, form refused, no JavaScript, reduced motion, weak device.
- Speed: no slower than now on the same simulated phone, where the main picture shows at about 2.2 seconds.
- After the first deploy that includes them: `generosomm.dev/next/` and `/design-options/` answer 404.
- Before the switch: a real phone check by Merwin.

## Needed from Merwin

- Optional: vertical (9:16) exports of the 8 homepage edits. Without them the current square clips are cropped, as in the preview.

## How the switch is applied

1. Merwin checks the new site on a real phone.
2. Run `python .taste-skill/switch/apply.py --remove-old` from the project folder once `docs/OLD-FILES.md` is approved, or without `--remove-old` to keep the old files. It writes the new build, checks, README and hook, adds the new "This Portfolio" picture, and stops publishing the original videos and screenshots.
3. Run `npm run build`, `npm run validate` and `npm test`.
4. Delete `docs/OLD-FILES.md` and set the Phase line to 4 Launch.

`.taste-skill/` is not in Git, so do this on the same computer.
