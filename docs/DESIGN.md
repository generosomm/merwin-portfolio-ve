# Two Frames: design record

Not in use: this look was shelved on 30 December 2026. The site keeps its first design.

Approved 29 December 2026. The reference is `design-options/picked.html`. It replaces the look of the current site once the new pages are built. Changes to anything here are a design decision: ask first.

## Idea

Everything Merwin makes fits one of two frames. Websites are wide (16:10), videos are tall (3:4). The frames share a height in each row, so every row fills the full width. The portrait stands in a tall frame too, and the head breaks its top edge.

Headline: "Websites, wide. Videos, tall."

## Colour

| Role | Light (default) | Dark |
| --- | --- | --- |
| Page | `#f1f2f3` | `#121315` |
| Text | `#0c0d0e` | `#f1f2f3` |
| Second text | `#5a5e63` | `#a9adb2` |
| Surface: filter buttons, detail panel | `#ffffff` | `#202225` |
| Behind pictures and the portrait | `#d3d6da` | `#4a4e54` |
| Hairline inside a picture's edge | 8% black | 14% white |

The interface is black, white and grey only. Colour comes from the work. The portrait stays in full colour.

## Type

Satoshi 400, 500 and 700, self-hosted.

| Use | Size | Weight | Line height | Tracking |
| --- | --- | --- | --- | --- |
| Headline | 8.1vw, up to 118px; 11.9vw on phones | 700 | 0.96 | -0.04em |
| Panel heading | 32px; 27px on phones | 700 | 1.08 | -0.025em |
| Section heading | 4.6vw, 34 to 67px | 700 | 1.02 | -0.03em |
| View total | Same as the headline | 700 | 0.96 | -0.04em |
| About statement | 36px; 24px on phones | 700 | 1.2 | -0.02em |
| Intro line | 20px; 17px on phones | 400 | 1.45 | 0 |
| Body | 17px | 400 | 1.5 | 0 |
| Role in the timeline | 22px; 19px on phones | 700 | 1.3 | -0.015em |
| Caption | 17px title, 16px detail | 700, 400 | 1.35 | 0 |

No small labels above headings and no section numbers.

## Space and shape

- Page edge 32px; 16px on phones. Gap between frames 16px; 10px on phones.
- Frames and panels 20px corners; 16px on phones. Pictures and rows inside a panel 12px. Buttons and the menu are fully round.
- Phone layout starts at 760px wide.

## Parts

- **Main button:** text colour filled, 48px tall. One per view. Second action is an underlined link.
- **Service panels:** one wide panel in the text colour, two tall ones in the surface colour. Only the wide one has the filled button.
- **Form:** surface panel, 48px fields with a visible outline, labels above. Two frames choose the service and stay in step with the list.
- **Numbers table:** one surface row per platform; the total has no fill. The trend column shows only when there is a trend.
- **Phones:** Track record, About and Services are centred; the table and form keep their alignment.
- **Filter button:** surface filled, 44px tall; the chosen one is filled with the text colour.
- **Frame:** picture, then the title or view count, then one short grey detail. A phone row holds one wide or two tall frames.
- **Detail panel:** centred on desktop, a sheet from the bottom on phones. Summary and main link stay visible; Challenge, My role and Approach open with a tap. Closes with the button, Escape, a tap outside or the phone's Back button.
- **Menu:** soft glass, floating at the top on desktop and at the bottom on phones. Glass is used on the menu only, 76% solid with a 20px blur, and turns solid when the visitor asks for less transparency or more contrast.
- **Focus:** 3px outline in the text colour, 3px away.

## Motion

- Pressing a button scales it to 0.97 in 0.16s.
- Choosing a filter moves the frames to their new places in 0.45s. Tapping a frame grows it into its panel, and closing returns it.
- Clips play muted only while on screen, start one second in because several edits open on a white flash, and always have a pause button. In the panel the whole clip plays from its start, with the browser's own controls. They don't autoplay for reduced motion or data saving.
- With reduced motion, nothing moves.
- Menu on scroll, desktop: glides to the edges. It floats at first, widens to the window edges on a fast scroll down, and floats again on scrolling up 12px or reaching the top. The phone bar stays still. With reduced motion it never moves.

## Lower homepage

- Proof: three filter buttons. Pictures keep their full shape and open in the same panel as the work. "Top posts" only shows while the live stats answer.
- Experience: a timeline, three roles first, the rest behind one button. With a mouse every role is closed until the pointer is on it, then closes when the pointer leaves; the list keeps the room so nothing below moves. On touch the first role starts open and a tap opens or closes one.
- Stack: one tile per tool, the group name in a tile's place. Hover, tap or keyboard focus shows the description on the tile; a tool without a logo always shows it on wide screens. Phones use smaller tiles that open to full width. Logos keep their colours.
- GitHub activity: one square per day, darker means busier (lighter in dark mode).
- Site guide: bottom right, above the menu on phones, in the page's own black and white. It speaks once per section and hides while a form is being filled in.

## Other pages

- Every page shares the homepage's bar, menu, footer and panel, from `scripts/frames-page.mjs`.
- Work: every project as a wide frame with its text beside or under it, notes folded under "Behind the build". The first and last project take a full row. Projects with no public link use their title as the frame.
- Edits: tall frames for edits, wide frames for AI hooks. Both open in the panel.
- Experience: the full timeline, then studies, other work and the redacted certificates.
- Privacy and terms take their words from `privacy.html` and `terms.html`, so the text is edited there.
- The missing page uses addresses from the top of the site, because it can appear anywhere. The notes approval page has no inline scripts, because its security header blocks them.
- Social preview: `assets/images/social-preview-2026-12.jpg`, set in `data/frames.json`.
