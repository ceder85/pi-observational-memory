import { describe, expect, it } from "vitest";

import { DEFAULTS, effectiveCompactThreshold, type Config } from "../src/config.js";

const config = (overrides: Partial<Config>): Config => ({ ...DEFAULTS, ...overrides });

describe("effectiveCompactThreshold", () => {
	it("scales the ratio by the live context window", () => {
		const cfg = config({ compactAtContextRatio: 0.5, compactAtContextTokens: 150_000 });
		expect(effectiveCompactThreshold(cfg, 128_000)).toBe(64_000);
		expect(effectiveCompactThreshold(cfg, 200_000)).toBe(100_000);
		expect(effectiveCompactThreshold(cfg, 1_000_000)).toBe(500_000);
	});

	it("falls back to the fixed threshold when no ratio is configured", () => {
		expect(effectiveCompactThreshold(config({}), 128_000)).toBe(150_000);
	});

	it("falls back to the fixed threshold when the context window is unknown", () => {
		const cfg = config({ compactAtContextRatio: 0.5 });
		expect(effectiveCompactThreshold(cfg, null)).toBe(150_000);
		expect(effectiveCompactThreshold(cfg, undefined)).toBe(150_000);
		expect(effectiveCompactThreshold(cfg, 0)).toBe(150_000);
	});
});