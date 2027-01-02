/**
 * Tiny ULID (https://github.com/ulid/spec): 48-bit millisecond time + 80 bits
 * of randomness, Crockford base32, 26 characters, lexicographically
 * time-ordered. `nextUlid(floor)` is monotonic: the result always sorts after
 * both the previous id this process produced and the optional `floor` (the
 * store passes the current maximum message id so cursor order stays strict
 * across processes and restarts).
 */
import { randomBytes } from 'node:crypto';

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const ULID_RE = /^[0-9A-HJKMNP-TV-Z]{26}$/;

let last = '';

function encodeTime(ms: number): string {
  let out = '';
  for (let i = 0; i < 10; i++) {
    out = ALPHABET[ms % 32] + out;
    ms = Math.floor(ms / 32);
  }
  return out;
}

function randomPart(): string {
  const bytes = randomBytes(16);
  let out = '';
  for (let i = 0; i < 16; i++) out += ALPHABET[bytes[i]! % 32];
  return out;
}

/** Increment a base32 string by one; throws on overflow (2^80 ids in one ms). */
function increment(s: string): string {
  const chars = s.split('');
  for (let i = chars.length - 1; i >= 0; i--) {
    const v = ALPHABET.indexOf(chars[i]!);
    if (v < 31) {
      chars[i] = ALPHABET[v + 1]!;
      return chars.join('');
    }
    chars[i] = '0';
  }
  throw new Error('ULID random component overflow');
}

export function nextUlid(floor?: string | null, now: number = Date.now()): string {
  let candidate = encodeTime(now) + randomPart();
  for (const bound of [last, floor ?? '']) {
    if (bound && candidate <= bound) candidate = bound.slice(0, 10) + increment(bound.slice(10));
  }
  last = candidate;
  return candidate;
}
