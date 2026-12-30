// @ts-check

// Downloads only the parts of the web platform tests that the runner uses: a shallow, sparse
// clone of the directories dom and resources. Running it again updates them to the latest master.
//
// Usage: node downloadWpt.cjs [repositoryUrl] [destinationPath]

const [
	repositoryUrl = 'https://github.com/web-platform-tests/wpt.git',
	destinationPath = './temp/wpt',
] = process.argv.slice(2);

const { execFileSync } = require('node:child_process');
const { existsSync } = require('node:fs');

/**
 * @param {string | undefined} cwd
 * @param {string[]} args
 */
function git(cwd, ...args) {
	execFileSync('git', args, { cwd, encoding: 'utf8', stdio: 'inherit' });
}

console.log(`Downloading the web platform tests from ${repositoryUrl} to ${destinationPath}...`);
if (!existsSync(destinationPath)) {
	git(
		undefined,
		'clone',
		'--depth',
		'1',
		'--filter=blob:none',
		'--sparse',
		repositoryUrl,
		destinationPath
	);
	git(destinationPath, 'sparse-checkout', 'set', '--sparse-index', 'dom', 'resources');
} else {
	git(destinationPath, 'fetch', '--depth', '1', 'origin', 'master');
	git(destinationPath, '-c', 'advice.detachedHead=false', 'checkout', 'FETCH_HEAD');
}
