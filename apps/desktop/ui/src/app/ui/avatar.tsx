import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";
import type * as React from "react";

import { cn } from "@/lib/utils";

const AVATAR_SIZE = {
	md: "size-8",
	sm: "size-6",
	xs: "size-4",
} as const;

function Avatar({
	className,
	size = "md",
	...props
}: AvatarPrimitive.Root.Props & {
	size?: keyof typeof AVATAR_SIZE;
}) {
	return (
		<AvatarPrimitive.Root
			data-slot="avatar"
			data-size={size}
			className={cn(
				"group/avatar relative flex shrink-0 corner-full select-none after:absolute after:inset-0 after:corner-full after:edge-m after:border-line",
				AVATAR_SIZE[size],
				className,
			)}
			{...props}
		/>
	);
}

function AvatarImage({ className, ...props }: AvatarPrimitive.Image.Props) {
	return (
		<AvatarPrimitive.Image
			data-slot="avatar-image"
			className={cn(
				"aspect-square size-full corner-full object-cover",
				className,
			)}
			{...props}
		/>
	);
}

function AvatarFallback({
	className,
	children,
	...props
}: AvatarPrimitive.Fallback.Props) {
	return (
		<AvatarPrimitive.Fallback
			data-slot="avatar-fallback"
			className={cn(
				"flex size-full items-center justify-center corner-full bg-field text-body-xl text-ink-3 group-data-[size=sm]/avatar:text-body-m group-data-[size=xs]/avatar:text-body-xxs",
				className,
			)}
			{...props}
		>
			{typeof children === "string" || typeof children === "number" ? (
				<span className="line-solid [text-box-edge:cap_alphabetic] [text-box-trim:trim-both]">
					{children}
				</span>
			) : (
				children
			)}
		</AvatarPrimitive.Fallback>
	);
}

function AvatarGroup({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="avatar-group"
			className={cn(
				"group/avatar-group flex -space-x-m *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-canvas",
				className,
			)}
			{...props}
		/>
	);
}

function AvatarGroupCount({
	className,
	...props
}: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="avatar-group-count"
			className={cn(
				"relative flex size-8 shrink-0 items-center justify-center corner-full bg-field text-body-xl text-ink-3 ring-2 ring-canvas group-has-data-[size=sm]/avatar-group:size-6 group-has-data-[size=sm]/avatar-group:text-body-m group-has-data-[size=xs]/avatar-group:size-4 group-has-data-[size=xs]/avatar-group:text-body-xxs [&>svg]:size-4 group-has-data-[size=sm]/avatar-group:[&>svg]:size-3 group-has-data-[size=xs]/avatar-group:[&>svg]:size-2.5",
				className,
			)}
			{...props}
		/>
	);
}

export { Avatar, AvatarImage, AvatarFallback, AvatarGroup, AvatarGroupCount };
