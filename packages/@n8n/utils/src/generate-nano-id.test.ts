import { NANOID_ALPHABET } from '@n8n/constants';

import { generateNanoId } from './generate-nano-id';

describe('generateNanoId', () => {
	it('should give 16 characters from the alphabet', () => {
		const id = generateNanoId();
		expect(id).toHaveLength(16);
		expect([...id].every((character) => NANOID_ALPHABET.includes(character))).toBe(true);
	});

	it('should give different ids', () => {
		const ids = Array.from({ length: 1000 }, () => generateNanoId());
		expect(new Set(ids).size).toBe(ids.length);
	});
});
