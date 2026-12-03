import { useState } from "react";
import { Clapperboard, Copy, PenLine } from "lucide-react";
import { Button, Input, Textarea } from "@/components/ui";
import { VIDEO_AD_STYLES, buildVideoAdPrompt, type VideoAdStyle } from "@/lib/contentStudio";
import { toast } from "sonner";

export function VideoAdBuilder({ aspect, disabled, onApply }: { aspect: string; disabled: boolean; onApply: (prompt: string) => void }) {
  const [style, setStyle] = useState<VideoAdStyle>("showcase");
  const [product, setProduct] = useState("");
  const [benefit, setBenefit] = useState("");
  const [evidence, setEvidence] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const preset = VIDEO_AD_STYLES.find((s) => s.id === style);
  function invalidate() { setDraft(""); setError(""); }
  return <section aria-label="قوالب إعلانات الفيديو" className="mb-6 space-y-4 border-y border-border py-6">
    <h2 className="flex items-center gap-2 text-xl font-bold"><Clapperboard className="h-5 w-5 text-accent" /> قوالب إعلانات الفيديو</h2>
    <fieldset disabled={disabled} className="space-y-4">
      <legend className="sr-only">نوع إعلان الفيديو</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{VIDEO_AD_STYLES.map((s) => <Button key={s.id} aria-pressed={s.id === style} variant={s.id === style ? "primary" : "outline"} onClick={() => { setStyle(s.id); invalidate(); }}>{s.label}</Button>)}</div>
      <p className="text-sm text-muted-foreground">{preset?.scene}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2"><span>وصف المنتج</span><Input aria-label="منتج إعلان الفيديو" value={product} onChange={(e) => { setProduct(e.target.value); invalidate(); }} placeholder="عبوة عطر زجاجية شفافة بغطاء فضي" maxLength={500} /></label>
        <label className="space-y-2"><span>الفائدة أو المشكلة</span><Input aria-label="فائدة إعلان الفيديو" value={benefit} onChange={(e) => { setBenefit(e.target.value); invalidate(); }} maxLength={500} /></label>
      </div>
      {style === "proof" && <label className="block space-y-2"><span>الدليل الحقيقي من صاحب المنتج</span><Textarea aria-label="دليل إعلان الفيديو" value={evidence} onChange={(e) => { setEvidence(e.target.value); invalidate(); }} rows={2} placeholder="ملاحظة استخدام موثقة؛ لا تضف تقييمات أو أرقامًا غير مؤكدة" maxLength={1000} /></label>}
      <Button variant="outline" disabled={!product.trim()} onClick={() => { try { setDraft(buildVideoAdPrompt({ style, product, benefit, evidence: style === "proof" ? evidence : "", aspect })); setError(""); } catch (e) { setError(e instanceof Error ? e.message : "تعذر إعداد الوصف"); } }}><PenLine className="h-4 w-4" /> إعداد وصف الإعلان</Button>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {draft && <div className="space-y-3"><label className="block space-y-2"><span>وصف الإعلان للمراجعة</span><Textarea aria-label="وصف إعلان الفيديو للمراجعة" rows={5} dir="auto" value={draft} onChange={(e) => setDraft(e.target.value)} /></label>
        <div className="flex flex-wrap gap-2"><Button disabled={!draft.trim()} onClick={() => onApply(draft)}><Clapperboard className="h-4 w-4" /> استخدام في وصف الفيديو</Button><Button variant="outline" aria-label="نسخ وصف الإعلان" title="نسخ وصف الإعلان" onClick={async () => { try { await navigator.clipboard.writeText(draft); toast.success("تم نسخ الوصف"); } catch { toast.error("تعذر النسخ؛ حدد الوصف وانسخه يدويًا"); } }}><Copy className="h-4 w-4" /></Button></div>
      </div>}
    </fieldset>
    <p className="text-sm text-muted-foreground">قوالب إعداد وصف، وليست خدمة Google Flow أو محرر مونتاج؛ مدة Pollinations الحالية ٤ ثوانٍ، ومدة Puter يحددها مزوده. راجع العربية في الوصف إن احتجت لترجمتها.</p>
  </section>;
}