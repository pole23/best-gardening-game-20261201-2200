// A small deterministic PRNG (mulberry32) so a seed always grows the same garden.
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one entry from a {key: chance} table using `rng`. */
export function pickWeighted(rng, table) {
  let roll = rng();
  for (const [key, chance] of Object.entries(table)) {
    if ((roll -= chance) <= 0) return key;
  }
  return Object.keys(table)[0];
}
