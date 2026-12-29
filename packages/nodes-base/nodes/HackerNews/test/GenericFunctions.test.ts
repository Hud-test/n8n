import { mockDeep } from 'vitest-mock-extended';
import type { IExecuteFunctions } from 'n8n-workflow';
import { requestPath } from 'n8n-workflow';

import { hackerNewsApiRequest, hackerNewsApiRequestAllItems } from '../GenericFunctions';

describe('hackerNewsApiRequest', () => {
	it('should encode path values in the request URL', async () => {
		const context = mockDeep<IExecuteFunctions>();
		context.helpers.request.mockResolvedValue({});

		const username = 'pg/items/1?x=1';
		await hackerNewsApiRequest.call(context, 'GET', requestPath`users/${username}`, {});

		expect(context.helpers.request).toHaveBeenCalledWith(
			expect.objectContaining({
				uri: expect.objectContaining({
					value: 'http://hn.algolia.com/api/v1/users/pg%2Fitems%2F1%3Fx=1',
				}),
			}),
		);
	});
});

describe('hackerNewsApiRequestAllItems', () => {
	it('should request each page once', async () => {
		const context = mockDeep<IExecuteFunctions>();
		const pages = [
			[{ objectID: '1' }, { objectID: '2' }],
			[{ objectID: '3' }, { objectID: '4' }],
			[{ objectID: '5' }],
		];
		for (const hits of pages) {
			context.helpers.request.mockResolvedValueOnce({ hits, nbHits: 5, nbPages: 3 });
		}

		const result = await hackerNewsApiRequestAllItems.call(context, 'GET', requestPath`search?`, {
			query: 'n8n',
		});

		expect(result).toEqual(pages.flat());
		expect(context.helpers.request.mock.calls.map(([options]) => options)).toEqual([
			expect.objectContaining({ qs: { query: 'n8n', hitsPerPage: 100 } }),
			expect.objectContaining({ qs: { query: 'n8n', hitsPerPage: 100, page: 1 } }),
			expect.objectContaining({ qs: { query: 'n8n', hitsPerPage: 100, page: 2 } }),
		]);
	});

	it('should stop when there are no results', async () => {
		const context = mockDeep<IExecuteFunctions>();
		context.helpers.request.mockResolvedValue({ hits: [], nbHits: 0, nbPages: 0 });

		await expect(
			hackerNewsApiRequestAllItems.call(context, 'GET', requestPath`search?`, {}),
		).resolves.toEqual([]);
		expect(context.helpers.request).toHaveBeenCalledTimes(1);
	});
});
