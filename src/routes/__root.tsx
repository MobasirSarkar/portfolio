import hand from "@fontsource/nothing-you-could-do/files/nothing-you-could-do-latin-400-normal.woff2?url";
import bold from "@fontsource/literata/files/literata-latin-600-normal.woff2?url";
import regular from "@fontsource/literata/files/literata-latin-400-normal.woff2?url";
import { createRootRoute, HeadContent, Outlet, ScriptOnce, Scripts, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Status } from "@/components/Status";
import { beforePaint } from "@/lib/theme";
import "@/styles/global.css";

export const Route = createRootRoute({
  head: () => ({
    meta: [{ charSet: "utf-8" }, { name: "viewport", content: "width=device-width, initial-scale=1" }],
    links: [
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "sitemap", href: "/sitemap.xml" },
      ...[regular, bold, hand].map((href) => ({ rel: "preload", href, as: "font", type: "font/woff2", crossOrigin: "anonymous" as const })),
    ],
  }),
  shellComponent: Document,
  component: Pages,
});

const patience = 300;

/**
 * Shows the loading page when the next page takes a while. The router's own pending page never appears:
 * it changes pages in a React transition, which keeps the old page up instead.
 */
function Pages() {
  const loading = useRouterState({ select: ({ isLoading, location, matches }) => isLoading && matches.at(-1)?.pathname !== location.pathname });
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!loading) return setSlow(false);
    const timer = setTimeout(setSlow, patience, true);
    return () => clearTimeout(timer);
  }, [loading]);
  const waiting = loading && slow;
  return (
    <>
      {waiting && <Status kind="loading" />}
      <div hidden={waiting}><Outlet /></div>
    </>
  );
}

function Document({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ScriptOnce>{beforePaint}</ScriptOnce>
        <HeadContent />
      </head>
      <body>
        <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
          <filter id="wax" x="-20%" y="-40%" width="140%" height="180%">
            <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="4" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" result="d" />
            <feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -7 4.6" />
            <feComposite in="d" operator="in" />
          </filter>
        </svg>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
