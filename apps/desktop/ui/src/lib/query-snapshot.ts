import type { QueryClient, QueryKey } from "@tanstack/react-query";

const STORAGE_KEY = "opaline:query-snapshot:v1";
const MAX_AGE_MS = 24 * 60 * 60 * 1_000;
const MAX_ENTRIES = 12;
const MAX_TOTAL_CHARS = 512_000;
const SAVE_DEBOUNCE_MS = 500;

interface SnapshotEntry {
	readonly key: QueryKey;
	readonly data: unknown;
	readonly savedAt: number;
}

interface SnapshotPayload {
	readonly buildId: string;
	readonly entries: readonly SnapshotEntry[];
}

function isPersistableKey(queryKey: QueryKey): boolean {
	if (!Array.isArray(queryKey) || queryKey.length === 0) return false;
	if (queryKey[0] === "selfhost" && queryKey[1] === "plan-usage") return true;
	// Organization-scoped analytics queries: ["org", orgId, "analytics", ...] or oRPC key shapes
	const serialized = JSON.stringify(queryKey);
	return (
		(serialized.includes('"overview"') && serialized.includes('"costs"')) ||
		(serialized.includes('"sessions"') && serialized.includes('"list"')) ||
		(serialized.includes('"repositories"') && serialized.includes('"list"'))
	);
}

function currentBuildId(): string {
	return typeof import.meta.env?.VITE_BUILD_ID === "string"
		? import.meta.env.VITE_BUILD_ID
		: "dev";
}

function canPersistSnapshots(): boolean {
	if (typeof window === "undefined") return false;
	const mode = import.meta.env?.MODE;
	if (mode === "test" || mode === "plugin" || mode === "product-demo")
		return false;
	try {
		return typeof window.localStorage !== "undefined";
	} catch {
		return false;
	}
}

export function hydrateQuerySnapshots(
	client: QueryClient,
	now: () => number = Date.now,
): number {
	if (!canPersistSnapshots()) return 0;
	try {
		const raw = window.localStorage.getItem(STORAGE_KEY);
		if (!raw) return 0;
		const parsed = JSON.parse(raw) as Partial<SnapshotPayload>;
		if (parsed.buildId !== currentBuildId() || !Array.isArray(parsed.entries)) {
			window.localStorage.removeItem(STORAGE_KEY);
			return 0;
		}
		const cutoff = now() - MAX_AGE_MS;
		let hydrated = 0;
		for (const entry of parsed.entries) {
			if (
				!entry ||
				!Array.isArray(entry.key) ||
				typeof entry.savedAt !== "number" ||
				entry.savedAt < cutoff ||
				entry.data === undefined
			) {
				continue;
			}
			// Mark updatedAt as 0 so TanStack Query paints immediately from the
			// cached snapshot while still treating it as stale and refetching live data.
			client.setQueryData(entry.key, entry.data, { updatedAt: 0 });
			hydrated++;
		}
		return hydrated;
	} catch {
		return 0;
	}
}

export function attachQuerySnapshotPersistence(
	client: QueryClient,
	now: () => number = Date.now,
): () => void {
	if (!canPersistSnapshots()) return () => {};
	let timer: ReturnType<typeof setTimeout> | undefined;

	const flush = () => {
		timer = undefined;
		try {
			const entries: SnapshotEntry[] = [];
			let totalChars = 0;
			const queries = client
				.getQueryCache()
				.getAll()
				.filter(
					(query) =>
						query.state.status === "success" &&
						query.state.data !== undefined &&
						query.state.dataUpdatedAt > 0 &&
						isPersistableKey(query.queryKey),
				)
				.sort((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt);

			for (const query of queries) {
				if (entries.length >= MAX_ENTRIES) break;
				const candidate: SnapshotEntry = {
					key: query.queryKey,
					data: query.state.data,
					savedAt: query.state.dataUpdatedAt || now(),
				};
				const encoded = JSON.stringify(candidate);
				if (totalChars + encoded.length > MAX_TOTAL_CHARS) continue;
				totalChars += encoded.length;
				entries.push(candidate);
			}
			const payload: SnapshotPayload = {
				buildId: currentBuildId(),
				entries,
			};
			window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
		} catch {
			// Quota or serialization failures must never break the UI.
		}
	};

	const scheduleFlush = () => {
		if (timer !== undefined) return;
		timer = setTimeout(flush, SAVE_DEBOUNCE_MS);
	};

	const unsubscribe = client.getQueryCache().subscribe((event) => {
		if (
			event.type === "updated" &&
			event.action.type === "success" &&
			isPersistableKey(event.query.queryKey)
		) {
			scheduleFlush();
		}
	});

	return () => {
		unsubscribe();
		if (timer !== undefined) clearTimeout(timer);
	};
}
