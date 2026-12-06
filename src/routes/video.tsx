import { AspectPicker } from "@/components/AspectPicker";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AppLayout } from "@/components/AppLayout";
import { Card, PageHeader, Button, Textarea, Label, Badge, Select } from "@/components/ui";
import {
  Video,
  RefreshCw,
  Download,
  AlertTriangle,
  Image as ImageIcon,
  PenLine,
  Trash2,
  Cloud,
  HardDrive,
} from "lucide-react";
import { pollinationsVideo } from "@/services/pollinations";
import { puterVideo } from "@/services/puter";
import { settingsStore, videosStore, type VideoRecord } from "@/services/storage";
import { saveVideo, resolveVideoUrl, deleteVideo } from "@/services/videoVault";
import { VideoAdBuilder } from "@/components/VideoAdBuilder";

export const Route = createFileRoute("/video")({
  head: () => ({
    meta: [
      { title: "Post On — توليد فيديو بالذكاء" },
      {
        name: "description",
        content: "توليد فيديو قصير من نص أو من صورة عبر Pollinations Video أو مفتاحك الخاص.",
      },
      { property: "og:title", content: "توليد فيديو — Post On" },
      {
        property: "og:description",
        content: "نص إلى فيديو وصورة إلى فيديو مع تنبيه واضح لتكاليف الرصيد.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VideoPage,
});

const ASPECTS = ["16:9", "9:16", "1:1"] as const;

function VideoPage() {
  const [prompt, setPrompt] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [aspect, setAspect] = useState<(typeof ASPECTS)[number]>("16:9");
  const [engine, setEngine] = useState<"pollinations" | "puter">("pollinations");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [hasKey, setHasKey] = useState(false);
  const [saved, setSaved] = useState<VideoRecord[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const play = async (rec: VideoRecord) => {
    setActiveId(rec.id);
    const url = await resolveVideoUrl(rec);
    if (url) setVideoUrl(url);
    else toast.error("هذا الفيديو لم يعد متاحًا");
  };

  useEffect(() => {
    setHasKey(Boolean(settingsStore.getPollinationsKey()));
    const list = videosStore.list();
    setSaved(list);
    if (list[0]) void play(list[0]);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  const startProgress = () => {
    setProgress(4);
    timer.current = setInterval(() => {
      // Simulated progress — the endpoint returns the finished file in one response.
      setProgress((p) => (p >= 92 ? 92 : p + 2));
    }, 900);
  };
  const stopProgress = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setVideoUrl(null);
    startProgress();
    const toastId = toast.loading("جاري توليد الفيديو — قد يستغرق دقائق...");
    try {
      const url =
        engine === "puter"
          ? await puterVideo(prompt.trim())
          : await pollinationsVideo({
              prompt: prompt.trim(),
              token: settingsStore.getPollinationsKey() || undefined,
              imageUrl: imageUrl.trim() || undefined,
              aspect,
            });
      setProgress(100);
      setVideoUrl(typeof url === "string" ? url : URL.createObjectURL(url));
      const { record, local, cloud } = await saveVideo(url, prompt.trim());
      setActiveId(record.id);
      setSaved(videosStore.list());
      toast.success(
        cloud
          ? "تم توليد الفيديو وحفظه في حسابك"
          : local
            ? "تم توليد الفيديو وحفظه على هذا الجهاز"
            : "تم توليد الفيديو — نزّله الآن، فلم نتمكن من حفظ نسخة منه",
        { id: toastId },
      );
    } catch (err) {
      const msg = String(err);
      if (msg.includes("needs_credits")) {
        toast.error("يحتاج رصيد Pollen أو مفتاحاً خاصاً — راجع الإعدادات", { id: toastId });
      } else if (msg.includes("puter")) {
        toast.error("Puter غير متاح حالياً — سجّل دخولك في Puter وحاول مجدداً", { id: toastId });
      } else {
        toast.error("تعذر توليد الفيديو — حاول لاحقاً", { id: toastId });
      }
      setProgress(0);
    } finally {
      stopProgress();
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <PageHeader
        title="توليد فيديو"
        subtitle="نص إلى فيديو وصورة إلى فيديو — مجاني محدود، أو بمفتاحك الخاص"
        action={
          <Link to="/image">
            <Button variant="outline">
              <ImageIcon className="h-4 w-4" /> صور
            </Button>
          </Link>
        }
      />

      <div className="mb-5 flex items-start gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
        <div className="text-sm">
          <div className="font-semibold text-warning">⚠️ توليد الفيديو ليس مجانياً بالكامل</div>
          <div className="mt-0.5 text-muted-foreground">
            يحتاج مفتاح Pollinations برصيد Pollen (أنشئه من enter.pollinations.ai وأضفه في الإعدادات)،
            أو Puter.js حيث تدفع من حسابك. كل فيديو تولّده يُحفظ تلقائيًا ولا يضيع بعد إغلاق الصفحة.
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge tone={hasKey ? "success" : "warning"}>
              {hasKey ? "مفتاح Pollinations مضاف" : "يحتاج رصيد"}
            </Badge>
            <Link to="/settings" className="text-sm text-accent underline">
              إضافة المفاتيح
            </Link>
          </div>
        </div>
      </div>

      <div data-tour="video-presets"><VideoAdBuilder aspect={aspect} disabled={loading} onApply={(text) => { setPrompt(text); toast.success("تم وضع وصف الإعلان؛ راجعه ثم اضغط توليد الفيديو"); }} /></div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card data-tour="video-settings">
          <div className="space-y-4">
            <div>
              <Label>وصف الفيديو</Label>
              <Textarea
                aria-label="وصف الفيديو"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={4}
                placeholder="مثال: كاميرا تتحرك ببطء فوق كثبان رملية عند الغروب"
              />
            </div>
            <div>
              <Label>رابط صورة البداية (اختياري — يحوّلها إلى فيديو)</Label>
              <input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-border bg-input px-4 py-2.5 text-sm outline-none focus:border-accent"
              />
            </div>
            <div>
              <Label>المحرّك</Label>
              <Select value={engine} onChange={(e) => setEngine(e.target.value as typeof engine)}>
                <option value="pollinations">Pollinations — Veo 3.1 Fast (4 ثوانٍ) — يحتاج مفتاح</option>
                <option value="puter">Puter.js — تدفع من حسابك</option>
              </Select>
            </div>
            <div>
              <Label>الأبعاد</Label>
              <AspectPicker
                label="الأبعاد"
                options={ASPECTS.map((a) => ({ key: a }))}
                value={aspect}
                onChange={(k) => setAspect(k as (typeof ASPECTS)[number])}
              />
            </div>
            <Button
              onClick={handleGenerate}
              disabled={!prompt.trim() || loading}
              className="w-full"
            >
              {loading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <PenLine className="h-4 w-4" />
              )}
              {loading ? "جاري التوليد..." : "توليد الفيديو"}
            </Button>
            {loading && (
              <div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
                  <div
                    className="h-full gradient-primary transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="mt-1 text-center text-sm text-muted-foreground">{progress}%</div>
              </div>
            )}
          </div>
        </Card>

        <Card data-tour="video-result">
          <div className="mb-3 flex items-center gap-2">
            <Video className="h-4 w-4 text-accent" />
            <span className="font-semibold">النتيجة</span>
          </div>
          {videoUrl ? (
            <div className="space-y-3">
              <video src={videoUrl} controls className="w-full rounded-xl border border-border" />
              <a href={videoUrl} download={`poston-${Date.now()}.mp4`}>
                <Button className="w-full">
                  <Download className="h-4 w-4" /> تنزيل الفيديو
                </Button>
              </a>
            </div>
          ) : (
            <div className="flex h-64 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border text-sm text-muted-foreground">
              <Video className="h-8 w-8 opacity-40" />
              <div>سيظهر الفيديو المولّد هنا</div>
            </div>
          )}
        </Card>
      </div>

      {saved.length > 0 && (
        <Card className="mt-5">
          <div className="mb-3 font-semibold">فيديوهاتك المحفوظة ({saved.length})</div>
          <ul className="divide-y divide-border">
            {saved.map((v) => (
              <li key={v.id} className="flex items-center gap-3 py-2.5">
                <button
                  type="button"
                  onClick={() => play(v)}
                  className={`min-w-0 flex-1 text-start ${activeId === v.id ? "text-primary" : ""}`}
                >
                  <div className="truncate text-sm font-medium">{v.prompt}</div>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    {v.storagePath ? (
                      <>
                        <Cloud className="h-3.5 w-3.5" /> في حسابك
                      </>
                    ) : (
                      <>
                        <HardDrive className="h-3.5 w-3.5" /> على هذا الجهاز
                      </>
                    )}
                    <span>· {new Date(v.createdAt).toLocaleDateString("ar")}</span>
                  </div>
                </button>
                <button
                  type="button"
                  aria-label="حذف الفيديو"
                  className="rounded-lg p-2 text-muted-foreground hover:text-destructive"
                  onClick={async () => {
                    await deleteVideo(v);
                    setSaved(videosStore.list());
                    if (activeId === v.id) setVideoUrl(null);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </AppLayout>
  );
}
