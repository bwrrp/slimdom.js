import { collectScripts, executeTest, parseTestFile } from './runTest';
import { existsSync } from 'fs';
import { resolve } from 'path';

// Runs the harness of the downloaded web platform tests, which changes the global object. Jest
// gives each test file its own, so these tests are in a file of their own.
const rootPath = resolve(__dirname, '../..', process.env.WEB_PLATFORM_TESTS_PATH || 'temp/wpt');
const harnessDownloaded = existsSync(resolve(rootPath, 'resources/testharness.js'));

describe('wpt: executeTest', () => {
	(harnessDownloaded ? it : it.skip)(
		'reports a script that throws at the top level, without waiting for a timeout',
		async () => {
			const htmlPath = resolve(rootPath, 'dom/top-level-error.html');
			const document = parseTestFile(
				'<!doctype html><title>Top-level error</title>' +
					'<script src=/resources/testharness.js></script>' +
					'<script src=/resources/testharnessreport.js></script>' +
					'<script>throw new Error("top-level error");</script>',
				htmlPath
			);
			const scripts = collectScripts(document, htmlPath, rootPath);

			const failures = await executeTest(document, scripts, htmlPath, rootPath, {});

			expect(failures).toEqual([
				expect.stringMatching(/^Harness status 1: .*top-level error/),
			]);
		},
		5000
	);
});
