import { createFileRoute } from "@tanstack/react-router";
import { Status } from "@/components/Status";
import { status } from "@/data/site";
import { head } from "@/lib/head";

/** Every address without a page. It is built once as 404.html, which the host sends for all of them. */
export const Route = createFileRoute("/$")({
  head: () => head("/404", status.missing.title),
  component: () => <Status kind="missing" />,
});
