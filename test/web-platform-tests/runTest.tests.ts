import {
	checkBlocklist,
	collectScripts,
	parseHtml,
	parseTestFile,
	resolveAssetPath,
} from './runTest';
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

	describe('parseHtml', () => {
		it('keeps names with colons as local names', () => {
			const document = parseHtml('<p>KSL.com <http://KSL.com></p>');
			const element = document.getElementsByTagName('p')[0].lastElementChild!;
			expect(element.localName).toBe('http:');
			expect(element.prefix).toBe(null);
		});

		it('keeps the namespaces and prefixes of foreign attributes', () => {
			const document = parseHtml(
				'<svg><a xlink:href="#x" xmlns="http://www.w3.org/2000/svg"/></svg>'
			);
			const element = document.getElementsByTagName('a')[0];
			const href = element.attributes.find((attr) => attr.localName === 'href')!;
			expect(href.namespaceURI).toBe('http://www.w3.org/1999/xlink');
			expect(href.prefix).toBe('xlink');
			const xmlns = element.attributes.find((attr) => attr.localName === 'xmlns')!;
			expect(xmlns.namespaceURI).toBe('http://www.w3.org/2000/xmlns/');
			expect(xmlns.prefix).toBe(null);
		});
	});

	describe('parseTestFile', () => {
		it('parses XHTML files as XML', () => {
			const document = parseTestFile(
				'<html xmlns="http://www.w3.org/1999/xhtml"><Body/></html>',
				'test.xhtml'
			);
			expect(document.documentElement!.firstElementChild!.localName).toBe('Body');
		});

		it('parses other files as HTML', () => {
			const document = parseTestFile('<Body>', 'test.html');
			expect(document.getElementsByTagName('body')[0].localName).toBe('body');
		});
	});

	describe('collectScripts', () => {
		it('handles inline scripts as well as script files', () => {
			const document = parseHtml(
				'<html><script>inline();</script><script src="preprocessor.cjs">Nope;</script>'
			);
			const htmlPath = resolve(__dirname, 'test.html');
			const scriptPath = resolve(__dirname, 'preprocessor.cjs');
			expect(collectScripts(document, htmlPath, 'root')).toEqual([
				{ code: 'inline();', filename: htmlPath },
				{ code: readFileSync(scriptPath, 'utf-8'), filename: scriptPath },
			]);
		});
	});
});
