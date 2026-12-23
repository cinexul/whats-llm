// 全文検索。初回検索時に各章の本文を読み込み、
// プレーンテキスト化した索引を作って、章タイトルと本文の両方を検索する。
// 索引は言語別に作る(中文検索で日本語の章を返さないため)。
import { allChapters, type Lang } from './manifest';
import { loadChapterSource } from './content';

export interface SearchHit {
	slug: string;
	title: string;
	snippet: string; // 一致箇所の前後を抜き出した断片(<mark> を含むHTML)
	inTitle: boolean;
}

interface IndexEntry {
	slug: string;
	title: string;
	lowerTitle: string;
	plain: string;
	lowerPlain: string;
	failed: boolean;
}

// Markdownの記号を落として読みやすいプレーンテキストにする
function toPlain(md: string): string {
	// Keep visible examples searchable, without interpreting their literal HTML or
	// punctuation as Markdown. Only comments outside code are hidden metadata.
	const code: string[] = [];
	return md
		.replace(/\r\n/g, '\n')
		.replace(/^ {0,3}(`{3,}|~{3,})[^\n]*\n([\s\S]*?)^ {0,3}\1[ \t]*$/gm, (_, _fence, body: string) => `\u0000CODE${code.push(body) - 1}\u0000`)
		.replace(/<!--[\s\S]*?-->/g, ' ')
		.replace(/`([^`]+)`/g, '$1')
		.replace(/<\/?aside\b[^>]*>/g, ' ') // おまけ囲みのタグ
		.replace(/^>\s?/gm, '')
		.replace(/^#{1,6}\s+/gm, '')
		.replace(/^\s*[-*]\s+/gm, '')
		.replace(/\\\|/g, ' ') // 表セル内のエスケープ済みパイプ
		.replace(/\|/g, ' ')
		.replace(/\*\*([^*]+)\*\*/g, '$1')
		.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // リンク
		.replace(/[ \t]+/g, ' ')
		.replace(/\n{2,}/g, '\n')
		.replace(/\u0000CODE(\d+)\u0000/g, (_, index: string) => code[Number(index)])
		.trim();
}

// 言語別に索引をキャッシュする（読み込み失敗した章があれば次回再試行する）
const indexPromises: Partial<Record<Lang, Promise<IndexEntry[]>>> = {};

export function ensureIndex(lang: Lang): Promise<IndexEntry[]> {
	if (!indexPromises[lang]) {
		const build = Promise.all(
			allChapters(lang).map(async (ch) => {
				let plain = '';
				let failed = false;
				try {
					plain = toPlain((await loadChapterSource(lang, ch.slug)) ?? '');
				} catch {
					plain = '';
					failed = true;
				}
				return {
					slug: ch.slug,
					title: ch.title,
					lowerTitle: ch.title.toLowerCase(),
					plain,
					lowerPlain: plain.toLowerCase(),
					failed
				};
			})
		).then((entries) => {
			if (entries.some((e) => e.failed)) delete indexPromises[lang];
			return entries;
		});
		indexPromises[lang] = build;
	}
	return indexPromises[lang]!;
}

function escapeHtml(s: string): string {
	return s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c] as string);
}

function safeSlice(text: string, from: number, to: number): string {
	let start = Math.max(0, Math.min(text.length, from));
	let end = Math.max(start, Math.min(text.length, to));
	if (start > 0 && text.charCodeAt(start) >= 0xdc00 && text.charCodeAt(start) <= 0xdfff) start--;
	if (end < text.length && text.charCodeAt(end - 1) >= 0xd800 && text.charCodeAt(end - 1) <= 0xdbff) end++;
	return text.slice(start, end);
}

// 一致位置の前後を抜き出し、一致語を <mark> で囲んだ断片を作る
function makeSnippet(plain: string, lowerPlain: string, lowerQuery: string): string {
	const idx = lowerPlain.indexOf(lowerQuery);
	if (idx < 0) return '';
	// 若大小写折叠改变了UTF-16长度，直接基于lowerPlain切片避免偏移错位。
	const source = lowerPlain.length === plain.length ? plain : lowerPlain;
	const from = Math.max(0, idx - 24);
	const to = Math.min(source.length, idx + lowerQuery.length + 40);
	const before = (from > 0 ? '…' : '') + safeSlice(source, from, idx);
	const hit = safeSlice(source, idx, idx + lowerQuery.length);
	const after = safeSlice(source, idx + lowerQuery.length, to) + (to < source.length ? '…' : '');
	return escapeHtml(before) + '<mark>' + escapeHtml(hit) + '</mark>' + escapeHtml(after);
}

export async function fullTextSearch(lang: Lang, query: string): Promise<SearchHit[]> {
	const q = query.trim();
	if (!q) return [];
	const lower = q.toLowerCase();
	const index = await ensureIndex(lang);
	const hits: SearchHit[] = [];
	for (const e of index) {
		const inTitle = e.lowerTitle.includes(lower);
		const snippet = makeSnippet(e.plain, e.lowerPlain, lower);
		if (inTitle || snippet) {
			const fallback = e.plain
				? escapeHtml(safeSlice(e.plain, 0, 60)) + (e.plain.length > 60 ? '…' : '')
				: '';
			hits.push({
				slug: e.slug,
				title: e.title,
				snippet: snippet || fallback,
				inTitle
			});
		}
	}
	// タイトル一致を上位に
	hits.sort((a, b) => Number(b.inTitle) - Number(a.inTitle));
	return hits;
}
