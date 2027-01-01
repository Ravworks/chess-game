/**
 * Random numbers from 0 up to but not including 1, always the same ones for the same
 * seed, so that a game can be repeated. The seed is a whole number from 0 up to
 * 4294967295 (32 bits).
 *
 * This is the well-known "mulberry32": it adds a fixed step to a 32-bit number, and
 * mixes the bits of the result.
 */
export function createRandom(seed: number): () => number {
  let current = seed
  return () => {
    current = (current + 0x6d2b79f5) | 0
    let bits = current
    bits = Math.imul(bits ^ (bits >>> 15), bits | 1)
    bits ^= bits + Math.imul(bits ^ (bits >>> 7), bits | 61)
    return ((bits ^ (bits >>> 14)) >>> 0) / 2 ** 32
  }
}
