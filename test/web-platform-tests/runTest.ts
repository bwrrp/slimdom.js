import DomTreeAdapter = require('dom-treeadapter');
import { parse, TreeAdapterTypeMap } from 'parse5';
import * as slimdom from '../../src/index';

import { readFileSync } from 'fs';
import { basename, dirname, relative, resolve } from 'path';

import './stubs';
import blocklist, { BlockReasonByTestName } from './blocklist';

/**
 * Returns the reason why a test file is blocked, or the reasons for its single tests, or null if
 * nothing in the file is blocked. An entry for a directory blocks every file in it.
 */
export function checkBlocklist(
	normalizedRelativePath: string
): string | BlockReasonByTestName | null {
	const parts = normalizedRelativePath.split('/');
	for (let i = 1; i <= parts.length; ++i) {
		const prefix = parts.slice(0, i).join('/');
		const reason = blocklist[prefix];
		if (reason) {
			return reason;
		}
	}

	return null;
}

type SlimdomTreeAdapterMap = TreeAdapterTypeMap<
	slimdom.Node,
	slimdom.Node,
	slimdom.Node,
	slimdom.Document,
	slimdom.DocumentFragment,
	slimdom.Element,
	slimdom.Comment,
	slimdom.Text,
	unknown,
	slimdom.DocumentType
>;

export function parseHtml(html: string): slimdom.Document {
	const document = new slimdom.Document();
	const treeAdapter = DomTreeAdapter(document);
	// Patch DomTreeAdapter's createElement as the tests require us to bypass name restrictions
	treeAdapter.createElement = (
		tagName: string,
		namespaceUri: string | null,
		attrs: { name: string; value: string; namespace?: string; prefix?: string }[]
	) => {
		// The HTML parser never creates prefixed elements: a name such as "http:" is a local name
		const element = slimdom.unsafeCreateElement(document, tagName, namespaceUri, null);
		attrs.forEach((attr) => {
			// Parse5 only sets a namespace and prefix for some attributes on foreign elements, such
			// as xlink:href. It sets the prefix of the xmlns attribute to the empty string.
			const attribute = slimdom.unsafeCreateAttribute(
				attr.namespace || null,
				attr.prefix || null,
				attr.name,
				attr.value,
				element
			);
			attribute.ownerDocument = document;
			slimdom.unsafeAppendAttribute(attribute, element);
		});
		return element;
	};
	return parse<SlimdomTreeAdapterMap>(html, { treeAdapter });
}

/**
 * Parses a test file: XHTML files with the XML parser, all other files with the HTML parser.
 */
export function parseTestFile(src: string, htmlPath: string): slimdom.Document {
	return /\.xhtml$/.test(htmlPath) ? slimdom.parseXmlDocument(src) : parseHtml(src);
}

export function resolveAssetPath(relativePath: string, htmlPath: string, rootPath: string): string {
	if (relativePath === '/resources/WebIDLParser.js') {
		// Historical alias, unfortunately not an actual file
		// https://github.com/w3c/web-platform-tests/issues/5608
		return resolve(rootPath, 'resources/webidl2/lib/webidl2.js');
	}
	if (relativePath === '/resources/testharnessreport.js') {
		// Meant to be replaced by each implementation, see testharnessreport.js in this directory
		return resolve(__dirname, 'testharnessreport.js');
	}
	if (relativePath.startsWith('/')) {
		return resolve(rootPath, relativePath.substring(1));
	}
	return resolve(dirname(htmlPath), relativePath);
}

export function collectScripts(
	document: slimdom.Document,
	htmlPath: string,
	rootPath: string
): string {
	return Array.from(document.getElementsByTagName('script'), (script) => {
		const src = script.getAttribute('src');
		if (src) {
			return readFileSync(resolveAssetPath(src, htmlPath, rootPath), 'utf-8');
		}

		return script.textContent;
	}).join('\n');
}

type StubEnvironment = { global: any; onLoadCallbacks: Function[]; onErrorCallback?: Function };

function createStubEnvironment(
	document: slimdom.Document,
	htmlPath: string,
	rootPath: string
): StubEnvironment {
	const { document: _, ...domInterfaces } = slimdom;
	const onLoadCallbacks: Function[] = [];
	let onErrorCallback: Function | undefined = undefined;
	let global: any = {
		document,
		location: { href: htmlPath },
		window: null,

		get frames() {
			const iframes = document.getElementsByTagName('iframe');
			iframes.forEach((iframe: any) => {
				if (!iframe.contentWindow) {
					const stubs = createStubEnvironment(
						document.implementation.createHTMLDocument(),
						htmlPath,
						rootPath
					);
					iframe.contentWindow = stubs.global.window;
					iframe.contentDocument = stubs.global.document;
					iframe.document = stubs.global.document;
				}
			});
			return iframes;
		},

		addEventListener(event: string, cb: Function) {
			switch (event) {
				case 'load':
					onLoadCallbacks.push(cb);
					break;

				case 'error':
					onErrorCallback = cb;
					break;
			}
		},

		...domInterfaces,
	};
	global.window = global;
	global.parent = global;
	global.self = global;

	return { global, onLoadCallbacks, onErrorCallback };
}

export function runTest(
	html: string,
	htmlPath: string,
	rootPath: string,
	blockReasonByTestName: BlockReasonByTestName
): void {
	const document = parseTestFile(html, htmlPath);
	const script = collectScripts(document, htmlPath, rootPath);
	const scriptAsFunction = new Function('global', `with (global) { ${script} }`);

	const title = (document as any).title || basename(htmlPath);

	let stubEnvironment: StubEnvironment;
	beforeEach(() => {
		stubEnvironment = createStubEnvironment(document, htmlPath, rootPath);
	});

	it(title, (done: Function) => {
		try {
			scriptAsFunction(stubEnvironment.global);
			if (!stubEnvironment.global.add_completion_callback) {
				// No test harness found, assume file is not really a test case
				done();
				return;
			}

			stubEnvironment.global.add_completion_callback(function (
				tests: any[],
				testStatus: any
			) {
				const errors: string[] = [];
				tests.forEach((test) => {
					// Ignore results of blacklisted tests
					if (!blockReasonByTestName[test.name]) {
						if (test.status !== testStatus.OK) {
							errors.push(`${test.name}: ${test.message}`);
						}
					}
				});
				expect(errors.join('\n')).toBe('');
				expect(testStatus.status).toBe(testStatus.OK);
				done();
			});

			stubEnvironment.onLoadCallbacks.forEach((cb) => cb({}));
			if (typeof stubEnvironment.global.onload === 'function') {
				stubEnvironment.global.onload({});
			}

			// "Run" iframes
			(stubEnvironment.global.frames as any[]).forEach((iframe) => {
				if (iframe.onload) {
					iframe.onload();
				}
			});
		} catch (e) {
			if (stubEnvironment.onErrorCallback) {
				stubEnvironment.onErrorCallback(e);
			} else {
				throw e;
			}
		}
	});
}

/**
 * Defines the test suite for a web platform test file.
 */
export function runTestFile(html: string, htmlPath: string, rootPath: string): void {
	const normalizedRelativePath = relative(rootPath, htmlPath).replace(/\\/g, '/');
	describe(normalizedRelativePath, () => {
		const blockReason = checkBlocklist(normalizedRelativePath);
		if (typeof blockReason === 'string') {
			it.todo(blockReason);
			return;
		}
		runTest(html, htmlPath, rootPath, blockReason || {});
	});
}
