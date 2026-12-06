import {
	QueryClient,
	QueryClientProvider,
	type QueryKey,
} from "@tanstack/react-query";
import {
	startTransition,
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useState,
	useSyncExternalStore,
} from "react";
import { MemoryRouter } from "react-router-dom";
import { AppRouter } from "@/app/AppRouter";
import { useMountEffect } from "@/app/hooks/useMountEffect";
import { ThemeProvider } from "@/app/providers/ThemeProvider";
import { Button } from "@/app/ui/button";
import { DateRangeProvider } from "@/features/analytics/date-range/DateRangeProvider";
import { planUsageQueryKey } from "@/features/costs/plan-usage/use-plan-usage";
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import { SelfHostContext } from "@/features/self-hosted/self-host-info";
import { SessionsPage } from "@/features/sessions/sessions-page";
import { WorkspaceStateProvider } from "@/features/workspace/organization/OrganizationProvider";
import { orpc } from "@/lib/orpc";
import {
	getDemoActive,
	getDemoServerActive,
	subscribeDemoActive,
} from "./demo-activation";
import { prepareDemoBackend } from "./demo-backend";
import { setDemoLiveSessions } from "./demo-live";
import { DEMO_RANGE, DemoRuntimeContext, type DemoSeed } from "./demo-runtime";

export function createDemoQueryClient() {
	return new QueryClient({
		defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
	});
}

/** The answers the demo renders before its backend connects: the seed's
 *  dashboard, stat card trends, repositories, navigation and last upload. */
export function demoSeedQueries(seed: DemoSeed): Array<[QueryKey, unknown]> {
	const answers = [seed.dashboard, ...seed.previews];
	const seededMetrics = Object.fromEntries(
		answers
			.filter(({ input }) => input.splitBy === "none")
			.map(({ input, data }) => {
				const metric = input.requestedMetric ?? "cost";
				return [metric, data.metrics[metric]];
			}),
	);
	const seeded: Array<[QueryKey, unknown]> = [
		...(seed.queries ?? []),
		...answers.map(({ input, data }): [QueryKey, unknown] => [
			[
				"org",
				seed.organization.id,
				...orpc.analytics.overview.costs.queryOptions({ input }).queryKey,
			],
			input.splitBy === "none"
				? { ...data, metrics: { ...data.metrics, ...seededMetrics } }
				: data,
		]),
		[
			[
				"org",
				seed.organization.id,
				...orpc.analytics.repositories.list.queryOptions({}).queryKey,
			],
			seed.repositories,
		],
		[
			[
				"org",
				seed.organization.id,
				...orpc.analytics.repositories.navigation.queryOptions({}).queryKey,
			],
			seed.navigation,
		],
		[
			[
				"org",
				seed.organization.id,
				...orpc.analytics.sessions.lastUpload.queryOptions().queryKey,
			],
			seed.lastUpload,
		],
		[planUsageQueryKey(DEMO_RANGE), seed.planUsage],
	];
	return seeded;
}

function DemoActivationEffects({
	connection,
	onRetry,
}: {
	connection: "idle" | "connecting" | "live" | "error";
	onRetry: () => void;
}) {
	const active = useSyncExternalStore(
		subscribeDemoActive,
		getDemoActive,
		getDemoServerActive,
	);
	useLayoutEffect(() => {
		// Focus once on entry, never when a later network response arrives.
		// Preserve a control the visitor has already focused themselves.
		if (active && document.activeElement === document.body) {
			document
				.querySelector<HTMLElement>(
					'.cost-page-scroll, [data-slot="sessions-overview-scroll-container"]',
				)
				?.focus({ preventScroll: true });
		}
	}, [active]);

	if (!active || connection !== "error") return null;
	return (
		<div
			role="alert"
			className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 corner-m bg-surface p-xl text-ink edge-m border-line shadow-float"
		>
			The demo data could not load.{" "}
			<Button variant="link" size="inline" onClick={onRetry}>
				Try again
			</Button>
		</div>
	);
}

export function DemoRoot({
	seed,
	client: givenClient,
}: {
	seed: DemoSeed;
	client?: QueryClient;
}) {
	const [{ client, seeded, initialEntries }] = useState(() => {
		const client = givenClient ?? createDemoQueryClient();
		// Render the actual dashboard and its stat card trends before activation.
		// The stat cards read every session metric from one answer, so each
		// seeded answer carries every seeded metric.
		const seeded = demoSeedQueries(seed);
		for (const [queryKey, data] of seeded)
			client.setQueryData(queryKey, data, { updatedAt: 0 });
		return {
			client,
			seeded,
			initialEntries: [
				`/dashboard?from=${DEMO_RANGE.startDate}&to=${DEMO_RANGE.endDate}`,
			],
		};
	});
	const [connection, setConnection] = useState<
		"idle" | "connecting" | "live" | "error"
	>("idle");
	const live = connection === "live";
	const runtimeValue = useMemo(() => ({ seed, live }), [seed, live]);
	const workspaceValue = useMemo(
		() => ({
			state: {
				activeOrg: seed.organization,
				organizations: [seed.organization],
				isLoading: false,
			},
			meta: { isOrgAdmin: true, readsEverySession: true },
			actions: {
				switchOrganization: async () => {
					throw new Error("The demo has one workspace.");
				},
			},
		}),
		[seed.organization],
	);
	const connect = useCallback(async () => {
		setConnection("connecting");
		try {
			setDemoLiveSessions(seed.sessions);
			await prepareDemoBackend();
			await new Promise<void>((resolve) =>
				requestAnimationFrame(() => resolve()),
			);
			startTransition(() => {
				for (const [queryKey, data] of seeded)
					client.setQueryData(queryKey, data);
				setConnection("live");
			});
			document.documentElement.dataset.demoLive = "";
		} catch {
			setConnection("error");
		}
	}, [client, seeded, seed.sessions]);
	useEffect(() => {
		if (connection === "idle") void connect();
	}, [connection, connect]);
	useMountEffect(() => {
		document.documentElement.dataset.demoHydrated = "";
	});
	return (
		<DemoRuntimeContext.Provider value={runtimeValue}>
			<SelfHostContext.Provider value={seed.selfHost}>
				<ThemeProvider pageTheme="dark">
					<QueryClientProvider client={client}>
						<MemoryRouter initialEntries={initialEntries}>
							<WorkspaceStateProvider value={workspaceValue}>
								<DateRangeProvider storageKey="demoDateRange">
									<div className="h-full" data-demo-surface>
										<AppRouter
											rootRedirectTarget="/dashboard"
											dashboardComponent={DashboardPage}
											sessionComponent={SessionsPage}
										/>
									</div>
								</DateRangeProvider>
							</WorkspaceStateProvider>
						</MemoryRouter>
					</QueryClientProvider>
				</ThemeProvider>
			</SelfHostContext.Provider>
			<DemoActivationEffects
				connection={connection}
				onRetry={() => void connect()}
			/>
		</DemoRuntimeContext.Provider>
	);
}
