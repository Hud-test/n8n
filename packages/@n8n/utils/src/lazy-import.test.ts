import { lazyImport } from './lazy-import';

describe('lazyImport', () => {
	it('should give the loaded module', async () => {
		const loadedModule = { answer: 42 };
		const loader = vi.fn().mockResolvedValue(loadedModule);

		await expect(lazyImport<typeof loadedModule>(loader)).resolves.toBe(loadedModule);
		expect(loader).toHaveBeenCalledTimes(1);
	});

	it('should reject when the module does not load', async () => {
		await expect(
			lazyImport(async () => await Promise.reject(new Error('Not found'))),
		).rejects.toThrow('Not found');
	});
});
