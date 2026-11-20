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
          alt: "Kozmo. A small team of bots, each with its own computer.",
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
