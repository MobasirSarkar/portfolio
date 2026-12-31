import { site } from "@/data/site";

/** The title, description and link preview of a page. */
export function head(path: string, title: string = site.title, description: string = site.description) {
  const address = new URL(path, site.url).href;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: address },
      { property: "og:image", content: new URL("/preview.png", site.url).href },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: address }],
  };
}
