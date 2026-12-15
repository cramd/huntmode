export const SITE_URL = "https://www.huntmode.ca";

/** Short copy for meta / Open Graph (avoid long link-preview text). */
export const SITE_OG_DESCRIPTION =
  "Track applications, tailor résumés, and prep interviews—with clarity and encouragement. Free · BYOK.";

export const DEFAULT_OG_IMAGE_PATH = "/opengraph-image";

export function defaultOgImageUrl(): string {
  return `${SITE_URL}${DEFAULT_OG_IMAGE_PATH}`;
}