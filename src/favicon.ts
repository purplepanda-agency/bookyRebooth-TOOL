const DEFAULT_FAVICON = "/favicon.ico";

function faviconType(href: string) {
  const path = href.split("?")[0]?.toLowerCase() ?? "";
  if (path.endsWith(".svg")) return "image/svg+xml";
  if (path.endsWith(".png")) return "image/png";
  if (path.endsWith(".webp")) return "image/webp";
  if (path.endsWith(".gif")) return "image/gif";
  return "image/x-icon";
}

/** Sets the document favicon; falls back to the CMS default icon. */
export function applyEntityFavicon(faviconUrl: string | null | undefined) {
  const href = faviconUrl?.trim() || DEFAULT_FAVICON;
  let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.type = faviconType(href);
  link.href = href;
}
