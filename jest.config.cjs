const { existsSync } = require('node:fs');
const path = require('node:path');

const roots = ['<rootDir>/test'];
const webPlatformTestsPath = path.resolve(
	__dirname,
	process.env.WEB_PLATFORM_TESTS_PATH || 'temp/wpt'
);
if (existsSync(path.join(webPlatformTestsPath, 'dom'))) {
	roots.push(path.join(webPlatformTestsPath, 'dom'));
} else {
	console.log(
		'ℹ to run the web platform tests, run npm run download-wpt or set the WEB_PLATFORM_TESTS_PATH environment variable'
	);
}

module.exports = {
	rootDir: __dirname,
	roots,
	testEnvironment: '<rootDir>/test/web-platform-tests/environment.cjs',
	transform: {
		'^.+\\.tsx?$': 'ts-jest',
		'^.+\\.x?html$': [
			'<rootDir>/test/web-platform-tests/preprocessor.cjs',
			{ rootPath: webPlatformTestsPath },
		],
	},
	testRegex: ['\\.x?html$', 'test/.*\\.tests\\.ts$'],
	moduleFileExtensions: ['html', 'xhtml', 'ts', 'tsx', 'js', 'cjs', 'json', 'jsx'],
	collectCoverageFrom: ['src/**/*.ts'],
	coverageReporters: ['html', 'text'],
	globals: {
		window: {},
	},
};
