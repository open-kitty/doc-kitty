/**
 * `scaffold --preset operating-model` in a REAL BUILD (#451). A fixture site
 * gets a root index, then the preset, written by the real script. The site
 * builds, and every folder the preset writes into has a landing page: no
 * section is left without one (`operations/`, `operations/runbooks/` and
 * `operating-model/roles/` had none before #451). The tree holds one incident
 * runbook, `operations/runbooks/incident-response.md`, even after the default
 * tree is scaffolded over it.
 *
 * The preset's pages are drafts, so the build publishes drafts
 * (`DK_PUBLISH_DRAFTS=on`). Like the other build suites, the site lives in
 * `example/` so the toolkit, Astro and Starlight resolve as for an adopter,
 * with its own `dist/` and content cache, and is removed afterwards
 * (git-ignored in case a run dies).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { stripVTControlCharacters } from 'node:util';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SITE = path.join(REPO_ROOT, 'example', '.dk-test-om-preset');
const ASTRO_BIN = path.join(REPO_ROOT, 'example', 'node_modules', 'astro', 'bin', 'astro.mjs');
const SCRIPTS = path.join(REPO_ROOT, 'src', 'scripts');

const FILES: Record<string, string> = {
  'astro.config.mjs': `import { defineConfig } from 'astro/config';
import { defineDocKittyIntegrations } from '@open-kitty/doc-toolkit/config';
export default defineConfig({
  site: 'https://example.test',
  integrations: defineDocKittyIntegrations({ title: 'Preset fixture' }),
});
`,
  'src/content.config.ts': `import { defineCollection } from 'astro:content';
import { docKittyDocsLoader, docKittyDocsSchema } from '@open-kitty/doc-toolkit/schema';
export const collections = { docs: defineCollection({ loader: docKittyDocsLoader({ base: 'docs' }), schema: docKittyDocsSchema() }) };
`,
  'docs/README.md': `---
title: Preset fixture
description: The root index of the operating-model preset build fixture.
doc_status: active
updated: 2026-12-21T00:00:00Z
kind: Hub
okf_version: "0.2"
---

# Preset fixture
`,
};

function run(args: string[], extraEnv: NodeJS.ProcessEnv = {}) {
  const env: NodeJS.ProcessEnv = { ...process.env, CI: '', ...extraEnv };
  // Vitest's env carries `BASE_URL`, which would override the child's `base`.
  delete env.BASE_URL;
  const r = spawnSync(process.execPath, args, { cwd: SITE, encoding: 'utf8', env });
  return { status: r.status, output: stripVTControlCharacters(`${r.stdout}\n${r.stderr}`) };
}

/** Every folder under `dir` that holds a page, relative to it. */
function pageFolders(dir: string, rel = ''): string[] {
  const entries = readdirSync(path.join(dir, rel), { withFileTypes: true });
  const here = entries.some((e) => e.isFile() && e.name.endsWith('.md')) && rel !== '' ? [rel] : [];
  return [...here, ...entries.filter((e) => e.isDirectory()).flatMap((e) => pageFolders(dir, path.posix.join(rel, e.name)))];
}

beforeAll(() => {
  rmSync(SITE, { recursive: true, force: true });
  for (const [rel, contents] of Object.entries(FILES)) {
    const abs = path.join(SITE, rel);
    mkdirSync(path.dirname(abs), { recursive: true });
    writeFileSync(abs, contents);
  }
});
afterAll(() => rmSync(SITE, { recursive: true, force: true }));

describe('scaffold --preset operating-model in a real build (#451)', () => {
  it(
    'every folder the preset writes has a landing page, and the site builds with one incident runbook',
    () => {
      const preset = run([path.join(SCRIPTS, 'scaffold.mjs'), 'docs', '--preset', 'operating-model']);
      expect(preset.status, preset.output).toBe(0);
      const docs = path.join(SITE, 'docs');
      const folders = pageFolders(docs);
      // Positive control: the preset writes into these folders.
      expect(folders).toEqual(expect.arrayContaining(['operating-model', 'operating-model/roles', 'operations', 'operations/runbooks']));
      for (const folder of folders) {
        expect(existsSync(path.join(docs, folder, 'README.md')), `${folder}/ has a section index`).toBe(true);
      }

      // The default tree over it adds no second incident runbook.
      const tree = run([path.join(SCRIPTS, 'scaffold.mjs'), 'docs', '--sections', 'operations']);
      expect(tree.status, tree.output).toBe(0);
      const runbooks = readdirSync(path.join(docs, 'operations', 'runbooks')).filter((f) => /incident/.test(f));
      expect(runbooks).toEqual(['incident-response.md']);

      const gate = run([path.join(SCRIPTS, 'validate-frontmatter.mjs'), 'docs']);
      expect(gate.status, gate.output).toBe(0);

      const build = run([ASTRO_BIN, 'build'], { DK_PUBLISH_DRAFTS: 'on' });
      expect(build.status, build.output).toBe(0);
      const dist = path.join(SITE, 'dist');
      for (const folder of pageFolders(docs)) {
        expect(existsSync(path.join(dist, folder, 'index.html')), `built a landing page for ${folder}/`).toBe(true);
      }
    },
    240_000,
  );
});
