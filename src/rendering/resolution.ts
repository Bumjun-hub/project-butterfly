// Avoid resizing the GPU buffer on individual stalls or during idle frames.
export function adaptiveResolution() {
  let level = 0;
  let samples = 0;
  let late = 0;
  let severe = 0;
  let stable = 0;
  function resetWindow() {
    samples = late = severe = 0;
  }
  return {
    scale(width: number, height: number, ratio: number) {
      const pixels = width * height;
      const full = Math.min(1.75, ratio, Math.sqrt(2_200_000 / pixels));
      // Keep small displays at least at CSS resolution where possible.
      const floor = Math.min(1, Math.sqrt(480_000 / pixels));
      return Math.min(full, Math.max(floor, full * 0.8 ** level));
    },
    sample(ms: number, moving: boolean) {
      const previous = level;
      if (!moving) {
        resetWindow();
        stable = level = 0;
      } else {
        samples++;
        if (ms > 25) late++;
        if (ms > 48) severe++;
        stable = ms <= 20 ? stable + ms : 0;
        if (samples >= 10) {
          if (late >= 6) level = Math.min(4, level + (severe >= 5 ? 2 : 1));
          resetWindow();
        }
        if (stable >= 3000) {
          level = Math.max(0, level - 1);
          stable = 0;
          resetWindow();
        }
      }
      return level !== previous;
    },
  };
}
