import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { gunzipSync, gzipSync } from "node:zlib";
import { build } from "vite";
import { fetchDemoFixtures } from "./fetch-demo-fixtures.mjs";

await fetchDemoFixtures();

await build({ configFile: "vite.demo.config.ts" });
await build({
	configFile: "vite.demo.config.ts",
	publicDir: false,
	build: {
		ssr: "src/features/demo/render-demo.tsx",
		outDir: ".demo-ssr",
		rollupOptions: { input: "src/features/demo/render-demo.tsx" },
	},
});
const { renderDemo } = await import("../.demo-ssr/render-demo.js");
const fixtures = new URL("../demo-public/fixtures/", import.meta.url);
const index = JSON.parse(readFileSync(new URL("index.json", fixtures), "utf8"));
const { html, seed, queries } = renderDemo({
	index,
	readFile: (file) => {
		const bytes = readFileSync(new URL(file, fixtures));
		return (
			bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes
		).toString("utf8");
	},
});
// Shard the 43 MB fixtures/index.json by recorded path so the browser only
// downloads and parses the tiny shard(s) for endpoints the visitor actually hits
// (<25 KB on startup instead of 43 MB / 1.5s main-thread freeze).
const byPath = new Map();
for (const entry of index) {
	let list = byPath.get(entry.path);
	if (!list) {
		list = [];
		byPath.set(entry.path, list);
	}
	list.push(entry);
}
await mkdir("dist-demo/fixtures/shards", { recursive: true });
const manifest = {};
await Promise.all(
	[...byPath.entries()].map(async ([path, entries]) => {
		const file = `shards/${createHash("sha256").update(path).digest("hex").slice(0, 16)}.json.gz`;
		manifest[path] = file;
		await writeFile(
			`dist-demo/fixtures/${file}`,
			gzipSync(Buffer.from(JSON.stringify(entries), "utf8")),
		);
	}),
);
await writeFile("dist-demo/fixtures/manifest.json", JSON.stringify(manifest));
const template = await readFile("dist-demo/demo.html", "utf8");
if (!template.includes("<!--demo-html-->"))
	throw new Error("Missing demo render slot");
// Keep the 1.3 MB hydration seed out of demo.html so the iframe's first paint
// only downloads the ~235 KB prerendered DOM. hydrateDemo() fetches demo-seed.json
// lazily when preparing or activating the interactive demo.
await writeFile("dist-demo/demo-seed.json", seed);
await writeFile(
	"dist-demo/demo.html",
	template.replace("<!--demo-html-->", () => html),
);
console.log(
	`Prerendered the real product DOM with ${queries} recorded answers (${byPath.size} fixture shards); interactive chunks and demo-seed.json are deferred until Explore.`,
);
