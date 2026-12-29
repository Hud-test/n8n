import { assert } from './assert';

describe('assert', () => {
	it.each([true, 1, 'text', {}])('should accept %s', (condition) => {
		expect(() => assert(condition)).not.toThrow();
	});

	it.each([false, 0, '', null, undefined])('should throw on %s', (condition) => {
		expect(() => assert(condition)).toThrow('Assertion failed');
	});

	it('should use the message', () => {
		expect(() => assert(false, 'No workflow')).toThrow('No workflow');
	});
});
