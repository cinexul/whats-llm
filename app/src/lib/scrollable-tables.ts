/**
 * 表格宽到需要横向滚动时，让它能用键盘选中并滚动，并以表头作为名称。
 * 不需要滚动的表格不加入Tab顺序，免得多出无用的停留点。
 */
export function watchScrollableTables(root: HTMLElement): (() => void) | undefined {
	const wraps = [...root.querySelectorAll<HTMLElement>('.table-wrap')];
	if (wraps.length === 0 || typeof ResizeObserver === 'undefined') return;

	const update = (wrap: HTMLElement) => {
		if (wrap.scrollWidth > wrap.clientWidth + 1) {
			const headers = [...wrap.querySelectorAll('thead th')].map((th) => th.textContent?.trim()).filter(Boolean);
			wrap.tabIndex = 0;
			wrap.setAttribute('role', 'region');
			if (headers.length > 0) wrap.setAttribute('aria-label', headers.join(' / '));
		} else {
			wrap.removeAttribute('tabindex');
			wrap.removeAttribute('role');
			wrap.removeAttribute('aria-label');
		}
	};
	const observer = new ResizeObserver((entries) => {
		for (const entry of entries) update(entry.target as HTMLElement);
	});
	for (const wrap of wraps) observer.observe(wrap);
	return () => observer.disconnect();
}
