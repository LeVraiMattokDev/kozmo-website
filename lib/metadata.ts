import type { Metadata } from "next";

export function pageMetadata(
  title: string,
  description: string,
  path: string,
): Metadata {
  const fullTitle = path === "/" ? title : `${title} | Kozmo`;
  return {
    title: path === "/" ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: "Kozmo",
      locale: "en_US",
      title: fullTitle,
      description,
      url: path,
      images: [
        {
          url: "/brand/social.png",
          width: 1200,
          height: 630,
          alt: "Kozmo. A GUI for your coding agents.",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: ["/brand/social.png"],
    },
  };
}

/**
 * Metadata for account pages: kept out of search results and sending no
 * referrer, so desktop sign-in parameters never leave the page.
 */
export function privatePageMetadata(
  title: string,
  description: string,
  path: string,
): Metadata {
  return {
    ...pageMetadata(title, description, path),
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}
