// node scripts/check-quiz-registry.mjs [--write] [--retire 章/题号 ...]
// --write仅在提高修订号后，才确认内容变更。
// --retire与--write同用，把已从三种语言正文里换掉的题号标为停用；
// 登记项本身保留，旧学习记录仍可对照，这个题号不能再给别的题使用。
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { splitQuiz, contentFingerprint } from '../src/lib/quiz.ts';

const root = new URL('../src/lib/', import.meta.url);
const path = new URL('question-registry.json', root);
const registry = JSON.parse(readFileSync(path, 'utf8'));
const args = process.argv.slice(2);
const write = args.includes('--write');
const errors = [];
const retiring = new Set();
for (let i = 0; i < args.length; i++) {
	if (args[i] === '--write') continue;
	if (args[i] === '--retire' && /^[^/]+\/[^/]+$/.test(args[i + 1] ?? '')) retiring.add(args[++i]);
	else errors.push(`unknown or incomplete argument: ${args[i]}`);
}
if (retiring.size > 0 && !write) errors.push('--retire must be used together with --write');
let count = 0;
const seenByLang = { zh: new Map(), ja: new Map(), en: new Map() };
for (const lang of ['zh', 'ja', 'en']) {
	const directory = new URL(`content/${lang}/`, root);
	const files = readdirSync(directory).filter((file) => file.endsWith('.md')).sort();
	const activeSlugs = new Set(files.map((file) => file.slice(0, -3)));
	for (const registeredSlug of Object.keys(registry[lang] ?? {})) {
		if (!activeSlugs.has(registeredSlug)) {
			errors.push(`${lang}/${registeredSlug}: chapter exists in registry but markdown file is missing`);
		}
	}
	for (const file of files) {
		const slug = file.slice(0, -3);
		const questions = splitQuiz(readFileSync(new URL(file, directory), 'utf8')).quiz?.questions ?? [];
		const seen = new Set();
		const orderedIds = [];
		for (const q of questions) {
			count++;
			const location = `${lang}/${slug} question ${q.n}`;
			if (!q.id || q.revision < 1 || seen.has(q.id)) {
				errors.push(`${location}: missing or duplicate stable ID/revision`);
				continue;
			}
			if (q.kind === 'mc') {
				const letters = new Set(q.options.map((o) => o.letter));
				if (!q.correct || !letters.has(q.correct)) {
					errors.push(`${location} (${q.id}): correct answer "${q.correct ?? ''}" does not match any option`);
					continue;
				}
			}
			seen.add(q.id);
			orderedIds.push(`${q.id}:${q.kind}`);
			const prior = registry[lang]?.[slug]?.[q.id];
			if (prior?.retired) {
				errors.push(`${location} (${q.id}): this ID is retired; assign a new ID`);
				continue;
			}
			const content = contentFingerprint(q);
			if (prior?.content === content && prior.revision === q.revision) continue;
			if (!write) {
				errors.push(`${location} (${q.id}): content/revision differs from registry; review the change, bump its revision and run with --write`);
				continue;
			}
			if (prior && q.revision <= prior.revision) {
				errors.push(`${location} (${q.id}): revision must increase beyond ${prior.revision}`);
				continue;
			}
			registry[lang] ??= {};
			registry[lang][slug] ??= {};
			// 禁止改写legacyHash和legacyAssessment；它们用于保留旧卡片。
			registry[lang][slug][q.id] = { ...prior, revision: q.revision, content };
		}
		for (const [registeredId, entry] of Object.entries(registry[lang]?.[slug] ?? {})) {
			if (seen.has(registeredId) || entry.retired) continue;
			if (write && retiring.has(`${slug}/${registeredId}`)) entry.retired = true;
			else errors.push(`${lang}/${slug} (${registeredId}): question exists in registry but was removed from chapter; if it was replaced, run with --write --retire ${slug}/${registeredId}`);
		}
		seenByLang[lang].set(slug, orderedIds);
	}
}
for (const [slug, zhIds] of seenByLang.zh) {
	for (const lang of ['ja', 'en']) {
		const other = seenByLang[lang].get(slug);
		if (!other || JSON.stringify(zhIds) !== JSON.stringify(other)) {
			errors.push(`${lang}/${slug}: quiz question IDs/kinds differ from zh (${JSON.stringify(other)} vs ${JSON.stringify(zhIds)})`);
		}
	}
}
for (const target of retiring) {
	const [slug, id] = target.split('/');
	for (const lang of ['zh', 'ja', 'en']) {
		if (!registry[lang]?.[slug]?.[id]?.retired) errors.push(`${lang}/${target}: cannot retire; the ID is unknown or still used in the chapter`);
	}
}
if (errors.length) {
	console.error(errors.join('\n'));
	process.exitCode = 1;
} else {
	if (write) writeFileSync(path, JSON.stringify(registry, null, 2) + '\n');
	console.log(`${count} quiz questions verified across three languages${write ? `; saved ${fileURLToPath(path)}` : ''}.`);
}
