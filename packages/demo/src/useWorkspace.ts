"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useModels } from "./useModels";
import { DemoAdapter } from "@kozmo/api-client";
import type {
  Agent,
  Automation,
  Conversation,
  FileRecord,
  KozmoAdapter,
  Memory,
  Project,
  Provider,
  ResourceMap,
  ResourceName,
  Tool,
  ToolActivity,
  TaskRun,
} from "@kozmo/types";
export type View =
  | "Home"
  | "Chats"
  | "Agents"
  | "Projects"
  | "Automations"
  | "Memory"
  | "Tasks"
  | "Approvals"
  | "Tools"
  | "Settings";
export const views: View[] = [
  "Home",
  "Chats",
  "Agents",
  "Projects",
  "Automations",
  "Memory",
  "Tasks",
  "Approvals",
  "Tools",
  "Settings",
];
const initial = {
  agents: [] as Agent[],
  conversations: [] as Conversation[],
  projects: [] as Project[],
  automations: [] as Automation[],
  memory: [] as Memory[],
  tools: [] as Tool[],
  providers: [] as Provider[],
  files: [] as FileRecord[],
  tasks: [] as TaskRun[],
};
export function useWorkspace(embedded: boolean, initialView?: string) {
  const [data, setData] = useState(initial);
  const [view, setView] = useState<View>(
    views.includes(initialView as View) ? (initialView as View) : "Home",
  );
  const [connectionState, setConnectionState] = useState<
    "online" | "connecting" | "reconnecting" | "offline"
  >("connecting");
  const coreUrl = "";
  const [setupReturn, setSetupReturn] = useState<View | null>(null);
  const navigateSafely = (action: () => void) => {
    const event = new CustomEvent("kozmo:before-navigate", {
      cancelable: true,
      detail: { proceed: action },
    });
    if (window.dispatchEvent(event)) action();
  };
  const connectionOrigin = useRef<"native" | "manual" | "demo" | "none">(
    "demo",
  );
  const connectionEpoch = useRef(0);
  const [adapter, setAdapter] = useState<KozmoAdapter | null>(null);
  const [error, setError] = useState("");
  const [creatingAgent, setCreatingAgent] = useState(false);
  const [notice, setNotice] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [agentId, setAgentId] = useState("");
  const catalog = useModels(adapter);
  const [model, setModel] = useState("demo");
  const [modelSource, setModelSource] = useState<"bot" | "override">("bot");
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const activeConversationRef = useRef<string | null>(null);
  const [stopping, setStopping] = useState(false);
  const [sendRevision, setSendRevision] = useState(0);
  const [taskError, setTaskError] = useState("");
  const modeScopes = useRef(new Map<string, boolean>());
  const [prompt, setPrompt] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [activity, setActivity] = useState<ToolActivity[]>([]);
  /** Agent mode lets the bot use its tools (web, terminal, files, memory) inside the chat. */
  const [agentMode, setAgentMode] = useState(true);
  const [progress, setProgress] = useState("");
  const controller = useRef<AbortController | null>(null);
  const scrollPositions = useRef(new Map<string, number>());
  const drafts = useRef(
    new Map<
      string,
      {
        content: string;
        files: File[];
        model: string;
        modelSource: "bot" | "override";
      }
    >(),
  );
  const [onboarding, setOnboarding] = useState(false);
  const [capabilities, setCapabilities] = useState<string[]>([]);
  useEffect(() => {
    let disposed = false;
    let client: KozmoAdapter | null = null;
    void (async () => {
      try {
        let storage: Storage | undefined;
        try {
          storage = window.localStorage;
        } catch {
          /* Private browsing may disable storage. */
        }
        client = new DemoAdapter({ storage, delayMs: 26 });
        const status = await client.status();
        if (!disposed) setCapabilities(status.capabilities);
        if (!disposed) {
          setAdapter(client);
          setConnectionState(client ? "online" : "offline");
          if (!client) setLoaded(true);
        }
      } catch (error) {
        if (!disposed) {
          setError(
            error instanceof Error
              ? error.message
              : "Could not start the local service.",
          );
          setLoaded(true);
          setConnectionState("offline");
        }
      }
    })();
    return () => {
      disposed = true;
      client?.disconnect();
    };
  }, [embedded]);
  const refresh = useCallback(
    async (client = adapter, signal?: AbortSignal) => {
      if (!client) return;
      try {
        const [
          agents,
          conversations,
          projects,
          automations,
          memory,
          tools,
          providers,
          files,
          tasks,
        ] = await Promise.all([
          client.list("agents", signal),
          client.list("conversations", signal),
          client.list("projects", signal),
          client.list("automations", signal),
          client.list("memory", signal),
          client.list("tools", signal),
          client.list("providers", signal),
          client.list("files", signal),
          client.startTask
            ? client.list("tasks", signal)
            : Promise.resolve([] as TaskRun[]),
        ]);
        if (signal?.aborted) return false;
        setData((previous) => ({
          agents,
          conversations: conversations.map((c) => {
            const local = previous.conversations.find(
              (item) => item.id === c.id,
            );
            return c.id === activeConversationRef.current &&
              local?.messages.some((m) => m.status === "streaming")
              ? { ...c, messages: local.messages }
              : c;
          }),
          projects,
          automations,
          memory,
          tools,
          providers,
          files,
          tasks,
        }));
        setAgentId((a) =>
          agents.some((x) => x.id === a) ? a : agents[0]?.id || "",
        );
        setLoaded(true);
        return true;
      } catch (e) {
        if (signal?.aborted) return false;
        setError(
          e instanceof Error
            ? e.message
            : "Could not load workspace. Try reconnecting.",
        );
        return false;
      }
    },
    [adapter],
  );
  useEffect(() => {
    void refresh();
  }, [refresh]);
  const retryConnection = async () => {};
  useEffect(() => {
    if (!adapter?.startTask || connectionState !== "online") return;
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      if (document.visibilityState === "visible") {
        try {
          const tasks = await adapter.list("tasks", abort.signal);
          if (!abort.signal.aborted) {
            setData((d) => ({ ...d, tasks }));
            setTaskError("");
          }
        } catch (error) {
          if (!abort.signal.aborted)
            setTaskError(
              error instanceof Error
                ? error.message
                : "Couldn’t refresh tasks. Showing the last received state.",
            );
        }
      }
      if (!abort.signal.aborted)
        timer = setTimeout(
          () => void poll(),
          adapter.mode === "demo" ? 250 : view === "Home" ? 10000 : 1800,
        );
    };
    timer = setTimeout(
      () => void poll(),
      adapter.mode === "demo" ? 250 : view === "Home" ? 10000 : 1800,
    );
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [adapter, connectionState, view]);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);
  const save = async <K extends ResourceName>(
    resource: K,
    value: ResourceMap[K],
  ) => {
    if (!adapter) return false;
    try {
      await adapter.save(resource, value);
      await refresh();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
      return false;
    }
  };
  const remove = async (resource: ResourceName, id: string) => {
    if (!adapter) return false;
    try {
      if (resource === "providers") await adapter.removeProvider(id);
      else await adapter.remove(resource, id);
      await refresh();
      setNotice("Deleted");
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete.");
      return false;
    }
  };
  const selectAgent = (id: string) => {
    setAgentId(id);
    const agent = data.agents.find((item) => item.id === id);
    setModelSource("bot");
    setModel(agent?.model || catalog.workspaceDefault || "");
  };
  const openSettings = (section = "Models & providers") => {
    if (view !== "Settings") setSetupReturn(view);
    setView("Settings");
    window.dispatchEvent(
      new CustomEvent("kozmo:settings", { detail: { section } }),
    );
  };
  const openBotSettings = (id: string, section = "Profile") => {
    setView("Agents");
    requestAnimationFrame(() =>
      window.dispatchEvent(
        new CustomEvent("kozmo:bot-settings", {
          detail: { agentId: id, section },
        }),
      ),
    );
  };
  const changeModel = async (id: string) => {
    if (busy && conversationId === activeConversationId) {
      setNotice(
        "The running reply keeps its model. Change it after the reply finishes.",
      );
      return;
    }
    const nextSource = id ? "override" : "bot";
    const resolved =
      id ||
      data.agents.find((a) => a.id === agentId)?.model ||
      catalog.workspaceDefault ||
      "";
    const conversation = data.conversations.find(
      (c) => c.id === conversationId,
    );
    if (
      conversation &&
      !(await save("conversations", {
        ...conversation,
        model: resolved,
        modelSource: nextSource,
      }))
    )
      throw new Error(
        "Couldn’t save this chat’s model. The previous selection is kept.",
      );
    setModelSource(nextSource);
    setModel(resolved);
  };
  const draftKey = (id: string | null, owner: string) =>
    id ? `conversation:${id}` : `new:${owner}`;
  const rememberDraft = () => {
    const key = draftKey(conversationId, agentId);
    modeScopes.current.set(key, agentMode);
    if (prompt || files.length || modelSource === "override")
      drafts.current.set(key, { content: prompt, files, model, modelSource });
    else drafts.current.delete(key);
  };
  const restoreDraft = (id: string | null, owner: string) => {
    const saved = drafts.current.get(draftKey(id, owner));
    setAgentMode(modeScopes.current.get(draftKey(id, owner)) ?? true);
    setPrompt(saved?.content || "");
    setFiles(saved?.files || []);
    if (saved) {
      setModelSource(saved.modelSource);
      setModel(
        saved.modelSource === "bot"
          ? data.agents.find((a) => a.id === owner)?.model ||
              catalog.workspaceDefault ||
              ""
          : saved.model,
      );
    }
  };
  // A prompt typed on Home is sent once the new conversation has rendered with its agent and model.
  const pendingSend = useRef<string | null>(null);
  // While an approval is pending, Core's keep-alive progress labels must not hide "Waiting for your approval".
  const awaitingApproval = useRef(false);
  const newChat = (a?: string, initialPrompt?: string) => {
    const nextAgent =
      a ||
      agentId ||
      data.agents.find((a) => a.id === "kozmo" && !a.archived)?.id ||
      data.agents[0]?.id ||
      "";
    rememberDraft();
    setConversationId(null);
    selectAgent(nextAgent);
    restoreDraft(null, nextAgent);
    if (initialPrompt?.trim()) {
      setPrompt(initialPrompt);
      // Home's composer already owns the selected model and attachments.
      // Keep them when moving that draft into its new conversation.
      setFiles(nextAgent === agentId ? files : []);
      pendingSend.current = initialPrompt;
    }
    setActivity([]);
    setView("Chats");
    if (initialPrompt?.trim() && nextAgent === agentId) {
      setModelSource(modelSource);
      setModel(model);
    }
  };
  const openChat = (c: Conversation) => {
    rememberDraft();
    setConversationId(c.id);
    setAgentId(c.agentId);
    setModelSource(!c.model ? "bot" : (c.modelSource ?? "override"));
    setModel(
      c.modelSource === "bot" || !c.model
        ? data.agents.find((a) => a.id === c.agentId)?.model ||
            catalog.workspaceDefault ||
            ""
        : c.model,
    );
    restoreDraft(c.id, c.agentId);
    setView("Chats");
    setActivity([]);
  };
  const openAgent = (id: string) => {
    const latest = [...data.conversations]
      .filter((c) => c.agentId === id)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    if (latest) openChat(latest);
    else newChat(id);
  };
  const disconnect = () => {
    drafts.current.clear();
    setPrompt("");
    setFiles([]);
    connectionEpoch.current++;
    connectionOrigin.current = "none";
    setConnectionState("offline");
    controller.current?.abort();
    adapter?.disconnect();
    setAdapter(null);
    setData(initial);
    setConversationId(null);
    setCapabilities([]);
    setView("Home");
    setLoaded(true);
  };
  const send = async (override?: string) => {
    const content = (override ?? prompt).trim();
    if (!adapter || !content) return;
    if (busy) {
      setNotice("A reply is still running. Your draft is kept.");
      return;
    }
    if (adapter.mode === "remote" && connectionState !== "online") {
      setNotice("Core is offline. Your draft is kept.");
      return;
    }
    if (adapter.mode === "remote" && !model.trim()) {
      setError(
        "Choose a configured model in Settings before sending a message.",
      );
      return;
    }
    if (model !== "demo" && adapter.mode === "demo") {
      setError(
        "Choose the scripted Demo model in Settings. Real providers are available in the desktop app.",
      );
      return;
    }
    setError("");
    setBusy(true);
    setStopping(false);
    setSendRevision((n) => n + 1);
    setView("Chats");
    setActivity([]);
    setProgress("Preparing response");
    const abort = new AbortController();
    controller.current = abort;
    let cid = conversationId;
    let assistantId: string = crypto.randomUUID();
    try {
      let convo = data.conversations.find((c) => c.id === cid);
      if (!convo) {
        convo = await adapter.createConversation({
          title: content.slice(0, 58),
          agentId,
          model,
          modelSource,
        });
        cid = convo.id;
        setConversationId(cid);
      }
      activeConversationRef.current = cid;
      setActiveConversationId(cid);
      const attachments = [];
      for (const file of files) {
        if (adapter.mode === "remote") {
          attachments.push(
            await adapter.uploadFile(file, undefined, abort.signal),
          );
        } else {
          attachments.push({
            id: crypto.randomUUID(),
            name: file.name,
            size: file.size,
            mimeType: file.type,
          });
        }
      }
      const user = {
        id: crypto.randomUUID(),
        role: "user" as const,
        content,
        createdAt: new Date().toISOString(),
        attachments,
      };
      const assistant = {
        id: assistantId,
        role: "assistant" as const,
        content: "",
        createdAt: new Date().toISOString(),
        status: "streaming" as const,
      };
      // A new attempt retains the earlier answer and its action evidence.
      const messages = [...convo.messages, user, assistant];
      setData((d) => ({
        ...d,
        conversations: [
          { ...convo!, messages },
          ...d.conversations.filter((c) => c.id !== cid),
        ],
      }));
      drafts.current.delete(draftKey(conversationId, agentId));
      drafts.current.delete(draftKey(cid!, agentId));
      setPrompt("");
      setFiles([]);
      for await (const event of adapter.streamMessage(
        {
          conversationId: cid!,
          content,
          agentId,
          model,
          attachments,
          regenerate: false,
          modelSource,
          agentMode:
            agentMode &&
            (adapter.mode === "demo" || capabilities.includes("agent-chat")) &&
            (data.agents.find((a) => a.id === agentId)?.tools.length ?? 0) > 0,
        },
        abort.signal,
      )) {
        if (event.type === "start") {
          const previous = assistantId;
          assistantId = event.messageId;
          setData((d) => ({
            ...d,
            conversations: d.conversations.map((c) =>
              c.id !== cid
                ? c
                : {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === previous
                        ? {
                            ...m,
                            id: assistantId,
                            taskId: event.taskId,
                            modelProvenance: event.modelProvenance,
                          }
                        : m,
                    ),
                  },
            ),
          }));
        } else if (event.type === "delta") {
          setData((d) => ({
            ...d,
            conversations: d.conversations.map((c) =>
              c.id !== cid
                ? c
                : {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === assistantId
                        ? { ...m, content: m.content + event.text }
                        : m,
                    ),
                  },
            ),
          }));
        } else if (event.type === "replace") {
          setData((d) => ({
            ...d,
            conversations: d.conversations.map((c) =>
              c.id !== cid
                ? c
                : {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === assistantId ? { ...m, content: event.text } : m,
                    ),
                  },
            ),
          }));
        } else if (event.type === "tool") {
          awaitingApproval.current =
            event.activity.status === "approval_required" &&
            !answered.current.has(event.activity.approvalId ?? "");
          if (event.activity.status === "approval_required")
            setProgress("Waiting for your approval");
          else if (
            event.activity.status === "running" ||
            event.activity.status === "started"
          )
            setProgress("Bot is working");
          const update = (items: ToolActivity[]) =>
            items.some((x) => x.id === event.activity.id)
              ? items.map((x) =>
                  x.id === event.activity.id ? event.activity : x,
                )
              : [...items, event.activity];
          setActivity(update);
          setData((d) => ({
            ...d,
            conversations: d.conversations.map((c) =>
              c.id !== cid
                ? c
                : {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id !== assistantId
                        ? m
                        : { ...m, activities: update(m.activities ?? []) },
                    ),
                  },
            ),
          }));
        } else if (event.type === "progress") {
          if (!awaitingApproval.current) setProgress(event.label);
        } else if (event.type === "error") {
          throw Object.assign(new Error(event.message), {
            code: event.code,
            field: event.field,
            retryable: event.retryable,
            providerId: event.providerId,
          });
        } else if (event.type === "done") {
          setData((d) => ({
            ...d,
            conversations: d.conversations.map((c) =>
              c.id !== cid
                ? c
                : {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id !== assistantId
                        ? m
                        : {
                            ...m,
                            status: "complete",
                            taskId: event.taskId ?? m.taskId,
                            modelProvenance:
                              event.modelProvenance ?? m.modelProvenance,
                          },
                    ),
                  },
            ),
          }));
        }
      }
      await refresh();
      setProgress("Bot finished");
    } catch (e) {
      if (abort.signal.aborted) {
        setProgress("Response stopped");
        setData((d) => ({
          ...d,
          conversations: d.conversations.map((c) =>
            c.id !== cid
              ? c
              : {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantId ? { ...m, status: "cancelled" } : m,
                  ),
                },
          ),
        }));
      } else {
        const failure = e as Error & {
          code?: string;
          field?: string;
          retryable?: boolean;
          providerId?: string;
        };
        const messageError = {
          code: failure.code || "RESPONSE_FAILED",
          message:
            failure.message || "The response failed. Your message is kept.",
          retryable: failure.retryable ?? true,
          field: failure.field,
          providerId: failure.providerId,
        };
        setProgress("Response failed");
        setData((d) => ({
          ...d,
          conversations: d.conversations.map((c) =>
            c.id !== cid
              ? c
              : {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantId
                      ? { ...m, status: "failed", error: messageError }
                      : m,
                  ),
                },
          ),
        }));
      }
    } finally {
      setBusy(false);
      setStopping(false);
      setActiveConversationId(null);
      activeConversationRef.current = null;
      controller.current = null;
    }
  };
  const connect = async (_url: string, _token: string) => {
    throw new Error(
      "Core connections are available in the desktop app. This website only plays scripted responses.",
    );
  };
  const connectLocal = async () => {
    throw new Error("Local Core is available in the desktop app.");
  };
  const useDemo = () => {
    if (busy) {
      setError(
        "Stop the current response before switching or resetting the workspace.",
      );
      return;
    }
    drafts.current.clear();
    setPrompt("");
    setFiles([]);
    connectionEpoch.current++;
    connectionOrigin.current = "demo";
    setConnectionState("online");
    adapter?.disconnect();
    let storage: Storage | undefined;
    try {
      storage = localStorage;
    } catch {}
    setAdapter(new DemoAdapter({ storage, delayMs: 26 }));
    setConversationId(null);
    setModel("demo");
    setCapabilities(["demo", "local-editing", "tasks"]);
    setNotice("Demo workspace opened");
  };
  const resetDemo = () => {
    if (busy) {
      setError("Stop the current response before resetting the demo.");
      return false;
    }
    adapter?.disconnect();
    try {
      localStorage.removeItem("kozmo.demo.v2");
    } catch {
      setError("Could not reset local storage. Check browser permissions.");
      return false;
    }
    useDemo();
    return true;
  };
  const finishOnboarding = () => {
    try {
      localStorage.setItem("kozmo:onboarded", "1");
    } catch {}
    setOnboarding(false);
  };
  const answered = useRef(new Set<string>());
  const approve = async (id: string, allowed: boolean) => {
    // One answer per approval: hide the buttons at once so a double click cannot send a second, rejected decision.
    if (answered.current.has(id)) return;
    answered.current.add(id);
    const demo = adapter?.mode === "demo";
    const next: ToolActivity["status"] = allowed
      ? demo
        ? "completed"
        : "running"
      : "failed";
    setActivity((a) =>
      a.map((t) => (t.approvalId === id ? { ...t, status: next } : t)),
    );
    if (!allowed) setProgress("Request declined");
    else if (!demo) setProgress("Bot is working");
    try {
      await adapter?.approve(id, allowed);
    } catch (e) {
      setActivity((a) =>
        a.map((t) => (t.approvalId === id ? { ...t, status: "failed" } : t)),
      );
      setError(e instanceof Error ? e.message : "Approval failed.");
    }
  };
  useEffect(() => {
    if (modelSource === "bot" || !model) {
      if (!model) setModelSource("bot");
      setModel(
        data.agents.find((a) => a.id === agentId)?.model ||
          catalog.workspaceDefault ||
          "",
      );
    }
  }, [agentId, data.agents, catalog.workspaceDefault, modelSource, model]);
  useEffect(() => {
    const pending = pendingSend.current;
    if (!pending || view !== "Chats" || conversationId || prompt !== pending)
      return;
    pendingSend.current = null;
    void send(pending);
  });
  return {
    data,
    scrollPositions,
    creatingAgent,
    setCreatingAgent,
    view,
    setView: (next: View | ((previous: View) => View)) =>
      navigateSafely(() => setView(next)),
    coreUrl,
    setupReturn,
    finishSetup: () => {
      setView(setupReturn || "Chats");
      setSetupReturn(null);
    },
    adapter,
    connectionState,
    retryConnection,
    nativeConnection: connectionOrigin.current === "native",
    error,
    setError,
    notice,
    setNotice,
    loaded,
    conversationId,
    setConversationId,
    agentId,
    setAgentId,
    selectAgent,
    capabilities,
    model,
    setModel,
    modelSource,
    changeModel,
    models: catalog.models,
    modelCatalog: catalog,
    workspaceDefault: catalog.workspaceDefault,
    openSettings: (section?: string) =>
      navigateSafely(() => openSettings(section)),
    openBotSettings: (id: string, section?: string) =>
      navigateSafely(() => openBotSettings(id, section)),
    activeConversationId,
    stopping,
    sendRevision,
    taskError,
    prompt,
    setPrompt,
    files,
    setFiles,
    busy,
    activity,
    agentMode,
    setAgentMode,
    progress,
    onboarding,
    setOnboarding,
    finishOnboarding,
    refresh,
    save,
    remove,
    newChat: (id?: string, prompt?: string) =>
      navigateSafely(() => newChat(id, prompt)),
    openAgent: (id: string) => navigateSafely(() => openAgent(id)),
    disconnect,
    openChat: (conversation: Conversation) =>
      navigateSafely(() => openChat(conversation)),
    send,
    connect,
    connectLocal,
    useDemo,
    resetDemo,
    approve,
    stop: () => {
      if (controller.current && !controller.current.signal.aborted) {
        setStopping(true);
        controller.current.abort();
      }
    },
  };
}
export type WorkspaceState = ReturnType<typeof useWorkspace>;
