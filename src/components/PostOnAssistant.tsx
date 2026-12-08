import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useRouterState } from "@tanstack/react-router";
import {
  ArrowLeft,
  Bot,
  Check,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Map,
  MessageCircleQuestion,
  RotateCcw,
  Send,
  X,
} from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Button, Textarea } from "@/components/ui";
import {
  answerAssistantLocally,
  getAssistantNextAction,
  getSectionGuide,
  type AssistantAction,
  type TourStep,
} from "@/lib/assistantGuide";
import { askPostOnAssistant } from "@/hooks/useAI";
import { settingsStore } from "@/services/storage";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  source?: "ai" | "local";
  action?: AssistantAction | undefined;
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

function inlineFormat(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={index} className="font-bold text-foreground">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}

function AssistantMessageBody({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let paragraph: string[] = [];
  let bullets: string[] = [];
  let numbered: string[] = [];

  const flushParagraph = () => {
    if (!paragraph.length) return;
    const content = paragraph.join(" ");
    blocks.push(
      <p key={`p-${blocks.length}`} className="leading-7">
        {inlineFormat(content)}
      </p>,
    );
    paragraph = [];
  };
  const flushBullets = () => {
    if (!bullets.length) return;
    const items = [...bullets];
    blocks.push(
      <ul key={`ul-${blocks.length}`} className="space-y-2">
        {items.map((item, index) => (
          <li key={index} className="flex items-start gap-2 leading-7">
            <span
              aria-hidden="true"
              className="mt-3 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
            />
            <span>{inlineFormat(item)}</span>
          </li>
        ))}
      </ul>,
    );
    bullets = [];
  };
  const flushNumbered = () => {
    if (!numbered.length) return;
    const items = [...numbered];
    blocks.push(
      <ol key={`ol-${blocks.length}`} className="space-y-2">
        {items.map((item, index) => (
          <li key={index} className="flex items-start gap-2.5 leading-7">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
              {(index + 1).toLocaleString("ar")}
            </span>
            <span>{inlineFormat(item)}</span>
          </li>
        ))}
      </ol>,
    );
    numbered = [];
  };
  const flushLists = () => {
    flushBullets();
    flushNumbered();
  };

  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      flushLists();
      continue;
    }
    const heading = line.match(/^(?:#{1,3}\s+|\*\*)(.+?)(?:\*\*)?$/);
    if (heading?.[1] && (line.startsWith("#") || line.startsWith("**"))) {
      flushParagraph();
      flushLists();
      blocks.push(
        <h3 key={`h-${blocks.length}`} className="pt-1 text-base font-bold text-foreground">
          {heading[1]}
        </h3>,
      );
      continue;
    }
    const bullet = line.match(/^[•*-]\s+(.+)$/);
    if (bullet?.[1]) {
      flushParagraph();
      flushNumbered();
      bullets.push(bullet[1]);
      continue;
    }
    const number = line.match(/^\d+[.)]\s+(.+)$/);
    if (number?.[1]) {
      flushParagraph();
      flushBullets();
      numbered.push(number[1]);
      continue;
    }
    flushLists();
    paragraph.push(line);
  }
  flushParagraph();
  flushLists();

  return <div className="space-y-3 text-sm text-foreground">{blocks}</div>;
}

export function PostOnAssistant() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const guide = useMemo(() => getSectionGuide(pathname), [pathname]);
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [aiAvailable, setAiAvailable] = useState(false);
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
    if (open) {
      setAiAvailable(!!(settingsStore.getGroqKey() || settingsStore.getTogetherKey()));
    }
  }, [open]);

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

  function goToAction(action: AssistantAction) {
    setOpen(false);
    window.setTimeout(() => {
      const target = document.querySelector<HTMLElement>(action.selector);
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target?.scrollIntoView({
        block: "center",
        inline: "nearest",
        behavior: reduceMotion ? "auto" : "smooth",
      });
      if (target?.matches("button, a, input, textarea, select, [tabindex]")) {
        target.focus({ preventScroll: true });
      }
    }, 250);
  }

  async function ask(text: string) {
    const clean = text.trim().slice(0, 500);
    if (!clean || busy) return;
    setMessages((items) => [...items, { id: crypto.randomUUID(), role: "user", text: clean }]);
    setQuestion("");
    setBusy(true);
    const hasTextKey = !!(settingsStore.getGroqKey() || settingsStore.getTogetherKey());
    const action = getAssistantNextAction(clean, pathname) ?? undefined;
    try {
      if (!hasTextKey) throw new Error("local_guide");
      const answer = await askPostOnAssistant(clean, guide);
      setMessages((items) => [
        ...items,
        { id: crypto.randomUUID(), role: "assistant", text: answer.text, source: "ai", action },
      ]);
    } catch {
      setMessages((items) => [
        ...items,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: answerAssistantLocally(clean, guide),
          source: "local",
          action,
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

  function composerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void ask(question);
    }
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
        className="fixed bottom-24 left-4 z-30 flex h-14 items-center justify-center gap-2 rounded-full border border-primary/40 bg-primary px-4 text-primary-foreground shadow-[var(--shadow-assistant)] ring-4 ring-primary/10 transition hover:-translate-y-0.5 hover:opacity-95 md:bottom-6 md:left-6 md:px-5"
      >
        <MessageCircleQuestion className="h-6 w-6" />
        <span className="hidden text-sm font-bold md:inline">اسأل Post On</span>
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          dir="rtl"
          className="assistant-sheet flex h-[92dvh] w-full max-w-none flex-col gap-0 overflow-hidden rounded-t-3xl border-border/70 bg-background p-0 shadow-[var(--shadow-assistant-panel)] md:inset-y-0 md:left-0 md:right-auto md:h-dvh md:w-[440px] md:rounded-none md:rounded-r-3xl md:border-l md:border-t-0 [&>button]:left-4 [&>button]:right-auto [&>button]:top-5 [&>button]:flex [&>button]:h-11 [&>button]:w-11 [&>button]:items-center [&>button]:justify-center [&>button]:rounded-xl [&>button]:opacity-100 [&>button]:hover:bg-surface-elevated"
        >
          <header className="shrink-0 px-5 pb-5 pt-5 pl-20">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[var(--shadow-assistant)]">
                <Bot className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <SheetTitle className="text-xl font-bold">مساعد Post On</SheetTitle>
                <SheetDescription className="mt-0.5 text-sm">
                  إرشاد ذكي، وخطوة تالية واضحة.
                </SheetDescription>
              </div>
            </div>
          </header>

          <div className="flex shrink-0 items-center justify-between gap-3 border-y border-border/60 bg-surface/50 px-5 py-2.5">
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span
                aria-hidden="true"
                className={`h-2 w-2 shrink-0 rounded-full ${aiAvailable ? "bg-success" : "bg-primary"}`}
              />
              <span className="truncate font-semibold">{guide.name}</span>
              <span className="hidden text-muted-foreground sm:inline">·</span>
              <span
                className="hidden truncate text-muted-foreground sm:inline"
                title={
                  aiAvailable
                    ? "يُرسل سؤالك ووصف القسم فقط إلى مزود النصوص المفعّل"
                    : "إجابات من دليل التطبيق، ولا تُرسل بياناتك إلى مزود خارجي"
                }
              >
                {aiAvailable ? "ذكاء اصطناعي متصل" : "دليل محلي"}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {messages.length > 0 && (
                <Button
                  variant="ghost"
                  onClick={() => setMessages([])}
                  aria-label="بدء محادثة جديدة"
                  title="محادثة جديدة"
                  className="min-h-10 px-2.5"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              )}
              <Button variant="ghost" onClick={startTour} className="min-h-10 px-2.5 text-primary">
                <Map className="h-4 w-4" /> أرشدني
              </Button>
            </div>
          </div>

          <div
            ref={logRef}
            role="log"
            aria-live="polite"
            aria-label="محادثة المساعد"
            className="min-h-0 flex-1 overflow-y-auto px-5 py-5"
          >
            {messages.length === 0 && (
              <div className="flex min-h-full flex-col justify-center py-4">
                <div className="max-w-sm">
                  <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                    مساعدك في {guide.name}
                  </div>
                  <h2 className="text-2xl font-bold leading-relaxed">ما الذي تريد إنجازه؟</h2>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">{guide.summary}</p>
                  <ul className="mt-5 space-y-2.5">
                    {guide.capabilities.slice(0, 3).map((capability) => (
                      <li key={capability} className="flex items-start gap-2.5 text-sm leading-6">
                        <Check className="mt-1 h-4 w-4 shrink-0 text-primary" />
                        <span>{capability}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-7">
                  <p className="mb-3 text-xs font-semibold text-muted-foreground">ابدأ بسؤال</p>
                  <div className="flex flex-wrap gap-2" aria-label="أسئلة جاهزة">
                    {guide.suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        disabled={busy}
                        onClick={() => void ask(suggestion)}
                        className="min-h-11 rounded-xl border border-border/70 bg-surface px-3.5 py-2 text-right text-sm font-semibold text-foreground transition hover:border-primary/60 hover:bg-surface-elevated disabled:opacity-60"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-5">
              {messages.map((message) =>
                message.role === "user" ? (
                  <div
                    key={message.id}
                    className="mr-auto max-w-[88%] rounded-2xl rounded-tr-md bg-primary px-4 py-3 text-sm leading-7 text-primary-foreground"
                  >
                    <p className="whitespace-pre-wrap">{message.text}</p>
                  </div>
                ) : (
                  <article key={message.id} className="flex gap-3">
                    <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1 rounded-2xl rounded-tr-md bg-surface px-4 py-3.5">
                      <AssistantMessageBody text={message.text} />
                      <div className="mt-3 flex items-center justify-between gap-3 border-t border-border/50 pt-2.5">
                        <span className="text-xs text-muted-foreground">
                          {message.source === "ai" ? "إجابة ذكية" : "دليل Post On"}
                        </span>
                        {message.action && (
                          <Button
                            variant="ghost"
                            onClick={() => goToAction(message.action!)}
                            className="min-h-9 px-2 py-1 text-xs text-primary"
                          >
                            {message.action.label}
                            <ArrowLeft className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </article>
                ),
              )}
              {busy && (
                <div
                  role="status"
                  className="flex items-center gap-3 px-1 text-sm text-muted-foreground"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/12 text-primary">
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  </span>
                  أرتّب لك الخطوة الأنسب…
                </div>
              )}
            </div>
          </div>

          <form
            onSubmit={submit}
            className="shrink-0 border-t border-border/70 bg-surface/60 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
          >
            <label htmlFor="assistant-question" className="sr-only">
              سؤالك لمساعد Post On
            </label>
            <div className="flex items-end gap-2 rounded-2xl border border-border/80 bg-surface-elevated p-2 focus-within:border-primary/70 focus-within:ring-2 focus-within:ring-primary/20">
              <Textarea
                id="assistant-question"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={composerKeyDown}
                maxLength={500}
                rows={1}
                placeholder={`اسأل عن ${guide.name}…`}
                disabled={busy}
                className="max-h-32 min-h-11 flex-1 resize-none border-0 bg-transparent px-2 py-2 text-sm shadow-none focus:border-0 focus:ring-0"
              />
              <Button
                type="submit"
                disabled={busy || !question.trim()}
                aria-label="إرسال السؤال"
                className="h-11 w-11 shrink-0 rounded-xl px-0"
              >
                <Send className="h-5 w-5" />
              </Button>
            </div>
            <p className="mt-2 px-1 text-xs text-muted-foreground">
              Enter للإرسال · Shift + Enter لسطر جديد
            </p>
          </form>
        </SheetContent>
      </Sheet>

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
            className="pointer-events-none fixed z-[81] rounded-xl border-2 border-primary shadow-[var(--shadow-assistant)]"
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
            className="fixed z-[82] max-h-[46dvh] overflow-y-auto rounded-2xl border border-primary/40 bg-surface p-5 text-foreground shadow-[var(--shadow-assistant-panel)] outline-none"
            style={tooltipStyle}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-primary">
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
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div
              className="mt-3 h-1 overflow-hidden rounded-full bg-surface-elevated"
              aria-hidden="true"
            >
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${((tourIndex + 1) / tourSteps.length) * 100}%` }}
              />
            </div>
            <p id="tour-description" className="mt-3 text-sm leading-7 text-muted-foreground">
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
