import { error } from '@sveltejs/kit';
import { get } from 'svelte/store';
import { findChapter } from '$lib/manifest';
import { renderMarkdown } from '$lib/markdown';
import { splitQuiz, type Quiz } from '$lib/quiz';
import { loadChapterSource } from '$lib/content';
import { lang } from '$lib/lang';
import { getLocalEditRecord, LocalEditError, type LocalChapterEdit } from '$lib/local-edits';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, depends, url }) => {
	// 言語切替時に再読み込みさせるための依存(レイアウト側でinvalidateする)
	depends('app:lang');
	depends('app:chapter-edits');
	// 资料库链接标明编辑所用语言，在新标签页打开时也能正确识别。
	const edition = url.searchParams.get('edition');
	// 鼠标悬停时的预加载也会执行load，不得改变语言偏好。
	const currentLang = edition === 'zh' || edition === 'ja' || edition === 'en' ? edition : get(lang);
	const meta = findChapter(currentLang, params.slug);

	// 章自体が見つからない場合のみ404。draft章は本文が無くてもプレースホルダを返す。
	if (!meta) error(404, '章が見つかりません');

	const src = await loadChapterSource(currentLang, params.slug);
	if (src == null) {
		// 準備中(draft)の章: プレースホルダを表示する
		return {
			lang: currentLang,
			slug: meta.slug,
			title: meta.title,
			partTitle: meta.partTitle,
			prev: meta.prev,
			next: meta.next,
			html: null as string | null,
			originalBody: '',
			localEdit: undefined as LocalChapterEdit | undefined,
			localEditError: null as string | null,
			toc: [],
			blockedImages: 0,
			quiz: null as Quiz | null,
			draft: true
		};
	}
	// 章末の小テストは構造化して別途インタラクティブに描画する(本文からは切り出す)
	const { body, quiz } = splitQuiz(src);
	let localEdit: LocalChapterEdit | undefined;
	let localEditError: string | null = null;
	try { localEdit = await getLocalEditRecord(currentLang, params.slug); }
	catch (cause) { localEditError = cause instanceof LocalEditError ? cause.code : 'storage'; }
	const { html, toc, blockedImages } = await renderMarkdown(localEdit?.markdown ?? body);
	if (quiz)
		toc.push({ id: 'quiz', text: { zh: '小测验', ja: '小テスト', en: 'Quiz' }[currentLang] });

	return {
		lang: currentLang,
		slug: meta.slug,
		title: meta.title,
		partTitle: meta.partTitle,
		prev: meta.prev,
		next: meta.next,
		html: html as string | null,
		originalBody: body,
		localEdit,
		localEditError,
		toc,
		blockedImages,
		quiz,
		draft: false
	};
};
