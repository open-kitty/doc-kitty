import { describe, expect, it } from 'vitest';
import { hostAllowed } from '../src/http.js';
import { renderMarkdown } from '../src/markdown.js';
import { nextUlid, ULID_RE } from '../src/ulid.js';
import { validateRefs } from '../src/store.js';

describe('ulid', () => {
  it('is 26 Crockford chars and strictly increasing within a millisecond', () => {
    const ids = Array.from({ length: 1000 }, () => nextUlid(null, 1_700_000_000_000));
    for (const id of ids) expect(id).toMatch(ULID_RE);
    expect([...ids].sort()).toEqual(ids);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('sorts after a floor from the future', () => {
    const floor = nextUlid(null, Date.now() + 60_000);
    expect(nextUlid(floor) > floor).toBe(true);
  });
});

describe('markdown sanitisation', () => {
  const vectors: [string, RegExp][] = [
    ['<script>alert(1)</script>', /<script/i],
    ['<img src=x onerror=alert(1)>', /<img/i],
    ['[x](javascript:alert(1))', /href="javascript/i],
    ['[x](JaVaScRiPt:alert(1))', /href="javascript/i],
    ['[x](data:text/html;base64,PHNjcmlwdD4=)', /href="data:/i],
    ['[x](vbscript:msgbox)', /href="vbscript/i],
    ['![remote](https://evil.example/pixel.png)', /<img/i],
    ['<a href="https://x" onclick="y">x</a>', /onclick="y"/i],
    ['<iframe src="https://x"></iframe>', /<iframe/i],
    ['[x](https://ok.example/"onmouseover="alert(1))', /" onmouseover=/i],
  ];
  it.each(vectors)('neutralises %s', (src, bad) => {
    expect(renderMarkdown(src)).not.toMatch(bad);
  });
  it('keeps safe links with rel and renders basic Markdown', () => {
    const out = renderMarkdown('**hi** [docs](https://example.org) and mailto:a@b.c');
    expect(out).toContain('<strong>hi</strong>');
    expect(out).toContain('href="https://example.org" rel="noopener nofollow ugc"');
  });
});

describe('host guard', () => {
  it.each(['127.0.0.1:47800', 'localhost', 'LOCALHOST:1', '[::1]:47800'])('allows %s', (h) => expect(hostAllowed(h)).toBe(true));
  it.each([undefined, '', 'evil.example', 'evil.example:47800', '127.0.0.1.evil.example', 'localhost.evil'])('refuses %s', (h) =>
    expect(hostAllowed(h)).toBe(false),
  );
});

describe('refs', () => {
  it('accepts the four kinds and rejects others', () => {
    expect(validateRefs([{ kind: 'url', value: 'https://x' }])).toHaveLength(1);
    expect(() => validateRefs([{ kind: 'blob', value: 'x' }])).toThrow();
    expect(() => validateRefs('x')).toThrow();
  });
});
