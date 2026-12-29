import type {
	IExecuteFunctions,
	IHookFunctions,
	IDataObject,
	ILoadOptionsFunctions,
	JsonObject,
	IHttpRequestMethods,
	IRequestOptions,
	RequestPath,
	WithRequestTarget,
} from 'n8n-workflow';
import { NodeApiError, requestUrl } from 'n8n-workflow';

/**
 * Make an API request to HackerNews
 *
 */
export async function hackerNewsApiRequest(
	this: IHookFunctions | IExecuteFunctions | ILoadOptionsFunctions,
	method: IHttpRequestMethods,
	endpoint: RequestPath,
	qs: IDataObject,
): Promise<any> {
	const options: WithRequestTarget<IRequestOptions, 'uri'> = {
		method,
		qs,
		uri: requestUrl`http://hn.algolia.com/api/v1/${endpoint}`,
		json: true,
	};

	try {
		return await this.helpers.request(options);
	} catch (error) {
		throw new NodeApiError(this.getNode(), error as JsonObject);
	}
}

/**
 * Make an API request to HackerNews
 * and return all results
 *
 * @param {(IHookFunctions | IExecuteFunctions)} this
 */
export async function hackerNewsApiRequestAllItems(
	this: IHookFunctions | IExecuteFunctions | ILoadOptionsFunctions,
	method: IHttpRequestMethods,
	endpoint: RequestPath,
	qs: IDataObject,
): Promise<any> {
	const returnData: IDataObject[] = [];

	let responseData;
	let page = 0;

	do {
		responseData = await hackerNewsApiRequest.call(this, method, endpoint, {
			...qs,
			hitsPerPage: 100,
			// The API starts at page 0
			...(page > 0 && { page }),
		});
		returnData.push(...(responseData.hits as IDataObject[]));
		page++;
	} while (responseData.hits.length > 0 && page < (responseData.nbPages ?? 0));

	return returnData;
}
