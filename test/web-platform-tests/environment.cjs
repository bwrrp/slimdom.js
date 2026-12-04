// @ts-check

const { TestEnvironment } = require('jest-environment-node');
const { Script } = require('node:vm');

/**
 * Jest's Node environment, plus a function that runs a script of a web platform test as a classic
 * script in the global scope of the test file, like a browser does. Its top-level declarations
 * become global variables, also in strict mode. An indirect eval can't do that in strict mode.
 */
class WebPlatformTestsEnvironment extends TestEnvironment {
	async setup() {
		await super.setup();
		const context = this.getVmContext();
		/**
		 * @param {string} code
		 * @param {string} filename
		 */
		this.global.runWebPlatformTestScript = (code, filename) => {
			if (!context) {
				throw new Error('The test environment has been torn down');
			}
			return new Script(code, { filename }).runInContext(context);
		};
	}
}

module.exports = WebPlatformTestsEnvironment;
