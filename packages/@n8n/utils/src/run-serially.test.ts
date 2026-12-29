import { createDeferredPromise } from './promise/deferred-promise';
import { runSerially } from './run-serially';

describe('runSerially', () => {
	it('should run work with the same key in order', async () => {
		const pending = new Map<string, Promise<unknown>>();
		const gate = createDeferredPromise();
		const log: string[] = [];

		const first = runSerially(pending, 'key', async () => {
			log.push('first starts');
			await gate.promise;
			log.push('first ends');
		});
		const second = runSerially(pending, 'key', async () => {
			log.push('second starts');
		});

		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(log).toEqual(['first starts']);

		gate.resolve();
		await Promise.all([first, second]);
		expect(log).toEqual(['first starts', 'first ends', 'second starts']);
	});

	it('should not make work with another key wait', async () => {
		const pending = new Map<string, Promise<unknown>>();
		const gate = createDeferredPromise();
		const blocked = runSerially(pending, 'a', async () => await gate.promise);

		await expect(runSerially(pending, 'b', async () => 'done')).resolves.toBe('done');

		gate.resolve();
		await blocked;
	});

	it('should run later work after a failure', async () => {
		const pending = new Map<string, Promise<unknown>>();
		const failing = runSerially(pending, 'key', async () => {
			throw new Error('Failed');
		});
		const next = runSerially(pending, 'key', async () => 'done');

		await expect(failing).rejects.toThrow('Failed');
		await expect(next).resolves.toBe('done');
	});

	it('should remove the key when the work ends', async () => {
		const pending = new Map<string, Promise<unknown>>();
		const run = runSerially(pending, 'key', async () => 'done');
		expect(pending.has('key')).toBe(true);

		await run;
		expect(pending.size).toBe(0);
	});
});
