import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Check, Download, Layers, PenLine, Plus, ScanText, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, Select, Textarea } from "@/components/ui";
import { auditHook, hookAlternatives, replaceHook, splitCarousel } from "@/lib/contentStudio";
import { makeCarouselDesign } from "@/lib/carousel";
import { saveAdDesign } from "@/lib/productAds";
import { downloadBlob } from "@/lib/imageTools";

const DRAFT_KEY = "poston_carousel_draft";
export function WritingStudio({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  const navigate = useNavigate();
  const [audited, setAudited] = useState<string | null>(null);
  const [slides, setSlides] = useState<string[]>([]);
  const [source, setSource] = useState("");
  const [count, setCount] = useState(5);
  const [height, setHeight] = useState(1350);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<{ url: string; index: number } | null>(null);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (Array.isArray(d.slides) && d.slides.length <= 10 && d.slides.every((s: unknown) => typeof s === "string")) {
          setSlides(d.slides); setSource(typeof d.source === "string" ? d.source : "");
          if (d.height === 1080 || d.height === 1350) setHeight(d.height);
        }
      }
    } catch { /* The source text remains available if device storage is blocked. */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ slides, source, height })); }
    catch { setError("تعذر حفظ المسودة على الجهاز؛ نزّل الشرائح قبل المغادرة"); }
  }, [slides, source, height, ready]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);
  const report = audited === value ? auditHook(value) : null;
  const alternatives = report ? hookAlternatives(value) : [];
  const update = (i: number, text: string) => { setSlides((ss) => ss.map((s, j) => i === j ? text : s)); setPreview(null); };
  function createSlides() {
    if (slides.length && !window.confirm("إعادة التقسيم ستستبدل تعديلات الشرائح الحالية. هل تريد المتابعة؟")) return;
    try { setSlides(splitCarousel(value, count)); setSource(value); setPreview(null); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "تعذر تقسيم النص"); }
  }
  function move(i: number, offset: number) {
    setSlides((ss) => {
      const next = [...ss]; const target = i + offset;
      if (target < 0 || target >= next.length) return ss;
      const current = next[i], other = next[target];
      if (current === undefined || other === undefined) return ss;
      next[i] = other; next[target] = current; return next;
    }); setPreview(null);
  }
  async function run(action: () => Promise<void>) {
    setBusy(true); setError("");
    try { await action(); }
    catch (e) { setError(e instanceof Error ? e.message : "تعذر تجهيز الشرائح"); }
    finally { setBusy(false); }
  }
  async function renderSlide(i: number) {
    const text = slides[i];
    if (text === undefined) throw new Error("الشريحة غير موجودة");
    return makeCarouselDesign(text, i, slides.length, height);
  }
  return <section data-tour="writing-studio" aria-label="أدوات تطوير المنشور" className="mt-8 space-y-6 border-t border-border pt-6">
    <h2 className="text-xl font-bold">طوّر منشورك</h2>
    <label className="block space-y-2"><span className="font-semibold">نص المنشور للأدوات</span><Textarea aria-label="نص المنشور للأدوات" rows={4} value={value} onChange={(e) => onChange(e.target.value)} placeholder="اكتب نصك هنا أو استخدم المنشور المولّد" /></label>
    <div className="grid gap-6 lg:grid-cols-2">
      <section aria-label="مدقق بداية المنشور" className="min-w-0 space-y-4">
        <h3 className="flex items-center gap-2 text-lg font-bold"><ScanText className="h-5 w-5 text-accent" /> مدقق بداية المنشور</h3>
        <p className="text-sm text-muted-foreground">تقييم إرشادي محلي للصياغة، وليس توقعًا للمشاهدات أو ضمانًا للانتشار.</p>
        <Button variant="outline" disabled={!value.trim()} onClick={() => setAudited(value)}><ScanText className="h-4 w-4" /> فحص البداية</Button>
        {report && <div className="space-y-3" aria-live="polite">
          <div className="flex items-baseline gap-2"><strong className="text-3xl text-accent">{report.score}</strong><span className="text-sm text-muted-foreground">/ 100 — مؤشر الصياغة</span></div>
          <blockquote className="border-r-2 border-accent pr-3">{report.hook}</blockquote>
          <ul className="space-y-2">{report.checks.map((c) => <li key={c.name} className="text-sm"><span className={c.ok ? "text-success" : "text-warning"}>{c.ok ? "✓" : "—"} {c.name}</span>{!c.ok && <p className="text-muted-foreground">{c.tip}</p>}</li>)}</ul>
          <h4 className="font-semibold">بدايات بديلة للمراجعة</h4>
          {alternatives.map((a) => <div key={a} className="flex items-start gap-2 border-t border-border pt-3"><p className="min-w-0 flex-1 text-sm">{a}</p><Button variant="ghost" aria-label={`استخدام البداية: ${a}`} title="استخدام البداية" onClick={() => onChange(replaceHook(value, a))}><Check className="h-4 w-4" /></Button></div>)}
        </div>}
      </section>
      <section aria-label="صانع الكاروسيل" className="min-w-0 space-y-4 lg:border-r lg:border-border lg:pr-6">
        <h3 className="flex items-center gap-2 text-lg font-bold"><Layers className="h-5 w-5 text-accent" /> صانع الكاروسيل</h3>
        <div className="grid grid-cols-2 gap-3"><label className="min-w-0 space-y-2"><span className="text-sm">عدد الشرائح</span><Select aria-label="عدد الشرائح" value={count} disabled={busy} onChange={(e) => setCount(Number(e.target.value))}>{Array.from({ length: 9 }, (_, i) => i + 2).map((n) => <option key={n} value={n}>{n}</option>)}</Select></label>
          <label className="min-w-0 space-y-2"><span className="text-sm">مقاس الشرائح</span><Select aria-label="مقاس الشرائح" value={height} disabled={busy} onChange={(e) => { setHeight(Number(e.target.value)); setPreview(null); }}><option value={1350}>1080 × 1350</option><option value={1080}>1080 × 1080</option></Select></label></div>
        <Button disabled={busy || !value.trim()} onClick={createSlides}><Layers className="h-4 w-4" />{slides.length ? "إعادة تقسيم النص" : "إنشاء الكاروسيل"}</Button>
        <p className="text-sm text-muted-foreground">تقسيم محلي يحافظ على كلماتك؛ راجع ترتيب الأفكار قبل التصدير. مسودة الشرائح محفوظة على هذا الجهاز.</p>
        {slides.length > 0 && source !== value && <p className="text-sm text-warning">المنشور تغيّر؛ الشرائح الحالية ما زالت من النسخة السابقة ويمكنك إعادة تقسيمه.</p>}
      </section>
    </div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {slides.length > 0 && <>
      <div className="grid gap-4 sm:grid-cols-2">{slides.map((s, i) => <article key={i} className="min-w-0 space-y-3 rounded-lg border border-border bg-surface p-4">
        <div className="flex items-center justify-between"><h3 className="font-bold">شريحة {i + 1}</h3><div className="flex gap-1">
          <Button variant="ghost" disabled={busy || i === 0} title="تقديم الشريحة" aria-label={`تقديم شريحة ${i + 1}`} onClick={() => move(i, -1)} className="px-2"><ArrowUp className="h-4 w-4" /></Button>
          <Button variant="ghost" disabled={busy || i === slides.length - 1} title="تأخير الشريحة" aria-label={`تأخير شريحة ${i + 1}`} onClick={() => move(i, 1)} className="px-2"><ArrowDown className="h-4 w-4" /></Button>
          <Button variant="ghost" disabled={busy || slides.length <= 2} title="حذف الشريحة" aria-label={`حذف شريحة ${i + 1}`} onClick={() => { setSlides((ss) => ss.filter((_, j) => i !== j)); setPreview(null); }} className="px-2"><Trash2 className="h-4 w-4" /></Button>
        </div></div>
        <Textarea aria-label={`نص شريحة ${i + 1}`} rows={4} value={s} maxLength={2000} disabled={busy} onChange={(e) => update(i, e.target.value)} />
        <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={busy || !s.trim()} onClick={() => run(async () => { const d = await renderSlide(i); setPreview({ url: URL.createObjectURL(d.exported), index: i }); })}>معاينة</Button>
          <Button variant="outline" disabled={busy || !s.trim()} title="تنزيل الشريحة" aria-label={`تنزيل شريحة ${i + 1}`} onClick={() => run(async () => { const d = await renderSlide(i); downloadBlob(d.exported, `post-on-slide-${i + 1}.png`); })}><Download className="h-4 w-4" /></Button>
          <Button variant="ghost" disabled={busy || !s.trim()} onClick={() => run(async () => { const d = await renderSlide(i); await saveAdDesign(d.design); await navigate({ to: "/editor", search: { ad: d.design.id } }); })}><PenLine className="h-4 w-4" /> المحرر</Button></div>
      </article>)}</div>
      {preview && <figure className="mx-auto max-w-md"><img src={preview.url} alt={`معاينة شريحة ${preview.index + 1}`} className="w-full rounded-lg border border-border" /></figure>}
      <div className="flex flex-wrap gap-3"><Button variant="outline" disabled={busy || slides.length >= 10} onClick={() => { setSlides((ss) => [...ss, ""]); setPreview(null); }}><Plus className="h-4 w-4" /> إضافة شريحة</Button>
        <Button disabled={busy || slides.some((s) => !s.trim())} onClick={() => run(async () => {
          const { zipSync } = await import("fflate");
          const files: Record<string, Uint8Array> = {};
          for (let i = 0; i < slides.length; i++) { const d = await renderSlide(i); files[`slide-${String(i + 1).padStart(2, "0")}.png`] = new Uint8Array(await d.exported.arrayBuffer()); }
          const zipped = zipSync(files, { level: 0 });
          downloadBlob(new Blob([new Uint8Array(zipped)], { type: "application/zip" }), "post-on-carousel.zip");
          toast.success("تم تنزيل جميع الشرائح");
        })}><Download className="h-4 w-4" />{busy ? "جارٍ التجهيز…" : "تنزيل جميع الشرائح ZIP"}</Button>
      </div>
    </>}
  </section>;
}