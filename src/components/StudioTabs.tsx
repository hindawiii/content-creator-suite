import { Link, useRouterState } from "@tanstack/react-router";
import { Image as ImageIcon, Type, Wand2, ShoppingBag, Shirt } from "lucide-react";

const tabs = [
  { to: "/image", label: "توليد", icon: ImageIcon },
  { to: "/tools", label: "أدوات", icon: Wand2 },
  { to: "/editor", label: "المحرر", icon: Type },
  { to: "/ads", label: "إعلانات", icon: ShoppingBag },
  { to: "/clothing", label: "ملابس", icon: Shirt },
] as const;

/** Shared switcher that joins image generation and image tools into one Design Studio. */
export function StudioTabs() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav aria-label="استوديو التصميم" className="mb-5 flex gap-1 rounded-full border border-border bg-surface p-1">
      {tabs.map((t) => {
        const active = pathname === t.to;
        const Icon = t.icon;
        return (
          <Link
            key={t.to}
            to={t.to}
            aria-current={active ? "page" : undefined}
            className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-full px-1 py-2.5 text-sm font-semibold transition-colors sm:flex-row sm:gap-2 sm:px-3 ${
              active ? "gradient-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4" />
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
