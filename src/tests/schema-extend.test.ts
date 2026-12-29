/** `docKittyDocsSchema({ extend })`: a site's own frontmatter fields (#577). */
import { z } from 'astro/zod';
import { describe, expect, it } from 'vitest';
import { docKittyDocsSchema } from '../lib/schema.js';

const context = { image: () => z.any() } as unknown as Parameters<ReturnType<typeof docKittyDocsSchema>>[0];
const page = { title: 'A page', description: 'A page about something.' };

describe('docKittyDocsSchema extend', () => {
  it("keeps a site's field, checks it, and leaves the convention's fields in place", () => {
    const schema = docKittyDocsSchema({ extend: { team: z.enum(['docs', 'platform']) } })(context);
    expect(schema.parse({ ...page, team: 'docs' })).toMatchObject({ team: 'docs', doc_status: 'draft' });
    expect(schema.safeParse({ ...page, team: 'sales' }).success).toBe(false);
  });

  it('still drops an undeclared field', () => {
    expect(docKittyDocsSchema()(context).parse({ ...page, team: 'docs' })).not.toHaveProperty('team');
  });

  it("refuses to redefine a convention field, naming it", () => {
    expect(() => docKittyDocsSchema({ extend: { doc_status: z.number() } })).toThrow(/cannot redefine .*doc_status/);
  });
});
