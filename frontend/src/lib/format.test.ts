import { describe, expect, it } from "vitest";
import { formatDays, formatPeriod, gaugePosition } from "./format";
import { scenarioSteps } from "../engine/types";

describe("format", () => {
  it("affiche des jours puis des mois", () => {
    expect(formatDays(null)).toBe("—");
    expect(formatDays(0.5)).toBe("< 1 jour");
    expect(formatDays(3.9)).toBe("3 jours");
    expect(formatDays(91)).toBe("3,0 mois");
  });

  it("affiche une périodicité lisible", () => {
    expect(formatPeriod(180)).toBe("6 mois");
    expect(formatPeriod(365)).toBe("an");
    expect(formatPeriod(1095)).toBe("3 ans");
  });

  it("espace les repères de la jauge", () => {
    expect(gaugePosition(180)).toBe(100);
    expect(gaugePosition(14) - gaugePosition(3)).toBeGreaterThan(10);
    expect(gaugePosition(400)).toBe(100);
  });
});

describe("fiches Crise", () => {
  it("n'affiche une étape ciblée qu'aux foyers concernés", () => {
    const s = { id: "x", name: "X", icon: "", tags_any: [], group: "situation" as const, steps: ["pour tous", { text: "insuline", tags_any: ["diabete_insuline"] }] };
    expect(scenarioSteps(s, new Set())).toEqual(["pour tous"]);
    expect(scenarioSteps(s, new Set(["diabete_insuline"]))).toEqual(["pour tous", "insuline"]);
  });
});
