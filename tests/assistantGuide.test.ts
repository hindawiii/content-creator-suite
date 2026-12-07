import { describe, expect, it } from "bun:test";
import {
  answerAssistantLocally,
  buildAssistantPrompt,
  getAssistantNextAction,
  getSectionGuide,
} from "../src/lib/assistantGuide";

const paths = [
  "/",
  "/write",
  "/image",
  "/tools",
  "/editor",
  "/ads",
  "/clothing",
  "/video",
  "/library",
  "/publish",
  "/schedule",
  "/analytics",
  "/settings",
  "/privacy",
  "/terms",
];

describe("Post On assistant guide", () => {
  it("provides a specific guide and real spotlight steps for every content section", () => {
    for (const path of paths) {
      const guide = getSectionGuide(path);
      expect(guide.name).not.toBe("Post On");
      expect(guide.steps.length).toBeGreaterThan(0);
      expect(
        guide.steps.every(
          (step) => step.selector === "main h1" || step.selector.startsWith('[data-tour="'),
        ),
      ).toBe(true);
    }
  });

  it("answers the first-step question from the current section without AI", () => {
    const answer = answerAssistantLocally("ما أول خطوة هنا؟", getSectionGuide("/write"));
    expect(answer).toContain("إعداد المنشور");
    expect(answer).toContain("توليد المنشور");
  });

  it("grounds AI answers in the section and forbids automatic publishing claims", () => {
    const prompt = buildAssistantPrompt("هل ينشر تلقائيًا؟", getSectionGuide("/publish"));
    expect(prompt.system).toContain("لا تدّعِ أن النشر آلي");
    expect(prompt.system).toContain("فتح ثماني منصات");
    expect(prompt.userPrompt).toBe("هل ينشر تلقائيًا؟");
  });

  it("limits the forwarded question to 500 characters", () => {
    const prompt = buildAssistantPrompt("س".repeat(700), getSectionGuide("/"));
    expect(prompt.userPrompt).toHaveLength(500);
  });
});
