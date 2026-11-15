"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { bootstrapLocalCore, isNativeDesktop } from "./native";
import { DemoAdapter, HttpAdapter } from "@kozmo/api-client";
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
  const [connectionRevision, setConnectionRevision] = useState(0);
  const connectionOrigin = useRef<"native" | "manual" | "demo" | "none">(
    embedded ? "demo" : isNativeDesktop() ? "native" : "none",
  );
  const connectionEpoch = useRef(0);
  const [adapter, setAdapter] = useState<KozmoAdapter | null>(null);
  const [error, setError] = useState("");
  const [creatingAgent, setCreatingAgent] = useState(false);
  const [notice, setNotice] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [agentId, setAgentId] = useState("");
  const [model, setModel] = useState("demo");
  const [prompt, setPrompt] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [activity, setActivity] = useState<ToolActivity[]>([]);
  /** Agent mode lets the bot use its tools (web, terminal, files, memory) inside the chat. */
  const [agentMode, setAgentMode] = useState(true);
  const [progress, setProgress] = useState("");
  const controller = useRef<AbortController | null>(null);
  const scrollPositions = useRef(new Map<string, number>());
  const drafts = useRef(new Map<string, { content: string; files: File[] }>());
  const [onboarding, setOnboarding] = useState(false);
  const [capabilities, setCapabilities] = useState<string[]>([]);
  useEffect(() => {
    let disposed = false;
    let client: KozmoAdapter | null = null;
    void (async () => {
      try {
        if (embedded) {
          let storage: Storage | undefined;
          try {
            storage = window.localStorage;
          } catch {
            /* Private browsing may disable storage. */
          }
          client = new DemoAdapter({ storage, delayMs: 26 });
        } else {
          const local = await bootstrapLocalCore();
          if (disposed) return;
          if (local) {
            client = new HttpAdapter(local);
            const status = await client.status();
            if (!disposed) setCapabilities(status.capabilities);
          }
        }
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
          client.mode === "remote" && client.startTask
            ? client.list("tasks", signal).catch(() => [] as TaskRun[])
            : Promise.resolve([] as TaskRun[]),
        ]);
        if (signal?.aborted) return false;
        setData({
          agents,
          conversations,
          projects,
          automations,
          memory,
          tools,
          providers,
          files,
          tasks,
        });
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
  useEffect(() => {
    if (adapter?.mode !== "remote") return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    let failures = 0;
    let needsRefresh = false;
    const abort = new AbortController();
    const epoch = connectionEpoch.current;
    const current = () => !disposed && epoch === connectionEpoch.current;
    const check = async () => {
      const attempt = new AbortController();
      const cancel = () => attempt.abort();
      abort.signal.addEventListener("abort", cancel, { once: true });
      const timeout = setTimeout(cancel, 4000);
      if (failures && current()) setConnectionState("reconnecting");
      try {
        const status = await adapter.status(attempt.signal);
        if (!current()) return;
        setCapabilities(status.capabilities);
        setConnectionState("online");
        needsRefresh ||= failures > 0;
        if (needsRefresh && !controller.current) {
          if (await refresh(adapter, abort.signal)) needsRefresh = false;
          if (!current()) return;
        }
        if (failures) setNotice("Connection restored. Your draft is ready.");
        failures = 0;
      } catch {
        if (!current()) return;
        failures++;
        setConnectionState("offline");
        if (connectionOrigin.current === "native") {
          let replacement: KozmoAdapter | null = null;
          try {
            const local = await bootstrapLocalCore();
            if (!current() || !local) return;
            replacement = new HttpAdapter(local);
            const status = await replacement.status(abort.signal);
            if (!current()) {
              replacement.disconnect();
              return;
            }
            adapter.disconnect();
            setCapabilities(status.capabilities);
            setAdapter(replacement);
            setConnectionState("online");
            setNotice("Local Core restarted. Your draft has been kept.");
            return;
          } catch {
            replacement?.disconnect();
            if (current()) setConnectionState("offline");
          }
        }
      } finally {
        clearTimeout(timeout);
        abort.signal.removeEventListener("abort", cancel);
      }
      if (current())
        timer = setTimeout(
          () => void check(),
          failures ? [2000, 5000, 10000][Math.min(failures - 1, 2)] : 10000,
        );
    };
    timer = setTimeout(() => void check(), connectionRevision ? 0 : 10000);
    return () => {
      disposed = true;
      clearTimeout(timer);
      abort.abort();
    };
  }, [adapter, refresh, connectionRevision]);
  const retryConnection = async () => {
    if (adapter?.mode === "remote") {
      setConnectionState("reconnecting");
      setConnectionRevision((value) => value + 1);
      return;
    }
    if (connectionOrigin.current !== "native") return;
    const epoch = ++connectionEpoch.current;
    setConnectionState("connecting");
    let client: KozmoAdapter | null = null;
    try {
      const local = await bootstrapLocalCore();
      if (!local || epoch !== connectionEpoch.current) return;
      client = new HttpAdapter(local);
      const status = await client.status();
      if (epoch !== connectionEpoch.current) {
        client.disconnect();
        return;
      }
      setCapabilities(status.capabilities);
      setAdapter(client);
      setConnectionState("online");
      setError("");
    } catch (error) {
      client?.disconnect();
      if (epoch === connectionEpoch.current) {
        setConnectionState("offline");
        setError(
          error instanceof Error
            ? error.message
            : "Could not restart local Core.",
        );
      }
    }
  };
  useEffect(() => {
    if (
      !adapter?.startTask ||
      adapter.mode !== "remote" ||
      connectionState !== "online" ||
      !["Tasks", "Home"].includes(view)
    )
      return;
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      if (document.visibilityState === "visible") {
        try {
          const tasks = await adapter.list("tasks", abort.signal);
          if (!abort.signal.aborted) setData((d) => ({ ...d, tasks }));
        } catch {
          /* The heartbeat owns connection recovery and its status. */
        }
      }
      if (!abort.signal.aborted)
        timer = setTimeout(() => void poll(), view === "Tasks" ? 1800 : 10000);
    };
    timer = setTimeout(() => void poll(), view === "Tasks" ? 1800 : 10000);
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
    if (!adapter) return;
    try {
      await adapter.remove(resource, id);
      await refresh();
      setNotice("Deleted");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete.");
    }
  };
  const selectAgent = (id: string) => {
    setAgentId(id);
    const agent = data.agents.find((item) => item.id === id);
    // An agent without a saved model uses the first connected account, so a first message just works.
    const fallback =
      data.providers.find((p) => p.configured && p.models.length)?.models[0] ??
      "";
    setModel(
      adapter?.mode === "demo"
        ? "demo"
        : agent?.model && agent.model !== "demo"
          ? agent.model
          : fallback,
    );
  };
  const draftKey = (id: string | null, owner: string) =>
    id ? `conversation:${id}` : `new:${owner}`;
  const rememberDraft = () => {
    const key = draftKey(conversationId, agentId);
    if (prompt || files.length)
      drafts.current.set(key, { content: prompt, files });
    else drafts.current.delete(key);
  };
  const restoreDraft = (id: string | null, owner: string) => {
    const saved = drafts.current.get(draftKey(id, owner));
    setPrompt(saved?.content || "");
    setFiles(saved?.files || []);
  };
  // A prompt typed on Home is sent once the new conversation has rendered with its agent and model.
  const pendingSend = useRef<string | null>(null);
  // While an approval is pending, Core's keep-alive progress labels must not hide "Waiting for your approval".
  const awaitingApproval = useRef(false);
  const newChat = (a?: string, initialPrompt?: string) => {
    if (busy) return;
    const nextAgent = a || agentId || data.agents[0]?.id || "";
    rememberDraft();
    setConversationId(null);
    restoreDraft(null, nextAgent);
    if (initialPrompt?.trim()) {
      setPrompt(initialPrompt);
      setFiles([]);
      pendingSend.current = initialPrompt;
    }
    setActivity([]);
    setView("Chats");
    selectAgent(nextAgent);
  };
  const openChat = (c: Conversation) => {
    if (busy) {
      setNotice("Stop the current response before switching conversations.");
      return;
    }
    rememberDraft();
    restoreDraft(c.id, c.agentId);
    setConversationId(c.id);
    setAgentId(c.agentId);
    setModel(c.model);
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
  const send = async (override?: string, regenerate = false) => {
    const content = (override ?? prompt).trim();
    if (!adapter || busy || !content) return;
    if (adapter.mode === "remote" && connectionState !== "online") {
      setError(
        "Core is disconnected. Reconnect before sending; your draft has been kept.",
      );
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
        "This workspace uses a demo model. Connect Kozmo Core in Settings to use a provider.",
      );
      return;
    }
    setError("");
    setBusy(true);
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
        });
        cid = convo.id;
        setConversationId(cid);
      }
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
      const messages = regenerate
        ? [...convo.messages.slice(0, -1), assistant]
        : [...convo.messages, user, assistant];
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
          regenerate,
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
                      m.id === previous ? { ...m, id: assistantId } : m,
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
            setProgress("Agent is working");
          setActivity((a) => [
            ...a.filter((x) => x.id !== event.activity.id),
            event.activity,
          ]);
        } else if (event.type === "progress") {
          if (!awaitingApproval.current) setProgress(event.label);
        } else if (event.type === "error") {
          throw new Error(event.message);
        }
      }
      await refresh();
      setProgress("Agent finished");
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
        setError(
          e instanceof Error
            ? e.message
            : "The response failed. You can retry.",
        );
        setProgress("Response failed");
        setData((d) => ({
          ...d,
          conversations: d.conversations.map((c) =>
            c.id !== cid
              ? c
              : {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantId ? { ...m, status: "failed" } : m,
                  ),
                },
          ),
        }));
      }
    } finally {
      setBusy(false);
      controller.current = null;
    }
  };
  const connect = async (url: string, token: string) => {
    if (busy)
      throw new Error("Stop the current response before switching backends.");
    const previousOrigin = connectionOrigin.current;
    connectionOrigin.current = "manual";
    const epoch = ++connectionEpoch.current;
    setConnectionState("connecting");
    let client: HttpAdapter | null = null;
    try {
      client = new HttpAdapter({ baseUrl: url, token });
      const status = await client.status();
      if (epoch !== connectionEpoch.current) {
        client.disconnect();
        return;
      }
      if (!(await refresh(client))) {
        client.disconnect();
        throw new Error(
          "Core responded, but its workspace could not be loaded. Check the API contract and access permissions.",
        );
      }
      adapter?.disconnect();
      drafts.current.clear();
      setPrompt("");
      setFiles([]);
      setAdapter(client);
      setCapabilities(status.capabilities);
      setConversationId(null);
      setModel("");
      setNotice("Connected to Kozmo Core");
      setConnectionState("online");
    } catch (error) {
      client?.disconnect();
      if (epoch === connectionEpoch.current) {
        connectionOrigin.current = previousOrigin;
        setConnectionState("offline");
        setConnectionRevision((value) => value + 1);
      }
      throw error;
    }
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
    setCapabilities([]);
    setNotice("Demo workspace opened");
  };
  const resetDemo = () => {
    if (busy) {
      setError("Stop the current response before resetting the demo.");
      return false;
    }
    if (!embedded) {
      try {
        localStorage.removeItem("kozmo.demo.v2");
      } catch {
        setError("Could not reset local storage. Check browser permissions.");
        return false;
      }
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
    else if (!demo) setProgress("Agent is working");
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
    if (adapter?.mode !== "remote" || model) return;
    const saved = data.agents.find((a) => a.id === agentId)?.model;
    const fallback = data.providers.find((p) => p.configured && p.models.length)
      ?.models[0];
    if (saved || fallback) setModel(saved || fallback!);
  }, [adapter, model, agentId, data.agents, data.providers]);
  useEffect(() => {
    const pending = pendingSend.current;
    if (!pending || view !== "Chats" || conversationId || prompt !== pending)
      return;
    pendingSend.current = null;
    void send(pending);
  });
  const restoreLocation = useRef<() => void>(() => {});
  const restoringRoute = useRef<string | null>(null);
  const historyReady = useRef(false);
  const routeKey = (
    nextView: View,
    nextAgent: string,
    nextChat: string | null,
  ) => JSON.stringify([nextView, nextAgent, nextChat]);
  restoreLocation.current = () => {
    const params = new URLSearchParams(window.location.search);
    const requestedView = params.get("view") as View;
    const nextView = views.includes(requestedView) ? requestedView : "Home";
    const nextChat = data.conversations.find(
      (c) => c.id === params.get("chat"),
    );
    const nextAgent =
      nextChat?.agentId ??
      data.agents.find((a) => a.id === params.get("agent"))?.id ??
      data.agents[0]?.id ??
      "";
    const nextChatId = nextChat?.id ?? null;
    restoringRoute.current = routeKey(nextView, nextAgent, nextChatId);
    controller.current?.abort();
    setCreatingAgent(false);
    rememberDraft();
    restoreDraft(nextChatId, nextAgent);
    selectAgent(nextAgent);
    if (nextChat) setModel(nextChat.model);
    setConversationId(nextChatId);
    setView(nextView);
    setActivity([]);
  };
  useEffect(() => {
    if (!embedded || !loaded) return;
    historyReady.current = true;
    restoreLocation.current();
    const restore = () => restoreLocation.current();
    window.addEventListener("popstate", restore);
    return () => {
      historyReady.current = false;
      window.removeEventListener("popstate", restore);
    };
  }, [embedded, loaded]);
  useEffect(() => {
    if (!embedded || !loaded || !historyReady.current) return;
    const key = routeKey(view, agentId, conversationId);
    const url = new URL(window.location.href);
    const previousView = url.searchParams.get("view");
    const previousAgent = url.searchParams.get("agent");
    const restoring = restoringRoute.current !== null;
    if (restoring && restoringRoute.current !== key) return;
    restoringRoute.current = null;
    url.searchParams.set("view", view);
    if (agentId) url.searchParams.set("agent", agentId);
    else url.searchParams.delete("agent");
    if (conversationId) url.searchParams.set("chat", conversationId);
    else url.searchParams.delete("chat");
    if (view !== "Settings") url.searchParams.delete("section");
    if (url.href === window.location.href && !restoring) return;
    const method =
      restoring || (previousView === view && previousAgent === agentId)
        ? "replaceState"
        : "pushState";
    window.history[method](window.history.state, "", url);
  }, [embedded, loaded, view, agentId, conversationId]);
  return {
    data,
    scrollPositions,
    creatingAgent,
    setCreatingAgent,
    view,
    setView,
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
    newChat,
    openAgent,
    disconnect,
    openChat,
    send,
    connect,
    useDemo,
    resetDemo,
    approve,
    stop: () => controller.current?.abort(),
  };
}
export type WorkspaceState = ReturnType<typeof useWorkspace>;
