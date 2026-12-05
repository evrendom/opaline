import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { MinimapHeads } from "@/features/sessions/reader/minimap/session-reader-minimap-heads";
import { Avatar, AvatarFallback } from "./avatar";

describe("Avatar sizing", () => {
	test("lets a caller's size-* class replace the default size utility", () => {
		const sm = renderToStaticMarkup(
			<Avatar size="sm" className="size-3.5">
				<AvatarFallback>E</AvatarFallback>
			</Avatar>,
		);
		expect(sm).toContain('data-size="sm"');
		expect(sm).toContain("size-3.5");
		expect(sm).not.toContain("size-6");
		expect(sm).not.toContain("data-[size=sm]:size-6");

		const xs = renderToStaticMarkup(
			<Avatar size="xs">
				<AvatarFallback>E</AvatarFallback>
			</Avatar>,
		);
		expect(xs).toContain('data-size="xs"');
		expect(xs).toContain("size-4");
		expect(xs).toContain("group-data-[size=xs]/avatar:text-body-xxs");
		expect(xs).toContain("[text-box-trim:trim-both]");
		expect(xs).toContain("[text-box-edge:cap_alphabetic]");
	});

	test("renders 16px minimap heads centered on the rail start when unfocused and clamped when focused", () => {
		const unfocused = renderToStaticMarkup(
			<MinimapHeads
				focus={null}
				member={{ imageUrl: undefined, label: "Evren" }}
				model="claude-opus-4-6"
				parts={[
					{ height: 20, kind: "member", top: 0 },
					{ height: 80, kind: "agent", top: 20 },
				]}
				scale={1}
				width={104}
			/>,
		);
		expect(unfocused).toContain('data-size="xs"');
		expect(unfocused).toContain("top:-8px");
		expect(unfocused).not.toContain("scale-50");
		expect(unfocused).not.toContain("data-[size=sm]:size-6");

		const focused = renderToStaticMarkup(
			<MinimapHeads
				focus="sub-1"
				member={{ imageUrl: undefined, label: "Evren" }}
				model="claude-opus-4-6"
				parts={[
					{ height: 20, kind: "member", top: -40 },
					{ height: 80, kind: "agent", top: -20 },
					{ height: 40, id: "sub-1", kind: "subagent", lane: 0, top: 10 },
				]}
				scale={1}
				width={104}
			/>,
		);
		expect(focused).toContain('top:0"');
		expect(focused).not.toContain("scale-75");
	});
});
