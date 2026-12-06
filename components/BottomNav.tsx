"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, History, Video } from "lucide-react";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Tracker",
    icon: Video,
  },
  {
    href: "/stats",
    label: "Stats",
    icon: BarChart3,
  },
  {
    href: "/history",
    label: "History",
    icon: History,
  },
] as const;

function BottomNavLinks({ activePath }: { activePath: string | null }) {
  return (
    <div className="mx-auto grid max-w-md grid-cols-3 border-t border-zinc-800 bg-zinc-950/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/"
            ? activePath === "/"
            : Boolean(activePath?.startsWith(item.href));

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`relative flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
              isActive
                ? "text-blue-400"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute top-0 h-0.5 w-12 rounded-full bg-blue-500"
              />
            )}
            <Icon className="h-5 w-5" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

function ActiveBottomNavLinks() {
  const pathname = usePathname();
  return <BottomNavLinks activePath={pathname} />;
}

export default function BottomNav() {
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-md"
    >
      <Suspense fallback={<BottomNavLinks activePath={null} />}>
        <ActiveBottomNavLinks />
      </Suspense>
    </nav>
  );
}
