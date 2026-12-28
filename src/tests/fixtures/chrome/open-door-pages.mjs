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
 *   guides/tables           a stacked descriptive table, an unmarked comparison matrix,
 *                           a wide table, and a marker that marks nothing
 *   guides/tables-mdx       the MDX form of the marker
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
  page(
    'tables',
    `
title: Tables
description: Every table scrolls in a labelled region; the marked one stacks on a narrow column.
doc_status: active
updated: 2026-12-28T00:00:00Z
kind: Reference
`,
    `# Tables\n\n## Fields

<!-- dk-table: stack -->
| Field | Required | Meaning |
| --- | --- | --- |
| \`title\` | yes | The page title, shown as its heading and in search results. |
| \`doc_status\` | yes | Where the page is in its life: draft, active, deprecated or superseded. |
| \`title_backdrop\` | no | Decorative art behind the title, from the page or the site. |

## Comparison

| Feature | Plain | Backdrop | Hero |
| --- | --- | --- | --- |
| One H1 | yes | yes | yes |
| Share image | no | no | yes |

## Wide

| A | B | C | D | E | F | G | H | I | J |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| a_long_cell_value_a | b_long_cell_value_b | c_long_cell_value_c | d_long_cell_value_d | e_long_cell_value_e | f_long_cell_value_f | g_long_cell_value_g | h_long_cell_value_h | i_long_cell_value_i | j_long_cell_value_j |

<!-- dk-table: stack -->

This paragraph follows a marker, so the marker marks nothing.
`,
  ),
  [
    'docs/guides/tables-mdx.mdx',
    `---
title: Tables in MDX
description: The stack marker written as an MDX expression comment.
doc_status: active
updated: 2026-12-28T00:00:00Z
kind: Reference
---

## Fields

{/* dk-table: stack */}
| Field | Meaning |
| --- | --- |
| \`title\` | The page title |
`,
  ],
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
