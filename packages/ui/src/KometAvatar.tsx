// Komet avatars shared with the desktop app. The IDs, labels, paths and colours
// follow docs/komet-avatars.md in the application repository; keep both in sync.

export const KOMET_BODIES = {
  comet: {
    label: "Comet",
    path: "M28 30 C80 35 134 42 181 69 C215 89 234 117 230 151 C225 192 191 220 150 220 C106 220 75 190 75 152 C75 142 78 132 81 125 L28 84 Q20 78 32 75 L65 70 L23 38 Q15 28 28 30 Z",
  },
  flare: {
    label: "Flare",
    path: "M18 23 C68 32 131 34 176 61 C214 81 235 114 230 151 C225 192 191 220 150 220 C106 220 75 190 75 152 C75 142 78 132 81 125 L16 104 Q8 97 23 94 L65 88 L25 67 Q16 61 29 57 L65 55 L13 31 Q7 21 18 23 Z",
  },
  orb: {
    label: "Orb",
    path: "M35 66 C65 73 80 69 104 54 C134 36 176 41 201 68 C224 91 234 120 230 151 C225 192 191 220 150 220 C106 220 76 193 66 151 Q46 136 42 114 L29 105 Q22 97 33 95 L61 92 L30 76 Q21 64 35 66 Z",
  },
} as const;

// The face IDs are the Mascot kinds; the labels match the desktop editor.
export const KOMET_FACES = {
  general: {
    label: "Nomi",
    detail: "Two upright eyes",
    path: "M129 129 A12 12 0 0 1 153 129 V149 A12 12 0 0 1 129 149 Z M171 129 A12 12 0 0 1 195 129 V149 A12 12 0 0 1 171 149 Z",
  },
  code: {
    label: "Atlas",
    detail: "Two angle brackets",
    path: "M140 112 L118 134 L140 156 L151 145 L140 134 L151 123 Z M176 112 L198 134 L176 156 L165 145 L176 134 L165 123 Z",
  },
  research: {
    label: "Ada",
    detail: "Two round eyes",
    path: "M140 116 A19 19 0 1 1 140 154 A19 19 0 1 1 140 116 Z M184 116 A19 19 0 1 1 184 154 A19 19 0 1 1 184 116 Z",
  },
  writing: {
    label: "Muse",
    detail: "One wink",
    path: "M129 129 A12 12 0 0 1 153 129 V149 A12 12 0 0 1 129 149 Z M178 126 H193 A8 8 0 0 1 193 142 H178 A8 8 0 0 1 178 126 Z",
  },
} as const;

export const KOMET_PALETTES = {
  signal: { label: "Signal", color: "#5b6bff" },
  jade: { label: "Jade", color: "#34b89c" },
  sprout: { label: "Sprout", color: "#52c46c" },
  ember: { label: "Ember", color: "#f0803c" },
} as const;

export const KOMET_ACCESSORIES = {
  none: { label: "None", art: null },
  orbit: {
    label: "Orbit",
    art: {
      path: "M62 170 C46 190 44 209 61 219 C88 237 220 223 243 180",
      outline: { width: 10, dot: { x: 241, y: 161, radius: 9 } },
    },
  },
  spark: {
    label: "Spark",
    art: {
      path: "M225 25 232 41 248 48 232 55 225 71 218 55 202 48 218 41Z M240 74 244 83 253 87 244 91 240 100 236 91 227 87 236 83Z",
      outline: null,
    },
  },
  crown: {
    label: "Crown",
    art: {
      path: "M183 29 201 37 213 17 222 39 244 34 231 60 191 56Z",
      outline: null,
    },
  },
} as const;

export type KometBody = keyof typeof KOMET_BODIES;
export type KometFace = keyof typeof KOMET_FACES;
export type KometPalette = keyof typeof KOMET_PALETTES;
export type KometAccessory = keyof typeof KOMET_ACCESSORIES;

export interface KometLook {
  body: KometBody;
  face: KometFace;
  palette: KometPalette;
  accessory: KometAccessory;
}

export const DEFAULT_KOMET_LOOK: KometLook = {
  body: "comet",
  face: "general",
  palette: "signal",
  accessory: "none",
};

function has<T extends object>(options: T, key: unknown): key is keyof T {
  return typeof key === "string" && Object.hasOwn(options, key);
}

/** Reads a complete look, or returns null if any part is unknown. */
export function readKometLook(value: unknown): KometLook | null {
  if (!value || typeof value !== "object") return null;
  const { body, face, palette, accessory } = value as Record<string, unknown>;
  return has(KOMET_BODIES, body) &&
    has(KOMET_FACES, face) &&
    has(KOMET_PALETTES, palette) &&
    has(KOMET_ACCESSORIES, accessory)
    ? { body, face, palette, accessory }
    : null;
}

export function sameKometLook(a: KometLook | null, b: KometLook | null) {
  return (
    a === b ||
    (a !== null &&
      b !== null &&
      a.body === b.body &&
      a.face === b.face &&
      a.palette === b.palette &&
      a.accessory === b.accessory)
  );
}

/** "Flare, Ada, Jade, Crown": the look as the desktop editor names it. */
export function describeKometLook(look: KometLook): string {
  const parts: string[] = [
    KOMET_BODIES[look.body].label,
    KOMET_FACES[look.face].label,
    KOMET_PALETTES[look.palette].label,
  ];
  if (look.accessory !== "none")
    parts.push(KOMET_ACCESSORIES[look.accessory].label);
  return parts.join(", ");
}

/**
 * The body and face form one even-odd path, so the eyes are transparent on any
 * background. The accessory is layered on top in the palette colour.
 */
export function KometAvatar({
  look,
  size = 128,
  title,
  className,
}: {
  look: KometLook;
  size?: number;
  /** Accessible name. Without one the portrait is decorative. */
  title?: string;
  className?: string;
}) {
  const color = KOMET_PALETTES[look.palette].color;
  const art = KOMET_ACCESSORIES[look.accessory].art;
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 256 256"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <path
        d={`${KOMET_BODIES[look.body].path} ${KOMET_FACES[look.face].path}`}
        fill={color}
        fillRule="evenodd"
        stroke="none"
      />
      {art &&
        (art.outline ? (
          <>
            <path
              d={art.path}
              fill="none"
              stroke={color}
              strokeWidth={art.outline.width}
              strokeLinecap="round"
            />
            <circle
              cx={art.outline.dot.x}
              cy={art.outline.dot.y}
              r={art.outline.dot.radius}
              fill={color}
              stroke="none"
            />
          </>
        ) : (
          <path d={art.path} fill={color} stroke="none" />
        ))}
    </svg>
  );
}
