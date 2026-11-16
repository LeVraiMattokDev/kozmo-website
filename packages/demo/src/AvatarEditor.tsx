import { useId, useRef, useState } from "react";
import { Upload } from "lucide-react";
import type { Agent } from "@kozmo/types";
import { AgentAvatar, agentColor } from "./components";

const colors = [
  ["Electric blue", "#5b6bff"],
  ["Mint", "#34b89c"],
  ["Leaf", "#52c46c"],
  ["Tangerine", "#f0803c"],
  ["Rose", "#e85d9c"],
  ["Amber", "#f2b13b"],
  ["Violet", "#8f6cf6"],
  ["Sky", "#3ba6f2"],
] as const;
const shapes = [
  ["nomi", "Comet"],
  ["round", "Round"],
  ["square", "Soft square"],
] as const;
const expressions = [
  ["general", "Curious"],
  ["research", "Wide-eyed"],
  ["code", "Code"],
  ["writing", "Wink"],
] as const;

export function AvatarEditor({
  agent,
  onChange,
}: {
  agent: Agent;
  onChange: (agent: Agent) => void;
}) {
  const groupId = useId();
  const upload = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [crop, setCrop] = useState<{
    url: string;
    width: number;
    height: number;
  } | null>(null);
  const [offsetX, setOffsetX] = useState(50);
  const [offsetY, setOffsetY] = useState(50);
  const appearance = agent.appearance || {
    color: agentColor(agent.id),
    shape: "nomi" as const,
    eyes: agent.avatar as NonNullable<Agent["appearance"]>["eyes"],
    accessory: "none" as const,
  };
  const change = (patch: Partial<typeof appearance>) =>
    onChange({ ...agent, appearance: { ...appearance, ...patch } });
  return (
    <fieldset className="kd-avatar-editor">
      <legend>Character</legend>
      <div className="kd-character-layout">
        <div className="kd-avatar-preview">
          <AgentAvatar
            id={agent.id}
            kind={agent.avatar}
            appearance={appearance}
            size={64}
          />
          <strong>{agent.name.trim() || "Your bot"}</strong>
          <div className="kd-avatar-size-preview">
            <AgentAvatar
              id={agent.id}
              kind={agent.avatar}
              appearance={appearance}
              size={32}
            />
            <AgentAvatar
              id={agent.id}
              kind={agent.avatar}
              appearance={appearance}
              size={20}
            />
          </div>
          <button
            type="button"
            className="kd-button"
            onClick={() => upload.current?.click()}
          >
            <Upload size={14} /> Upload image
          </button>
          <small>PNG, JPEG or WebP. Up to 5 MB.</small>
          {appearance.image && (
            <button
              type="button"
              className="kd-text-btn"
              onClick={() => change({ image: undefined })}
            >
              Use character instead
            </button>
          )}
        </div>
        <div className="kd-character-controls">
          <fieldset className="kd-character-choice">
            <legend>Color</legend>
            <div className="kd-color-swatches">
              {colors.map(([label, color]) => (
                <label
                  key={color}
                  className="kd-color-swatch"
                  style={{ "--swatch": color } as React.CSSProperties}
                >
                  <input
                    type="radio"
                    name={`${groupId}-color`}
                    aria-label={label}
                    checked={appearance.color.toLowerCase() === color}
                    onChange={() => change({ color, image: undefined })}
                  />
                  <span />
                </label>
              ))}
              <label className="kd-custom-color" title="Choose a custom color">
                <span className="kd-interaction-sr">Custom color</span>
                <input
                  type="color"
                  value={appearance.color}
                  onChange={(e) =>
                    change({ color: e.target.value, image: undefined })
                  }
                />
                <span aria-hidden="true">+</span>
              </label>
            </div>
          </fieldset>
          <fieldset className="kd-character-choice">
            <legend>Shape</legend>
            <div className="kd-character-options">
              {shapes.map(([shape, label]) => (
                <label key={shape}>
                  <input
                    type="radio"
                    name={`${groupId}-shape`}
                    checked={!appearance.image && appearance.shape === shape}
                    onChange={() => change({ shape, image: undefined })}
                  />
                  <span>
                    <AgentAvatar
                      kind={agent.avatar}
                      appearance={{
                        ...appearance,
                        shape,
                        image: undefined,
                        accessory: "none",
                      }}
                      size={36}
                    />
                    {label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="kd-character-choice">
            <legend>Expression</legend>
            <div className="kd-character-options kd-expression-options">
              {expressions.map(([eyes, label]) => (
                <label key={eyes}>
                  <input
                    type="radio"
                    name={`${groupId}-eyes`}
                    checked={!appearance.image && appearance.eyes === eyes}
                    onChange={() => change({ eyes, image: undefined })}
                  />
                  <span>
                    <AgentAvatar
                      appearance={{
                        ...appearance,
                        eyes,
                        image: undefined,
                        accessory: "none",
                      }}
                      size={32}
                    />
                    {label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="kd-character-choice">
            <legend>Accessory</legend>
            <div className="kd-character-options kd-accessory-options">
              {(
                [
                  ["none", "None"],
                  ["crown", "Crown"],
                  ["spark", "Spark"],
                ] as const
              ).map(([accessory, label]) => (
                <label key={accessory}>
                  <input
                    type="radio"
                    name={`${groupId}-accessory`}
                    checked={appearance.accessory === accessory}
                    onChange={() => change({ accessory })}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </div>
      <input
        ref={upload}
        type="file"
        hidden
        accept="image/png,image/jpeg,image/webp"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setError("");
          if (
            !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
            file.size > 5_000_000
          ) {
            setError("Choose a PNG, JPEG or WebP image under 5 MB.");
            return;
          }
          try {
            const url = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result));
              reader.onerror = reject;
              reader.readAsDataURL(file);
            });
            const image = new Image();
            image.src = url;
            await image.decode();
            setCrop({
              url,
              width: image.naturalWidth,
              height: image.naturalHeight,
            });
            setOffsetX(50);
            setOffsetY(50);
          } catch {
            setError("This image could not be read. Choose another file.");
          }
        }}
      />
      {crop && (
        <div className="kd-avatar-crop">
          <h3>Position your image</h3>
          <div className="kd-avatar-crop-preview">
            <img
              src={crop.url}
              alt="Avatar crop preview"
              style={{ objectPosition: `${offsetX}% ${offsetY}%` }}
            />
          </div>
          <label className="kd-field">
            Horizontal position
            <input
              type="range"
              min="0"
              max="100"
              value={offsetX}
              onChange={(event) => setOffsetX(Number(event.target.value))}
            />
          </label>
          <label className="kd-field">
            Vertical position
            <input
              type="range"
              min="0"
              max="100"
              value={offsetY}
              onChange={(event) => setOffsetY(Number(event.target.value))}
            />
          </label>
          <div className="kd-dialog-actions">
            <button
              className="kd-button"
              type="button"
              onClick={() => setCrop(null)}
            >
              Cancel image
            </button>
            <button
              className="kd-button"
              type="button"
              onClick={async () => {
                try {
                  const image = new Image();
                  image.src = crop.url;
                  await image.decode();
                  const side = Math.min(crop.width, crop.height);
                  const canvas = document.createElement("canvas");
                  canvas.width = canvas.height = 256;
                  const context = canvas.getContext("2d");
                  if (!context) throw new Error();
                  context.drawImage(
                    image,
                    ((crop.width - side) * offsetX) / 100,
                    ((crop.height - side) * offsetY) / 100,
                    side,
                    side,
                    0,
                    0,
                    256,
                    256,
                  );
                  change({ image: canvas.toDataURL("image/webp", 0.8) });
                  setCrop(null);
                } catch {
                  setError(
                    "This image could not be read. Choose another file.",
                  );
                }
              }}
            >
              Apply image
            </button>
          </div>
        </div>
      )}
      {error && (
        <p className="kd-error-text" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}
