import { describe, expect, it } from "vitest";

import { OM_ENABLED, type Entry } from "../src/ledger/index.js";
import { readGateFromLedger } from "../src/index.js";

const gate = (enabled: boolean | undefined): Entry => ({
	type: "custom",
	id: "gate",
	customType: OM_ENABLED,
	data: { enabled },
});

const msg = (id: string): Entry => ({ type: "message", id });

describe("readGateFromLedger", () => {
	it("defaults ON when the session never set the gate", () => {
		expect(readGateFromLedger([])).toBe(true);
		expect(readGateFromLedger([msg("m1"), msg("m2")])).toBe(true);
	});

	it("honours an explicit /om off", () => {
		expect(readGateFromLedger([gate(false)])).toBe(false);
		expect(readGateFromLedger([msg("m1"), gate(false)])).toBe(false);
	});

	it("honours an explicit /om on", () => {
		expect(readGateFromLedger([gate(true)])).toBe(true);
	});

	it("last gate entry wins (off after on, and vice versa)", () => {
		expect(readGateFromLedger([gate(true), msg("m1"), gate(false)])).toBe(false);
		expect(readGateFromLedger([gate(false), msg("m1"), gate(true)])).toBe(true);
	});
});