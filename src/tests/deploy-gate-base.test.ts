/**
 * The deploy path gate diffs from the last successful Pages deployment (#276),
 * pinned on deploy.yml. The decision itself is tested offline in
 * .github/scripts/deploy-base.test.mjs, on a real git history.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { parse } from 'yaml';

type Step = { id?: string; if?: string; run?: string; uses?: string; with?: Record<string, unknown> };
type Job = { if?: string; permissions?: Record<string, string>; outputs?: Record<string, string>; steps: Step[] };
const deploy = parse(
  readFileSync(fileURLToPath(new URL('../../.github/workflows/deploy.yml', import.meta.url)), 'utf8'),
) as { jobs: Record<string, Job> };

describe('the deploy path gate base (#276)', () => {
  const detect = deploy.jobs['detect-changes'];
  const filter = detect.steps.find((s) => s.id === 'filter');
  const base = detect.steps.find((s) => s.id === 'base');

  it('reads the last deployed SHA before filtering, with full history and deployments: read', () => {
    expect(base?.run).toContain('.github/scripts/deploy-base.mjs');
    expect(detect.steps.indexOf(base!)).toBeLessThan(detect.steps.indexOf(filter!));
    expect(detect.steps[0].with?.['fetch-depth']).toBe(0);
    expect(detect.permissions?.deployments).toBe('read');
  });

  it('diffs from that SHA to this commit, not from event.before', () => {
    expect(filter?.with?.base).toBe('${{ steps.base.outputs.base }}');
    expect(filter?.with?.ref).toBe('${{ github.sha }}');
  });

  it('builds when the base is unknown (force), as on a manual dispatch', () => {
    expect(detect.outputs?.force).toBe('${{ steps.base.outputs.force }}');
    expect(filter?.if).toContain("steps.base.outputs.force != 'true'");
    expect(deploy.jobs.build.if).toContain("needs.detect-changes.outputs.force == 'true'");
  });
});
