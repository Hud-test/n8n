import type { IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';
import { mock } from 'vitest-mock-extended';

import { calculateDelay, MAX_DELAY_MS } from '../delay';
import { DebugHelper } from '../DebugHelper.node';

describe('calculateDelay', () => {
	it.each([
		{ base: 100, jitter: 0, random: 0.5, expected: 100 },
		{ base: 100, jitter: 50, random: 0.5, expected: 125 },
		{ base: -100, jitter: -50, random: 0.5, expected: 0 },
		{ base: MAX_DELAY_MS, jitter: 1000, random: 0.5, expected: MAX_DELAY_MS },
	])('gives $expected for $base and $jitter', ({ base, jitter, random, expected }) => {
		expect(calculateDelay(base, jitter, () => random)).toBe(expected);
	});
});

describe('DebugHelper delay category', () => {
	const items: INodeExecutionData[] = [{ json: { id: 1 } }, { json: { id: 2 } }];

	function createContext(delayMs: number, signal?: AbortSignal) {
		const parameters: Record<string, unknown> = { category: 'delay', delayMs, delayJitterMs: 0 };
		const context = mock<IExecuteFunctions>();
		context.getInputData.mockReturnValue(items);
		context.getNodeParameter.mockImplementation((name: string) => parameters[name] as never);
		context.getExecutionCancelSignal.mockReturnValue(signal);
		return context;
	}

	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('waits once and passes the input through', async () => {
		const onDone = vi.fn();
		const result = new DebugHelper().execute.call(createContext(2000));
		void result.then(onDone);

		await vi.advanceTimersByTimeAsync(1999);
		expect(onDone).not.toHaveBeenCalled();

		await vi.advanceTimersByTimeAsync(1);
		await expect(result).resolves.toEqual([items]);
	});

	it('stops when the execution is cancelled', async () => {
		const controller = new AbortController();
		const result = new DebugHelper().execute.call(createContext(2000, controller.signal));
		controller.abort(new Error('cancelled'));

		await expect(result).rejects.toThrow('cancelled');
	});
});
