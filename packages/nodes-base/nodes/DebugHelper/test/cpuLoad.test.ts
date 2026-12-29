import type { IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';
import { mock } from 'vitest-mock-extended';

import { burnCpu, MAX_CPU_LOAD_MS } from '../cpuLoad';
import { DebugHelper } from '../DebugHelper.node';

describe('burnCpu', () => {
	it('blocks for the duration', () => {
		const start = performance.now();
		expect(burnCpu(20)).toBeGreaterThan(0);
		expect(performance.now() - start).toBeGreaterThanOrEqual(20);
	});

	it.each([0, -5])('does nothing for %d ms', (duration) => {
		expect(burnCpu(duration)).toBe(0);
	});

	it('stops at the maximum duration', () => {
		const now = vi.spyOn(performance, 'now');
		now.mockReturnValueOnce(0).mockReturnValueOnce(MAX_CPU_LOAD_MS);
		expect(burnCpu(MAX_CPU_LOAD_MS * 10)).toBe(0);
		now.mockRestore();
	});
});

describe('DebugHelper CPU load category', () => {
	it('passes the input through', async () => {
		const items: INodeExecutionData[] = [{ json: { id: 1 } }];
		const parameters: Record<string, unknown> = { category: 'cpu', cpuDurationMs: 1 };
		const context = mock<IExecuteFunctions>();
		context.getInputData.mockReturnValue(items);
		context.getNodeParameter.mockImplementation((name: string) => parameters[name] as never);

		await expect(new DebugHelper().execute.call(context)).resolves.toEqual([items]);
	});
});
