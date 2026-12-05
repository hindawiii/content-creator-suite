import { expect, test } from "bun:test";
import { geminiImage } from "../src/services/gemini";

test("Gemini image editing sends the source image and selected aspect ratio", async () => {
  const originalFetch = globalThis.fetch;
  let requestBody: {
    contents: { parts: ({ inlineData?: { mimeType: string; data: string }; text?: string })[] }[];
    generationConfig: { responseModalities: string[]; imageConfig?: { aspectRatio: string } };
  } | undefined;
  globalThis.fetch = async (_input, init) => {
    requestBody = JSON.parse(String(init?.body));
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: "image/png", data: "AQID" } }] } }] }), { status: 200 });
  };
  try {
    const result = await geminiImage({
      apiKey: "test-only",
      prompt: "Preserve the garment",
      sourceImage: { mimeType: "image/png", data: "BAUG" },
      aspectRatio: "4:5",
    });
    expect(result).toBe("data:image/png;base64,AQID");
    expect(requestBody?.contents[0]?.parts[0]?.inlineData).toEqual({ mimeType: "image/png", data: "BAUG" });
    expect(requestBody?.contents[0]?.parts[1]?.text).toBe("Preserve the garment");
    expect(requestBody?.generationConfig.imageConfig?.aspectRatio).toBe("4:5");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
