import { existsSync } from "node:fs";
import { join } from "node:path";
import { ProductScreenshot } from "./ProductScreenshot";

// Fixed capture sizes keep replacement images from changing the page geometry.
const shots = {
  chat: {
    file: "agent-chat.webp",
    width: 2880,
    height: 1800,
    title: "The desktop workspace",
    alt: "Kozmo workspace with the bot sidebar, a conversation and its command and web activity.",
    caption: "The desktop workspace. Tools run through your connected Core.",
  },
  approval: {
    file: "approval.webp",
    width: 1656,
    height: 780,
    title: "A command waiting for approval",
    alt: "Atlas requests node --version on this computer. The conversation shows Decline and Approve once.",
    caption: "A command waiting for your approval in the conversation.",
  },
  capabilities: {
    file: "capabilities.webp",
    width: 1524,
    height: 798,
    title: "Bot tools and permissions",
    alt: "Bot settings for memory, web browsing, terminal, workspace files and the command target.",
    caption: "Choose the tools a bot can use and where commands run.",
  },
  delegation: {
    file: "delegation.webp",
    width: 2400,
    height: 1500,
    title: "Kozmo coordinating the team",
    alt: "Kozmo conversation with delegated tasks for Atlas, Ada and Muse, and a combined response.",
    caption: "One conversation, with delegated work and the results together.",
  },
  browser: {
    file: "browser.webp",
    width: 2400,
    height: 1500,
    title: "A bot’s live browser",
    alt: "Kozmo workspace with a bot’s live Chromium panel, website address, Take control and Stop browser controls.",
    caption:
      "Watch a bot’s browser from the workspace, or take control yourself.",
  },
  character: {
    file: "character.webp",
    width: 1524,
    height: 942,
    title: "Edit a bot’s character",
    alt: "Bot character editor showing the preview, shape, colour, expression, accessory and avatar upload controls.",
    caption: "Change a bot’s character in its editor.",
  },
} as const;

export function ProductFigure({
  shot,
  className = "",
  priority = false,
}: {
  shot: keyof typeof shots;
  className?: string;
  priority?: boolean;
}) {
  const { file, caption, ...props } = shots[shot];
  // New views appear after captures are added and the static site is rebuilt.
  // Until then, do not pass an absent asset to the browser or invent a UI.
  if (!existsSync(join(process.cwd(), "public", "shots", file))) return null;
  return (
    <figure className={`product-figure ${className}`}>
      <ProductScreenshot
        {...props}
        src={`/shots/${file}`}
        loading={priority ? "eager" : "lazy"}
      />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
