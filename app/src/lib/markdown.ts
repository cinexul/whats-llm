// MarkdownをHTMLへ変換する。コードブロックはShikiでハイライトし、
// h2見出しにはidを振って「このページ」用の目次を抽出する。
import { Marked } from 'marked';
import markedCjkFriendly from 'marked-cjk-friendly';
import createDOMPurify from 'dompurify';
import { createHighlighterCore, type HighlighterCore, type ShikiTransformer } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import { base } from '$app/paths';

// 只打包书里实际用到的语法（含PowerShell和常用JSON）和主题。
const LANGS = ['bash', 'javascript', 'json', 'markdown', 'diff', 'powershell'];
const FENCE_RE = /^ {0,3}(?:`{3,}|~{3,})([a-zA-Z0-9_-]+)/gm;

let highlighterPromise: Promise<HighlighterCore> | null = null;

function getHighlighter(): Promise<HighlighterCore> {
	if (!highlighterPromise) {
		highlighterPromise = createHighlighterCore({
			themes: [import('@shikijs/themes/github-dark')],
			langs: [
				import('@shikijs/langs/bash'),
				import('@shikijs/langs/javascript'),
				import('@shikijs/langs/json'),
				import('@shikijs/langs/markdown'),
				import('@shikijs/langs/diff'),
				import('@shikijs/langs/powershell')
			],
			engine: createJavaScriptRegexEngine()
		}).catch((error) => {
			highlighterPromise = null;
			throw error;
		});
	}
	return highlighterPromise;
}

function hasHighlightedFence(src: string): boolean {
	FENCE_RE.lastIndex = 0;
	let match: RegExpExecArray | null;
	while ((match = FENCE_RE.exec(src))) {
		if (LANGS.includes(match[1])) return true;
	}
	return false;
}

function escapeHtml(text: string): string {
	return text.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch] as string);
}

export interface TocItem {
	id: string;
	text: string;
}

export interface RenderedChapter {
	html: string;
	toc: TocItem[];
	/** 因不是书内图片而没有显示的张数，只可能出现在本地编辑的正文里。 */
	blockedImages: number;
}

function headingId(text: string): string {
	return text.replace(/[\s/\\?#&"'<>]+/g, '-').replace(/^-+|-+$/g, '') || 'section';
}

export async function renderMarkdown(src: string): Promise<RenderedChapter> {
	const highlighter = hasHighlightedFence(src) ? await getHighlighter() : null;
	const highlightStyles = new Set<string>();
	const highlightClasses = new Set<string>(['shiki', 'github-dark', 'line']);
	const recordHighlightAttributes: NonNullable<ShikiTransformer['pre']> = (node) => {
		if (typeof node.properties.style === 'string') highlightStyles.add(node.properties.style);
		const classValue = node.properties.class ?? node.properties.className;
		const classes = Array.isArray(classValue) ? classValue.join(' ') : typeof classValue === 'string' ? classValue : '';
		for (const className of classes.split(/\s+/)) {
			if (className) highlightClasses.add(className);
		}
	};

	const marked = new Marked({
		gfm: true,
		walkTokens(token) {
			if (token.type === 'code') {
				const lang = LANGS.includes(token.lang ?? '') ? (token.lang as string) : 'text';
				if (highlighter && lang !== 'text') {
					const html = highlighter.codeToHtml(token.text, {
						lang,
						theme: 'github-dark',
						transformers: [{
							pre: recordHighlightAttributes,
							code: recordHighlightAttributes,
							line: recordHighlightAttributes,
							span: recordHighlightAttributes
						}]
					});
					Object.assign(token, { type: 'html', block: true, text: html + '\n' });
				} else {
					const html = `<pre class="shiki github-dark" tabindex="0"><code>${escapeHtml(token.text)}</code></pre>\n`;
					Object.assign(token, { type: 'html', block: true, text: html });
				}
			}
		}
	}).use(markedCjkFriendly());

	let html = marked.parse(src) as string;

	// 在DOM解析并解码实体前，保留旧锚点的编码形式，
	// 确保已保存的链接仍然有效。
	const generatedIds = new Set<string>();
	html = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_m, inner: string) => {
		const id = headingId(inner.replace(/<[^>]+>/g, '').trim());
		generatedIds.add(id);
		return `<h2 id="${id}">${inner}</h2>`;
	});

	// 本地编辑和导入备份均不可信。HTML配置排除SVG/MathML，
	// DOMPurify则移除可执行标签、事件处理器、外部媒体追踪和不安全的URL。
	// 样式和类名必须匹配可信Shiki主题生成的值；这些值取自其语法树，
	// 不能从源文本或用户提供的HTML中提取。
	const purifier = createDOMPurify(window);
	let blockedImages = 0;
	purifier.addHook('uponSanitizeAttribute', (node, attribute) => {
		if (attribute.attrName === 'style' && !highlightStyles.has(attribute.attrValue)) {
			attribute.keepAttr = false;
		}
		if (attribute.attrName === 'class') {
			attribute.attrValue = attribute.attrValue.split(/\s+/).filter((name) => highlightClasses.has(name)).join(' ');
			if (!attribute.attrValue) attribute.keepAttr = false;
		}
		if (node.tagName === 'IMG' && attribute.attrName === 'src') {
			const value = attribute.attrValue.trim();
			const allowedLocal = value.startsWith('/figures/') || (base && value.startsWith(`${base}/figures/`));
			if (!allowedLocal) {
				attribute.keepAttr = false;
				blockedImages++;
			} else if (base && value.startsWith('/figures/')) attribute.attrValue = `${base}${value}`;
		}
		if (node.tagName === 'A' && attribute.attrName === 'href') {
			const value = attribute.attrValue.trim();
			if (base && (value.startsWith('/labs/') || value.startsWith('/chapter/') || value.startsWith('/figures/'))) {
				attribute.attrValue = `${base}${value}`;
			}
		}
	});
	const fragment = purifier.sanitize(html, {
		USE_PROFILES: { html: true },
		FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select', 'option', 'dialog', 'audio', 'video', 'source', 'picture', 'iframe', 'object', 'embed'],
		SANITIZE_NAMED_PROPS: true,
		RETURN_DOM_FRAGMENT: true
	});
	const legacyIds = new Map<Element, string>();
	for (const element of fragment.querySelectorAll('[id], [name]')) {
		if (element.tagName === 'H2' && element.id.startsWith('user-content-')) {
			const id = element.id.slice('user-content-'.length);
			if (generatedIds.has(id)) legacyIds.set(element, id);
		}
		// 原始HTML不能创建全局名称，也不能与应用锚点冲突。
		element.removeAttribute('id');
		element.removeAttribute('name');
	}

	// 外链统一补齐安全属性，防止反向标签页劫持与Referer泄漏。
	for (const link of fragment.querySelectorAll('a[href]')) {
		const href = link.getAttribute('href')?.trim() ?? '';
		if (/^https?:\/\//i.test(href) || href.startsWith('//')) {
			link.setAttribute('target', '_blank');
			link.setAttribute('rel', 'noopener noreferrer');
		}
	}

	// 给表格包一层滚动容器，保留table原有的无障碍语义与自适应宽度。
	highlightClasses.add('table-wrap');
	for (const table of [...fragment.querySelectorAll('table')]) {
		const wrap = document.createElement('div');
		wrap.className = 'table-wrap';
		table.parentNode?.insertBefore(wrap, table);
		wrap.appendChild(table);
	}

	const toc: TocItem[] = [];
	const used = new Set(['quiz', 'chapter-tools', 'main-content', 'local-editor-title', 'local-markdown']);
	const form = document.createElement('form');
	// 带id的页面元素也会成为window的同名属性。上一章的“小结”等标题此时仍在页面上，
	// 不能算冲突，否则同一小节的地址会随打开方式变化。
	const shadowsGlobal = (id: string): boolean => {
		if (!(id in window)) return false;
		const value = (window as unknown as Record<string, unknown>)[id];
		return !(value instanceof Element || value instanceof HTMLCollection);
	};
	for (const heading of fragment.querySelectorAll('h2')) {
		// DOM textContent对实体只解码一次，行内代码也一样。
		const text = heading.textContent?.trim() ?? '';
		let id = headingId(legacyIds.get(heading) ?? text);
		while (used.has(id) || shadowsGlobal(id) || id in document || id in form) id += '-';
		used.add(id);
		heading.id = id;
		toc.push({ id, text });
	}

	const template = document.createElement('template');
	template.content.append(fragment);
	return { html: template.innerHTML, toc, blockedImages };
}
