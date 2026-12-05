import { describe, expect, test } from "bun:test";
import { ghostMannequinPrompt, inlineImageFromDataUrl, validateGhostCount } from "../src/lib/ghostMannequin";

describe("ghost mannequin studio", () => {
  test("allows exactly 1, 2 or 4 generated images", () => {
    for (const count of [1, 2, 4]) expect(() => validateGhostCount(count)).not.toThrow();
    for (const count of [0, 3, 5]) expect(() => validateGhostCount(count)).toThrow("اختر صورة أو صورتين أو أربع صور");
  });

  test("requires preservation of garment identity and excludes people and mannequins", () => {
    const prompt = ghostMannequinPrompt({ background: "gray", lighting: "soft", ratio: "4:5", index: 0 });
    expect(prompt).toContain("Preserve its exact color, fabric appearance, cut, proportions, seams, buttons, prints, embroidery and brand logo");
    expect(prompt).toContain("Remove any person, face, skin, hands, visible mannequin, hanger and original room");
    expect(prompt).toContain("Aspect ratio 4:5");
    expect(prompt).toContain("neutral-gray");
  });

  test("uses a different shot for each result without inventing garment details", () => {
    const base = { background: "light" as const, lighting: "daylight" as const, ratio: "1:1" };
    const first = ghostMannequinPrompt({ ...base, index: 0 });
    const second = ghostMannequinPrompt({ ...base, index: 1 });
    expect(first).not.toBe(second);
    expect(second).toContain("Do not redesign, recolor, replace, remove or invent garment details");
  });

  test("accepts supported inline images and rejects malformed input", () => {
    expect(inlineImageFromDataUrl("data:image/png;base64,AQID")).toEqual({ mimeType: "image/png", data: "AQID" });
    expect(inlineImageFromDataUrl("data:image/jpeg;base64,AQID")).toEqual({ mimeType: "image/jpeg", data: "AQID" });
    expect(() => inlineImageFromDataUrl("https://example.com/clothing.png")).toThrow();
    expect(() => inlineImageFromDataUrl("data:text/html;base64,AQID")).toThrow();
  });
});
