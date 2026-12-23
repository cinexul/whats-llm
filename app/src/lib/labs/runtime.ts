/** Shared host selection, not duplicated algorithm implementations. */
export const isNative = (): boolean => {
	if (typeof window === 'undefined') return false;
	const internals = (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__;
	return typeof internals === 'object' && internals !== null && !(internals instanceof Element) &&
		typeof (internals as { invoke?: unknown }).invoke === 'function';
};
export async function invokeCore<T>(command: string, args: Record<string, unknown>): Promise<T> {
	const { invoke } = await import('@tauri-apps/api/core');
	return invoke<T>(command, args);
}
