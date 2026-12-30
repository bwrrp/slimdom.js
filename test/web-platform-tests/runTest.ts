import DomTreeAdapter = require('dom-treeadapter');
import { parse, TreeAdapterTypeMap } from 'parse5';
import * as slimdom from '../../src/index';

import { readFileSync } from 'fs';
import { basename, dirname, relative, resolve } from 'path';

import './stubs';
import blocklist, { BlockedTests } from './blocklist';

/**
 * Returns the reason why a test file is blocked, or its blocked tests, or null if nothing in the
 * file is blocked. An entry for a directory blocks every file in it.
 */
export function checkBlocklist(normalizedRelativePath: string): string | BlockedTests | null {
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

/**
 * Returns the reason why a single test is blocked, or null if it is not blocked.
 */
export function getTestBlockReason(blockedTests: BlockedTests, testName: string): string | null {
	if (Array.isArray(blockedTests)) {
		const match = blockedTests.find(([pattern]) => pattern.test(testName));
		return match ? match[1] : null;
	}
	return Object.prototype.hasOwnProperty.call(blockedTests, testName)
		? blockedTests[testName]
		: null;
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

const HTML_NAMESPACE = 'http://www.w3.org/1999/xhtml';

/**
 * Gives each HTML meta element the name and content properties of HTMLMetaElement, which reflect
 * its attributes. The test harness reads them, for example to find out whether a test needs the
 * long timeout.
 */
function reflectMetaAttributes(document: slimdom.Document): void {
	document.getElementsByTagNameNS(HTML_NAMESPACE, 'meta').forEach((meta) => {
		Object.defineProperties(meta, {
			name: { get: () => meta.getAttribute('name') ?? '' },
			content: { get: () => meta.getAttribute('content') ?? '' },
		});
	});
}

/**
 * Parses a test file: XHTML files with the XML parser, all other files with the HTML parser.
 */
export function parseTestFile(src: string, htmlPath: string): slimdom.Document {
	const document = /\.xhtml$/.test(htmlPath) ? slimdom.parseXmlDocument(src) : parseHtml(src);
	reflectMetaAttributes(document);
	return document;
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

/**
 * A script of a test file, and the file it comes from.
 */
export type TestScript = { code: string; filename: string };

/**
 * Returns the code of each script in the document, in document order, with the file it comes from.
 */
export function collectScripts(
	document: slimdom.Document,
	htmlPath: string,
	rootPath: string
): TestScript[] {
	return Array.from(document.getElementsByTagName('script'), (script) => {
		const src = script.getAttribute('src');
		if (src) {
			const filename = resolveAssetPath(src, htmlPath, rootPath);
			return { code: readFileSync(filename, 'utf-8'), filename };
		}

		return { code: script.textContent || '', filename: htmlPath };
	});
}

type StubEnvironment = {
	global: any;
	onLoadCallbacks: Function[];
	onErrorCallbacks: Function[];
};

/**
 * Adds the stubs of a browser window to global, which defaults to a new object.
 */
function createStubEnvironment(
	document: slimdom.Document,
	htmlPath: string,
	rootPath: string,
	global: any = {}
): StubEnvironment {
	const { document: _, ...domInterfaces } = slimdom;
	const environment: StubEnvironment = { global, onLoadCallbacks: [], onErrorCallbacks: [] };
	const stubs = {
		document,
		location: { href: htmlPath },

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
					environment.onLoadCallbacks.push(cb);
					break;

				case 'error':
					environment.onErrorCallbacks.push(cb);
					break;
			}
		},

		...domInterfaces,
	};
	Object.defineProperties(global, Object.getOwnPropertyDescriptors(stubs));
	global.window = global;
	global.parent = global;
	global.self = global;

	return environment;
}

/**
 * Passes an uncaught error to the error listeners, like a browser does for an error in a script.
 */
function reportError(environment: StubEnvironment, error: unknown): void {
	if (environment.onErrorCallbacks.length === 0) {
		throw error;
	}
	const message = error instanceof Error ? error.message : String(error);
	environment.onErrorCallbacks.forEach((cb) => cb({ error, message }));
}

/**
 * Runs the scripts of a test file and resolves with the failures of the tests that are not
 * blocked, and of the harness. The result is empty if everything passed, or if the file has no
 * test harness.
 */
export function executeTest(
	document: slimdom.Document,
	scripts: TestScript[],
	htmlPath: string,
	rootPath: string,
	blockedTests: BlockedTests
): Promise<string[]> {
	return new Promise((resolve, reject) => {
		// Jest gives each test file its own global object, so the stubs can go there
		const environment = createStubEnvironment(document, htmlPath, rootPath, globalThis);

		// The harness can finish while the scripts run, for example when a script throws. It only
		// calls the completion callbacks that exist at that point, so register as soon as the
		// harness is there.
		let harnessFound = false;
		const registerCompletionCallback = () => {
			if (harnessFound || !environment.global.add_completion_callback) {
				return;
			}
			harnessFound = true;
			environment.global.add_completion_callback(function (tests: any[], testStatus: any) {
				const failures: string[] = [];
				tests.forEach((test) => {
					// Ignore results of blocked tests
					if (getTestBlockReason(blockedTests, test.name) === null) {
						if (test.status !== testStatus.OK) {
							failures.push(`${test.name}: ${test.message}`);
						}
					}
				});
				if (testStatus.status !== testStatus.OK) {
					failures.push(`Harness status ${testStatus.status}: ${testStatus.message}`);
				}
				resolve(failures);
			});
		};

		// Like a browser, run each script separately in the global scope (see environment.cjs). An
		// error goes to the error listeners of the harness. Without them, the test file fails.
		try {
			scripts.forEach(({ code, filename }) => {
				try {
					(globalThis as any).runWebPlatformTestScript(code, filename);
				} catch (error) {
					reportError(environment, error);
				}
				registerCompletionCallback();
			});
		} catch (error) {
			reject(error);
			return;
		}

		if (!harnessFound) {
			// No test harness found, assume file is not really a test case
			resolve([]);
			return;
		}

		try {
			environment.onLoadCallbacks.forEach((cb) => cb({}));
			if (typeof environment.global.onload === 'function') {
				environment.global.onload({});
			}

			// "Run" iframes
			(environment.global.frames as any[]).forEach((iframe) => {
				if (iframe.onload) {
					iframe.onload();
				}
			});
		} catch (error) {
			reportError(environment, error);
		}
	});
}

export function runTest(
	html: string,
	htmlPath: string,
	rootPath: string,
	blockedTests: BlockedTests
): void {
	const document = parseTestFile(html, htmlPath);
	const scripts = collectScripts(document, htmlPath, rootPath);

	const title = (document as any).title || basename(htmlPath);

	it(title, async () => {
		const failures = await executeTest(document, scripts, htmlPath, rootPath, blockedTests);
		expect(failures.join('\n')).toBe('');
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
