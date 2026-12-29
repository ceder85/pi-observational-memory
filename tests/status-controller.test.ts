import { describe, expect, it } from "vitest";

import { StatusController, type StatusUI } from "../src/ui/status-controller.js";

function fakeUI() {
	const status = new Map<string, string | undefined>();
	const ui: StatusUI = {
		setStatus: (key, text) => status.set(key, text),
		setWidget: () => {},
		// Strip color so assertions read the raw glyphs.
		theme: { fg: (_color, text) => text },
	};
	return { ui, footer: () => status.get("om") };
}

describe("StatusController footer gauges", () => {
	it("shows a bare footer until gauges are set", () => {
		const { ui, footer } = fakeUI();
		const sc = new StatusController();
		sc.attach(ui);
		expect(footer()).toBe("om");
	});

	it("clearing gauges returns to the bare footer", () => {
		const { ui, footer } = fakeUI();
		const sc = new StatusController();
		sc.attach(ui);
		sc.setGauges({ nextValue: 1500, nextMax: 3000, poolValue: 5000, poolMax: 10_000, ctxValue: 10_000, ctxMax: 80_000 });
		sc.setGauges(undefined);
		expect(footer()).toBe("om");
	});
});

/** Footer with a theme that records which color token painted each bar segment. */
function colorTrackingUI() {
	const status = new Map<string, string | undefined>();
	const painted: Array<[string, string]> = [];
	const ui: StatusUI = {
		setStatus: (key, text) => status.set(key, text),
		setWidget: () => {},
		theme: {
			fg: (color, text) => {
				painted.push([color, text]);
				return text;
			},
		},
	};
	return { ui, footer: () => status.get("om"), painted };
}

describe("footer gauge bar colors", () => {
	// Every bar starts with the cap glyph ▕ painted in the bar's color; one per bar, in order O, C, X.
	const barColors = (painted: Array<[string, string]>) =>
		painted.filter(([, text]) => text === "▕").map(([c]) => c);

	it("bars turn warning as soon as they render full, and stay dim while cells remain", () => {
		const { ui, footer, painted } = colorTrackingUI();
		const sc = new StatusController();
		sc.attach(ui);
		// O: 90% -> 7/8 cells, still dim. C: at max -> full, warning. X: 99.5% -> rounds to full, warning.
		sc.setGauges({ nextValue: 9_000, nextMax: 10_000, poolValue: 10_000, poolMax: 10_000, ctxValue: 9_950, ctxMax: 10_000 });

		const out = footer() ?? "";
		expect(out).toContain("███████░"); // O: 7 filled, 1 empty
		expect(out).toContain("████████"); // C and X render full bars

		const [O, C, X] = barColors(painted);
		expect(O).toBe("dim"); // not full yet
		expect(C).toBe("warning"); // full
		expect(X).toBe("warning"); // full even though under max
	});

	it("bar glyphs cap at 8 cells and never render negative fill", () => {
		const { ui, footer } = colorTrackingUI();
		const sc = new StatusController();
		sc.attach(ui);
		sc.setGauges({ nextValue: 999_999, nextMax: 10_000, poolValue: -5, poolMax: 10_000, ctxValue: 0, ctxMax: 0 });
		const out = footer() ?? "";
		// Every bar is exactly 10 glyphs (cap+8+cap): overflow caps, negative/zero-max are 0-fill.
		const bars = out.match(/[▕][█░]{8}[▏]/g) ?? [];
		expect(bars).toHaveLength(3);
		expect(out).toContain("░░░░░░░░"); // negative value -> empty bar
	});
});
