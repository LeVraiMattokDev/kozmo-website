import { Mascot } from "@kozmo/ui";

// Faces and colours match the Komet avatar editor in the desktop app.
const komets = [
  {
    kind: "general",
    color: "#5b6bff",
    title: "Across projects",
    role: "Signal look",
    text: "Assign it projects. It can see their sessions, notes and folders.",
  },
  {
    kind: "code",
    color: "#34b89c",
    title: "Starts sessions",
    role: "Jade look",
    text: "It opens sessions in your projects and hears back when they finish.",
  },
  {
    kind: "research",
    color: "#52c46c",
    title: "Keeps a memory",
    role: "Sprout look",
    text: "Its instructions and memory stay with it from one turn to the next.",
  },
  {
    kind: "writing",
    color: "#f0803c",
    title: "Runs habits",
    role: "Ember look",
    text: "Scheduled tasks you set up with it, and a note when one is worth reading.",
  },
];

export function KometTeam() {
  return (
    <ul className="komet-team">
      {komets.map((komet) => (
        <li key={komet.title}>
          <div className="komet-portrait" style={{ color: komet.color }}>
            <Mascot kind={komet.kind} size={150} />
          </div>
          <h3>{komet.title}</h3>
          <span className="komet-role">{komet.role}</span>
          <p>{komet.text}</p>
        </li>
      ))}
    </ul>
  );
}
