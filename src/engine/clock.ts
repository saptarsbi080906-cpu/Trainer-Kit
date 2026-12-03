export type ClockFrequencyHz = 1 | 10 | 100 | 1000;

export const CLOCK_FREQUENCIES: ClockFrequencyHz[] = [1, 10, 100, 1000];

export interface ClockDriver {
  start: () => void;
  stop: () => void;
  setFrequency: (hz: ClockFrequencyHz) => void;
  isRunning: () => boolean;
  destroy: () => void;
}

/**
 * Fixed-timestep requestAnimationFrame clock driver.
 * Fires `onEdge(nextHigh)` for every half-period edge so high frequencies
 * (up to 1 kHz) execute the exact number of edges without skipping counts.
 */
export function createClockDriver(
  initialHz: ClockFrequencyHz,
  onEdge: (high: boolean) => void,
): ClockDriver {
  let hz: ClockFrequencyHz = initialHz;
  let running = false;
  let high = false;
  let rafId: number | null = null;
  let lastTime = 0;
  let accumulator = 0;

  const loop = (now: number) => {
    if (!running) return;
    if (lastTime === 0) {
      lastTime = now;
    }
    const dt = Math.min(now - lastTime, 100);
    lastTime = now;
    accumulator += dt;

    const halfPeriodMs = 1000 / (2 * hz);
    // Cap edges per frame to keep UI responsive if frame stalls
    let edges = 0;
    while (accumulator >= halfPeriodMs && edges < 100) {
      accumulator -= halfPeriodMs;
      high = !high;
      onEdge(high);
      edges++;
    }

    rafId = requestAnimationFrame(loop);
  };

  return {
    start() {
      if (running) return;
      running = true;
      lastTime = 0;
      accumulator = 0;
      rafId = requestAnimationFrame(loop);
    },
    stop() {
      running = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (high) {
        high = false;
        onEdge(false);
      }
    },
    setFrequency(nextHz: ClockFrequencyHz) {
      hz = nextHz;
      accumulator = 0;
    },
    isRunning() {
      return running;
    },
    destroy() {
      running = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
  };
}
