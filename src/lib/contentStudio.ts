export function auditHook(text: string) {
  const hook = text.trim().split(/\n/).find((s) => s.trim())?.trim() ?? "";
  const words = hook.split(/\s+/).filter(Boolean);
  const checks = [
    { name: "بداية مختصرة", ok: words.length >= 3 && words.length <= 18, tip: "اختصر البداية إلى فكرة واحدة واضحة." },
    { name: "سبب لمواصلة القراءة", ok: /[؟?]|كيف|لماذا|لماذا|سر |خطأ|أخطاء|بدل|قبل|why|how|mistake/i.test(hook), tip: "افتح بسؤال محدد أو مشكلة حقيقية يواجهها القارئ." },
    { name: "تفاصيل ملموسة", ok: /[0-9٠-٩]|خطوة|طريقة|دقيقة|مثال|تجربة|steps|minutes/i.test(hook), tip: "أضف تفصيلًا صحيحًا من المحتوى، لا رقمًا مختلقًا." },
    { name: "صلة بالقارئ", ok: /لك|أنت|انت|لديك|عندك|مشروعك|وقتك|تريد|you|your/i.test(hook), tip: "اربط البداية بحاجة القارئ أو مشكلته." },
    { name: "بلا مبالغة أو مقدمات عامة", ok: !!hook && !/مضمون|100%|١٠٠٪|لن تصدق|مرحب|السلام عليكم|guaranteed/i.test(hook), tip: "تجنب الوعود المضمونة والمقدمات التي تؤخر الفكرة." },
  ];
  return { hook, score: checks.filter((c) => c.ok).length * 20, checks };
}
export function hookAlternatives(text: string) {
  const hook = auditHook(text).hook;
  if (!hook) return [];
  const clean = hook.replace(/[.!؟?]+$/, "");
  return [`هل تساءلت عن: ${clean}؟`, `قبل أن تبدأ، فكّر في: ${clean}`, `لنناقش ما يهمّك: ${clean}`];
}
export function replaceHook(text: string, replacement: string) {
  const lines = text.split("\n");
  const first = lines.findIndex((l) => l.trim());
  if (first < 0) return replacement;
  lines[first] = replacement;
  return lines.join("\n");
}
export function splitCarousel(text: string, count: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!Number.isInteger(count) || count < 2 || count > 10) throw new Error("اختر من شريحتين إلى عشر شرائح");
  if (words.length < count) throw new Error("النص قصير لهذا العدد؛ قلّل عدد الشرائح أو أضف محتوى");
  const slides: string[] = [];
  for (let i = 0; i < count; i++) {
    slides.push(words.slice(Math.floor(i * words.length / count), Math.floor((i + 1) * words.length / count)).join(" "));
  }
  return slides;
}

export const VIDEO_AD_STYLES = [
  { id: "showcase", label: "عرض المنتج", english: "Showcase", scene: "لقطة قريبة للمنتج وحركة كاميرا بطيئة تكشف التفاصيل", instruction: "Single continuous hero close-up of the product, slow camera orbit revealing its real details, studio lighting." },
  { id: "problem", label: "مشكلة وحل", english: "Problem / Solution", scene: "موقف قصير يوضح المشكلة ثم استخدام المنتج كحل", instruction: "One simple action: show a real usage problem, then the product addressing it. Keep the scene readable within a short clip, no exaggerated transformation." },
  { id: "trend", label: "إيقاع ترندي", english: "Trend", scene: "عرض سريع للمنتج بحركة لافتة دون تغيير هويته", instruction: "A dynamic product reveal, quick camera push-in and playful motion, clear product focus. No claims about current trends or guaranteed virality." },
  { id: "proof", label: "دليل اجتماعي", english: "Social Proof", scene: "عرض الاستخدام الواقعي استنادًا إلى دليل يقدمه صاحب المنتج", instruction: "A natural product demonstration guided by the supplied verified evidence. Do not invent testimonials, ratings, customers or statistics." },
] as const;
export type VideoAdStyle = (typeof VIDEO_AD_STYLES)[number]["id"];
export function buildVideoAdPrompt(opts: { style: VideoAdStyle; product: string; benefit: string; evidence: string; aspect: string }) {
  const preset = VIDEO_AD_STYLES.find((s) => s.id === opts.style);
  if (!preset || !opts.product.trim()) throw new Error("أدخل وصف المنتج");
  if (opts.style === "proof" && !opts.evidence.trim()) throw new Error("أضف دليلًا حقيقيًا قبل استخدام قالب الدليل الاجتماعي");
  return `Create a short product advertising clip. Product: ${opts.product.trim()}. Intended benefit (do not exaggerate): ${opts.benefit.trim() || "show the product's visible details"}. ${preset.instruction} ${opts.evidence.trim() ? `Owner-supplied evidence: ${opts.evidence.trim()}.` : ""} Aspect ratio ${opts.aspect}. Preserve the product appearance. No generated lettering, logos, watermarks or unverified claims. The provider controls duration; do not imply a longer video.`;
}