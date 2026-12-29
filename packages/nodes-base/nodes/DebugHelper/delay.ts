export const MAX_DELAY_MS = 300_000;

/** The base delay plus a random part of the jitter, between zero and `MAX_DELAY_MS`. */
export function calculateDelay(baseMs: number, jitterMs: number, random = Math.random): number {
	const delay = Math.max(0, baseMs) + Math.max(0, jitterMs) * random();
	return Math.min(delay, MAX_DELAY_MS);
}
