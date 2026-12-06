import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Download, LoaderCircle, PenLine, Shirt, Trash2, Upload, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { AppLayout } from "@/components/AppLayout";
import { StudioTabs } from "@/components/StudioTabs";
import { Button, PageHeader, Select, Textarea } from "@/components/ui";
import { AD_COUNTS, AD_SIZES, deleteAdDesign, listAdDesigns, saveAdDesign, type AdCount, type AdDesign } from "@/lib/productAds";
import { GHOST_BACKGROUNDS, GHOST_LIGHTING, blobToDataUrl, ghostMannequinPrompt, inlineImageFromDataUrl, validateGhostCount, type GhostBackground, type GhostLighting } from "@/lib/ghostMannequin";
import { convertImage, downloadBlob } from "@/lib/imageTools";
import { geminiImage } from "@/services/gemini";
import { canGenerate, consume } from "@/services/rateLimit";
import { settingsStore } from "@/services/storage";

export const Route = createFileRoute("/clothing")({
  head: () => ({ meta: [
    { title: "استوديو تصوير الملابس — Post On" },
    { name: "description", content: "حوّل صورة قطعة ملابس إلى تصوير متجر بأسلوب المانيكان الخفي مع إضاءة وخلفية تختارها." },
    { property: "og:title", content: "استوديو تصوير الملابس — Post On" },
    { property: "og:description", content: "صور ملابس احترافية بالمانيكان الخفي، مع حفظ النتائج وإرسالها إلى محرر التصميم." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ClothingPage,
});

type Result = AdDesign & { url: string };

function ClothingPage() {
  const navigate = useNavigate();
  const [source, setSource] = useState<{ url: string; dataUrl: string } | null>(null);
  const [hasGeminiKey, setHasGeminiKey] = useState(false);
  const [count, setCount] = useState<AdCount>(1);
  const [sizeKey, setSizeKey] = useState("4:5");
  const [background, setBackground] = useState<GhostBackground>("light");
  const [lighting, setLighting] = useState<GhostLighting>("soft");
  const [notes, setNotes] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const urls = useRef(new Set<string>());
  const stopped = useRef(false);
  const mounted = useRef(true);

  function objectUrl(blob: Blob) {
    const url = URL.createObjectURL(blob);
    urls.current.add(url);
    return url;
  }

  useEffect(() => {
    mounted.current = true;
    setHasGeminiKey(Boolean(settingsStore.getGeminiKey()));
    listAdDesigns().then((designs) => {
      if (mounted.current) setResults(designs.filter((d) => d.kind === "ghost-mannequin").reverse().map((d) => ({ ...d, url: objectUrl(d.blob) })));
    }).catch(() => { if (mounted.current) setError("تعذر قراءة صور الملابس المحفوظة على هذا الجهاز"); });
    return () => {
      mounted.current = false;
      stopped.current = true;
      urls.current.forEach((url) => URL.revokeObjectURL(url));
      urls.current.clear();
    };
  }, []);

  async function upload(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 20 * 1024 * 1024) {
      setError("اختر صورة صالحة لا يتجاوز حجمها 20 ميغابايت");
      return;
    }
    setBusy(true); setError(""); setStatus("تجهيز صورة القطعة…");
    const raw = objectUrl(file);
    try {
      const converted = await convertImage(raw, "png", { maxSide: 1536 });
      const dataUrl = await blobToDataUrl(converted.blob);
      inlineImageFromDataUrl(dataUrl);
      if (mounted.current) setSource({ url: objectUrl(converted.blob), dataUrl });
    } catch {
      if (mounted.current) setError("تعذر قراءة الصورة؛ جرّب PNG أو JPG أو WebP");
    } finally {
      if (mounted.current) { setBusy(false); setStatus(""); }
    }
  }

  async function generate() {
    if (!source) return;
    const size = AD_SIZES.find((item) => item.key === sizeKey);
    if (!size) return;
    validateGhostCount(count);
    const apiKey = settingsStore.getGeminiKey();
    if (!apiKey) { setError("أضف مفتاح Gemini في الإعدادات أولًا"); return; }
    let sourceImage: { mimeType: string; data: string };
    try { sourceImage = inlineImageFromDataUrl(source.dataUrl); }
    catch (e) { setError(e instanceof Error ? e.message : "تعذر تجهيز الصورة"); return; }
    setBusy(true); setError(""); stopped.current = false;
    let completed = 0;
    try {
      for (let index = 0; index < count; index++) {
        if (stopped.current) break;
        if (!canGenerate("image")) throw new Error("وصلت إلى حد الصور اليومي؛ النتائج المكتملة محفوظة");
        setStatus(`تصوير القطعة ${index + 1} من ${count}…`);
        const prompt = ghostMannequinPrompt({ background, lighting, ratio: size.key, index, notes });
        const generated = await geminiImage({ apiKey, prompt, sourceImage, aspectRatio: size.key });
        consume("image");
        if (stopped.current) break;
        const blob = await (await fetch(generated)).blob();
        const design: AdDesign = { id: crypto.randomUUID(), blob, title: "", offer: "", prompt, kind: "ghost-mannequin" };
        if (mounted.current) setResults((items) => [{ ...design, url: objectUrl(blob) }, ...items]);
        completed++;
        await saveAdDesign(design);
      }
      if (completed && mounted.current) toast.success(completed === 1 ? "اكتملت صورة الملابس" : `اكتملت ${completed} صور`);
    } catch (e) {
      if (mounted.current) setError(e instanceof Error && !e.message.startsWith("gemini_") ? e.message : "رفض مزود الصور الطلب؛ تحقق من مفتاح Gemini والرصيد والحصة. النتائج المكتملة لم تُحذف");
    } finally {
      if (mounted.current) { setBusy(false); setStatus(""); }
    }
  }

  async function remove(result: Result) {
    try {
      await deleteAdDesign(result.id);
      setResults((items) => items.filter((item) => item.id !== result.id));
      URL.revokeObjectURL(result.url); urls.current.delete(result.url);
    } catch { toast.error("تعذر حذف الصورة"); }
  }

  return <AppLayout>
    <StudioTabs />
    <PageHeader title="استوديو الملابس" subtitle="حوّل صورة قطعة واحدة إلى تصوير متجر بأسلوب المانيكان الخفي" />
    <div className="grid gap-6 lg:grid-cols-2">
      <section data-tour="clothing-product" className="min-w-0 space-y-4">
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden aria-label="صورة قطعة الملابس" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
        {source ? <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <img src={source.url} alt="قطعة الملابس الأصلية" className="aspect-[4/5] w-full object-contain" />
          <Button variant="outline" className="m-3" disabled={busy} onClick={() => input.current?.click()}><Upload className="h-4 w-4" /> تغيير الصورة</Button>
        </div> : <button disabled={busy} onClick={() => input.current?.click()} className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-4 rounded-lg border border-dashed border-border bg-surface px-6 text-center text-muted-foreground transition hover:border-accent hover:text-foreground disabled:opacity-60">
          {busy ? <LoaderCircle className="h-10 w-10 animate-spin motion-reduce:animate-none" /> : <Shirt className="h-12 w-12 text-accent" />}
          <span className="font-bold text-foreground">ارفع صورة القطعة</span>
          <span className="text-sm">صورة واضحة لقطعة واحدة، بإضاءة جيدة ودون طيّ التفاصيل المهمة</span>
        </button>}
        <p className="text-sm leading-6 text-muted-foreground">تُرسل صورة القطعة ووصف الإخراج مباشرة من متصفحك إلى Gemini عند التوليد. راجع النتيجة: الذكاء الاصطناعي قد يغيّر تفصيلًا رغم تعليمات الحفاظ عليه.</p>
      </section>

      <section data-tour="clothing-settings" className="min-w-0 space-y-5">
        <fieldset disabled={busy} className="space-y-5 disabled:opacity-70">
          <legend className="mb-3 text-lg font-bold">إعداد التصوير</legend>
          <label className="block space-y-2"><span>الخلفية</span><Select aria-label="خلفية تصوير الملابس" value={background} onChange={(e) => setBackground(e.target.value as GhostBackground)}>{GHOST_BACKGROUNDS.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}</Select></label>
          <label className="block space-y-2"><span>الإضاءة</span><Select aria-label="إضاءة تصوير الملابس" value={lighting} onChange={(e) => setLighting(e.target.value as GhostLighting)}>{GHOST_LIGHTING.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}</Select></label>
          <label className="block space-y-2"><span>مقاس الصورة</span><Select aria-label="مقاس صورة الملابس" value={sizeKey} onChange={(e) => setSizeKey(e.target.value)}>{AD_SIZES.map((item) => <option key={item.key} value={item.key}>{item.label} {item.key}</option>)}</Select></label>
          <div><div className="mb-2">عدد النتائج</div><div className="grid grid-cols-3 gap-2">{AD_COUNTS.map((n) => <Button key={n} aria-pressed={count === n} variant={count === n ? "primary" : "outline"} onClick={() => setCount(n)}>{n === 1 ? "صورة" : n === 2 ? "صورتان" : "٤ صور"}</Button>)}</div></div>
          <label className="block space-y-2"><span>توجيه إضافي (اختياري)</span><Textarea aria-label="توجيه إضافي لتصوير الملابس" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} placeholder="مثال: إبراز نسيج القماش مع ظل خفيف أسفل القطعة" dir="auto" /></label>
        </fieldset>
        {!hasGeminiKey && <p className="text-sm text-warning">تحتاج إلى مفتاح Gemini. <Link to="/settings" className="underline">أضفه من الإعدادات</Link>.</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div role="status" aria-live="polite" className="text-sm text-muted-foreground">{status}</div>
        <Button className="w-full" disabled={busy || !source} onClick={generate}>{busy ? <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Wand2 className="h-4 w-4" />}{busy ? "جارٍ تصوير القطعة" : "إنشاء صور الملابس"}</Button>
        {busy && status.startsWith("تصوير") && <Button variant="ghost" className="w-full" onClick={() => { stopped.current = true; setStatus("إيقاف بعد انتهاء الطلب الحالي…"); }}>إيقاف الطلبات التالية</Button>}
        <p className="text-sm text-muted-foreground">يستهلك كل ناتج طلب صورة واحدًا من حد التطبيق اليومي، إضافة إلى حصة مزودك. تُحفظ النتائج على هذا الجهاز.</p>
      </section>
    </div>

    {results.length > 0 && <section data-tour="clothing-results" className="mt-8 border-t border-border pt-6"><h2 className="mb-4 text-xl font-bold">صور الملابس المحفوظة</h2>
      <div className="grid gap-5 sm:grid-cols-2">{results.map((result) => <article key={result.id} className="min-w-0 overflow-hidden rounded-lg border border-border bg-surface">
        <img src={result.url} alt="نتيجة تصوير الملابس بالمانيكان الخفي" className="aspect-[4/5] w-full object-contain" />
        <div className="flex flex-wrap gap-2 p-3">
          <Button onClick={() => navigate({ to: "/editor", search: { ad: result.id } })}><PenLine className="h-4 w-4" /> إضافة نصوص</Button>
          <Button variant="outline" aria-label="تنزيل صورة الملابس" onClick={() => downloadBlob(result.blob, `post-on-clothing-${result.id}.${result.blob.type === "image/jpeg" ? "jpg" : "png"}`)}><Download className="h-4 w-4" /></Button>
          <Button variant="ghost" aria-label="حذف صورة الملابس" onClick={() => remove(result)}><Trash2 className="h-4 w-4" /></Button>
        </div>
      </article>)}</div>
    </section>}
  </AppLayout>;
}
