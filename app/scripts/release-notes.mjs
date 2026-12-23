// node scripts/release-notes.mjs <tag> <output>
// 从仓库根目录的CHANGELOG.md取出这个版本的条目，写成发布说明；找不到或内容为空时报错退出。
import { readFileSync, writeFileSync } from 'node:fs';

const [tag, output] = process.argv.slice(2);
if (!tag || !output) {
	console.error('Usage: node scripts/release-notes.mjs <tag> <output>');
	process.exit(1);
}
const version = tag.replace(/^v/, '');
const changelog = readFileSync(new URL('../../CHANGELOG.md', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const entry = changelog
	.split(/^## /m)
	.slice(1)
	.find((section) => section.split(/[\s（(]/, 1)[0].replace(/^v/, '') === version);
if (!entry) {
	console.error(`CHANGELOG.md has no entry for ${version}. Add a "## ${version}" section before releasing.`);
	process.exit(1);
}
const [heading, ...lines] = entry.split('\n');
if (heading.includes('未发布')) {
	console.error(`The CHANGELOG.md entry for ${version} is still marked as unreleased. Add its release date first.`);
	process.exit(1);
}
const body = lines.join('\n').trim();
if (!body) {
	console.error(`The CHANGELOG.md entry for ${version} is empty.`);
	process.exit(1);
}
writeFileSync(output, `${body}\n`);
console.log(`Release notes for ${version}: ${body.split('\n').length} lines.`);
