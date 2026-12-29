export const MAX_CPU_LOAD_MS = 30_000;

const ITERATIONS_PER_CHECK = 10_000;

/**
 * Blocks the event loop with calculations for `durationMs`, `MAX_CPU_LOAD_MS` at most.
 * Returns the number of iterations.
 */
export function burnCpu(durationMs: number): number {
	const end = performance.now() + Math.min(durationMs, MAX_CPU_LOAD_MS);
	let iterations = 0;
	let value = 0;
	while (performance.now() < end) {
		for (let i = 0; i < ITERATIONS_PER_CHECK; i++) {
			value = Math.sqrt(value + i);
		}
		iterations += ITERATIONS_PER_CHECK;
	}
	return iterations;
}
