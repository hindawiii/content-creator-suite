import type { AdCount } from "@/lib/productAds";

export const GHOST_BACKGROUNDS = [
  { key: "light", label: "استوديو فاتح", prompt: " seamless warm-white studio background with a very subtle floor shadow" },
  { key: "gray", label: "رمادي محايد", prompt: " seamless neutral-gray studio background with a soft natural contact shadow" },
  { key: "dark", label: "استوديو داكن", prompt: " elegant charcoal studio background with controlled contrast and a subtle floor shadow" },
  { key: "beige", label: "بيج فاخر", prompt: " premium warm-beige studio background with soft diffused shadows" },
] as const;

export const GHOST_LIGHTING = [
  { key: "soft", label: "ناعمة", prompt: "large diffused softboxes, balanced exposure, accurate fabric color" },
  { key: "daylight", label: "ضوء النهار", prompt: "soft daylight from the side, neutral white balance, realistic gentle shadows" },
  { key: "dramatic", label: "درامية", prompt: "controlled editorial studio lighting with a soft key light and subtle rim light, retaining fabric detail" },
] as const;

export type GhostBackground = (typeof GHOST_BACKGROUNDS)[number]["key"];
export type GhostLighting = (typeof GHOST_LIGHTING)[number]["key"];

const SHOTS = [
  "front-facing invisible ghost mannequin product photograph, natural three-dimensional garment volume, hollow neckline and openings",
  "subtle three-quarter invisible ghost mannequin product photograph while preserving the garment's construction and proportions",
  "front-facing ghost mannequin catalog photograph with extra attention to fabric texture, seams, cuffs, collar and stitching",
  "alternate subtle three-quarter ghost mannequin catalog angle with natural drape and a complete view of the garment",
];

export function ghostMannequinPrompt(opts: {
  background: GhostBackground;
  lighting: GhostLighting;
  ratio: string;
  index: number;
  notes?: string;
}) {
  const background = GHOST_BACKGROUNDS.find((item) => item.key === opts.background);
  const lighting = GHOST_LIGHTING.find((item) => item.key === opts.lighting);
  if (!background || !lighting) throw new Error("اختر خلفية وإضاءة صالحتين");
  const notes = opts.notes?.trim();
  return [
    "Edit the supplied garment photo into a photorealistic ecommerce catalog image.",
    `Composition: ${SHOTS[opts.index % SHOTS.length]}.`,
    `Scene:${background.prompt}. Lighting: ${lighting.prompt}. Aspect ratio ${opts.ratio}.`,
    "The garment in the reference image is the single source of truth. Preserve its exact color, fabric appearance, cut, proportions, seams, buttons, prints, embroidery and brand logo. Do not redesign, recolor, replace, remove or invent garment details.",
    "Remove any person, face, skin, hands, visible mannequin, hanger and original room. Show only the same garment with realistic internal volume; no human body inside it.",
    "Keep the entire garment inside the frame, centered, sharp and naturally lit. No text, captions, graphics, extra clothing, accessories or watermarks.",
    notes ? `Additional art direction, without changing garment details: ${notes}` : "",
  ].filter(Boolean).join("\n");
}

export function validateGhostCount(count: number): asserts count is AdCount {
  if (![1, 2, 4].includes(count)) throw new Error("اختر صورة أو صورتين أو أربع صور");
}

export function inlineImageFromDataUrl(dataUrl: string): { mimeType: string; data: string } {
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=\r\n]+)$/.exec(dataUrl);
  if (!match?.[1] || !match[2]) throw new Error("تعذر تجهيز صورة الملابس للإرسال");
  return { mimeType: match[1], data: match[2].replace(/\s/g, "") };
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("تعذر قراءة الصورة"));
    reader.onerror = () => reject(new Error("تعذر قراءة الصورة"));
    reader.readAsDataURL(blob);
  });
}
