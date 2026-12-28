/**
 * The Operation Open Door pages (#562, #564): written into a chrome fixture build
 * as `files`, so the frozen site and its goldens stay as they are. The build
 * tests and the `open-door` Playwright dists use the same set.
 *
 *   guides/chapter-art      page art with a position, the plain decorative case
 *   guides/chapter-long     page art with alt text and a long title
 *   guides/chapter-default  `title_backdrop: true`, the site's default art
 *   guides/chapter-missing  page art that is not there: plain, with a warning
 *   guides/chapter-wide     16:9 page art: its ratio must not size the block
 *   guides/chapter-hero     page art and a hero_image, which stays in the body
 *   context/audience/reader a Persona with the field: no title block, so no backdrop
 */
const page = (slug, frontmatter, body) => [
  `docs/guides/${slug}.md`,
  `---\n${frontmatter.trim()}\n---\n\n${body.trim()}\n`,
];

const PROSE = `
## First section

The opener sets the scene, and the first section starts the reading.

## Second section

There are two headings, so the page has a table of contents.
`;

export const OPEN_DOOR_FILES = Object.fromEntries([
  page(
    'chapter-art',
    `
title: Chapter art
description: A chapter opener with page art behind the title.
doc_status: active
updated: 2026-12-28T00:00:00Z
kind: Explanation
title_backdrop:
  src: ./assets/art.png
  position: center 40%
`,
    `# Chapter art\n${PROSE}`,
  ),
  page(
    'chapter-long',
    `
title: A chapter opener whose title is long enough to wrap over several lines on every screen we test
description: Page art with alt text, so the image is not decorative here.
doc_status: draft
updated: 2026-12-28T00:00:00Z
kind: Explanation
title_backdrop:
  src: ./assets/art.png
  alt: A pale gradient with a gold sun on the right
`,
    `# A chapter opener whose title is long enough to wrap over several lines on every screen we test\n${PROSE}`,
  ),
  page(
    'chapter-default',
    `
title: Chapter default
description: A chapter opener that takes the site's default art.
doc_status: active
updated: 2026-12-28T00:00:00Z
kind: Explanation
title_backdrop: true
`,
    `# Chapter default\n${PROSE}`,
  ),
  page(
    'chapter-missing',
    `
title: Chapter missing
description: A chapter opener whose art is not there, so its title is plain.
doc_status: active
updated: 2026-12-28T00:00:00Z
kind: Explanation
title_backdrop:
  src: ./assets/not-there.png
`,
    `# Chapter missing\n${PROSE}`,
  ),
  page(
    'chapter-wide',
    `
title: Chapter wide
description: 16:9 page art, which the block crops rather than grows to.
doc_status: active
updated: 2026-12-28T00:00:00Z
kind: Explanation
title_backdrop:
  src: ./assets/wide.png
`,
    `# Chapter wide\n${PROSE}`,
  ),
  page(
    'chapter-hero',
    `
title: Chapter hero
description: Page art under a page that also has a hero image.
doc_status: active
updated: 2026-12-28T00:00:00Z
kind: Explanation
hero_image:
  src: ./assets/art.png
  alt: The hero figure
title_backdrop:
  src: ./assets/wide.png
`,
    `# Chapter hero\n${PROSE}`,
  ),
  [
    'docs/context/audience/reader.md',
    `---
title: Reader
description: Reader fixture page.
doc_status: active
updated: 2026-10-31T00:00:00Z
kind: Persona
role: Reads the fixture.
goals:
  - Understand the chrome.
title_backdrop: true
---

# Reader

The persona the audience block links to.
`,
  ],
]);

/** The default art the `open-door` dists configure: the same fixture image. */
export const OPEN_DOOR_OPTIONS = { titleBackdropAsset: './docs/guides/assets/art.png' };
