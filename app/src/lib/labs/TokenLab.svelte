<script lang="ts">
	import { latestResult } from './latest-result.svelte';
	import { onMount } from 'svelte';
	import CommunityTokenCounts from './CommunityTokenCounts.svelte';
	import { lang } from '$lib/lang';
	import type { Lang } from '$lib/manifest';
	import { labsCopy } from './copy';
	import { loadTokenizers, tryTokenize, TOKEN_SAMPLES, TOKENIZERS, type TokenizerId, type TokenPreset } from './tokenizers';
	const t = $derived(labsCopy[$lang]);
	const LANGS: Lang[] = ['zh', 'ja', 'en'];
	const PRESETS = (Object.keys(TOKEN_SAMPLES) as TokenPreset[]).filter((p) => p !== 'everydayOriginal');
	let preset = $state<TokenPreset | null>('everyday');
	let texts = $state<Record<Lang, string>>({ ...TOKEN_SAMPLES.everyday });
	let debouncedTexts = $state<Record<Lang, string>>({ ...TOKEN_SAMPLES.everyday });
	let view = $state<TokenizerId>('o200k');
	let rootEl = $state<HTMLDivElement | null>(null);
	let activated = $state(false);
	let encoders = $state.raw<Awaited<ReturnType<typeof loadTokenizers>> | null>(null);
	let failed = $state(false);
	let editTimer: ReturnType<typeof setTimeout> | null = null;

	function activate() {
		if (activated) return;
		activated = true;
		loadTokenizers().then(
			(loaded) => (encoders = loaded),
			() => (failed = true)
		);
	}

	onMount(() => {
		const hash = window.location.hash;
		if (!hash || hash === '#tokens' || typeof IntersectionObserver === 'undefined') {
			activate();
			return () => {
				if (editTimer) clearTimeout(editTimer);
			};
		}
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					activate();
					observer.disconnect();
				}
			},
			{ rootMargin: '200px 0px' }
		);
		if (rootEl) observer.observe(rootEl);
		return () => {
			observer.disconnect();
			if (editTimer) clearTimeout(editTimer);
		};
	});

	const task = latestResult<Awaited<ReturnType<typeof tryTokenize>>>();
	$effect(() => {
		const active = encoders;
		const input = { ...debouncedTexts };
		if (active) void task.run(() => tryTokenize(active, input), { keepPrevious: true });
		return () => task.invalidate();
	});
	const results = $derived(task.value?.results ?? null);
	const fewest = (id: TokenizerId) => (results ? Math.min(...LANGS.map((l) => results[l][id].count)) : 0);
	const shown = (text: string) => text.replaceAll('\n', '↵');
	const tokenUnit = (count: number) => ($lang === 'en' && count === 1 ? 'token' : t.tokens);
	function choose(next: TokenPreset) {
		activate();
		if (editTimer) {
			clearTimeout(editTimer);
			editTimer = null;
		}
		preset = next;
		texts = { ...TOKEN_SAMPLES[next] };
		debouncedTexts = { ...TOKEN_SAMPLES[next] };
	}
	function edit(l: Lang, value: string) {
		activate();
		texts = { ...texts, [l]: value };
		preset = null;
		if (editTimer) clearTimeout(editTimer);
		editTimer = setTimeout(() => {
			editTimer = null;
			debouncedTexts = { ...texts };
		}, 150);
	}
	function reset() {
		choose('everyday');
		view = 'o200k';
	}
</script>

<div bind:this={rootEl}>
<p class="lab-task"><strong>{t.try}</strong> {t.tokenTry}</p>
<div class="lab-presets" role="group" aria-label={t.tokenTitle}>
	{#each PRESETS as p}<button class="lab-button" class:chosen={preset === p} aria-pressed={preset === p} onclick={() => choose(p)}>{t.tokenPresets[p]}</button>{/each}
</div>
{#if failed}
	<p class="lab-result" role="alert">{t.tokenFailed}</p>
{:else if task.failed || task.value?.failed}
	<p class="lab-result" role="alert">{t.tokenInputFailed}</p>
{:else if !results}
	<p class="lab-note" role="status">{t.tokenLoading}</p>
{:else}
	<div class="token-table-wrap">
		<table class="token-table" data-testid="token-table">
			<thead><tr><th scope="col"></th>{#each LANGS as l}<th scope="col" lang={l}>{t.languageNames[l]}</th>{/each}</tr></thead>
			<tbody>
				{#each TOKENIZERS as id}
					<tr><th scope="row">{t.tokenizers[id]}</th>{#each LANGS as l}<td class:fewest={results[l][id].count === fewest(id)} data-testid={`count-${id}-${l}`}>{results[l][id].count}</td>{/each}</tr>
				{/each}
				<tr class="chars"><th scope="row">{t.characters}</th>{#each LANGS as l}<td>{[...texts[l]].length}</td>{/each}</tr>
			</tbody>
		</table>
	</div>
	<ul class="token-notes">{#each TOKENIZERS as id}<li><strong>{t.tokenizers[id]}</strong>{t.colon}{t.tokenizerNotes[id]}</li>{/each}</ul>
{/if}
<div class="lab-presets" role="group" aria-label={t.showPieces}>
	<span class="small-meta">{t.showPieces}</span>
	{#each TOKENIZERS as id}<button class="lab-button quiet" class:chosen={view === id} aria-pressed={view === id} onclick={() => (view = id)}>{t.tokenizers[id]}</button>{/each}
</div>
<div class="token-inputs">
	{#each LANGS as l}
		<div class="source-card">
			<label class="small-meta" for={`token-text-${l}`}>{t.languageNames[l]}{#if results}{t.colon}{results[l][view].count} {tokenUnit(results[l][view].count)}{/if}</label>
			<textarea id={`token-text-${l}`} class="token-text" lang={l} rows="2" maxlength="600" value={texts[l]} oninput={(event) => edit(l, event.currentTarget.value)}></textarea>
			{#if results}
				<p class="token-pieces" lang={l} aria-hidden="true">{#each results[l][view].pieces as piece, i}<span class="token-piece" class:alt={i % 2 === 1}>{shown(piece.text)}{#if piece.tokens > 1}<sub>×{piece.tokens}</sub>{/if}</span>{/each}</p>
			{/if}
		</div>
	{/each}
</div>
<p class="lab-note">{t.pieceHint}</p>
<p class="lab-note">{t.tokenNote}</p>
<p class="lab-note">{t.tokenPolicy}</p>
<CommunityTokenCounts texts={debouncedTexts} active={activated} />
<p class="lab-takeaway"><strong>{t.takeaway}</strong> {t.tokenTakeaway}</p>
<button class="lab-button" onclick={reset}>{t.reset}</button>
</div>
