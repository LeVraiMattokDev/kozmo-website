import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  Globe,
  Monitor,
  Plus,
  Save,
  ShieldCheck,
  Terminal,
  Trash2,
} from "lucide-react";
import type { Agent, AgentTarget, TargetTestResult } from "@kozmo/types";
import type { WorkspaceState } from "./useWorkspace";
import { AgentAvatar } from "./components";
import { AvatarEditor } from "./AvatarEditor";
import { ModelPicker } from "./ModelPicker";
import { availabilityLabel, modelLabel, useModels } from "./useModels";
import { BotMemory } from "./BotMemory";
import { botTemplates, newBot } from "./BotTemplates";
import { DiscardDialog, SurfaceDialog } from "./SurfaceDialog";
import { useUnsavedChanges } from "./useUnsavedChanges";

const sections = [
  "Profile",
  "Instructions",
  "Model",
  "Tools & approvals",
  "Memory",
  "Where it runs",
] as const;
type Section = (typeof sections)[number];
const grants = [
  {
    label: "Web search & page reading",
    ids: ["web_search", "web_fetch"],
    description: "Search and fetch public pages. Private addresses ask first.",
    risky: false,
    icon: Globe,
  },
  {
    label: "Browser",
    ids: ["browser"],
    description: "Use this bot's live Chromium browser on Core.",
    risky: true,
    icon: Monitor,
  },
  {
    label: "Workspace files",
    ids: ["file_read", "file_list", "text_search"],
    description: "Read, list, and search Core's workspace.",
    risky: false,
    icon: Copy,
  },
  {
    label: "Create and edit files",
    ids: ["file_write"],
    description: "Write files inside Core's workspace.",
    risky: true,
    icon: Save,
  },
  {
    label: "Terminal",
    ids: ["shell_run"],
    description: "Run commands on the configured terminal target.",
    risky: true,
    icon: Terminal,
  },
];
export function BotSettings({
  s,
  agent,
  onClose,
  creating = false,
  initialSection = "Profile",
}: {
  s: WorkspaceState;
  agent: Agent;
  onClose: () => void;
  creating?: boolean;
  initialSection?: string;
}) {
  const [draft, setDraft] = useState(() => structuredClone(agent));
  const [baseline, setBaseline] = useState(() => JSON.stringify(agent));
  const [section, setSection] = useState<Section>(
    sections.includes(initialSection as Section)
      ? (initialSection as Section)
      : "Profile",
  );
  const [template, setTemplate] = useState<string | null>(
    creating ? null : "blank",
  );
  const [replaceTemplate, setReplaceTemplate] = useState<string | null>(null);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [moreSettings, setMoreSettings] = useState(false);
  const [expandedInstructions, setExpandedInstructions] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState("");
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [targetResult, setTargetResult] = useState<TargetTestResult | null>(
    null,
  );
  const [testing, setTesting] = useState(false);
  const [sshDraft, setSshDraft] = useState<
    Extract<AgentTarget, { kind: "ssh" }>
  >(agent.target?.kind === "ssh" ? agent.target : { kind: "ssh", host: "" });
  const catalog = useModels(s.adapter);
  const form = useRef<HTMLFormElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const testController = useRef<AbortController | null>(null);
  const uid = useId();
  const dirty = JSON.stringify(draft) !== baseline;
  const unsaved = useUnsavedChanges(dirty);
  const effectiveId = draft.model || catalog.workspaceDefault;
  const model = catalog.models.find((item) => item.id === effectiveId);
  const target = draft.target ?? { kind: "local" as const };
  const limits = catalog.limits;
  const close = () => {
    if (!saving) unsaved.guard(onClose);
  };
  const update = (patch: Partial<Agent>) => {
    setDraft((current) => ({ ...current, ...patch }));
    setStatus("");
  };
  const manage = () =>
    unsaved.guard(() => s.openSettings("Models & providers"));
  useEffect(() => () => testController.current?.abort(), []);
  useEffect(() => {
    setSection(
      sections.includes(initialSection as Section)
        ? (initialSection as Section)
        : "Profile",
    );
  }, [initialSection]);
  useEffect(() => {
    const heading = root.current?.querySelector<HTMLElement>(
      "[data-bot-section-heading]",
    );
    heading?.focus({ preventScroll: true });
  }, [section]);
  const fieldErrors = (name: string) => ({
    "aria-invalid": !!errors[name] || undefined,
    "aria-describedby": errors[name] ? `${uid}-${name}-error` : undefined,
  });
  const fieldError = (name: string) =>
    errors[name] && (
      <small className="kd-error-text" id={`${uid}-${name}-error`}>
        {errors[name]}
      </small>
    );
  const save = async () => {
    if (saving) return;
    const next: Record<string, string> = {};
    if (!draft.name.trim() || draft.name.trim().length > 48)
      next.name = "Enter a name of 1–48 characters.";
    if (draft.description.length > 160)
      next.description = "Keep the role under 160 characters.";
    if (target.kind === "ssh") {
      if (!/^[A-Za-z0-9][A-Za-z0-9.-]{0,252}$/.test(target.host))
        next.host = "Enter a host name or SSH alias, without spaces.";
      if (
        target.user &&
        !/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,63}$/.test(target.user)
      )
        next.user = "Enter a valid SSH user.";
      if (
        target.port !== undefined &&
        (!Number.isInteger(target.port) ||
          target.port < 1 ||
          target.port > 65535)
      )
        next.port = "Use a port from 1 to 65535.";
    }
    for (const [key, bound] of Object.entries({
      temperature: limits.temperature,
      maxOutputTokens: limits.maxOutputTokens,
    })) {
      const value =
        draft.generation?.[key as keyof NonNullable<Agent["generation"]>];
      if (
        value !== undefined &&
        (!Number.isFinite(value) ||
          value < bound.min ||
          value > bound.max ||
          (key === "maxOutputTokens" && !Number.isInteger(value)))
      )
        next[`generation.${key}`] =
          `Use a value from ${bound.min} to ${bound.max}.`;
    }
    if (draft.delegation?.enabled) {
      for (const [key, bound] of [
        ["maxDepth", limits.delegationDepth],
        ["maxSteps", limits.delegationSteps],
      ] as const) {
        const value = draft.delegation[key];
        if (
          value !== undefined &&
          (!Number.isInteger(value) || value < bound.min || value > bound.max)
        )
          next[`delegation.${key}`] =
            `Use a whole number from ${bound.min} to ${bound.max}.`;
      }
    }
    if (Object.keys(next).length) {
      setErrors(next);
      const first = Object.keys(next)[0];
      setSection(
        next.name || next.description
          ? "Profile"
          : first.startsWith("generation")
            ? "Model"
            : first.startsWith("delegation")
              ? "Tools & approvals"
              : "Where it runs",
      );
      requestAnimationFrame(() =>
        form.current
          ?.querySelector<HTMLElement>(`[name="${Object.keys(next)[0]}"]`)
          ?.focus(),
      );
      return;
    }
    setSaving(true);
    setErrors({});
    setStatus("");
    try {
      if (
        !s.adapter ||
        (s.adapter.mode === "remote" && s.connectionState !== "online")
      )
        throw new Error(
          "Reconnect Core to save. Your changes are kept in this window.",
        );
      const saved = await s.adapter.save("agents", {
        ...draft,
        name: draft.name.trim(),
        description: draft.description.trim(),
        ...(draft.starters
          ? {
              starters: draft.starters
                .map((starter) => starter.trim())
                .filter(Boolean),
            }
          : {}),
      });
      setDraft(saved);
      setBaseline(JSON.stringify(saved));
      await s.refresh();
      await catalog.reload();
      if (creating) {
        onClose();
        requestAnimationFrame(() => s.newChat(saved.id));
        s.setNotice(`${saved.name} is ready.`);
      } else setStatus("Changes saved");
    } catch (error) {
      const field =
        error && typeof error === "object" && "field" in error
          ? String(error.field || "")
          : "";
      setErrors({
        [field || "form"]:
          error instanceof Error
            ? error.message
            : "Couldn't save this bot. Your changes are still here.",
      });
      if (field.startsWith("generation") || field === "model")
        setSection("Model");
      else if (field.startsWith("target")) setSection("Where it runs");
      else if (field.startsWith("delegation")) setSection("Tools & approvals");
      else if (field) setSection("Profile");
      requestAnimationFrame(() =>
        form.current?.querySelector<HTMLElement>(`[name="${field}"]`)?.focus(),
      );
    } finally {
      setSaving(false);
    }
  };
  const applyTemplate = (id: string) => {
    const next = newBot(s.data.agents, id);
    const supportedTools = new Set(
      s.data.tools
        .filter((tool) => tool.status !== "unavailable")
        .map((tool) => tool.id),
    );
    next.tools = next.tools.filter((tool) => supportedTools.has(tool));
    setDraft({ ...next, id: draft.id, name: draft.name, order: draft.order });
    setTemplate(id);
    if (id === "chief") setMoreSettings(true);
    setReplaceTemplate(null);
  };
  const toggleTools = (ids: string[], on: boolean) =>
    update({
      tools: on
        ? [...new Set([...draft.tools, ...ids])]
        : draft.tools.filter((id) => !ids.includes(id)),
    });
  const title = creating
    ? "Create bot"
    : `${draft.name || agent.name} settings`;
  const editor = (
    <div
      ref={root}
      className={`kd-bot-settings ${creating ? "is-creating" : ""}`}
      onKeyDown={(event) => {
        if ((event.ctrlKey || event.metaKey) && event.key === "s") {
          event.preventDefault();
          void save();
        }
        if (
          event.key === "Escape" &&
          !event.defaultPrevented &&
          !creating &&
          !document.querySelector("[popover]:popover-open, dialog[open]")
        ) {
          event.preventDefault();
          close();
        }
      }}
    >
      {!creating && (
        <header className="kd-bot-settings-head">
          <button type="button" className="kd-text-btn" onClick={close}>
            <ArrowLeft size={15} />
            Back to bots
          </button>
          <div className="kd-bot-summary">
            <AgentAvatar
              id={draft.id}
              kind={draft.avatar}
              appearance={draft.appearance}
              size={48}
            />
            <div>
              <h1>{draft.name || "Bot settings"}</h1>
              <p>{draft.description || "General-purpose bot"}</p>
              <small>
                {modelLabel(effectiveId, catalog.models)} ·{" "}
                {model
                  ? availabilityLabel[model.availability]
                  : "Connect AI before chatting"}{" "}
                · Memory {draft.memoryEnabled ? "on" : "off"}
              </small>
            </div>
          </div>
          <button
            type="button"
            className="kd-button"
            onClick={() =>
              unsaved.guard(() => {
                onClose();
                s.openAgent(agent.id);
              })
            }
          >
            Back to chat
          </button>
        </header>
      )}
      {creating && (
        <div className="kd-bot-template-picker">
          <h3>Start with a job</h3>
          <div>
            {botTemplates.map((item) => (
              <button
                type="button"
                key={item.id}
                className="kd-button"
                aria-pressed={template === item.id}
                onClick={() => {
                  if (dirty) setReplaceTemplate(item.id);
                  else applyTemplate(item.id);
                }}
              >
                {item.name}
              </button>
            ))}
          </div>
          <p>
            {botTemplates.find((item) => item.id === template)?.note ||
              "Choose a starting point. You can change every setting."}
          </p>
        </div>
      )}
      <div className="kd-bot-settings-layout">
        {!creating && (
          <nav
            className="kd-bot-section-nav"
            aria-label="Bot settings sections"
          >
            {sections.map((item) => (
              <button
                type="button"
                key={item}
                aria-current={section === item ? "page" : undefined}
                onClick={() => setSection(item)}
              >
                {item}
                {item === "Memory" && (
                  <small>
                    {
                      s.data.memory.filter((note) => note.agentId === draft.id)
                        .length
                    }
                  </small>
                )}
              </button>
            ))}
          </nav>
        )}
        <div className="kd-bot-section-body">
          <form
            ref={form}
            id={`${uid}-form`}
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
          >
            {(creating || section === "Profile") && (
              <section className="kd-bot-section">
                <h2 tabIndex={-1} data-bot-section-heading>
                  Profile
                </h2>
                <div className="kd-bot-profile-fields">
                  <button
                    type="button"
                    className="kd-bot-avatar-button"
                    aria-label="Customize appearance"
                    onClick={() => setAppearanceOpen(!appearanceOpen)}
                  >
                    <AgentAvatar
                      id={draft.id}
                      kind={draft.avatar}
                      appearance={draft.appearance}
                      size={56}
                    />
                    <span>Customize</span>
                  </button>
                  <div>
                    <label className="kd-field" htmlFor={`${uid}-name`}>
                      Name (required)
                      <input
                        id={`${uid}-name`}
                        name="name"
                        autoFocus={creating}
                        required
                        maxLength={48}
                        value={draft.name}
                        {...fieldErrors("name")}
                        onChange={(event) => {
                          update({ name: event.target.value });
                          setErrors((old) => ({ ...old, name: "" }));
                        }}
                      />
                      {fieldError("name")}
                    </label>
                    <label className="kd-field" htmlFor={`${uid}-role`}>
                      Role (optional)
                      <input
                        id={`${uid}-role`}
                        name="description"
                        maxLength={160}
                        value={draft.description}
                        {...fieldErrors("description")}
                        onChange={(event) =>
                          update({ description: event.target.value })
                        }
                      />
                      {fieldError("description")}
                    </label>
                  </div>
                </div>
                {!creating && (
                  <div className="kd-bot-profile-model">
                    <h3>Default model</h3>
                    <ModelPicker
                      value={draft.model}
                      onChange={(model) => update({ model })}
                      models={catalog.models}
                      recentScope={catalog.recentScope}
                      providers={s.data.providers}
                      inherited={{
                        label: "Use workspace default",
                        model: catalog.workspaceDefault,
                      }}
                      loading={catalog.loading}
                      error={catalog.error}
                      onRefresh={catalog.refresh}
                      onManage={manage}
                    />
                    <p className="kd-settings-note">
                      Used unless this chat has an override.{" "}
                      <button
                        type="button"
                        className="kd-text-btn"
                        onClick={() => setSection("Model")}
                      >
                        Model details
                      </button>
                    </p>
                  </div>
                )}
                {appearanceOpen && (
                  <AvatarEditor agent={draft} onChange={setDraft} />
                )}
                {!creating && (
                  <>
                    <label className="kd-field" htmlFor={`${uid}-greeting`}>
                      Greeting (optional)
                      <textarea
                        id={`${uid}-greeting`}
                        name="greeting"
                        rows={2}
                        maxLength={limits.greeting.maxLength}
                        value={draft.greeting || ""}
                        onChange={(event) =>
                          update({ greeting: event.target.value })
                        }
                      />
                    </label>
                    <div className="kd-bot-starters">
                      <h3>Conversation starters</h3>
                      <p>
                        Each starter fills a draft for review. It never sends
                        automatically.
                      </p>
                      {(draft.starters || []).map((starter, index) => (
                        <div key={index}>
                          <label
                            className="kd-field"
                            htmlFor={`${uid}-starter-${index}`}
                          >
                            Starter {index + 1}
                            <textarea
                              id={`${uid}-starter-${index}`}
                              name={`starters.${index}`}
                              rows={2}
                              maxLength={limits.starters.maxLength}
                              value={starter}
                              onChange={(event) =>
                                update({
                                  starters: draft.starters?.map((value, i) =>
                                    i === index ? event.target.value : value,
                                  ),
                                })
                              }
                            />
                          </label>
                          <button
                            type="button"
                            className="kd-icon-btn"
                            aria-label={`Remove starter ${index + 1}`}
                            onClick={() =>
                              update({
                                starters: draft.starters?.filter(
                                  (_, i) => i !== index,
                                ),
                              })
                            }
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        className="kd-button"
                        disabled={
                          (draft.starters?.length || 0) >=
                          limits.starters.maxItems
                        }
                        onClick={() =>
                          update({ starters: [...(draft.starters || []), ""] })
                        }
                      >
                        <Plus size={14} />
                        Add starter
                      </button>
                    </div>
                    <div className="kd-bot-danger">
                      <h3>Archive bot</h3>
                      <p>
                        Remove this bot from the sidebar. Chats and memories are
                        kept; restore it from Archived bots.
                      </p>
                      <button
                        type="button"
                        className="kd-button"
                        onClick={() => setConfirmArchive(true)}
                      >
                        Archive {agent.name}
                      </button>
                    </div>
                  </>
                )}
              </section>
            )}
            {(creating || section === "Instructions") && (
              <section className="kd-bot-section">
                <h2 tabIndex={-1} data-bot-section-heading>
                  Instructions
                </h2>
                <div className="kd-field">
                  <label htmlFor={`${uid}-instructions`}>Instructions</label>
                  <span
                    id={`${uid}-instructions-help`}
                    className="kd-field-hint"
                  >
                    Describe this bot's job, how it should work, and what it
                    should ask you before doing.
                  </span>
                  <textarea
                    id={`${uid}-instructions`}
                    name="instructions"
                    aria-describedby={`${uid}-instructions-help`}
                    rows={creating ? 4 : 12}
                    value={draft.instructions}
                    onChange={(event) =>
                      update({ instructions: event.target.value })
                    }
                  />
                </div>
                {!creating && (
                  <>
                    <button
                      type="button"
                      className="kd-text-btn"
                      onClick={() => setExpandedInstructions(true)}
                    >
                      Expand instructions editor
                    </button>
                    <label className="kd-field" htmlFor={`${uid}-identity`}>
                      Identity (optional)
                      <textarea
                        id={`${uid}-identity`}
                        name="identity"
                        rows={3}
                        value={draft.identity || ""}
                        onChange={(event) =>
                          update({ identity: event.target.value })
                        }
                      />
                    </label>
                    <label className="kd-field" htmlFor={`${uid}-personality`}>
                      Working style (optional)
                      <textarea
                        id={`${uid}-personality`}
                        name="personality"
                        rows={3}
                        value={draft.personality || ""}
                        onChange={(event) =>
                          update({ personality: event.target.value })
                        }
                      />
                    </label>
                  </>
                )}
                <p className="kd-settings-note">
                  Changes apply to future turns. Running work keeps its current
                  setup.
                </p>
              </section>
            )}
            {(creating || section === "Model") && (
              <section className="kd-bot-section">
                <h2 tabIndex={-1} data-bot-section-heading>
                  Default model
                </h2>
                <ModelPicker
                  value={draft.model}
                  onChange={(id) => update({ model: id })}
                  models={catalog.models}
                  recentScope={catalog.recentScope}
                  providers={s.data.providers}
                  inherited={{
                    label: "Use workspace default",
                    model: catalog.workspaceDefault,
                  }}
                  loading={catalog.loading}
                  error={catalog.error}
                  onRefresh={catalog.refresh}
                  onManage={manage}
                />
                <p className="kd-settings-note">
                  Used in new chats and chats following this bot's default. A
                  chat override stays separate.
                </p>
                {!effectiveId && (
                  <p className="kd-info-banner">
                    Connect AI before chatting. You can save this bot now.
                  </p>
                )}
                {errors.model && (
                  <p className="kd-error-text" role="alert">
                    {errors.model}
                  </p>
                )}
                {!creating && (
                  <>
                    <div className="kd-bot-connection-summary">
                      <strong>
                        {s.data.providers.find(
                          (provider) => provider.id === model?.providerId,
                        )?.name || "Model connection"}
                      </strong>
                      <p>{model?.reason || "No workspace default selected."}</p>
                      <button
                        type="button"
                        className="kd-text-btn"
                        onClick={manage}
                      >
                        Manage connection
                      </button>
                    </div>
                    {model?.capabilities &&
                    (model.capabilities.temperature ||
                      model.capabilities.maxOutputTokens) ? (
                      <details>
                        <summary>Generation settings</summary>
                        {model.capabilities.temperature && (
                          <label className="kd-field">
                            Temperature
                            <input
                              name="generation.temperature"
                              type="number"
                              step="0.1"
                              min={limits.temperature.min}
                              max={limits.temperature.max}
                              value={draft.generation?.temperature ?? ""}
                              onChange={(event) =>
                                update({
                                  generation: {
                                    ...draft.generation,
                                    temperature: event.target.value
                                      ? Number(event.target.value)
                                      : undefined,
                                  },
                                })
                              }
                            />
                            {fieldError("generation.temperature")}
                          </label>
                        )}
                        {model.capabilities.maxOutputTokens && (
                          <label className="kd-field">
                            Maximum output tokens
                            <input
                              name="generation.maxOutputTokens"
                              type="number"
                              min={limits.maxOutputTokens.min}
                              max={limits.maxOutputTokens.max}
                              value={draft.generation?.maxOutputTokens ?? ""}
                              onChange={(event) =>
                                update({
                                  generation: {
                                    ...draft.generation,
                                    maxOutputTokens: event.target.value
                                      ? Number(event.target.value)
                                      : undefined,
                                  },
                                })
                              }
                            />
                            {fieldError("generation.maxOutputTokens")}
                          </label>
                        )}
                      </details>
                    ) : (
                      model?.source === "subscription" && (
                        <p className="kd-settings-note">
                          Temperature and output limits are controlled by this
                          CLI integration.
                          {model.selectionKind === "cli-default" &&
                            " The CLI chooses the model; its exact model isn't reported."}
                        </p>
                      )
                    )}
                  </>
                )}
              </section>
            )}
            {creating && (
              <button
                type="button"
                className="kd-text-btn"
                aria-expanded={moreSettings}
                onClick={() => setMoreSettings(!moreSettings)}
              >
                {moreSettings
                  ? "Fewer settings"
                  : "More settings · tools & approvals"}
              </button>
            )}
            {((creating && moreSettings) ||
              (!creating && section === "Tools & approvals")) && (
              <section className="kd-bot-section">
                <h2 tabIndex={-1} data-bot-section-heading>
                  Tools & approvals
                </h2>
                <div className="kd-bot-grants">
                  {grants.map((grant) => {
                    const tools = grant.ids.map((id) =>
                      s.data.tools.find((tool) => tool.id === id),
                    );
                    const supported =
                      tools.every(
                        (tool) => tool && tool.status !== "unavailable",
                      ) &&
                      (s.adapter?.mode === "demo" ||
                        s.capabilities.includes("tools"));
                    const checked = grant.ids.every((id) =>
                      draft.tools.includes(id),
                    );
                    const mixed =
                      !checked &&
                      grant.ids.some((id) => draft.tools.includes(id));
                    const blocked =
                      draft.permissions === "deny" ||
                      tools.some((tool) => tool?.permission === "deny");
                    const asks =
                      tools.some((tool) => tool?.permission === "ask") ||
                      (draft.permissions === "ask" && grant.risky);
                    const Icon = grant.icon;
                    return (
                      <label key={grant.label} className="kd-bot-grant">
                        <input
                          type="checkbox"
                          checked={checked}
                          ref={(input) => {
                            if (input) input.indeterminate = mixed;
                          }}
                          disabled={!supported}
                          onChange={(event) =>
                            toggleTools(grant.ids, event.target.checked)
                          }
                        />
                        <Icon size={17} />
                        <span>
                          <strong>
                            {grant.label}
                            {mixed && " · Some enabled"}
                          </strong>
                          <small>{grant.description}</small>
                          <em>
                            {!supported
                              ? "Not supported by this Core"
                              : blocked
                                ? "Blocked by policy"
                                : asks
                                  ? "Ask first"
                                  : "Allowed"}
                          </em>
                        </span>
                      </label>
                    );
                  })}
                </div>
                {!draft.tools.length && (
                  <p className="kd-settings-note">
                    This bot can chat and use its approved memory. Enable a tool
                    when it needs to act.
                  </p>
                )}
                <fieldset className="kd-bot-policy">
                  <legend>Approval behavior</legend>
                  {(
                    [
                      ["ask", "Ask before risky actions"],
                      ["allow", "Use workspace tool policies"],
                      ["deny", "Disable tool use"],
                    ] as const
                  ).map(([permission, label]) => (
                    <label key={permission}>
                      <input
                        type="radio"
                        name="permissions"
                        value={permission}
                        checked={draft.permissions === permission}
                        onChange={() => update({ permissions: permission })}
                      />
                      {label}
                    </label>
                  ))}
                </fieldset>
                <p className="kd-settings-note">
                  <ShieldCheck size={14} />
                  Workspace policies can still require approval or block a tool.
                  Saving a new memory always asks. Delegated work also follows
                  its parent's restrictions.
                </p>
                {(!creating || moreSettings) && (
                  <>
                    <button
                      type="button"
                      className="kd-text-btn"
                      onClick={() => unsaved.guard(() => s.setView("Tools"))}
                    >
                      View workspace tool policies
                    </button>
                    <label className="kd-check">
                      <input
                        type="checkbox"
                        checked={!!draft.delegation?.enabled}
                        onChange={(event) =>
                          update({
                            delegation: {
                              enabled: event.target.checked,
                              agentIds: draft.delegation?.agentIds || [],
                              maxDepth:
                                draft.delegation?.maxDepth ||
                                limits.delegationDepth.default,
                              maxSteps:
                                draft.delegation?.maxSteps ||
                                limits.delegationSteps.default,
                            },
                          })
                        }
                      />
                      Allow delegation
                    </label>
                    {draft.delegation?.enabled && (
                      <div className="kd-bot-delegation">
                        <p>Selected specialists</p>
                        {s.data.agents
                          .filter((bot) => bot.id !== draft.id && !bot.archived)
                          .map((bot) => (
                            <label className="kd-check" key={bot.id}>
                              <input
                                type="checkbox"
                                checked={draft.delegation?.agentIds.includes(
                                  bot.id,
                                )}
                                onChange={(event) =>
                                  update({
                                    delegation: {
                                      ...draft.delegation!,
                                      agentIds: event.target.checked
                                        ? [
                                            ...draft.delegation!.agentIds,
                                            bot.id,
                                          ]
                                        : draft.delegation!.agentIds.filter(
                                            (id) => id !== bot.id,
                                          ),
                                    },
                                  })
                                }
                              />
                              {bot.name} · {bot.description}
                            </label>
                          ))}
                        <label className="kd-field">
                          Maximum delegation depth
                          <input
                            name="delegation.maxDepth"
                            type="number"
                            min={limits.delegationDepth.min}
                            max={limits.delegationDepth.max}
                            value={
                              draft.delegation.maxDepth ||
                              limits.delegationDepth.default
                            }
                            onChange={(event) =>
                              update({
                                delegation: {
                                  ...draft.delegation!,
                                  maxDepth: Number(event.target.value),
                                },
                              })
                            }
                          />
                        </label>
                        <label className="kd-field">
                          Maximum delegation steps
                          <input
                            name="delegation.maxSteps"
                            type="number"
                            min={limits.delegationSteps.min}
                            max={limits.delegationSteps.max}
                            value={
                              draft.delegation.maxSteps ||
                              limits.delegationSteps.default
                            }
                            onChange={(event) =>
                              update({
                                delegation: {
                                  ...draft.delegation!,
                                  maxSteps: Number(event.target.value),
                                },
                              })
                            }
                          />
                        </label>
                      </div>
                    )}
                  </>
                )}
              </section>
            )}
            {!creating && section === "Memory" && (
              <section className="kd-bot-section">
                <h2 tabIndex={-1} data-bot-section-heading>
                  Memory
                </h2>
                <label className="kd-check">
                  <input
                    type="checkbox"
                    checked={draft.memoryEnabled}
                    onChange={(event) =>
                      update({ memoryEnabled: event.target.checked })
                    }
                  />
                  Use saved memories in chats & tasks
                </label>
                <p className="kd-settings-note">
                  {draft.memoryEnabled
                    ? `Only ${draft.name} can use these notes. New saves by the bot need your approval.`
                    : `${draft.name} won't use saved memories while this is off. Existing notes are kept.`}
                </p>
              </section>
            )}
            {!creating && section === "Where it runs" && (
              <section className="kd-bot-section">
                <h2 tabIndex={-1} data-bot-section-heading>
                  Where it runs
                </h2>
                <h3>Terminal target</h3>
                <p className="kd-settings-note">
                  These are saved demo settings. In the desktop app, commands
                  run on your desktop computer or an SSH server. No tools or
                  commands run in this browser demo.
                </p>
                <fieldset className="kd-bot-policy">
                  <legend>Run terminal commands on</legend>
                  <label>
                    <input
                      type="radio"
                      name="target.kind"
                      checked={target.kind === "local"}
                      onChange={() => {
                        if (target.kind === "ssh") setSshDraft(target);
                        update({ target: { kind: "local" } });
                        setTargetResult(null);
                      }}
                    />
                    Desktop computer (demo setting)
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="target.kind"
                      disabled={
                        s.adapter?.mode !== "demo" &&
                        !s.capabilities.includes("ssh")
                      }
                      checked={target.kind === "ssh"}
                      onChange={() => {
                        update({ target: sshDraft });
                        setTargetResult(null);
                      }}
                    />
                    SSH server
                  </label>
                </fieldset>
                {target.kind === "ssh" && (
                  <div className="kd-bot-target-fields">
                    {(
                      [
                        ["label", "Label (optional)"],
                        ["host", "Host or SSH alias"],
                        ["user", "User (optional)"],
                        ["directory", "Working folder (optional)"],
                      ] as const
                    ).map(([key, label]) => (
                      <label
                        className="kd-field"
                        key={key}
                        htmlFor={`${uid}-${key}`}
                      >
                        {label}
                        <input
                          id={`${uid}-${key}`}
                          name={key}
                          required={key === "host"}
                          value={target[key] || ""}
                          spellCheck={false}
                          {...fieldErrors(key)}
                          onChange={(event) => {
                            update({
                              target: { ...target, [key]: event.target.value },
                            });
                            setTargetResult(null);
                          }}
                        />
                        {fieldError(key)}
                      </label>
                    ))}
                    <label className="kd-field" htmlFor={`${uid}-port`}>
                      Port
                      <input
                        id={`${uid}-port`}
                        name="port"
                        type="number"
                        min={1}
                        max={65535}
                        value={target.port ?? 22}
                        {...fieldErrors("port")}
                        onChange={(event) => {
                          update({
                            target: {
                              ...target,
                              port: Number(event.target.value),
                            },
                          });
                          setTargetResult(null);
                        }}
                      />
                      {fieldError("port")}
                    </label>
                    <p className="kd-settings-note">
                      SSH connections are available in the desktop app. These
                      demo settings never connect to a server.
                    </p>
                  </div>
                )}
                {s.adapter?.testTarget && (
                  <div className="kd-bot-target-test">
                    <button
                      type="button"
                      className="kd-button"
                      disabled={
                        testing ||
                        (target.kind === "ssh" && !target.host.trim())
                      }
                      onClick={async () => {
                        setTesting(true);
                        setTargetResult(null);
                        const abort = new AbortController();
                        testController.current = abort;
                        try {
                          const result = await s.adapter!.testTarget!(
                            target,
                            abort.signal,
                          );
                          if (!abort.signal.aborted) setTargetResult(result);
                        } catch (error) {
                          if (!abort.signal.aborted)
                            setTargetResult({
                              ok: false,
                              message:
                                error instanceof Error
                                  ? error.message
                                  : "Couldn't check connection.",
                              checkedAt: new Date().toISOString(),
                            });
                        } finally {
                          setTesting(false);
                        }
                      }}
                    >
                      {testing ? "Testing…" : "Test connection"}
                    </button>
                    {testing && (
                      <button
                        type="button"
                        className="kd-text-btn"
                        onClick={() => {
                          testController.current?.abort();
                          setTesting(false);
                        }}
                      >
                        Cancel
                      </button>
                    )}
                    {targetResult && (
                      <p
                        role="status"
                        className={
                          targetResult.ok ? "kd-success-text" : "kd-error-text"
                        }
                      >
                        {targetResult.message} ·{" "}
                        {new Date(targetResult.checkedAt).toLocaleTimeString()}
                      </p>
                    )}
                  </div>
                )}
                {!draft.tools.includes("shell_run") && (
                  <p className="kd-info-banner">
                    Terminal is off.{" "}
                    <button
                      type="button"
                      className="kd-text-btn"
                      onClick={() => setSection("Tools & approvals")}
                    >
                      Enable Terminal in Tools & approvals
                    </button>
                  </p>
                )}
                <p className="kd-settings-note">
                  A successful check doesn't grant permission for future
                  commands.
                </p>
              </section>
            )}
          </form>
          {!creating && section === "Memory" && (
            <BotMemory s={s} owner={agent} />
          )}
          {Object.keys(errors).length > 0 && (
            <div className="kd-bot-form-errors" role="alert">
              {Object.entries(errors)
                .filter(
                  ([field, message]) =>
                    message &&
                    ![
                      "name",
                      "description",
                      "model",
                      "host",
                      "user",
                      "port",
                    ].includes(field),
                )
                .map(([field, message]) => (
                  <p key={field}>{message}</p>
                ))}
            </div>
          )}
        </div>
      </div>
      <footer className="kd-bot-savebar">
        <span role="status">
          {saving
            ? "Saving…"
            : dirty
              ? "Unsaved changes"
              : status || "Changes apply to future turns"}
          {status && <Check size={14} />}
        </span>
        <div>
          <button
            type="button"
            className="kd-button"
            disabled={saving || !dirty}
            onClick={() => {
              setDraft(JSON.parse(baseline));
              setErrors({});
              setStatus("");
            }}
          >
            Revert
          </button>
          <button
            type="submit"
            form={`${uid}-form`}
            className="kd-button primary"
            disabled={saving || (!creating && !dirty)}
          >
            {saving
              ? creating
                ? "Creating…"
                : "Saving…"
              : creating
                ? "Create bot"
                : "Save changes"}
          </button>
        </div>
      </footer>
      {expandedInstructions && (
        <SurfaceDialog
          title="Instructions"
          onClose={() => setExpandedInstructions(false)}
          wide
        >
          <label className="kd-field" htmlFor={`${uid}-expanded`}>
            Instructions
            <textarea
              id={`${uid}-expanded`}
              autoFocus
              rows={16}
              value={draft.instructions}
              onChange={(event) => update({ instructions: event.target.value })}
            />
          </label>
          <p className="kd-settings-note">
            Edits stay in your bot draft until you save.
          </p>
          <div className="kd-dialog-actions">
            <button
              type="button"
              className="kd-button"
              onClick={() => setExpandedInstructions(false)}
            >
              Done editing
            </button>
          </div>
        </SurfaceDialog>
      )}
      {unsaved.pending && (
        <DiscardDialog onKeep={unsaved.keep} onDiscard={unsaved.discard} />
      )}
      {replaceTemplate && (
        <SurfaceDialog
          title="Replace this setup?"
          onClose={() => setReplaceTemplate(null)}
        >
          <p>
            Your name is kept. Instructions, tools, and starters will use the
            selected template.
          </p>
          <div className="kd-dialog-actions">
            <button
              type="button"
              className="kd-button"
              onClick={() => setReplaceTemplate(null)}
            >
              Keep editing
            </button>
            <button
              type="button"
              className="kd-button primary"
              onClick={() => applyTemplate(replaceTemplate)}
            >
              Use template
            </button>
          </div>
        </SurfaceDialog>
      )}
      {confirmArchive && (
        <SurfaceDialog
          title={`Archive ${agent.name}?`}
          onClose={() => setConfirmArchive(false)}
        >
          <p>
            Chats and memories are kept. You can restore this bot from Archived
            bots.
          </p>
          <div className="kd-dialog-actions">
            <button
              type="button"
              className="kd-button"
              onClick={() => setConfirmArchive(false)}
            >
              Keep bot
            </button>
            <button
              type="button"
              className="kd-button"
              disabled={saving}
              onClick={async () => {
                if (await s.save("agents", { ...agent, archived: true })) {
                  setConfirmArchive(false);
                  onClose();
                }
              }}
            >
              Archive bot
            </button>
          </div>
        </SurfaceDialog>
      )}
    </div>
  );
  return creating ? (
    <SurfaceDialog title={title} onClose={close} wide>
      {editor}
    </SurfaceDialog>
  ) : (
    editor
  );
}
