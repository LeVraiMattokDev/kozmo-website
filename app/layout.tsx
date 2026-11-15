import type { Metadata } from "next";
import localFont from "next/font/local";
import "@kozmo/design-tokens/tokens.css";
import "@kozmo/ui/styles.css";
import "./website.css";
import "./editorial.css";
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
  title: {
    default: "Kozmo: Your agents. Your universe.",
    template: "%s | Kozmo",
  },
  description:
    "Use Codex, Claude Code, and Gemini in one workspace. Create agents, organize conversations by project, and connect your existing accounts locally.",
  icons: { icon: "/favicon.svg" },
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
