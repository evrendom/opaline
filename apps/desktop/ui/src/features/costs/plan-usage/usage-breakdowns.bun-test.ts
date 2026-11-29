import { expect, test } from "bun:test";
import { limitsInRange } from "./usage-breakdowns";

const WEEK = 10_080;

test("a range of one window or less divides by nothing", () => {
	expect(
		limitsInRange(WEEK, "2026-11-20T00:00:00Z", "2026-11-27T00:00:00Z"),
	).toBe(1);
	expect(
		limitsInRange(WEEK, "2026-11-27T00:00:00Z", "2026-11-28T00:00:00Z"),
	).toBe(1);
});

test("thirty days hold about 4.4 weekly limits, so 255 points read as 58%", () => {
	const limits = limitsInRange(
		WEEK,
		"2026-10-28T00:00:00Z",
		"2026-11-28T00:00:00Z",
	);
	expect(limits).toBeCloseTo(31 / 7, 5);
	expect(Math.round(255 / limits)).toBe(58);
});

test("an unknown window or range keeps points as they are", () => {
	expect(
		limitsInRange(null, "2026-10-28T00:00:00Z", "2026-11-28T00:00:00Z"),
	).toBe(1);
	expect(limitsInRange(WEEK, undefined, "2026-11-28T00:00:00Z")).toBe(1);
});
