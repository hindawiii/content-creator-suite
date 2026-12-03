import { newLayer, renderDesign, type Layer } from "@/lib/designEditor";
import type { AdDesign } from "@/lib/productAds";

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      // Break unusually long tokens rather than letting them cross the export edge.
      const pieces: string[] = [];
      let piece = "";
      for (const letter of Array.from(word)) {
        if (piece && ctx.measureText(piece + letter).width > maxWidth) { pieces.push(piece); piece = ""; }
        piece += letter;
      }
      if (piece) pieces.push(piece);
      for (const part of pieces) {
        const next = line ? `${line} ${part}` : part;
        if (line && ctx.measureText(next).width > maxWidth) { lines.push(line); line = part; }
        else line = next;
      }
    }
    lines.push(line);
  }
  return lines;
}
export async function makeCarouselDesign(text: string, index: number, total: number, height: number): Promise<{ design: AdDesign; exported: Blob }> {
  if (!text.trim()) throw new Error("أضف نصًا لكل شريحة قبل تصديرها");
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("تعذر تجهيز الشرائح");
  const css = getComputedStyle(document.documentElement);
  // Resolve semantic tokens to hex so the editor's native color inputs stay valid.
  const tokenColor = (name: string) => {
    ctx.fillStyle = css.getPropertyValue(name).trim();
    ctx.fillRect(0, 0, 1, 1);
    const pixel = ctx.getImageData(0, 0, 1, 1).data;
    return `#${Array.from(pixel).slice(0, 3).map((n) => n.toString(16).padStart(2, "0")).join("")}`;
  };
  const bg = tokenColor("--surface");
  const color = tokenColor("--foreground");
  const accent = tokenColor("--accent");
  let size = 64;
  let lines: string[] = [];
  for (; size >= 24; size -= 2) {
    ctx.font = `700 ${size * 1.08}px "Cairo Variable"`;
    lines = wrapText(ctx, text, 864);
    if (lines.length * size * 1.08 * 1.3 <= height * 0.64) break;
  }
  if (size < 24) throw new Error("نص الشريحة طويل جدًا؛ قسّمه على شرائح إضافية");
  const layers: Layer[] = [
    newLayer("text", "Post On", { y: 0.1, size: 32, color: accent, shadow: false }),
    newLayer("text", lines.join("\n"), { y: 0.48, size, weight: 700, color, shadow: false }),
    newLayer("text", `الشريحة ${index + 1} من ${total}`, { y: 0.9, size: 30, color: accent, shadow: false }),
  ];
  const blob = await renderDesign({ width: 1080, height, bg, layers: [] });
  const exported = await renderDesign({ width: 1080, height, bg, layers });
  return { design: { id: crypto.randomUUID(), blob, title: "", offer: "", prompt: "carousel", kind: "carousel", layers }, exported };
}