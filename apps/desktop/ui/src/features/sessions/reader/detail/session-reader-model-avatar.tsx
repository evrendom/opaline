import { Skeleton } from "@/app/ui/skeleton";
import { cn } from "@/lib/utils";
import { ModelChip } from "./waterfall/session-reader-waterfall-chips";

const MODEL_AVATAR_SIZE = {
	md: { chip: "size-6", glyph: "size-3.5" },
	sm: { chip: "size-4", glyph: "size-2.5" },
} as const;

export function ModelAvatar({
	flat = false,
	loading,
	model,
	shadowless = false,
	size = "md",
	solid = false,
}: {
	shadowless?: boolean;
	flat?: boolean;
	loading: boolean;
	model: string | null;
	size?: keyof typeof MODEL_AVATAR_SIZE;
	solid?: boolean;
}) {
	const { chip, glyph } = MODEL_AVATAR_SIZE[size];
	if (loading) {
		return <Skeleton className={cn(chip, "shrink-0 corner-full")} />;
	}
	return (
		<ModelChip
			chip={cn(chip, (flat || shadowless) && "drop-shadow-none")}
			glyph={glyph}
			model={model}
			solid={solid}
		/>
	);
}
