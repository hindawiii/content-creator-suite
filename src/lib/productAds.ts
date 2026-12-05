import { loadImage } from "@/lib/imageTools";
import type { Layer } from "@/lib/designEditor";

export const AD_COUNTS = [1, 2, 4] as const;
export type AdCount = (typeof AD_COUNTS)[number];
export const AD_SIZES = [
  { key: "1:1", label: "مربع", w: 1080, h: 1080 },
  { key: "4:5", label: "منشور", w: 1080, h: 1350 },
  { key: "9:16", label: "ستوري", w: 1080, h: 1920 },
] as const;
export function validateAdCount(count: number): asserts count is AdCount {
  if (!AD_COUNTS.some((n) => n === count)) throw new Error("اختر صورة أو صورتين أو أربع صور");
}
const VARIANTS = [
  "clean studio backdrop, large open space above, soft side lighting",
  "minimal geometric display platform, open space above, dramatic rim lighting",
  "elegant editorial backdrop, subtle architectural lines, diffused daylight",
  "modern advertising backdrop, layered display platform, soft overhead light",
];
export function adBackgroundPrompt(description: string, index: number, ratio: string) {
  return `${description.trim()}. ${VARIANTS[index % VARIANTS.length]}. Create an EMPTY advertising background only. Aspect ratio ${ratio}. Leave the lower central area empty for a product to be composited later. Do NOT generate any product, people, lettering, text, logos or watermarks.`;
}
export function productPlacement(pw: number, ph: number, w: number, h: number) {
  const scale = Math.min(w * 0.68 / pw, h * 0.58 / ph);
  const width = pw * scale, height = ph * scale;
  return { x: (w - width) / 2, y: h * 0.91 - height, width, height };
}
export async function composeProductAd(opts: {
  product: string; background?: string; w: number; h: number; variant: number;
}): Promise<Blob> {
  const image = await loadImage(opts.product);
  const canvas = document.createElement("canvas");
  canvas.width = opts.w; canvas.height = opts.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("تعذر إنشاء التصميم");
  if (opts.background) {
    const bg = await loadImage(opts.background);
    const scale = Math.max(opts.w / bg.naturalWidth, opts.h / bg.naturalHeight);
    ctx.drawImage(bg, (opts.w - bg.naturalWidth * scale) / 2, (opts.h - bg.naturalHeight * scale) / 2, bg.naturalWidth * scale, bg.naturalHeight * scale);
  } else {
    const css = getComputedStyle(document.documentElement);
    ctx.fillStyle = css.getPropertyValue(opts.variant % 2 ? "--surface-elevated" : "--surface");
    ctx.fillRect(0, 0, opts.w, opts.h);
    ctx.fillStyle = css.getPropertyValue("--accent-2");
    if (opts.variant % 2) ctx.fillRect(opts.w * 0.1, opts.h * 0.78, opts.w * 0.8, opts.h * 0.22);
    else ctx.fillRect(opts.variant === 0 ? 0 : opts.w * 0.88, 0, opts.w * 0.12, opts.h);
  }
  const p = productPlacement(image.naturalWidth, image.naturalHeight, opts.w, opts.h);
  ctx.drawImage(image, p.x, p.y, p.width, p.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => b ? resolve(b) : reject(new Error("فشل تصدير الإعلان")), "image/png"));
}

export interface AdDesign { id: string; blob: Blob; title: string; offer: string; prompt: string; layers?: Layer[]; kind?: "carousel" | "ghost-mannequin" }
function openAdsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("poston-product-ads", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("designs", { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(new Error("تعذر فتح حفظ التصاميم"));
  });
}
export async function saveAdDesign(design: AdDesign) {
  const db = await openAdsDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("designs", "readwrite");
      tx.objectStore("designs").put(design);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(new Error("تعذر حفظ التصميم؛ نزّله للاحتفاظ به"));
      tx.onabort = () => reject(new Error("توقف حفظ التصميم"));
    });
  } finally { db.close(); }
}
export async function listAdDesigns(): Promise<AdDesign[]> {
  const db = await openAdsDb();
  try {
    return await new Promise((resolve, reject) => {
      const req = db.transaction("designs").objectStore("designs").getAll();
      req.onsuccess = () => resolve(req.result as AdDesign[]);
      req.onerror = () => reject(new Error("تعذر قراءة التصاميم"));
    });
  } finally { db.close(); }
}
export async function deleteAdDesign(id: string) {
  const db = await openAdsDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("designs", "readwrite");
      tx.objectStore("designs").delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(new Error("تعذر حذف التصميم"));
    });
  } finally { db.close(); }
}