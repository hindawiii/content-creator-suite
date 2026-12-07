import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useRouterState } from "@tanstack/react-router";
import {
  Bot,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Map,
  MessageCircleQuestion,
  Send,
  X,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button, Input } from "@/components/ui";
import { answerAssistantLocally, getSectionGuide, type TourStep } from "@/lib/assistantGuide";
import { askPostOnAssistant } from "@/hooks/useAI";
import { settingsStore } from "@/services/storage";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  source?: "ai" | "local";
}

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const rectFor = (selector: string): TargetRect | null => {
  const element = document.querySelector<HTMLElement>(selector);
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  if (rect.width < 1 || rect.height < 1) return null;
  return { top: rect.top, left: rect.left, width: rect.width, height: rect.height };
};

export function PostOnAssistant() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const guide = useMemo(() => getSectionGuide(pathname), [pathname]);
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [tourSteps, setTourSteps] = useState<TourStep[]>([]);
  const [tourIndex, setTourIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const currentStep = tourSteps[tourIndex];
  const tourActive = tourSteps.length > 0 && !!currentStep;

  useEffect(() => {
    setTourSteps([]);
    setTourIndex(0);
    setTargetRect(null);
  }, [pathname]);

  useEffect(() => {
    if (open)
      requestAnimationFrame(() => logRef.current?.scrollTo({ top: logRef.current.scrollHeight }));
  }, [messages, busy, open]);

  useEffect(() => {
    if (!tourActive || !currentStep) return;
    let timer = 0;
    const update = () => setTargetRect(rectFor(currentStep.selector));
    const target = document.querySelector<HTMLElement>(currentStep.selector);
    target?.scrollIntoView({ block: "center", inline: "nearest", behavior: "auto" });
    timer = window.setTimeout(() => {
      update();
      tooltipRef.current?.focus({ preventScroll: true });
    }, 80);
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [tourActive, currentStep]);

  useEffect(() => {
    if (!tourActive) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") closeTour();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tourActive]);

  function closeTour() {
    setTourSteps([]);
    setTourIndex(0);
    setTargetRect(null);
    triggerRef.current?.focus({ preventScroll: true });
  }

  function startTour() {
    const available = guide.steps.filter((step) => !!document.querySelector(step.selector));
    setOpen(false);
    setTourIndex(0);
    setTourSteps(available.length ? available : [guide.steps[0]!]);
  }

  async function ask(text: string) {
    const clean = text.trim().slice(0, 500);
    if (!clean || busy) return;
    setMessages((items) => [...items, { id: crypto.randomUUID(), role: "user", text: clean }]);
    setQuestion("");
    setBusy(true);
    const hasTextKey = !!(settingsStore.getGroqKey() || settingsStore.getTogetherKey());
    try {
      if (!hasTextKey) throw new Error("local_guide");
      const answer = await askPostOnAssistant(clean, guide);
      setMessages((items) => [
        ...items,
        { id: crypto.randomUUID(), role: "assistant", text: answer.text, source: "ai" },
      ]);
    } catch {
      setMessages((items) => [
        ...items,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: answerAssistantLocally(clean, guide),
          source: "local",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void ask(question);
  }

  function trapTourFocus(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") return;
    const focusable = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        "button:not(:disabled), [href], [tabindex='0']",
      ),
    );
    if (!focusable.length) return;
    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    if (
      event.shiftKey &&
      (document.activeElement === first || document.activeElement === event.currentTarget)
    ) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const tooltipStyle = (() => {
    if (!targetRect || typeof window === "undefined") return { top: 12, left: 12, width: 360 };
    const width = Math.min(370, window.innerWidth - 24);
    const maxHeight = Math.min(300, window.innerHeight - 24);
    const left = Math.max(
      12,
      Math.min(window.innerWidth - width - 12, targetRect.left + targetRect.width / 2 - width / 2),
    );
    const below = targetRect.top + targetRect.height + maxHeight + 24 < window.innerHeight;
    if (below) {
      return { top: targetRect.top + targetRect.height + 14, left, width, maxHeight };
    }
    if (targetRect.top >= maxHeight + 24) {
      return { top: targetRect.top - 14, left, width, maxHeight, transform: "translateY(-100%)" };
    }
    return { top: Math.max(12, window.innerHeight - maxHeight - 12), left, width, maxHeight };
  })();

  const paddedRect = targetRect
    ? {
        top: targetRect.top - 6,
        left: targetRect.left - 6,
        width: targetRect.width + 12,
        height: targetRect.height + 12,
      }
    : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="فتح مساعد Post On"
        title="مساعد Post On"
        className="fixed bottom-24 left-4 z-30 flex h-14 w-14 items-center justify-center rounded-full border border-accent/60 bg-primary text-primary-foreground shadow-[var(--shadow-card)] transition hover:opacity-90 md:bottom-6 md:left-6"
      >
        <MessageCircleQuestion className="h-7 w-7" />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          dir="rtl"
          className="grid h-[85dvh] w-[calc(100%-2rem)] max-w-md grid-rows-[auto_auto_minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-2xl p-0"
        >
          <div className="border-b border-border p-5 pl-14">
            <DialogTitle className="flex items-center gap-2 text-xl font-bold">
              <Bot className="h-6 w-6 text-accent" /> مساعد Post On
            </DialogTitle>
            <DialogDescription className="mt-1">
              اسأل عن «{guide.name}» أو ابدأ جولة إرشادية على عناصر الصفحة.
            </DialogDescription>
          </div>

          <div className="border-b border-border p-4">
            <Button onClick={startTour} className="w-full">
              <Map className="h-5 w-5" /> أرشدني في هذه الصفحة
            </Button>
            <div className="mt-3 flex flex-wrap gap-2" aria-label="أسئلة جاهزة">
              {guide.suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={busy}
                  onClick={() => void ask(suggestion)}
                  className="min-h-10 rounded-full border border-border bg-surface px-3 py-1.5 text-sm text-muted-foreground transition hover:border-accent hover:text-foreground disabled:opacity-60"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

          <div
            ref={logRef}
            role="log"
            aria-live="polite"
            aria-label="محادثة المساعد"
            className="min-h-32 flex-1 space-y-3 overflow-y-auto p-4"
          >
            {messages.length === 0 && (
              <div className="rounded-xl bg-surface-elevated p-4 text-sm text-muted-foreground">
                أهلًا! أستطيع شرح أدوات هذا القسم وخطوات العمل. عند عدم توفر مفتاح نصوص سأستخدم دليل
                Post On المحلي.
              </div>
            )}
            {messages.map((message) => (
              <div
                key={message.id}
                className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-sm ${message.role === "user" ? "mr-auto bg-primary text-primary-foreground" : "ml-auto bg-surface-elevated text-foreground"}`}
              >
                <p className="whitespace-pre-wrap">{message.text}</p>
                {message.role === "assistant" && (
                  <div className="mt-1 text-xs text-muted-foreground">
                    {message.source === "ai" ? "رد بالذكاء الاصطناعي" : "من دليل Post On المحلي"}
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                <LoaderCircle className="h-4 w-4 animate-spin" /> جارٍ إعداد الإجابة…
              </div>
            )}
          </div>

          <form onSubmit={submit} className="border-t border-border p-4">
            <label htmlFor="assistant-question" className="sr-only">
              سؤالك لمساعد Post On
            </label>
            <div className="flex items-center gap-2">
              <Input
                id="assistant-question"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                maxLength={500}
                placeholder={`اسأل عن ${guide.name}…`}
                disabled={busy}
              />
              <Button
                type="submit"
                disabled={busy || !question.trim()}
                aria-label="إرسال السؤال"
                className="shrink-0 px-3"
              >
                <Send className="h-5 w-5" />
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              عند استخدام الذكاء الاصطناعي يُرسل سؤالك ووصف القسم إلى مزود النصوص المفعّل، دون محتوى
              منشوراتك.
            </p>
          </form>
        </DialogContent>
      </Dialog>

      {tourActive && paddedRect && currentStep && (
        <>
          <div
            aria-hidden="true"
            className="fixed inset-x-0 top-0 z-[80] bg-overlay/90"
            style={{ height: Math.max(0, paddedRect.top) }}
          />
          <div
            aria-hidden="true"
            className="fixed inset-x-0 z-[80] bg-overlay/90"
            style={{ top: paddedRect.top + paddedRect.height, bottom: 0 }}
          />
          <div
            aria-hidden="true"
            className="fixed z-[80] bg-overlay/90"
            style={{
              top: paddedRect.top,
              left: 0,
              width: Math.max(0, paddedRect.left),
              height: paddedRect.height,
            }}
          />
          <div
            aria-hidden="true"
            className="fixed z-[80] bg-overlay/90"
            style={{
              top: paddedRect.top,
              left: paddedRect.left + paddedRect.width,
              right: 0,
              height: paddedRect.height,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none fixed z-[81] rounded-lg border-2 border-accent"
            style={paddedRect}
          />
          <div
            ref={tooltipRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="tour-title"
            aria-describedby="tour-description"
            tabIndex={-1}
            onKeyDown={trapTourFocus}
            dir="rtl"
            className="fixed z-[82] max-h-[46dvh] overflow-y-auto rounded-2xl border border-accent/50 bg-surface p-5 text-foreground shadow-[var(--shadow-card)] outline-none"
            style={tooltipStyle}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-accent">
                  {(tourIndex + 1).toLocaleString("ar")} من {tourSteps.length.toLocaleString("ar")}
                </div>
                <h2 id="tour-title" className="mt-1 text-lg font-bold">
                  {currentStep.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeTour}
                aria-label="إنهاء الجولة"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p id="tour-description" className="mt-2 text-sm leading-7 text-muted-foreground">
              {currentStep.description}
            </p>
            <div className="mt-4 flex items-center justify-between gap-2">
              <Button
                variant="outline"
                disabled={tourIndex === 0}
                onClick={() => setTourIndex((index) => Math.max(0, index - 1))}
              >
                <ChevronRight className="h-4 w-4" /> السابق
              </Button>
              <Button variant="ghost" onClick={closeTour}>
                إنهاء
              </Button>
              <Button
                onClick={() =>
                  tourIndex === tourSteps.length - 1
                    ? closeTour()
                    : setTourIndex((index) => index + 1)
                }
              >
                {tourIndex === tourSteps.length - 1 ? "تم" : "التالي"}
                <ChevronLeft className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
