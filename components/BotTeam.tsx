import { BotAvatar, type BotLook } from "@kozmo/ui";

// Four looks built from the desktop app's avatar kit: shape, face, colour and extra.
const bots: {
  look: BotLook;
  title: string;
  label: string;
  text: string;
}[] = [
  {
    look: {
      body: "round",
      face: "curious",
      palette: "ocean",
      accessory: "glasses",
    },
    title: "A face",
    label: "Comet, Curious, Ocean, Glasses",
    text: "Compose it from five shapes, six faces, seven colours and five extras, or press Surprise me.",
  },
  {
    look: {
      body: "square",
      face: "focus",
      palette: "moss",
      accessory: "headset",
    },
    title: "A job",
    label: "Block, Focus, Moss, Headset",
    text: "A name, a role and instructions it is given at the start of every conversation, plus a memory file it keeps.",
  },
  {
    look: { body: "tall", face: "cheeky", palette: "rose", accessory: "bow" },
    title: "An agent",
    label: "Drop, Wink, Rose, Bow",
    text: "Claude Code, Codex, OpenCode, Pi, Gemini CLI or any agent that speaks the Agent Client Protocol, with the model you pick.",
  },
  {
    look: { body: "wide", face: "calm", palette: "sun", accessory: "cap" },
    title: "A computer",
    label: "Flare, Calm, Sun, Cap",
    text: "An isolated container with its own disk, where it installs what it needs. Or, if you choose, a folder on your machine.",
  },
];

export function BotTeam() {
  return (
    <ul className="bot-team">
      {bots.map((bot) => (
        <li key={bot.title}>
          <div className="bot-portrait">
            <BotAvatar look={bot.look} size={150} />
          </div>
          <h3>{bot.title}</h3>
          <span className="bot-look">{bot.label}</span>
          <p>{bot.text}</p>
        </li>
      ))}
    </ul>
  );
}
