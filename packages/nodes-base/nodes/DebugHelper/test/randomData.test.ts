import { setSeed } from 'minifaker';

import { generateCompany, generateDate, generatePhoneNumber } from '../randomData';

describe('DebugHelper random data', () => {
	it('generates a company', () => {
		const { name, industry, employees } = generateCompany();
		expect(name).toMatch(/^.+ (Inc|LLC|Ltd|GmbH|Group)$/);
		expect(industry).toEqual(expect.any(String));
		expect(employees).toBeGreaterThanOrEqual(1);
		expect(employees).toBeLessThanOrEqual(10000);
	});

	it('generates a date in the last year', () => {
		const time = Date.parse(generateDate().date);
		expect(time).toBeLessThanOrEqual(Date.now());
		expect(time).toBeGreaterThan(Date.now() - 366 * 24 * 60 * 60 * 1000);
	});

	it('generates a phone number from the fictional range', () => {
		for (let i = 0; i < 50; i++) {
			expect(generatePhoneNumber().phoneNumber).toMatch(/^\+1-\d{3}-555-01\d{2}$/);
		}
	});

	it('gives the same data for the same seed', () => {
		const generate = () => {
			setSeed('seed');
			return [generateCompany(), generatePhoneNumber()];
		};
		expect(generate()).toEqual(generate());
	});
});
