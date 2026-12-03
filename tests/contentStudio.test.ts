import { describe, expect, test } from "bun:test";
import { auditHook, replaceHook, splitCarousel, VIDEO_AD_STYLES, buildVideoAdPrompt } from "../src/lib/contentStudio";

describe("writing studio", () => {
  test("replacement leaves the body and CTA unchanged", () => {
    expect(replaceHook("عنوان قديم\nنص المنشور\nاحفظ المنشور", "بداية جديدة")).toBe("بداية جديدة\nنص المنشور\nاحفظ المنشور");
  });
  test("carousel retains all source words in order without empty slides", () => {
    const text = "خطط للمحتوى ثم اكتب رسالة واضحة لجمهورك وراجع التفاصيل وبعد ذلك احفظ المنشور";
    const slides = splitCarousel(text, 5);
    expect(slides).toHaveLength(5);
    expect(slides.every((s) => s.trim())).toBe(true);
    expect(slides.join(" ")).toBe(text);
  });
  test("short content is rejected rather than duplicated", () => {
    expect(() => splitCarousel("كلمتان فقط", 5)).toThrow();
  });
  test("empty hook is not evaluated as strong", () => {
    expect(auditHook("  ").score).toBe(0);
    expect(auditHook("كيف توفر وقتك في 3 خطوات؟").score).toBeGreaterThan(auditHook("مرحبًا بكم").score);
  });
});
describe("video ad templates", () => {
  const base = { product: "glass perfume bottle", benefit: "show packaging", evidence: "", aspect: "9:16" };
  test("provides the four agreed distinct ad directions", () => {
    expect(VIDEO_AD_STYLES.map((s) => s.english)).toEqual(["Showcase", "Problem / Solution", "Trend", "Social Proof"]);
    const prompts = VIDEO_AD_STYLES.map((s) => buildVideoAdPrompt({ ...base, style: s.id, evidence: "documented product use" }));
    expect(new Set(prompts).size).toBe(4);
  });
  test("social proof requires actual owner-supplied evidence", () => {
    expect(() => buildVideoAdPrompt({ ...base, style: "proof" })).toThrow();
    expect(buildVideoAdPrompt({ ...base, style: "proof", evidence: "documented product use" })).toContain("documented product use");
  });
});