import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Download, ImagePlus, LoaderCircle, PenLine, Trash2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { AppLayout } from "@/components/AppLayout";
import { StudioTabs } from "@/components/StudioTabs";
import { Button, Input, PageHeader, Select, Textarea } from "@/components/ui";
import { AD_COUNTS, AD_SIZES, adBackgroundPrompt, composeProductAd, deleteAdDesign, listAdDesigns, saveAdDesign, validateAdCount, type AdCount, type AdDesign } from "@/lib/productAds";
import { convertImage, downloadBlob, removeBackground } from "@/lib/imageTools";
import { geminiImage } from "@/services/gemini";
import { canGenerate, consume } from "@/services/rateLimit";
import { settingsStore } from "@/services/storage";

export const Route = createFileRoute("/ads")({
  head: () => ({ meta: [
    { title: "إعلانات المنتجات — Post On" },
    { name: "description", content: "اعزل منتجك وصمّم مجموعة إعلانات مع نصوص عربية قابلة للتحرير." },
    { property: "og:title", content: "إعلانات المنتجات — Post On" },
    { property: "og:description", content: "تصاميم منتجات بخلفيات إعلانية وتحرير النصوص والشارات." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: AdsPage,
});

type Result = AdDesign & { url: string };
function AdsPage() {
  const navigate = useNavigate();
  const [product, setProduct] = useState("");
  const [cutout, setCutout] = useState("");
  const [count, setCount] = useState<AdCount>(2);
  const [sizeKey, setSizeKey] = useState("1:1");
  const [mode, setMode] = useState("local");
  const [prompt, setPrompt] = useState("");
  const [title, setTitle] = useState("");
  const [offer, setOffer] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const urls = useRef(new Set<string>());
  const stopped = useRef(false);
  const mounted = useRef(true);
  function objectUrl(blob: Blob) {
    const url = URL.createObjectURL(blob); urls.current.add(url); return url;
  }
  useEffect(() => {
    mounted.current = true;
    listAdDesigns().then((designs) => {
      if (mounted.current) setResults(designs.filter((d) => !d.kind).reverse().map((d) => ({ ...d, url: objectUrl(d.blob) })));
    }).catch(() => { if (mounted.current) setError("تعذر قراءة التصاميم المحفوظة على هذا الجهاز"); });
    return () => { mounted.current = false; stopped.current = true; urls.current.forEach((u) => URL.revokeObjectURL(u)); urls.current.clear(); };
  }, []);

  async function upload(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 20 * 1024 * 1024) {
      setError("اختر صورة صالحة لا يتجاوز حجمها 20 ميغابايت"); return;
    }
    setBusy(true); setError(""); setStatus("قراءة صورة المنتج…");
    const raw = objectUrl(file);
    try {
      const image = await convertImage(raw, "png", { maxSide: 2048 });
      if (mounted.current) { setProduct(objectUrl(image.blob)); setCutout(""); }
    } catch { setError("تعذر قراءة الصورة؛ جرّب PNG أو JPG أو WebP"); }
    finally { setBusy(false); setStatus(""); }
  }
  async function isolate() {
    setBusy(true); setError(""); setStatus("تفريغ الخلفية على جهازك…");
    try {
      const result = await removeBackground(product, (p) => {
        if (mounted.current && p.total > 0) setStatus(`تحميل نموذج التفريغ ${Math.min(100, Math.round(p.loaded / p.total * 100))}٪`);
      });
      if (mounted.current) setCutout(objectUrl(result.blob));
    } catch { setError("تعذر تفريغ الخلفية على هذا الجهاز؛ يمكنك رفع PNG شفاف أو استخدام الصورة الأصلية"); }
    finally { setBusy(false); setStatus(""); }
  }
  async function generate() {
    const size = AD_SIZES.find((s) => s.key === sizeKey);
    if (!size || !product) return;
    validateAdCount(count);
    const key = mode === "ai" ? settingsStore.getGeminiKey() : "";
    if (mode === "ai" && (!key || !prompt.trim())) { setError("أضف مفتاح Gemini في الإعدادات واكتب وصف الخلفية"); return; }
    setBusy(true); setError(""); stopped.current = false;
    let completed = 0;
    try {
      for (let i = 0; i < count; i++) {
        if (stopped.current) break;
        setStatus(`إنشاء التصميم ${i + 1} من ${count}…`);
        let background: string | undefined;
        if (mode === "ai") {
          if (!canGenerate("image")) throw new Error("وصلت إلى حد الصور اليومي؛ النتائج المكتملة محفوظة");
          background = await geminiImage({ apiKey: key, prompt: adBackgroundPrompt(prompt, i, size.key) });
          consume("image");
        }
        if (stopped.current) break;
        const blob = await composeProductAd({ product: cutout || product, ...(background ? { background } : {}), w: size.w, h: size.h, variant: i });
        const design: AdDesign = { id: crypto.randomUUID(), blob, title, offer, prompt };
        // Show a completed result even if device storage is full.
        if (mounted.current) setResults((r) => [{ ...design, url: objectUrl(blob) }, ...r]);
        completed++;
        await saveAdDesign(design);
      }
      if (completed && mounted.current) toast.success(`اكتمل ${completed} تصميم`);
    } catch (e) {
      if (mounted.current) setError(e instanceof Error && !e.message.startsWith("gemini_") ? e.message : "رفض مزود الصور الطلب؛ تحقق من المفتاح والرصيد وحصة Gemini، والنتائج المكتملة لم تُحذف");
    } finally { if (mounted.current) { setBusy(false); setStatus(""); } }
  }
  async function remove(result: Result) {
    try {
      await deleteAdDesign(result.id);
      setResults((r) => r.filter((d) => d.id !== result.id));
      URL.revokeObjectURL(result.url); urls.current.delete(result.url);
    } catch { toast.error("تعذر حذف التصميم"); }
  }
  return <AppLayout>
    <StudioTabs />
    <PageHeader title="إعلانات المنتجات" />
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section data-tour="ads-product" className="min-w-0 space-y-4">
        <input ref={input} type="file" accept="image/*" hidden aria-label="صورة المنتج" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
        {product ? <img src={cutout || product} alt="معاينة المنتج" className="aspect-square w-full rounded-lg bg-checker object-contain" /> :
          <div className="flex aspect-square flex-col items-center justify-center gap-4 border border-dashed border-border">
            <ImagePlus className="h-12 w-12 text-accent" />
            <Button disabled={busy} onClick={() => input.current?.click()}><ImagePlus className="h-4 w-4" /> رفع صورة المنتج</Button>
          </div>}
        {product && <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={busy} onClick={() => input.current?.click()}>تغيير الصورة</Button>
          <Button variant="outline" disabled={busy || !!cutout} onClick={isolate}><Wand2 className="h-4 w-4" />{cutout ? "الخلفية مفرّغة" : "تفريغ الخلفية"}</Button>
          {cutout && <Button variant="ghost" disabled={busy} onClick={() => setCutout("")}>الصورة الأصلية</Button>}
        </div>}
      </section>
      <section data-tour="ads-settings" className="min-w-0 space-y-5">
        <fieldset disabled={busy} className="space-y-5 disabled:opacity-70">
          <legend className="mb-3 text-lg font-bold">إعداد الإعلان</legend>
          <label className="block space-y-2"><span>الخلفية</span><Select value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="local">قوالب محلية — بلا تكلفة</option><option value="ai">خلفيات بالذكاء الاصطناعي — Gemini بمفتاحك</option>
          </Select></label>
          {mode === "ai" && <>
            <label className="block space-y-2"><span>وصف الخلفية</span><Textarea aria-label="وصف الخلفية" rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Minimal studio, dark marble podium, soft side lighting…" dir="auto" /></label>
            <p className="text-sm text-muted-foreground">يرسل وصف الخلفية فقط إلى Gemini؛ صورة المنتج تبقى على جهازك. التوليد يخضع للرصيد والحصة لدى المزود. <Link to="/settings" className="text-accent underline">إعداد المفتاح</Link></p>
          </>}
          <label className="block space-y-2"><span>مقاس التصميم</span><Select aria-label="مقاس التصميم" value={sizeKey} onChange={(e) => setSizeKey(e.target.value)}>{AD_SIZES.map((s) => <option key={s.key} value={s.key}>{s.label} {s.key}</option>)}</Select></label>
          <div><div className="mb-2">عدد التصاميم</div><div className="grid grid-cols-3 gap-2">{AD_COUNTS.map((n) => <Button key={n} aria-pressed={count === n} variant={count === n ? "primary" : "outline"} onClick={() => setCount(n)}>{n === 1 ? "صورة" : n === 2 ? "صورتان" : "٤ صور"}</Button>)}</div></div>
          <label className="block space-y-2"><span>عنوان الإعلان (اختياري)</span><Input aria-label="عنوان الإعلان" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} /></label>
          <label className="block space-y-2"><span>شارة العرض (اختياري)</span><Input aria-label="شارة العرض" value={offer} onChange={(e) => setOffer(e.target.value)} maxLength={60} /></label>
        </fieldset>
        <p className="text-sm text-muted-foreground">العنوان والشارة يُضافان كعناصر قابلة للتعديل عند فتح المحرر؛ التنزيل هنا للصورة دون نص. التصاميم محفوظة على هذا الجهاز.</p>
        {!cutout && product && <p className="text-sm text-warning">خلفية الصورة الأصلية ستظهر مع المنتج ما لم تفرّغها أو ترفع PNG شفافًا.</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div role="status" className="text-sm text-muted-foreground">{status}</div>
        <Button className="w-full" disabled={busy || !product} onClick={generate}>{busy ? <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Wand2 className="h-4 w-4" />}{busy ? "جارٍ تجهيز التصاميم" : "إنشاء التصاميم"}</Button>
        {busy && status.startsWith("إنشاء") && <Button variant="ghost" onClick={() => { stopped.current = true; setStatus("إيقاف بعد انتهاء الطلب الحالي…"); }}>إيقاف الطلبات التالية</Button>}
      </section>
    </div>
    {results.length > 0 && <section data-tour="ads-results" className="mt-8 border-t border-border pt-6"><h2 className="mb-4 text-xl font-bold">تصاميم المنتجات</h2>
      <div className="grid gap-5 sm:grid-cols-2">{results.map((r) => <article key={r.id} className="min-w-0 overflow-hidden rounded-lg border border-border bg-surface">
        <img src={r.url} alt={r.title || "تصميم إعلان منتج"} className="aspect-square w-full object-contain" />
        <div className="flex flex-wrap gap-2 p-3"><Button onClick={() => navigate({ to: "/editor", search: { ad: r.id } })}><PenLine className="h-4 w-4" /> فتح المحرر</Button>
          <Button variant="outline" onClick={() => downloadBlob(r.blob, `post-on-ad-${r.id}.png`)} title="تنزيل الصورة دون نص" aria-label="تنزيل الصورة دون نص"><Download className="h-4 w-4" /></Button>
          <Button variant="ghost" onClick={() => remove(r)} title="حذف التصميم" aria-label="حذف التصميم"><Trash2 className="h-4 w-4" /></Button></div>
      </article>)}</div>
    </section>}
  </AppLayout>;
}