// @ts-check

const path = require('node:path');

/**
 * Turns a web platform test (an HTML file) into a Jest test suite. The suite calls runTestFile,
 * which Jest loads and transforms like any other TypeScript test file.
 */
module.exports = {
	/**
	 * @param {string} src
	 * @param {string} htmlPath
	 * @param {{ transformerConfig: { rootPath: string } }} options
	 */
	process(src, htmlPath, options) {
		const { rootPath } = options.transformerConfig;
		const runTestPath = path.join(__dirname, 'runTest.ts');
		return {
			code: [
				`const { runTestFile } = require(${JSON.stringify(runTestPath)});`,
				`runTestFile(${JSON.stringify(src)}, ${JSON.stringify(htmlPath)}, ${JSON.stringify(
					rootPath
				)});`,
			].join('\n'),
		};
	},
};
