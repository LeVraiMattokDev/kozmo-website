import type { Metadata } from "next";
import localFont from "next/font/local";
import "./site-tokens.css";
import "@kozmo/ui/styles.css";
import "./website.css";
import "./editorial.css";
import "./account.css";
import "./admin.css";
const inter = localFont({
  src: "../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--website-body",
  display: "swap",
});
const display = localFont({
  src: [
    {
      path: "../node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
  ],
  variable: "--website-display",
  display: "swap",
});
export const metadata: Metadata = {
  metadataBase: new URL("https://kozmo.ch"),
  title: {
    default: "Kozmo | A GUI for your coding agents",
    template: "%s | Kozmo",
  },
  description:
    "A desktop app that opens your projects and drives the coding agent CLIs you already use.",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: "/brand/apple-touch-icon.png",
  },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${display.variable}`}>
        {children}
      </body>
    </html>
  );
}
