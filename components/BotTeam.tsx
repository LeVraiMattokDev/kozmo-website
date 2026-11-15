import { Mascot } from "@kozmo/ui";

const bots = [
  {
    name: "Kozmo",
    kind: "general",
    color: "#5b6bff",
    role: "Your chief of staff",
    text: "Takes the brief, delegates to specialists and brings their results together.",
  },
  {
    name: "Atlas",
    kind: "code",
    color: "#34b89c",
    role: "Code and servers",
    text: "Reads code, works with files and runs commands with your approval.",
  },
  {
    name: "Ada",
    kind: "research",
    color: "#52c46c",
    role: "Research and sources",
    text: "Searches the web, reads the sources and compares what they say.",
  },
  {
    name: "Muse",
    kind: "writing",
    color: "#f0803c",
    role: "Writing and editing",
    text: "Drafts and revises, with its own instructions and saved context.",
  },
];

export function BotTeam() {
  return (
    <ul className="bot-team">
      {bots.map((bot) => (
        <li key={bot.name}>
          <div className="bot-portrait" style={{ color: bot.color }}>
            <Mascot kind={bot.kind} size={150} />
          </div>
          <h3>{bot.name}</h3>
          <span className="bot-role">{bot.role}</span>
          <p>{bot.text}</p>
        </li>
      ))}
    </ul>
  );
}
