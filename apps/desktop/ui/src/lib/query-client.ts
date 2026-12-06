import { QueryClient } from "@tanstack/react-query";
import {
	attachQuerySnapshotPersistence,
	hydrateQuerySnapshots,
} from "./query-snapshot";

export const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			staleTime: 60_000,
			gcTime: 10 * 60 * 1000,
			refetchOnWindowFocus: false,
			retry: 1,
		},
	},
});

hydrateQuerySnapshots(queryClient);
attachQuerySnapshotPersistence(queryClient);
