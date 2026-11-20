// Kozmo's comet mark, the same path as the desktop app's (src/renderer/ui/frame/Logo.tsx).
const markPath =
  "M28 30 C80 35 134 42 181 69 C215 89 234 117 230 151 C225 192 191 220 150 220 C106 220 75 190 75 152 C75 142 78 132 81 125 L28 84 Q20 78 32 75 L65 70 L23 38 Q15 28 28 30 Z M127 128 A14 14 0 0 1 155 128 V150 A14 14 0 0 1 127 150 Z M169 128 A14 14 0 0 1 197 128 V150 A14 14 0 0 1 169 150 Z";
const wordmarkPaths = [
  "M8 8 H24 V70 L62 32 H85 L43 74 L93 124 H67 L24 81 V124 H8 Z",
  "M139 30 A35 48 0 1 1 139 126 A35 48 0 1 1 139 30 Z M139 46 A19 32 0 1 1 139 110 A19 32 0 1 1 139 46 Z",
  "M192 32 H254 V48 L219.36 108 H254 V124 H190 V108 L224.64 48 H192 Z",
  "M268 124 V32 H284 V43 C292 33 300 30 311 30 C325 30 335 37 339 49 C347 36 357 30 370 30 C388 30 400 44 400 66 V124 H384 V68 C384 54 379 46 370 46 C359 46 350 57 350 70 V124 H334 V68 C334 54 328 46 318 46 C305 46 284 57 284 70 V124 Z",
  "M449 30 A35 48 0 1 1 449 126 A35 48 0 1 1 449 30 Z M449 46 A19 32 0 1 1 449 110 A19 32 0 1 1 449 46 Z",
];

export function Mascot({
  size = 32,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d={markPath} fillRule="evenodd" stroke="none" />
    </svg>
  );
}

export function Logo({
  size = 28,
  wordmark = true,
}: {
  size?: number;
  wordmark?: boolean;
}) {
  return (
    <span
      className="k-logo"
      role={wordmark ? "img" : undefined}
      aria-label={wordmark ? "Kozmo" : undefined}
    >
      <Mascot size={size} />
      {wordmark && (
        <svg
          className="k-wordmark"
          viewBox="0 0 496 140"
          width={size * 3.54}
          height={size}
          style={{ width: size * 3.54, height: size }}
          fill="currentColor"
          aria-hidden="true"
          focusable="false"
        >
          {wordmarkPaths.map((d, index) => (
            <path key={index} d={d} fillRule="evenodd" stroke="none" />
          ))}
        </svg>
      )}
    </span>
  );
}

export * from "./BotAvatar";
