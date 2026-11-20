import { readFile, writeFile } from "node:fs/promises";
import { ImageResponse } from "next/og.js";
import { createElement as h } from "react";

const font = await readFile(
  new URL(
    "../node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-500-normal.woff",
    import.meta.url,
  ),
);
const mascot = await readFile(
  new URL("../public/brand/kozmo-symbol-white.svg", import.meta.url),
);
const response = new ImageResponse(
  h(
    "div",
    {
      style: {
        display: "flex",
        width: "100%",
        height: "100%",
        background: "#2f3cff",
        color: "#fff",
        padding: "56px 64px",
        flexDirection: "column",
        fontFamily: "Barlow",
      },
    },
    h(
      "div",
      {
        style: {
          display: "flex",
          justifyContent: "space-between",
          fontSize: 25,
          borderBottom: "1px solid #ffffff80",
          paddingBottom: 22,
        },
      },
      h("span", {}, "KOZMO"),
      h("span", {}, "DESKTOP / EARLY"),
    ),
    h(
      "div",
      {
        style: {
          display: "flex",
          flex: 1,
          alignItems: "center",
          justifyContent: "space-between",
        },
      },
      h(
        "div",
        {
          style: {
            display: "flex",
            flexDirection: "column",
            fontSize: 88,
            lineHeight: 0.98,
            letterSpacing: -2,
          },
        },
        h("span", {}, "A small team of bots."),
        h("span", {}, "Each with its own"),
        h("span", {}, "computer."),
      ),
      h("img", {
        src: `data:image/svg+xml;base64,${mascot.toString("base64")}`,
        width: 340,
        height: 340,
        alt: "",
      }),
    ),
    h(
      "div",
      {
        style: {
          display: "flex",
          justifyContent: "space-between",
          fontSize: 26,
          borderTop: "1px solid #ffffff80",
          paddingTop: 22,
        },
      },
      h("span", {}, "Your bots. Their computers. Your subscriptions."),
      h("span", {}, "kozmo.ch"),
    ),
  ),
  {
    width: 1200,
    height: 630,
    fonts: [{ name: "Barlow", data: font, weight: 500 }],
  },
);
await writeFile(
  new URL("../public/brand/social.png", import.meta.url),
  Buffer.from(await response.arrayBuffer()),
);
