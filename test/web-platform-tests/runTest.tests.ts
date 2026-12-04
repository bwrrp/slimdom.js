import { checkBlocklist, collectScripts, parseHtml, resolveAssetPath } from './runTest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

describe('wpt: runTest helpers', () => {
	describe('checkBlocklist', () => {
		it('returns the reason for a blocked file', () => {
			expect(checkBlocklist('dom/historical.html')).toBe('WebIDL parsing not implemented');
		});

		it('returns the reason for a file in a blocked directory', () => {
			expect(checkBlocklist('dom/events/test.html')).toBe('Events not implemented');
		});

		it('returns the reasons for single tests', () => {
			expect(checkBlocklist('dom/nodes/attributes.html')).toMatchObject({
				'getAttributeNames tests': 'Element#getAttributeNames not implemented',
			});
		});

		it('returns null for a file that is not blocked', () => {
			expect(checkBlocklist('dom/nodes/Node-lookupNamespaceURI.html')).toBe(null);
		});
	});

	describe('resolveAssetPath', () => {
		it('handles the legacy webidl path', () => {
			expect(resolveAssetPath('/resources/WebIDLParser.js', 'meep/test.html', 'root')).toBe(
				resolve('root/resources/webidl2/lib/webidl2.js')
			);
		});

		it('replaces testharnessreport.js with the one of the runner', () => {
			expect(
				resolveAssetPath('/resources/testharnessreport.js', 'meep/test.html', 'root')
			).toBe(resolve(__dirname, 'testharnessreport.js'));
		});

		it('handles rooted paths', () => {
			expect(resolveAssetPath('/resources/lib.js', 'meep/test.html', 'root')).toBe(
				resolve('root/resources/lib.js')
			);
		});

		it('handles relative paths', () => {
			expect(resolveAssetPath('resources/lib.js', 'meep/test.html', 'root')).toBe(
				resolve('meep/resources/lib.js')
			);
		});
	});

	describe('collectScripts', () => {
		it('handles inline scripts as well as script files', () => {
			const document = parseHtml(
				'<html><script>inline();</script><script src="preprocessor.cjs">Nope;</script>'
			);
			expect(collectScripts(document, resolve(__dirname, 'test.html'), 'root')).toBe(
				['inline();', readFileSync(resolve(__dirname, 'preprocessor.cjs'), 'utf-8')].join(
					'\n'
				)
			);
		});
	});
});
