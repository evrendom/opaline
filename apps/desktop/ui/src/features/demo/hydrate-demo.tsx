import { startTransition } from "react";
import { hydrateRoot } from "react-dom/client";
import { parseSelfHostInfo } from "@/features/self-hosted/self-host-info";
import { DemoRoot } from "./demo-root";
import type { DemoSeed } from "./demo-runtime";

async function loadDemoSeed(): Promise<DemoSeed> {
	let raw: unknown;
	const inline = document.getElementById("demo-seed")?.textContent?.trim();
	if (inline && inline !== "null") {
		raw = JSON.parse(inline);
	} else {
		const response = await fetch(`${import.meta.env.BASE_URL}demo-seed.json`);
		if (!response.ok) throw new Error("Demo seed could not load");
		raw = await response.json();
	}
	if (!raw || typeof raw !== "object" || !("dashboard" in raw)) {
		throw new Error("Demo seed payload is invalid");
	}
	// The seed is already validated by DemoSeedSchema.parse() at build time in
	// render-demo.tsx; skip redundant 1.5s client-side Zod validation of 1.2 MB
	// of static fixture data and only normalize the small selfHost block.
	const record = raw as Record<string, unknown>;
	const selfHost = parseSelfHostInfo(record.selfHost);
	if (!selfHost) throw new Error("Demo selfHost payload is invalid");
	return { ...record, selfHost } as DemoSeed;
}

export async function hydrateDemo() {
	const root = document.getElementById("root");
	if (!root) throw new Error("Demo document is incomplete");
	const seedData = await loadDemoSeed();
	// Yield one frame between JSON decode and React hydration so background
	// preparation never stacks both tasks into a single WebKit long task.
	await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	startTransition(() => {
		hydrateRoot(root, <DemoRoot seed={seedData} />, {
			onRecoverableError(error) {
				document.documentElement.dataset.demoHydrationError = "";
				console.error("Product demo hydration failed", error);
			},
		});
	});
}
