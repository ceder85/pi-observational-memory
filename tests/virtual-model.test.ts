import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { virtualModelExtensionPaths } from "../src/runtime.js";

const virtual = { api: "pi-virtual", provider: "strata", id: "auto" };
const physical = { api: "openai-completions", provider: "strata", id: "qwen4-35b-a3b-compact" };

describe("virtualModelExtensionPaths", () => {
	let dir: string;
	beforeEach(() => {
		dir = mkdtempSync(join(tmpdir(), "om-ext-"));
		mkdirSync(join(dir, "extensions"), { recursive: true });
		process.env.PI_CODING_AGENT_DIR = dir;
	});
	afterEach(() => {
		rmSync(dir, { recursive: true, force: true });
		delete process.env.PI_CODING_AGENT_DIR;
	});

	it("returns undefined for physical models and no model", () => {
		writeFileSync(join(dir, "extensions", "strata-router.ts"), `provider: "strata", id: "auto"`);
		expect(virtualModelExtensionPaths(undefined)).toBeUndefined();
		expect(virtualModelExtensionPaths(physical as never)).toBeUndefined();
	});

	it("finds the global extension that registers the virtual model", () => {
		writeFileSync(join(dir, "extensions", "strata-router.ts"), `provider: "strata", id: "auto"`);
		writeFileSync(join(dir, "extensions", "other.ts"), `export default () => {}`);
		expect(virtualModelExtensionPaths(virtual as never)).toEqual([join(dir, "extensions", "strata-router.ts")]);
	});

	it("returns undefined when no extension matches", () => {
		writeFileSync(join(dir, "extensions", "other.ts"), `export default () => {}`);
		expect(virtualModelExtensionPaths(virtual as never)).toBeUndefined();
	});
});
