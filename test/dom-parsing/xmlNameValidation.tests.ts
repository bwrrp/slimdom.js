import * as slimdom from '../../src/index';

describe('XML name validation', () => {
	describe('isValidXmlName', () => {
		it('accepts names matching the XML 1.0 fifth edition Name production', () => {
			for (const name of [
				'a',
				'a:b',
				'a:b:c',
				':a',
				'_a',
				'a-.0',
				'\u00d8',
				'\u0132sbeer',
				'\u{1f4a9}',
			]) {
				expect(slimdom.isValidXmlName(name)).toBe(true);
			}
		});

		it('rejects names not matching the Name production', () => {
			for (const name of ['', '1a', '-a', 'a b', 'a@b', '\u00d7', '\u200b']) {
				expect(slimdom.isValidXmlName(name)).toBe(false);
			}
		});
	});

	describe('isValidXmlQName', () => {
		it('accepts names matching the Namespaces in XML 1.0 QName production', () => {
			for (const name of ['a', 'a:b', '_a:_b', '\u{1f4a9}:\u00d8']) {
				expect(slimdom.isValidXmlQName(name)).toBe(true);
			}
		});

		it('rejects names not matching the QName production', () => {
			for (const name of ['', 'a:b:c', ':a', 'a:', ':', 'a:1b', '1a', 'a b', '\u00d7']) {
				expect(slimdom.isValidXmlQName(name)).toBe(false);
			}
		});
	});

	describe('parsing', () => {
		it('requires the doctype name to be a QName', () => {
			expect(slimdom.parseXmlDocument('<!DOCTYPE a:b><root/>').doctype!.name).toBe('a:b');
			expect(() => slimdom.parseXmlDocument('<!DOCTYPE a:b:c><root/>')).toThrow();
			expect(() => slimdom.parseXmlDocument('<!DOCTYPE :a><root/>')).toThrow();
		});
	});
});
