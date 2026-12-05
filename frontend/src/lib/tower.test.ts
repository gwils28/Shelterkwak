import { describe, expect, it } from "vitest";
import { MAX_LEVEL } from "../engine/types";
import { COURSE_ART, GROUND, romanNumeral, TOWER_COLORS, towerColorOf, VIEW } from "./tower";

describe("tour", () => {
  it("empile une assise par palier, du sol vers la couronne", () => {
    expect(COURSE_ART).toHaveLength(MAX_LEVEL);
    expect(COURSE_ART[0].box[1] + COURSE_ART[0].box[3]).toBe(GROUND);
    for (let i = 1; i < COURSE_ART.length; i++) {
      const [, y, , h] = COURSE_ART[i].box;
      expect(y + h).toBeLessThanOrEqual(COURSE_ART[i - 1].box[1] + 0.01);
    }
  });

  it("garde chaque brique dans le cadre du dessin", () => {
    for (const c of COURSE_ART) {
      expect(c.rects.length).toBeGreaterThan(0);
      for (const r of c.rects) {
        expect(r.x).toBeGreaterThanOrEqual(VIEW.x);
        expect(r.x + r.w).toBeLessThanOrEqual(VIEW.x + VIEW.width);
        expect(r.y).toBeGreaterThanOrEqual(VIEW.y);
        expect(r.y + r.h).toBeLessThanOrEqual(VIEW.y + VIEW.height);
      }
    }
  });

  it("pose plusieurs centaines de briques", () => {
    expect(COURSE_ART.reduce((n, c) => n + c.rects.length, 0)).toBeGreaterThan(250);
  });

  it("propose dix teintes distinctes, brique par défaut", () => {
    expect(new Set(TOWER_COLORS.map((c) => c.id)).size).toBe(10);
    expect(towerColorOf(undefined).id).toBe("brique");
    expect(towerColorOf("inconnue").id).toBe("brique");
    expect(towerColorOf("nuit").id).toBe("nuit");
  });

  it("numérote les paliers en chiffres romains", () => {
    expect(romanNumeral(4)).toBe("IV");
    expect(romanNumeral(9)).toBe("IX");
  });
});
