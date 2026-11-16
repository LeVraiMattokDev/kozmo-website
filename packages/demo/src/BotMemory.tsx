import { useId, useRef, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import type { Agent, Memory } from "@kozmo/types";
import type { WorkspaceState } from "./useWorkspace";
import { SurfaceDialog, DiscardDialog } from "./SurfaceDialog";
import { useUnsavedChanges } from "./useUnsavedChanges";
import { useModels } from "./useModels";

export function BotMemory({ s, owner }: { s: WorkspaceState; owner?: Agent }) {
  const [query, setQuery] = useState("");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [category, setCategory] = useState("all");
  const [editing, setEditing] = useState<Memory | null>(null);
  const [original, setOriginal] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const uid = useId();
  const form = useRef<HTMLFormElement>(null);
  const { limits } = useModels(s.adapter);
  const dirty = !!editing && JSON.stringify(editing) !== original;
  const unsaved = useUnsavedChanges(dirty);
  const supported =
    s.adapter?.mode === "demo" || s.capabilities.includes("memory");
  const agents = s.data.agents.filter((agent) => !agent.archived);
  const notes = s.data.memory
    .filter(
      (note) =>
        (!owner || note.agentId === owner.id) &&
        (ownerFilter === "all" ||
          (ownerFilter === "unassigned"
            ? !note.agentId
            : note.agentId === ownerFilter)) &&
        (category === "all" || note.category === category) &&
        `${note.title} ${note.content}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const open = (note: Memory) => {
    setOriginal(JSON.stringify(note));
    setEditing(structuredClone(note));
    setError("");
  };
  const close = () =>
    unsaved.guard(() => {
      setEditing(null);
      setDeleting(false);
    });
  const save = async () => {
    if (!editing || saving) return;
    if (!editing.title.trim() || !editing.content.trim() || !editing.agentId) {
      setError(
        !editing.agentId
          ? "Choose a bot owner. Unassigned notes aren't used by a bot."
          : "Add a title and content.",
      );
      form.current
        ?.querySelector<HTMLInputElement>(
          !editing.agentId
            ? "select[name=agentId]"
            : !editing.title.trim()
              ? "input[name=title]"
              : "textarea",
        )
        ?.focus();
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (!s.adapter)
        throw new Error(
          "Reconnect Core to save. Your draft is kept in this window.",
        );
      await s.adapter.save("memory", {
        ...editing,
        title: editing.title.trim(),
        content: editing.content.trim(),
        updatedAt: new Date().toISOString(),
      });
      await s.refresh();
      setEditing(null);
      s.setNotice(
        `Memory saved for ${agents.find((agent) => agent.id === editing.agentId)?.name || "bot"}`,
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Couldn't save this memory. Your changes are still here.",
      );
    } finally {
      setSaving(false);
    }
  };
  if (!supported)
    return (
      <p className="kd-settings-note">
        Memory isn't available on this connection.
      </p>
    );
  return (
    <div className="kd-bot-memory">
      <div className="kd-memory-toolbar">
        <p>
          {owner
            ? `Only ${owner.name} can use these memories.`
            : "Each memory belongs to one bot."}
        </p>
        <button
          type="button"
          className="kd-button"
          onClick={() =>
            open({
              id: crypto.randomUUID(),
              title: "",
              content: "",
              category: "context",
              agentId: owner?.id || "",
              updatedAt: new Date().toISOString(),
            })
          }
        >
          <Plus size={15} />
          Add memory
        </button>
      </div>
      <div className="kd-memory-filters">
        <label className="kd-search-input">
          <Search size={15} />
          <input
            aria-label={
              owner ? `Search ${owner.name}'s memories` : "Search memories"
            }
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search memories…"
          />
        </label>
        {!owner && (
          <select
            aria-label="Filter by bot owner"
            value={ownerFilter}
            onChange={(event) => setOwnerFilter(event.target.value)}
          >
            <option value="all">All bots</option>
            <option value="unassigned">Unassigned notes</option>
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>
                {agent.name}
              </option>
            ))}
          </select>
        )}
        <select
          aria-label="Filter memory category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          <option value="all">All categories</option>
          <option value="preference">Preference</option>
          <option value="project">Project</option>
          <option value="context">Context</option>
        </select>
      </div>
      {!owner && s.data.memory.some((note) => !note.agentId) && (
        <p className="kd-info-banner">
          Unassigned notes are saved but aren't used by a bot yet. Open one to
          assign it.
        </p>
      )}
      <div className="kd-owned-memories">
        {notes.map((note) => (
          <button
            type="button"
            key={note.id}
            onClick={() => open(note)}
            className="kd-owned-memory"
          >
            <span className="kd-memory-category">{note.category}</span>
            <span>
              <strong>{note.title}</strong>
              <span>{note.content}</span>
              <small>
                {s.data.agents.find((agent) => agent.id === note.agentId)
                  ?.name || "Unassigned"}{" "}
                · {new Date(note.updatedAt).toLocaleDateString()}
              </small>
            </span>
            <Pencil size={14} />
          </button>
        ))}
      </div>
      {!notes.length && (
        <div className="kd-bot-empty">
          <h3>
            {query || category !== "all" || ownerFilter !== "all"
              ? "No memories match your filters."
              : owner
                ? `No memories for ${owner.name} yet.`
                : "No memories yet."}
          </h3>
          <p>
            Add useful context or ask your bot to remember something. Bot-saved
            memories need your approval.
          </p>
          {query && (
            <button
              type="button"
              className="kd-text-btn"
              onClick={() => setQuery("")}
            >
              Clear search
            </button>
          )}
        </div>
      )}
      <details className="kd-memory-help">
        <summary>How memory is used</summary>
        <p>
          Recent owned notes are available as context; large collections may be
          limited. Disabled memory is kept but won't be used in future turns.
          Start a new chat to leave earlier conversation context behind. Source
          is not recorded for manual and legacy notes.
        </p>
      </details>
      {editing && (
        <SurfaceDialog
          title={
            s.data.memory.some((note) => note.id === editing.id)
              ? "Edit memory"
              : "Add memory"
          }
          onClose={close}
        >
          <form
            ref={form}
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
            onKeyDown={(event) => {
              if ((event.ctrlKey || event.metaKey) && event.key === "s") {
                event.preventDefault();
                void save();
              }
            }}
          >
            <label className="kd-field" htmlFor={`${uid}-owner`}>
              Owner
              <select
                id={`${uid}-owner`}
                name="agentId"
                required
                value={editing.agentId || ""}
                disabled={
                  !!owner ||
                  !!s.data.memory.find((note) => note.id === editing.id)
                    ?.agentId
                }
                onChange={(event) =>
                  setEditing({ ...editing, agentId: event.target.value })
                }
              >
                <option value="">Choose a bot</option>
                {s.data.agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="kd-field" htmlFor={`${uid}-title`}>
              Title
              <input
                id={`${uid}-title`}
                name="title"
                autoFocus
                required
                maxLength={limits.memoryTitle.maxLength}
                value={editing.title}
                onChange={(event) =>
                  setEditing({ ...editing, title: event.target.value })
                }
              />
            </label>
            <label className="kd-field" htmlFor={`${uid}-content`}>
              Content
              <textarea
                id={`${uid}-content`}
                name="content"
                required
                rows={6}
                maxLength={limits.memoryContent.maxLength}
                value={editing.content}
                onChange={(event) =>
                  setEditing({ ...editing, content: event.target.value })
                }
              />
            </label>
            <label className="kd-field" htmlFor={`${uid}-category`}>
              Category
              <select
                id={`${uid}-category`}
                name="category"
                value={editing.category}
                onChange={(event) =>
                  setEditing({
                    ...editing,
                    category: event.target.value as Memory["category"],
                  })
                }
              >
                <option value="context">Context</option>
                <option value="preference">Preference</option>
                <option value="project">Project</option>
              </select>
            </label>
            {error && (
              <p className="kd-error-text" role="alert">
                {error}
              </p>
            )}
            <div className="kd-dialog-actions">
              {s.data.memory.some((note) => note.id === editing.id) && (
                <button
                  type="button"
                  className="kd-button danger"
                  disabled={saving}
                  onClick={() => setDeleting(true)}
                >
                  <Trash2 size={14} />
                  Delete memory
                </button>
              )}
              <button
                type="button"
                className="kd-button"
                disabled={saving}
                onClick={close}
              >
                Cancel
              </button>
              <button className="kd-button primary" disabled={saving}>
                {saving ? "Saving…" : "Save memory"}
              </button>
            </div>
          </form>
          {deleting && (
            <SurfaceDialog
              title="Delete this memory?"
              onClose={() => setDeleting(false)}
            >
              <p>
                It will stop being used in future turns. Existing chat messages
                are kept.
              </p>
              <div className="kd-dialog-actions">
                <button
                  type="button"
                  className="kd-button"
                  onClick={() => setDeleting(false)}
                >
                  Keep memory
                </button>
                <button
                  type="button"
                  className="kd-button danger"
                  disabled={saving}
                  onClick={async () => {
                    setSaving(true);
                    try {
                      await s.adapter?.remove("memory", editing.id);
                      await s.refresh();
                      setDeleting(false);
                      setEditing(null);
                    } catch (error) {
                      setError(
                        error instanceof Error
                          ? error.message
                          : "Couldn't delete memory.",
                      );
                      setDeleting(false);
                    } finally {
                      setSaving(false);
                    }
                  }}
                >
                  Delete memory
                </button>
              </div>
            </SurfaceDialog>
          )}
        </SurfaceDialog>
      )}
      {unsaved.pending && (
        <DiscardDialog onKeep={unsaved.keep} onDiscard={unsaved.discard} />
      )}
    </div>
  );
}
