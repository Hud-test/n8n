import type { IExecuteFunctions } from 'n8n-workflow';
import { mockDeep } from 'vitest-mock-extended';

import { HackerNews } from '../HackerNews.node';

describe('HackerNews Node, Get Many', () => {
	it.each([
		{ sortBy: undefined, path: 'search' },
		{ sortBy: 'relevance', path: 'search' },
		{ sortBy: 'date', path: 'search_by_date' },
	])('should use the $path endpoint when Sort By is $sortBy', async ({ sortBy, path }) => {
		const parameters: Record<string, unknown> = {
			resource: 'all',
			operation: 'getAll',
			returnAll: false,
			limit: 5,
			additionalFields: { keyword: 'n8n', sortBy },
		};
		const context = mockDeep<IExecuteFunctions>();
		context.getInputData.mockReturnValue([{ json: {} }]);
		context.getNodeParameter.mockImplementation((name: string) => parameters[name] as never);
		context.helpers.request.mockResolvedValue({ hits: [] });
		context.helpers.constructExecutionMetaData.mockReturnValue([]);

		await new HackerNews().execute.call(context);

		const [{ uri }] = context.helpers.request.mock.calls[0] as unknown as [
			{ uri: { value: string } },
		];
		expect(new URL(uri.value).pathname).toBe(`/api/v1/${path}`);
	});
});
