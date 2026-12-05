import {
	createFixtureFetch,
	type DemoFetch,
	type DemoFixtureIndex,
	recordedPath,
	servesFromFixtures,
} from "./demo-fixtures";
import { answerLive } from "./demo-live";

const FIXTURES_URL = `${import.meta.env.BASE_URL}fixtures/`;

type FixtureManifest = Readonly<Record<string, string>>;

let installed = false;
let manifestPromise: Promise<FixtureManifest | null> | null = null;
let index: Promise<DemoFixtureIndex> | null = null;
const shardHandlers = new Map<string, Promise<DemoFetch>>();
const files = new Map<string, Promise<string>>();

export function installDemoBackend(): void {
	if (installed) return;
	installed = true;
	const network: DemoFetch = window.fetch.bind(window);
	const readFile = (file: string) => {
		let text = files.get(file);
		if (!text) {
			text = network(`${FIXTURES_URL}${file}`).then(async (response) => {
				if (!response.ok) throw new Error("The demo data could not load.");
				const bytes = new Uint8Array(await response.arrayBuffer());
				if (bytes[0] !== 0x1f || bytes[1] !== 0x8b)
					return new TextDecoder().decode(bytes);
				return new Response(
					new Blob([bytes])
						.stream()
						.pipeThrough(new DecompressionStream("gzip")),
				).text();
			});
			text.catch(() => files.delete(file));
			files.set(file, text);
		}
		return text;
	};
	const loadManifest = () => {
		manifestPromise ??= network(`${FIXTURES_URL}manifest.json`)
			.then((response) =>
				response.ok ? (response.json() as Promise<FixtureManifest>) : null,
			)
			.catch(() => null);
		return manifestPromise;
	};
	const loadIndex = () => {
		index ??= network(`${FIXTURES_URL}index.json`).then((response) => {
			if (!response.ok) throw new Error("The demo data could not load.");
			return response.json() as Promise<DemoFixtureIndex>;
		});
		index.catch(() => {
			index = null;
		});
		return index;
	};
	let fallbackAnswer: DemoFetch | null = null;
	const getShardHandler = (path: string, shardFile: string | undefined) => {
		if (!shardFile) {
			return Promise.resolve(
				createFixtureFetch([], readFile, network, () => window.location.origin),
			);
		}
		let handler = shardHandlers.get(path);
		if (!handler) {
			handler = readFile(shardFile).then((text) =>
				createFixtureFetch(
					JSON.parse(text) as DemoFixtureIndex,
					readFile,
					network,
					() => window.location.origin,
				),
			);
			handler.catch(() => shardHandlers.delete(path));
			shardHandlers.set(path, handler);
		}
		return handler;
	};
	const demoFetch: DemoFetch = async (input, init) => {
		const url = new URL(
			input instanceof Request ? input.url : String(input),
			window.location.href,
		);
		if (
			url.origin !== window.location.origin ||
			!servesFromFixtures(url.pathname)
		)
			return network(input, init);
		const manifest = await loadManifest();
		let recorded: DemoFetch;
		if (manifest) {
			const path = recordedPath(url.pathname);
			recorded = await getShardHandler(path, manifest[path]);
		} else {
			fallbackAnswer ??= createFixtureFetch(
				await loadIndex(),
				readFile,
				network,
				() => window.location.origin,
			);
			recorded = fallbackAnswer;
		}
		return (
			(await answerLive(url.pathname, input, init, () =>
				recorded(input, init),
			)) ?? recorded(input, init)
		);
	};
	Object.defineProperty(window, "fetch", {
		configurable: true,
		writable: true,
		value: demoFetch,
	});
}

export function prepareDemoBackend(): Promise<unknown> {
	installDemoBackend();
	return window.fetch(
		new URL("/api/demo/auth/get-session", window.location.href),
	);
}
