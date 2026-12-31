import { createRouter } from "@tanstack/react-router";
import { domAnimation, LazyMotion, MotionConfig } from "motion/react";
import { Status } from "@/components/Status";
import { routeTree } from "./routeTree.gen";

const missingPage = "/404";

/**
 * The host sends 404.html for every address without a page. The router has to start from the address
 * that file was built at, while the browser keeps the one the visitor typed.
 */
function rewriteMissing() {
  if (!import.meta.env.PROD || typeof document === "undefined" || !document.querySelector("[data-missing]")) return;
  const typed = location.pathname;
  return {
    input: ({ url }: { url: URL }) => { if (url.pathname === typed) url.pathname = missingPage; return url; },
    output: ({ url }: { url: URL }) => { if (url.pathname === missingPage) url.pathname = typed; return url; },
  };
}

export function getRouter() {
  return createRouter({
    routeTree,
    InnerWrap: ({ children }) => (
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
      </LazyMotion>
    ),
    rewrite: rewriteMissing(),
    scrollRestoration: true,
    scrollRestorationBehavior: "instant",
    defaultPreload: "intent",
    defaultNotFoundComponent: () => <Status kind="missing" />,
    // A plain reload also picks up new files after the site has been updated.
    defaultErrorComponent: () => <Status kind="broken" onRetry={() => location.reload()} />,
    defaultViewTransition: { types: ({ pathChanged }) => (pathChanged ? ["page"] : false) },
  });
}

declare module "@tanstack/react-router" {
  interface Register { router: ReturnType<typeof getRouter> }
}
