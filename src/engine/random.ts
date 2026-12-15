export function isUint32(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= 0xffff_ffff;
}

/** Mulberry32. Persist the next state, not the mixed output. Zero is a valid seed. */
export function draw(state: number): { state: number; value: number } {
  if (!isUint32(state)) throw new RangeError("Expected a uint32 random state");

  const next = (state + 0x6d2b79f5) >>> 0;
  let bits = Math.imul(next ^ (next >>> 15), next | 1);
  bits ^= bits + Math.imul(bits ^ (bits >>> 7), bits | 61);
  return { state: next, value: ((bits ^ (bits >>> 14)) >>> 0) / 2 ** 32 };
}
