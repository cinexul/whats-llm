// 学習データ(設問カード=間隔反復 / 読了 / 復習ログ)のフロント側入口。
// 実体は2系統:
//  - Tauri: invoke経由でRust(study-core)の埋め込みSQLite + FSRSを叩く。
//  - ブラウザ: localStorage + 同じFSRS(fsrs.ts、Rustと同じ対照データでテスト済み)。
// どちらも同じ非同期APIを出し、UIは実装差を意識しない。
import { writable } from 'svelte/store';
import type { Lang } from './manifest';
import { AGAIN, DAY, GOOD, replay, schedule } from './fsrs';
import { isNative } from './labs/runtime';

export { DAY };
const LANGS: Lang[] = ['zh', 'ja', 'en'];

/** 1設問のカード。RustのCardと同形(serde camelCase)。 */
export interface StudyCard {
	id: string; // lang:slug:qhash
	lang: string;
	slug: string;
	qn: number;
	qhash: string;
	stability: number | null;
	difficulty: number | null;
	state: number; // 0 new（新卡）/ 2 review（复习）/ 3 relearning（重新学习）
	due: number | null; // Unix时间戳，单位为毫秒
	lastReview: number | null;
	reps: number;
	lapses: number;
}

export interface Review {
	cardId: string;
	ts: number;
	rating: number; // 1 Again（重来）/ 3 Good（良好）
	elapsedMs: number | null;
	scheduledDays: number | null;
}

export type Mastery = 'new' | 'learning' | 'reviewing' | 'mastered';

// ===== バックエンド抽象 =====
interface Backend {
	recordAnswer(
		lang: Lang,
		slug: string,
		qn: number,
		qhash: string,
		correct: boolean,
		elapsedMs: number | null
	): Promise<StudyCard>;
	allCards(lang: Lang): Promise<StudyCard[]>;
	allReviews(lang: Lang): Promise<Review[]>;
	markRead(lang: Lang, slug: string, ts: number): Promise<void>;
	readSlugs(lang: Lang): Promise<string[]>;
	resetProgress(): Promise<void>;
}

// ---- Tauri実装 ----
const tauri: Backend = {
	async recordAnswer(lang, slug, qn, qhash, correct, elapsedMs) {
		const { invoke } = await import('@tauri-apps/api/core');
		const safeElapsed = elapsedMs == null ? null : Math.max(0, Math.trunc(elapsedMs));
		return invoke<StudyCard>('study_record_answer', {
			lang,
			slug,
			qn,
			qhash,
			correct,
			elapsedMs: safeElapsed,
			now: Date.now()
		});
	},
	async allCards(lang) {
		const { invoke } = await import('@tauri-apps/api/core');
		return invoke<StudyCard[]>('study_all_cards', { lang });
	},
	async allReviews(lang) {
		const { invoke } = await import('@tauri-apps/api/core');
		return invoke<Review[]>('study_all_reviews', { lang });
	},
	async markRead(lang, slug, ts) {
		const { invoke } = await import('@tauri-apps/api/core');
		await invoke('study_mark_read', { lang, slug, ts });
	},
	async readSlugs(lang) {
		const { invoke } = await import('@tauri-apps/api/core');
		return invoke<string[]>('study_read_slugs', { lang });
	},
	async resetProgress() {
		const { invoke } = await import('@tauri-apps/api/core');
		await invoke('study_reset');
	}
};

// ---- ブラウザ(localStorage)実装 ----
export const STUDY_STORAGE_KEY = 'study-v1';
const LS = STUDY_STORAGE_KEY;
const META_LS = 'study-metadata-v1';
// 以前的网页版用简化的间隔规则；标记不在时，按答题记录用FSRS重算一遍卡片
const SCHEDULER_KEY = 'study-scheduler';
const SCHEDULER = 'fsrs-6';
interface LocalData {
	cards: Record<string, StudyCard>;
	reviews: Review[];
	read: Partial<Record<Lang, string[]>>;
}

function loadLocal(): LocalData {
	if (typeof localStorage === 'undefined') return { cards: {}, reviews: [], read: {} };
	try {
		const d = JSON.parse(localStorage.getItem(LS) ?? 'null');
		if (d && typeof d === 'object') {
			return { cards: d.cards ?? {}, reviews: d.reviews ?? [], read: d.read ?? {} };
		}
	} catch {
		/* 既定値 */
	}
	return { cards: {}, reviews: [], read: {} };
}

function saveLocal(d: LocalData) {
	if (typeof localStorage !== 'undefined') localStorage.setItem(LS, JSON.stringify(d));
}

function saveReadTimestamp(lang: Lang, slug: string, ts: number) {
	if (typeof localStorage === 'undefined') return;
	try {
		const raw = JSON.parse(localStorage.getItem(META_LS) ?? 'null');
		const read: { lang: Lang; slug: string; ts: number }[] = Array.isArray(raw?.read) ? raw.read : [];
		const kv: Record<string, string> = raw?.kv && typeof raw.kv === 'object' && !Array.isArray(raw.kv) ? raw.kv : {};
		const nextRead = read.filter((r) => !(r.lang === lang && r.slug === slug));
		nextRead.push({ lang, slug, ts });
		localStorage.setItem(META_LS, JSON.stringify({ read: nextRead, kv }));
	} catch {
		/* 仅记录时间戳失败不影响已读标记本身 */
	}
}

/** 网页版第一次换成FSRS时，用已有的答题记录重算每张卡片。 */
function upgradeLocalScheduler() {
	try {
		if (typeof localStorage === 'undefined' || localStorage.getItem(SCHEDULER_KEY) === SCHEDULER) return;
		const d = loadLocal();
		const history = new Map<string, Review[]>();
		for (const r of d.reviews) history.set(r.cardId, [...(history.get(r.cardId) ?? []), r]);
		let changed = false;
		for (const [id, card] of Object.entries(d.cards)) {
			const reviews = history.get(id);
			if (reviews?.length) { d.cards[id] = replay(card, reviews); changed = true; }
		}
		if (changed) saveLocal(d);
		localStorage.setItem(SCHEDULER_KEY, SCHEDULER);
	} catch {
		/* 存不下就先保持原样，下次打开再试；答题记录本身没有动 */
	}
}

const local: Backend = {
	async recordAnswer(lang, slug, qn, qhash, correct, elapsedMs) {
		const d = loadLocal();
		const id = `${lang}:${slug}:${qhash}`;
		const now = Date.now();
		const safeElapsed = elapsedMs == null ? null : Math.max(0, Math.trunc(elapsedMs));
		const previous = d.cards[id] ?? { id, lang, slug, qn, qhash, stability: null, difficulty: null, state: 0, due: null, lastReview: null, reps: 0, lapses: 0 };
		const { card, rating, intervalDays } = schedule({ ...previous, qn }, correct ? GOOD : AGAIN, now);
		d.cards[id] = card;
		d.reviews.push({ cardId: id, ts: now, rating, elapsedMs: safeElapsed, scheduledDays: intervalDays });
		saveLocal(d);
		return card;
	},
	async allCards(lang) {
		const d = loadLocal();
		return Object.values(d.cards)
			.filter((c) => c.lang === lang)
			.sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : a.qn - b.qn));
	},
	async allReviews(lang) {
		const d = loadLocal();
		const ids = new Set(
			Object.values(d.cards)
				.filter((c) => c.lang === lang)
				.map((c) => c.id)
		);
		return d.reviews.filter((r) => ids.has(r.cardId));
	},
	async markRead(lang, slug, ts) {
		const d = loadLocal();
		const arr = new Set(d.read[lang] ?? []);
		arr.add(slug);
		d.read[lang] = [...arr];
		saveLocal(d);
		saveReadTimestamp(lang, slug, ts);
	},
	async readSlugs(lang) {
		return loadLocal().read[lang] ?? [];
	},
	async resetProgress() {
		saveLocal({ cards: {}, reviews: [], read: {} });
		try { localStorage.removeItem(META_LS); } catch { /* 忽略清理错误 */ }
	}
};

const getBackend = (): Backend => (isNative() ? tauri : local);

// ===== リアクティブなストア(現在語のカード / 読了)=====
function emptyCards(): Record<Lang, StudyCard[]> {
	return { zh: [], ja: [], en: [] };
}
function emptyRead(): Record<Lang, Set<string>> {
	return { zh: new Set(), ja: new Set(), en: new Set() };
}

export const cardsStore = writable<Record<Lang, StudyCard[]>>(emptyCards());
/** 桌面版学习数据库打不开时的原因；网页版和正常情况下为null。 */
export const studyOpenError = writable<string | null>(null);
export const readStore = writable<Record<Lang, Set<string>>>(emptyRead());

const loadedLangs = new Set<Lang>();
const loadingLangs = new Map<Lang, Promise<void>>();
const loadRequests = new Map<Lang, number>();
let progressGeneration = 0;
let migratePromise: Promise<void> | null = null;

// 旧localStorage(read-chapters)の読了を一度だけ新ストアへ取り込む。
// 旧quiz-srs(章単位SM-2)は設問粒度へ写せないので移行しない。
async function migrateLegacy() {
	if (typeof localStorage === 'undefined') return;
	let migrated: string | null = null;
	try { migrated = localStorage.getItem('study-migrated'); } catch { return; }
	if (migrated) return;
	try {
		const raw = JSON.parse(localStorage.getItem('read-chapters') ?? 'null');
		if (Array.isArray(raw)) {
			for (const slug of raw) await getBackend().markRead('ja', slug, Date.now());
		} else if (raw && typeof raw === 'object') {
			for (const l of LANGS) {
				if (Array.isArray(raw[l])) for (const slug of raw[l]) await getBackend().markRead(l, slug, Date.now());
			}
		}
	} catch {
		/* 取り込めなくても続行 */
	}
	try { localStorage.setItem('study-migrated', '1'); } catch { /* 存储受限时本次会话仍可运行 */ }
}

function ensureMigrated(): Promise<void> {
	if (!migratePromise) {
		migratePromise = migrateLegacy().then(async () => {
			if (!isNative()) upgradeLocalScheduler();
			else {
				const { invoke } = await import('@tauri-apps/api/core');
				const reason = await invoke<string | null>('study_open_error').catch(() => null);
				studyOpenError.set(typeof reason === 'string' ? reason : null);
			}
		}).catch((error) => {
			migratePromise = null;
			throw error;
		});
	}
	return migratePromise;
}

/** その言語のカード・読了をストアへ読み込む(初回のみ)。 */
export async function ensureLoaded(lang: Lang): Promise<void> {
	await ensureMigrated();
	if (loadedLangs.has(lang)) return;
	let loading = loadingLangs.get(lang);
	if (!loading) {
		const generation = progressGeneration;
		loading = reload(lang)
			.then((loaded) => {
				if (loaded && generation === progressGeneration) loadedLangs.add(lang);
			})
			.finally(() => {
				if (loadingLangs.get(lang) === loading) loadingLangs.delete(lang);
			});
		loadingLangs.set(lang, loading);
	}
	await loading;
}

// 修订或删除的问题不再计入当前统计，但保留其历史记录。
// 使用与阅读页和复习页相同的编码内容源和解析器。
async function currentCards(lang: Lang, cards: StudyCard[]): Promise<StudyCard[]> {
	if (cards.length === 0) return cards;
	const [{ loadChapterSource }, { splitQuiz, questionIdentity }] = await Promise.all([
		import('./content'), import('./quiz')
	]);
	const hashes = new Map<string, Set<string>>();
	await Promise.all([...new Set(cards.map((card) => card.slug))].map(async (slug) => {
		const source = await loadChapterSource(lang, slug);
		const questions = source === null ? [] : splitQuiz(source).quiz?.questions ?? [];
		hashes.set(slug, new Set(questions.filter((q) => q.correct).map((q) => questionIdentity(q, lang, slug))));
	}));
	return cards.filter((card) => hashes.get(card.slug)?.has(card.qhash));
}

export async function reload(lang: Lang): Promise<boolean> {
	const generation = progressGeneration;
	const request = (loadRequests.get(lang) ?? 0) + 1;
	loadRequests.set(lang, request);
	try {
		const [cards, reads] = await Promise.all([getBackend().allCards(lang), getBackend().readSlugs(lang)]);
		const activeCards = await currentCards(lang, cards);
		if (generation !== progressGeneration || loadRequests.get(lang) !== request) return false;
		cardsStore.update((m) => ({ ...m, [lang]: activeCards }));
		readStore.update((m) => ({ ...m, [lang]: new Set(reads) }));
		loadedLangs.add(lang);
		return true;
	} catch {
		// 保留已有数据，让后续调用方能重试暂时性失败。
		return false;
	}
}

/** 1設問への作答を記録し、ストアの該当カードを差し替える。 */
export async function recordAnswer(
	lang: Lang,
	slug: string,
	qn: number,
	qhash: string,
	correct: boolean,
	elapsedMs: number | null = null
): Promise<StudyCard | null> {
	const generation = progressGeneration;
	try {
		await ensureMigrated();
		const card = await getBackend().recordAnswer(lang, slug, qn, qhash, correct, elapsedMs);
		if (generation !== progressGeneration) return null;
		// 若该语言尚未完成初次加载，重新加载完整集合，避免仅剩单张卡片。
		if (!loadedLangs.has(lang)) {
			cardsStore.update((m) => {
				const list = (m[lang] ?? []).filter((c) => c.id !== card.id);
				list.push(card);
				return { ...m, [lang]: list };
			});
			void reload(lang);
			return card;
		}
		// 较早发起的快照加载不能覆盖刚保存的答案状态。
		loadRequests.set(lang, (loadRequests.get(lang) ?? 0) + 1);
		cardsStore.update((m) => {
			const list = (m[lang] ?? []).filter((c) => c.id !== card.id);
			list.push(card);
			return { ...m, [lang]: list };
		});
		return card;
	} catch {
		return null;
	}
}

export async function markRead(lang: Lang, slug: string): Promise<void> {
	const generation = progressGeneration;
	try {
		await ensureMigrated();
		await getBackend().markRead(lang, slug, Date.now());
		if (generation !== progressGeneration) return;
		readStore.update((m) => {
			const s = new Set(m[lang] ?? []);
			s.add(slug);
			return { ...m, [lang]: s };
		});
	} catch {
		/* 記録できなくても閲覧は続けられる */
	}
}

export function fetchReviews(lang: Lang): Promise<Review[]> {
	return ensureMigrated().then(() => getBackend().allReviews(lang)).catch(() => []);
}

export async function resetProgress(): Promise<void> {
	await ensureMigrated();
	await getBackend().resetProgress();
	progressGeneration++;
	loadingLangs.clear();
	cardsStore.set(emptyCards());
	readStore.set(emptyRead());
	loadedLangs.clear();
}

// ===== 導出ヘルパー =====
export function isDue(c: StudyCard, now = Date.now()): boolean {
	return c.due != null && c.due <= now;
}

export function masteryOf(c: StudyCard | undefined | null): Mastery {
	if (!c || c.reps === 0) return 'new';
	const s = c.stability ?? 0;
	if (c.reps >= 3 && s >= 21) return 'mastered';
	if (c.reps >= 2) return 'reviewing';
	return 'learning';
}

export function dueCards(cards: StudyCard[], now = Date.now()): StudyCard[] {
	return cards.filter((c) => isDue(c, now)).sort((a, b) => (a.due ?? 0) - (b.due ?? 0));
}

export function dueCount(cards: StudyCard[], now = Date.now()): number {
	return cards.reduce((n, c) => n + (isDue(c, now) ? 1 : 0), 0);
}

/**
 * 练习最近一次答错的问题，包括尚未到复习时间的卡片。
 * 当前卡片列表已排除失效测评，历史记录不变。
 */
export function mistakeCards(cards: StudyCard[], reviews: Review[], slugs?: Set<string>): StudyCard[] {
	const latest = new Map<string, Review>();
	for (const review of reviews) {
		const previous = latest.get(review.cardId);
		if (!previous || review.ts >= previous.ts) latest.set(review.cardId, review);
	}
	return cards.filter((card) => {
		if (slugs && !slugs.has(card.slug)) return false;
		const last = latest.get(card.id);
		return last ? last.rating < 3 : card.state === 3;
	});
}

/** 已保存答案的实际正确率，不是对未来记忆保持率的预测。 */
export function historicalAccuracy(reviews: Review[]): number | null {
	return reviews.length
		? Math.round((100 * reviews.filter((review) => review.rating >= 3).length) / reviews.length)
		: null;
}

const MASTERY_ORDER: Mastery[] = ['new', 'learning', 'reviewing', 'mastered'];

export interface ChapterSummary {
	answered: number;
	due: number;
	mastery: Mastery | null; // その章の最弱カードの定着度(未着手ならnull)
}

export function chapterSummary(cards: StudyCard[], slug: string, now = Date.now()): ChapterSummary {
	const cs = cards.filter((c) => c.slug === slug);
	if (cs.length === 0) return { answered: 0, due: 0, mastery: null };
	let weakest: Mastery = 'mastered';
	let due = 0;
	for (const c of cs) {
		if (isDue(c, now)) due++;
		const m = masteryOf(c);
		if (MASTERY_ORDER.indexOf(m) < MASTERY_ORDER.indexOf(weakest)) weakest = m;
	}
	return { answered: cs.length, due, mastery: weakest };
}

export function dayKey(ts: number): string {
	const d = new Date(ts);
	const m = `${d.getMonth() + 1}`.padStart(2, '0');
	const day = `${d.getDate()}`.padStart(2, '0');
	return `${d.getFullYear()}-${m}-${day}`;
}

export function localCalendarDayKey(date: Date): string {
	const m = `${date.getMonth() + 1}`.padStart(2, '0');
	const day = `${date.getDate()}`.padStart(2, '0');
	return `${date.getFullYear()}-${m}-${day}`;
}

/** 連続学習日数。今日(なければ昨日)を起点に途切れるまで本地日历按日遡る（避免夏令时重天/跳天）。 */
export function streakFromReviews(reviews: Review[], now = Date.now()): number {
	if (reviews.length === 0) return 0;
	const days = new Set(reviews.map((r) => dayKey(r.ts)));
	const cursor = new Date(now);
	cursor.setHours(12, 0, 0, 0);
	let count = 0;
	if (!days.has(localCalendarDayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
	while (days.has(localCalendarDayKey(cursor))) {
		count++;
		cursor.setDate(cursor.getDate() - 1);
	}
	return count;
}
