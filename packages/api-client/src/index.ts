import {
  CORE_LIMITS,
  ContractError,
  resolveModelSelection,
  validModelId,
  type ModelCatalogItem,
  type WorkspaceModelSettings,
  type CoreLimits,
  type ProviderValidationResult,
  type TargetTestResult,
  type AgentTarget,
  type Approval,
  type ResolvedModel,
} from "@kozmo/types";
import type {
  BrowserAction,
  BrowserFrame,
  Agent,
  BackendStatus,
  Conversation,
  FileRecord,
  KozmoAdapter,
  NewConversation,
  NewTask,
  TaskRun,
  TaskEvent,
  Provider,
  ProviderConfiguration,
  ResourceMap,
  ResourceName,
  SendMessageInput,
  StreamEvent,
  SubscriptionConnection,
  Tool,
  ToolActivity,
  Permission,
} from "@kozmo/types";

export type { KozmoAdapter } from "@kozmo/types";
export const API_VERSION = 1;
const DEMO_STORAGE_KEY = "kozmo.demo.v2";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly code = "REQUEST_FAILED",
    public readonly status?: number,
    public readonly field?: string,
    public readonly retryable = true,
    public readonly providerId?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Reject insecure remote origins and URLs containing credentials, fragments or query strings. */
export function validateBackendUrl(input: string): string {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new ApiError(
      "Enter a complete backend URL, such as https://core.example.com.",
      "INVALID_URL",
    );
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new ApiError(
      "Use a backend URL without embedded credentials, query parameters or fragments.",
      "INVALID_URL",
    );
  }
  const loopback =
    url.hostname === "localhost" ||
    url.hostname === "[::1]" ||
    /^127\.\d+\.\d+\.\d+$/.test(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && loopback)) {
    throw new ApiError(
      "Remote connections require HTTPS. HTTP is supported only on localhost.",
      "INSECURE_URL",
    );
  }
  return url.toString().replace(/\/+$/, "");
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function validAppearance(value: unknown): boolean {
  return (
    record(value) &&
    typeof value.color === "string" &&
    /^#[0-9a-f]{6}$/i.test(value.color) &&
    ["nomi", "round", "square"].includes(String(value.shape)) &&
    ["general", "research", "code", "writing"].includes(String(value.eyes)) &&
    ["none", "crown", "spark"].includes(String(value.accessory)) &&
    (value.image === undefined ||
      (typeof value.image === "string" &&
        /^data:image\/(png|jpeg|webp);base64,/.test(value.image)))
  );
}
function validResource(resource: ResourceName, value: unknown): boolean {
  if (!record(value) || typeof value.id !== "string") return false;
  const strings = (...keys: string[]) =>
    keys.every((key) => typeof value[key] === "string");
  const array = (key: string) => Array.isArray(value[key]);
  const stringArray = (key: string) =>
    array(key) && (value[key] as unknown[]).every((x) => typeof x === "string");
  const permission = () =>
    ["ask", "allow", "deny"].includes(
      String(value.permission ?? value.permissions),
    );
  switch (resource) {
    case "tasks":
      return (
        (value.modelProvenance === undefined ||
          validProvenance(value.modelProvenance)) &&
        strings(
          "agentId",
          "prompt",
          "model",
          "output",
          "createdAt",
          "updatedAt",
        ) &&
        stringArray("children") &&
        (value.activities === undefined ||
          (Array.isArray(value.activities) &&
            value.activities.every((activity) =>
              validEvent({ type: "tool", activity }),
            ))) &&
        [
          "queued",
          "running",
          "awaiting_approval",
          "completed",
          "failed",
          "cancelled",
          "interrupted",
        ].includes(String(value.status))
      );
    case "agents":
      return (
        (value.greeting === undefined ||
          (typeof value.greeting === "string" &&
            value.greeting.length <= CORE_LIMITS.greeting.maxLength)) &&
        (value.starters === undefined ||
          (Array.isArray(value.starters) &&
            value.starters.length <= CORE_LIMITS.starters.maxItems &&
            value.starters.every(
              (s) =>
                typeof s === "string" &&
                s.trim() &&
                s.length <= CORE_LIMITS.starters.maxLength,
            ))) &&
        strings("name", "description", "avatar", "model", "instructions") &&
        (value.appearance === undefined || validAppearance(value.appearance)) &&
        stringArray("tools") &&
        permission() &&
        typeof value.memoryEnabled === "boolean" &&
        typeof value.favorite === "boolean"
      );
    case "conversations":
      return (
        (value.modelSource === undefined ||
          ["bot", "override"].includes(String(value.modelSource))) &&
        strings("title", "agentId", "model", "updatedAt") &&
        typeof value.pinned === "boolean" &&
        array("messages") &&
        (value.messages as unknown[]).every(
          (m) =>
            record(m) &&
            (m.modelProvenance === undefined ||
              validProvenance(m.modelProvenance)) &&
            typeof m.id === "string" &&
            typeof m.content === "string" &&
            typeof m.createdAt === "string" &&
            ["user", "assistant"].includes(String(m.role)),
        )
      );
    case "projects":
      return (
        strings("name", "description", "instructions") &&
        stringArray("agentIds") &&
        stringArray("fileIds") &&
        array("tasks") &&
        (value.tasks as unknown[]).every(
          (t) =>
            record(t) &&
            typeof t.id === "string" &&
            typeof t.title === "string" &&
            typeof t.completed === "boolean",
        )
      );
    case "automations":
      return (
        strings("name", "prompt", "agentId", "schedule", "timezone") &&
        typeof value.enabled === "boolean" &&
        array("runs") &&
        (value.runs as unknown[]).every(
          (r) =>
            record(r) &&
            typeof r.id === "string" &&
            typeof r.startedAt === "string" &&
            typeof r.summary === "string" &&
            ["completed", "failed", "running"].includes(String(r.status)),
        )
      );
    case "memory":
      return (
        strings("title", "content", "updatedAt") &&
        ["preference", "project", "context"].includes(String(value.category))
      );
    case "tools":
      return (
        strings("name", "description") &&
        ["terminal", "filesystem", "browser", "code", "integration"].includes(
          String(value.kind),
        ) &&
        ["available", "unavailable", "demo"].includes(String(value.status)) &&
        permission()
      );
    case "providers":
      return (
        strings("name") &&
        ["openai", "anthropic", "google", "ollama", "compatible"].includes(
          String(value.kind),
        ) &&
        typeof value.configured === "boolean" &&
        stringArray("models") &&
        (value.discoveredModels === undefined ||
          stringArray("discoveredModels"))
      );
    case "files":
      return (
        strings("name", "mimeType", "createdAt") &&
        typeof value.size === "number" &&
        Number.isFinite(value.size) &&
        value.size >= 0
      );
  }
}
function backendStatus(value: unknown): BackendStatus {
  if (
    !record(value) ||
    typeof value.name !== "string" ||
    typeof value.version !== "string" ||
    typeof value.apiVersion !== "number" ||
    !Array.isArray(value.capabilities) ||
    !value.capabilities.every((x) => typeof x === "string")
  ) {
    throw new ApiError(
      "The server did not return a valid Kozmo Core status response.",
      "INVALID_RESPONSE",
    );
  }
  if (value.apiVersion !== API_VERSION) {
    throw new ApiError(
      `This desktop requires Core API v${API_VERSION}; the server reports v${value.apiVersion}.`,
      "INCOMPATIBLE_VERSION",
    );
  }
  return {
    name: value.name,
    version: value.version,
    apiVersion: value.apiVersion,
    capabilities: value.capabilities,
    mode: "remote",
  };
}

function validEvent(value: unknown): value is StreamEvent {
  if (!record(value)) return false;
  switch (value.type) {
    case "start":
    case "done":
      return (
        typeof value.messageId === "string" &&
        (value.modelProvenance === undefined ||
          validProvenance(value.modelProvenance))
      );
    case "delta":
    case "replace":
      return typeof value.text === "string";
    case "error":
      return (
        typeof value.message === "string" &&
        (value.code === undefined || typeof value.code === "string")
      );
    case "progress":
      return (
        typeof value.completed === "number" &&
        typeof value.total === "number" &&
        Number.isFinite(value.completed) &&
        Number.isFinite(value.total) &&
        value.completed >= 0 &&
        value.total >= value.completed &&
        typeof value.label === "string"
      );
    case "tool":
      return (
        record(value.activity) &&
        typeof value.activity.id === "string" &&
        typeof value.activity.name === "string" &&
        typeof value.activity.description === "string" &&
        [
          "started",
          "running",
          "completed",
          "approval_required",
          "failed",
        ].includes(String(value.activity.status)) &&
        (value.activity.status !== "approval_required" ||
          typeof value.activity.approvalId === "string")
      );
    default:
      return false;
  }
}

function validModelSettings(v: unknown) {
  return (
    record(v) &&
    typeof v.defaultModel === "string" &&
    (v.defaultModel === "" ||
      validModelId(v.defaultModel) ||
      v.defaultModel === "demo")
  );
}
function validProvenance(value: unknown): value is ResolvedModel {
  return (
    record(value) &&
    ["requestedId", "effectiveId", "providerId"].every(
      (k) => typeof value[k] === "string",
    ) &&
    ["chat", "task", "bot", "workspace"].includes(String(value.inheritedFrom))
  );
}
function validCatalogItem(value: unknown): value is ModelCatalogItem {
  return (
    record(value) &&
    ["id", "providerId", "label", "reason"].every(
      (k) => typeof value[k] === "string",
    ) &&
    ["subscription", "api", "local"].includes(String(value.source)) &&
    ["explicit-model", "cli-default"].includes(String(value.selectionKind)) &&
    [
      "available",
      "sign-in-required",
      "unverified",
      "offline",
      "not-configured",
      "missing",
      "checking",
    ].includes(String(value.availability)) &&
    (value.checkedAt === null || typeof value.checkedAt === "string") &&
    (value.capabilities === undefined ||
      (record(value.capabilities) &&
        typeof value.capabilities.temperature === "boolean" &&
        typeof value.capabilities.maxOutputTokens === "boolean"))
  );
}
function requireResponse<T>(
  value: unknown,
  valid: (value: unknown) => boolean,
): T {
  if (!valid(value))
    throw new ApiError(
      "Core returned an invalid response.",
      "INVALID_RESPONSE",
    );
  return value as T;
}
function validTaskEvent(value: unknown): value is TaskEvent {
  if (!record(value)) return false;
  if (value.type === "task") return validResource("tasks", value.task);
  if (value.type === "delta" || value.type === "tool") return validEvent(value);
  if (value.type === "approval") {
    const item = value.approval;
    return (
      record(item) &&
      ["id", "taskId", "tool", "expiresAt"].every(
        (key) => typeof item[key] === "string",
      ) &&
      record(item.payload) &&
      Object.values(item.payload).every((value) => typeof value === "string") &&
      ["pending", "approved", "denied", "expired"].includes(String(item.status))
    );
  }
  return false;
}

function parseEvent<T>(
  text: string,
  validate: (value: unknown) => value is T,
): T | undefined {
  if (!text.trim() || text.trim() === "[DONE]") return undefined;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new ApiError(
      "Core sent an unreadable stream event. Retry this response.",
      "INVALID_STREAM",
    );
  }
  if (!validate(value))
    throw new ApiError(
      "Core sent an unsupported stream event. Check the backend version.",
      "INVALID_STREAM",
    );
  return value;
}

/** Handles UTF-8 chunks, CRLF, SSE comments/multiline data and newline-delimited JSON. */
export async function* decodeEventStream<T = StreamEvent>(
  stream: ReadableStream<Uint8Array>,
  format: "sse" | "ndjson",
  signal?: AbortSignal,
  validate: (value: unknown) => value is T = validEvent as (
    value: unknown,
  ) => value is T,
): AsyncGenerator<T> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let data: string[] = [];
  const cancel = () => {
    void reader.cancel(signal?.reason).catch(() => undefined);
  };
  signal?.addEventListener("abort", cancel, { once: true });
  function line(value: string): T | undefined {
    if (format === "ndjson") return parseEvent(value, validate);
    if (!value) {
      const event = parseEvent(data.join("\n"), validate);
      data = [];
      return event;
    }
    if (value.startsWith("data:")) data.push(value.slice(5).replace(/^ /, ""));
    return undefined;
  }
  try {
    while (true) {
      signal?.throwIfAborted();
      const { done, value } = await reader.read();
      signal?.throwIfAborted();
      buffer += done
        ? decoder.decode()
        : decoder.decode(value, { stream: true });
      if (buffer.length > 1_048_576 || data.join("").length > 1_048_576)
        throw new ApiError(
          "Core sent an oversized stream event.",
          "INVALID_STREAM",
        );
      let end: number;
      while ((end = buffer.indexOf("\n")) >= 0) {
        const event = line(buffer.slice(0, end).replace(/\r$/, ""));
        buffer = buffer.slice(end + 1);
        if (event) yield event;
      }
      if (done) {
        if (buffer) {
          const event = line(buffer.replace(/\r$/, ""));
          if (event) yield event;
        }
        if (data.length) {
          const event = parseEvent(data.join("\n"), validate);
          if (event) yield event;
        }
        break;
      }
    }
  } finally {
    signal?.removeEventListener("abort", cancel);
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

export interface HttpAdapterOptions {
  baseUrl: string;
  token?: string;
  fetch?: typeof fetch;
  timeoutMs?: number;
}
export class HttpAdapter implements KozmoAdapter {
  readonly mode = "remote" as const;
  readonly baseUrl: string;
  private token: string;
  private readonly fetcher: typeof fetch;
  private readonly timeoutMs: number;
  constructor(options: HttpAdapterOptions) {
    this.baseUrl = validateBackendUrl(options.baseUrl);
    this.token = options.token ?? "";
    this.fetcher = options.fetch ?? globalThis.fetch.bind(globalThis);
    this.timeoutMs = options.timeoutMs ?? 12000;
  }
  disconnect(): void {
    this.token = "";
  }
  private headers(json = true): Headers {
    const headers = new Headers({ Accept: "application/json" });
    if (json) headers.set("Content-Type", "application/json");
    if (this.token) headers.set("Authorization", `Bearer ${this.token}`);
    return headers;
  }
  private async response(
    path: string,
    init: RequestInit,
    signal?: AbortSignal,
  ): Promise<Response> {
    try {
      const response = await this.fetcher(`${this.baseUrl}/v1${path}`, {
        ...init,
        headers: init.headers ?? this.headers(),
        credentials: "omit",
        redirect: "error",
        signal: signal ?? AbortSignal.timeout(this.timeoutMs),
      });
      if (!response.ok) {
        const messages: Record<number, string> = {
          401: "Authentication failed. Check your backend access token.",
          403: "Core denied this action. Check your account permissions.",
          404: "This Core endpoint was not found. Check the backend URL and API version.",
          409: "This item changed on the server. Reload it before trying again.",
          413: "This file is too large for the backend.",
          429: "Core is receiving too many requests. Wait a moment and retry.",
        };
        let detail: string | undefined;
        let structured: Record<string, unknown> = {};
        if (
          response.status >= 400 &&
          response.headers.get("content-type")?.includes("application/json")
        ) {
          const payload: unknown = await response.json().catch(() => undefined);
          if (
            record(payload) &&
            typeof payload.code === "string" &&
            /^[A-Z_0-9]{1,80}$/.test(payload.code) &&
            typeof payload.retryable === "boolean"
          )
            structured = payload;
          if (
            record(payload) &&
            typeof payload.error === "string" &&
            payload.error.length <= 500 &&
            (response.status < 500 || Object.keys(structured).length > 0) &&
            !/[\r\n]/.test(payload.error)
          )
            detail = payload.error;
        }
        throw new ApiError(
          detail ??
            messages[response.status] ??
            `Core returned an error (${response.status}). Try again or check the server logs.`,
          typeof structured.code === "string"
            ? structured.code
            : `HTTP_${response.status}`,
          response.status,
          typeof structured.field === "string" ? structured.field : undefined,
          typeof structured.retryable === "boolean"
            ? structured.retryable
            : true,
          typeof structured.providerId === "string"
            ? structured.providerId
            : undefined,
        );
      }
      return response;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (signal?.aborted)
        throw (
          signal.reason ?? new DOMException("Request cancelled", "AbortError")
        );
      if (error instanceof Error && error.name === "TimeoutError")
        throw new ApiError(
          "Core did not respond in time. Check that the server is running.",
          "TIMEOUT",
        );
      throw new ApiError(
        "Could not reach Core. Check the URL, network connection and backend CORS settings.",
        "NETWORK_ERROR",
      );
    }
  }
  private async request<T>(
    path: string,
    init: RequestInit = {},
    signal?: AbortSignal,
  ): Promise<T> {
    const deadline = AbortSignal.timeout(this.timeoutMs);
    const combined = signal ? AbortSignal.any([signal, deadline]) : deadline;
    try {
      const response = await this.response(path, init, combined);
      if (response.status === 204) return undefined as T;
      try {
        return (await response.json()) as T;
      } catch {
        throw new ApiError(
          "Core returned an unreadable response.",
          "INVALID_RESPONSE",
        );
      }
    } catch (error) {
      if (deadline.aborted && !signal?.aborted)
        throw new ApiError(
          "Core did not respond in time. Check that the server is running.",
          "TIMEOUT",
        );
      throw error;
    }
  }
  async listModels(signal?: AbortSignal): Promise<ModelCatalogItem[]> {
    return requireResponse(
      await this.request("/models", {}, signal),
      (v) => Array.isArray(v) && v.every(validCatalogItem),
    );
  }
  async refreshModels(signal?: AbortSignal): Promise<ModelCatalogItem[]> {
    return requireResponse(
      await this.request("/models/refresh", { method: "POST" }, signal),
      (v) => Array.isArray(v) && v.every(validCatalogItem),
    );
  }
  async getModelSettings(
    signal?: AbortSignal,
  ): Promise<WorkspaceModelSettings> {
    return requireResponse(
      await this.request("/model-settings", {}, signal),
      validModelSettings,
    );
  }
  async setModelSettings(
    settings: WorkspaceModelSettings,
    signal?: AbortSignal,
  ): Promise<WorkspaceModelSettings> {
    return requireResponse(
      await this.request(
        "/model-settings",
        { method: "PUT", body: JSON.stringify(settings) },
        signal,
      ),
      validModelSettings,
    );
  }
  async limits(signal?: AbortSignal): Promise<CoreLimits> {
    return requireResponse(
      await this.request("/limits", {}, signal),
      (v) =>
        record(v) &&
        Object.keys(CORE_LIMITS).every((k) => {
          const entry = v[k];
          return (
            record(entry) &&
            Object.keys(CORE_LIMITS[k as keyof CoreLimits]).every(
              (field) =>
                typeof entry[field] === "number" &&
                Number.isFinite(entry[field]),
            )
          );
        }),
    );
  }
  async validateProvider(
    input: ProviderConfiguration,
    signal?: AbortSignal,
  ): Promise<ProviderValidationResult> {
    return requireResponse(
      await this.request(
        "/providers/validate",
        { method: "POST", body: JSON.stringify(input) },
        signal,
      ),
      (v) =>
        record(v) &&
        v.ok === true &&
        typeof v.message === "string" &&
        typeof v.checkedAt === "string" &&
        Array.isArray(v.models) &&
        v.models.every((m) => typeof m === "string"),
    );
  }
  async reorderAgents(
    agentIds: string[],
    signal?: AbortSignal,
  ): Promise<Agent[]> {
    return requireResponse(
      await this.request(
        "/agents/reorder",
        { method: "POST", body: JSON.stringify({ agentIds }) },
        signal,
      ),
      (v) => Array.isArray(v) && v.every((a) => validResource("agents", a)),
    );
  }
  async testTarget(
    target: AgentTarget,
    signal?: AbortSignal,
  ): Promise<TargetTestResult> {
    return requireResponse(
      await this.request(
        "/targets/test",
        { method: "POST", body: JSON.stringify({ target }) },
        signal,
      ),
      (v) =>
        record(v) &&
        typeof v.ok === "boolean" &&
        typeof v.message === "string" &&
        typeof v.checkedAt === "string",
    );
  }
  async listApprovals(
    status?: Approval["status"],
    signal?: AbortSignal,
  ): Promise<Approval[]> {
    return requireResponse(
      await this.request(
        `/approvals${status ? `?status=${encodeURIComponent(status)}` : ""}`,
        {},
        signal,
      ),
      (v) =>
        Array.isArray(v) &&
        v.every((approval) => validTaskEvent({ type: "approval", approval })),
    );
  }
  async getApproval(id: string, signal?: AbortSignal): Promise<Approval> {
    return requireResponse(
      await this.request(`/approvals/${encodeURIComponent(id)}`, {}, signal),
      (approval) => validTaskEvent({ type: "approval", approval }),
    );
  }
  async browserFrame(
    agentId: string,
    signal?: AbortSignal,
  ): Promise<BrowserFrame> {
    return this.request(`/browser/${encodeURIComponent(agentId)}`, {}, signal);
  }
  async browserControl(
    agentId: string,
    action: BrowserAction | { type: "takeover" | "resume" | "close" },
    signal?: AbortSignal,
  ): Promise<void> {
    await this.request(
      `/browser/${encodeURIComponent(agentId)}`,
      { method: "POST", body: JSON.stringify(action) },
      signal,
    );
  }
  async status(signal?: AbortSignal): Promise<BackendStatus> {
    return backendStatus(await this.request("/status", {}, signal));
  }
  async listSubscriptions(
    signal?: AbortSignal,
  ): Promise<SubscriptionConnection[]> {
    const result = await this.request<unknown>("/subscriptions", {}, signal);
    if (
      !Array.isArray(result) ||
      !result.every(
        (item) =>
          record(item) &&
          ["codex", "claude", "gemini"].includes(String(item.id)) &&
          typeof item.name === "string" &&
          typeof item.installed === "boolean" &&
          ["authenticated", "required", "unknown"].includes(
            String(item.authentication),
          ) &&
          ["loginCommand", "installUrl", "docsUrl"].every(
            (key) => typeof item[key] === "string",
          ),
      )
    ) {
      throw new ApiError(
        "Core returned invalid subscription information.",
        "INVALID_RESPONSE",
      );
    }
    return result as SubscriptionConnection[];
  }
  async list<K extends ResourceName>(
    resource: K,
    signal?: AbortSignal,
  ): Promise<ResourceMap[K][]> {
    const result = await this.request<unknown>(`/${resource}`, {}, signal);
    if (
      !Array.isArray(result) ||
      !result.every((x) => validResource(resource, x))
    )
      throw new ApiError(
        "Core returned an invalid resource list.",
        "INVALID_RESPONSE",
      );
    return result as ResourceMap[K][];
  }
  async save<K extends ResourceName>(
    resource: K,
    value: ResourceMap[K],
    signal?: AbortSignal,
  ): Promise<ResourceMap[K]> {
    const result = await this.request<ResourceMap[K]>(
      `/${resource}/${encodeURIComponent(value.id)}`,
      { method: "PUT", body: JSON.stringify(value) },
      signal,
    );
    if (!validResource(resource, result))
      throw new ApiError(
        "Core returned an invalid saved resource.",
        "INVALID_RESPONSE",
      );
    return result;
  }
  async remove(
    resource: ResourceName,
    id: string,
    signal?: AbortSignal,
  ): Promise<void> {
    if (resource === "providers") return this.removeProvider(id, signal);
    await this.request(
      `/${resource}/${encodeURIComponent(id)}`,
      { method: "DELETE" },
      signal,
    );
  }
  async createConversation(
    input: NewConversation,
    signal?: AbortSignal,
  ): Promise<Conversation> {
    const result = await this.request<Conversation>(
      "/conversations",
      { method: "POST", body: JSON.stringify(input) },
      signal,
    );
    if (!validResource("conversations", result))
      throw new ApiError(
        "Core returned an invalid conversation.",
        "INVALID_RESPONSE",
      );
    return result;
  }
  async *streamMessage(
    input: SendMessageInput,
    signal?: AbortSignal,
  ): AsyncGenerator<StreamEvent> {
    const controller = new AbortController();
    const abort = () => controller.abort(signal?.reason);
    if (signal?.aborted) signal.throwIfAborted();
    signal?.addEventListener("abort", abort, { once: true });
    let timer = setTimeout(
      () =>
        controller.abort(
          new DOMException("Core stream timed out", "TimeoutError"),
        ),
      this.timeoutMs,
    );
    let finished = false;
    try {
      const headers = this.headers();
      headers.set("Accept", "text/event-stream, application/x-ndjson");
      const response = await this.response(
        `/conversations/${encodeURIComponent(input.conversationId)}/messages`,
        { method: "POST", body: JSON.stringify(input), headers },
        controller.signal,
      );
      clearTimeout(timer);
      if (!response.body)
        throw new ApiError(
          "Core returned an empty response stream.",
          "INVALID_STREAM",
        );
      const contentType = response.headers.get("content-type") ?? "";
      const format = contentType.includes("text/event-stream")
        ? "sse"
        : contentType.includes("ndjson")
          ? "ndjson"
          : null;
      if (!format)
        throw new ApiError(
          "Core must stream SSE or newline-delimited JSON.",
          "INVALID_STREAM",
        );
      timer = setTimeout(
        () =>
          controller.abort(
            new DOMException("Core stream timed out", "TimeoutError"),
          ),
        60000,
      );
      for await (const event of decodeEventStream(
        response.body,
        format,
        controller.signal,
      )) {
        clearTimeout(timer);
        timer = setTimeout(
          () =>
            controller.abort(
              new DOMException("Core stream timed out", "TimeoutError"),
            ),
          event.type === "tool" && event.activity.status === "approval_required"
            ? 300000
            : 60000,
        );
        yield event;
        if (event.type === "done" || event.type === "error") {
          finished = true;
          break;
        }
      }
      if (!finished)
        throw new ApiError(
          "The connection ended before the response finished. Retry to continue.",
          "INTERRUPTED_STREAM",
        );
    } catch (error) {
      if (
        controller.signal.reason instanceof DOMException &&
        controller.signal.reason.name === "TimeoutError"
      ) {
        throw new ApiError(
          "Core stopped responding. Retry or check the backend connection.",
          "TIMEOUT",
        );
      }
      throw error;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      controller.abort();
    }
  }
  async startTask(input: NewTask, signal?: AbortSignal): Promise<TaskRun> {
    const value = await this.request<unknown>(
      "/tasks",
      { method: "POST", body: JSON.stringify(input) },
      signal,
    );
    if (!validResource("tasks", value))
      throw new ApiError("Core returned an invalid task.", "INVALID_RESPONSE");
    return value as TaskRun;
  }
  async *watchTask(
    id: string,
    signal?: AbortSignal,
  ): AsyncGenerator<TaskEvent> {
    const controller = new AbortController();
    const combined = signal
      ? AbortSignal.any([signal, controller.signal])
      : controller.signal;
    const timer = setTimeout(
      () =>
        controller.abort(
          new DOMException(
            "Task connection timed out. Reopen the task to reconnect.",
            "TimeoutError",
          ),
        ),
      1_800_000,
    );
    try {
      const response = await this.response(
        `/tasks/${encodeURIComponent(id)}/events`,
        { headers: this.headers() },
        combined,
      );
      if (
        !response.body ||
        !response.headers.get("content-type")?.includes("text/event-stream")
      )
        throw new ApiError(
          "Core returned an invalid task stream.",
          "INVALID_STREAM",
        );
      let terminal = false;
      for await (const event of decodeEventStream(
        response.body,
        "sse",
        combined,
        validTaskEvent,
      )) {
        yield event;
        if (
          event.type === "task" &&
          ["completed", "failed", "cancelled", "interrupted"].includes(
            event.task.status,
          )
        ) {
          terminal = true;
          break;
        }
      }
      if (!terminal)
        throw new ApiError(
          "Task connection interrupted. Reopen the task to reconnect; the run continues on Core.",
          "INTERRUPTED_STREAM",
        );
    } finally {
      clearTimeout(timer);
      controller.abort();
    }
  }
  async cancelTask(id: string, signal?: AbortSignal): Promise<void> {
    await this.request(
      `/tasks/${encodeURIComponent(id)}/cancel`,
      { method: "POST" },
      signal,
    );
  }
  async retryTask(id: string, signal?: AbortSignal): Promise<TaskRun> {
    const value = await this.request<unknown>(
      `/tasks/${encodeURIComponent(id)}/retry`,
      { method: "POST" },
      signal,
    );
    if (!validResource("tasks", value))
      throw new ApiError("Core returned an invalid task.", "INVALID_RESPONSE");
    return value as TaskRun;
  }
  async testProvider(
    id: string,
    signal?: AbortSignal,
  ): Promise<{ ok: boolean; message: string }> {
    const value = await this.request<unknown>(
      `/providers/${encodeURIComponent(id)}/test`,
      { method: "POST" },
      signal,
    );
    if (
      !record(value) ||
      typeof value.ok !== "boolean" ||
      typeof value.message !== "string"
    )
      throw new ApiError(
        "Core returned an invalid connection test.",
        "INVALID_RESPONSE",
      );
    return { ok: value.ok, message: value.message };
  }
  async discoverModels(id: string, signal?: AbortSignal): Promise<string[]> {
    const value = await this.request<unknown>(
      `/providers/${encodeURIComponent(id)}/models`,
      {},
      signal,
    );
    if (
      !Array.isArray(value) ||
      !value.every((item) => typeof item === "string")
    )
      throw new ApiError(
        "Core returned an invalid model list.",
        "INVALID_RESPONSE",
      );
    return value;
  }
  async approve(
    approvalId: string,
    approved: boolean,
    signal?: AbortSignal,
  ): Promise<void> {
    await this.request(
      `/approvals/${encodeURIComponent(approvalId)}`,
      { method: "POST", body: JSON.stringify({ approved }) },
      signal,
    );
  }
  async configureProvider(
    id: string,
    configuration: ProviderConfiguration,
    signal?: AbortSignal,
  ): Promise<Provider> {
    const result = await this.request<Provider>(
      `/providers/${encodeURIComponent(id)}/configuration`,
      { method: "PUT", body: JSON.stringify(configuration) },
      signal,
    );
    if (!validResource("providers", result))
      throw new ApiError(
        "Core returned invalid provider metadata.",
        "INVALID_RESPONSE",
      );
    return result;
  }
  async removeProvider(id: string, signal?: AbortSignal): Promise<void> {
    await this.request(
      `/providers/${encodeURIComponent(id)}`,
      { method: "DELETE" },
      signal,
    );
  }
  async uploadFile(
    file: File,
    projectId?: string,
    signal?: AbortSignal,
  ): Promise<FileRecord> {
    const body = new FormData();
    body.set("file", file);
    if (projectId) body.set("projectId", projectId);
    const result = await this.request<FileRecord>(
      "/files",
      { method: "POST", body, headers: this.headers(false) },
      signal,
    );
    if (!validResource("files", result))
      throw new ApiError(
        "Core returned invalid file metadata.",
        "INVALID_RESPONSE",
      );
    return result;
  }
}

const stamp = "2026-01-01T12:00:00.000Z";
export const demoAgents: Agent[] = [
  {
    id: "kozmo",
    name: "Kozmo",
    description:
      "Your chief of staff. Coordinates your team and brings the results together.",
    avatar: "general",
    model: "demo",
    instructions:
      "Be clear, resourceful and thoughtful. Ask before taking consequential actions.",
    tools: [
      "web_search",
      "web_fetch",
      "file_read",
      "file_list",
      "file_write",
      "text_search",
      "shell_run",
    ],
    delegation: {
      enabled: true,
      agentIds: ["atlas", "ada", "muse"],
      maxDepth: 2,
      maxSteps: 8,
    },
    permissions: "ask",
    memoryEnabled: true,
    favorite: true,
  },
  {
    id: "atlas",
    name: "Atlas",
    description: "Software engineering and code review.",
    avatar: "code",
    model: "demo",
    instructions: "Review code carefully and explain technical tradeoffs.",
    tools: [
      "file_read",
      "file_list",
      "text_search",
      "file_write",
      "shell_run",
      "web_search",
      "web_fetch",
    ],
    permissions: "ask",
    memoryEnabled: true,
    favorite: true,
  },
  {
    id: "ada",
    name: "Ada",
    description: "Research and evidence synthesis.",
    avatar: "research",
    model: "demo",
    instructions:
      "Find primary sources, compare them, and say how confident you are.",
    tools: ["web_search", "web_fetch", "file_read", "file_list", "text_search"],
    permissions: "ask",
    memoryEnabled: true,
    favorite: true,
  },
  {
    id: "muse",
    name: "Muse",
    description: "Writing and editing.",
    avatar: "writing",
    model: "demo",
    instructions:
      "Write with clarity and personality. Preserve the writer’s voice.",
    tools: ["file_read", "file_list", "web_search"],
    permissions: "ask",
    memoryEnabled: true,
    favorite: false,
  },
];
function seed(): { [K in ResourceName]: ResourceMap[K][] } {
  return {
    tasks: [],
    agents: structuredClone(demoAgents),
    conversations: [
      {
        id: "demo-welcome",
        title: "Set up a project workspace",
        agentId: "kozmo",
        model: "demo",
        updatedAt: stamp,
        pinned: true,
        messages: [
          {
            id: "welcome-user",
            role: "user",
            content: "Help me set up a workspace for my next project.",
            createdAt: stamp,
          },
          {
            id: "welcome-assistant",
            role: "assistant",
            content:
              "Create a project from the sidebar, then add its instructions and assign an agent. Conversations created for that project will appear together.\n\nYou can edit the instructions later from the project page.\n\n*This is a sample conversation in demo mode. No model or tools were called.*",
            createdAt: stamp,
            status: "complete",
          },
        ],
      },
      {
        id: "demo-research",
        title: "Explore a weekend in Copenhagen",
        agentId: "ada",
        model: "demo",
        updatedAt: stamp,
        pinned: false,
        messages: [
          {
            id: "research-assistant",
            role: "assistant",
            content:
              "This sample workspace shows how a research conversation could look. Use the desktop app to research with your own models and sources.",
            createdAt: stamp,
            status: "complete",
          },
        ],
      },
      {
        id: "demo-reading",
        title: "Build a personal reading list",
        agentId: "ada",
        model: "demo",
        updatedAt: stamp,
        pinned: false,
        messages: [
          {
            id: "reading-assistant",
            role: "assistant",
            content:
              "A sample conversation for collecting the ideas you want to return to. In a connected workspace, your agent can help you organize sources and reading notes.",
            createdAt: stamp,
            status: "complete",
          },
        ],
      },
    ],
    projects: [
      {
        id: "demo-project",
        name: "A new beginning",
        description: "A sample project for your next good idea.",
        instructions: "Keep the work focused, accessible and well documented.",
        agentIds: ["kozmo", "ada"],
        fileIds: [],
        tasks: [
          {
            id: "demo-task",
            title: "Define the project goal",
            completed: false,
          },
        ],
      },
    ],
    automations: [
      {
        id: "demo-automation",
        name: "Morning reading",
        prompt:
          "Summarize the topics I am following and link to the original sources.",
        agentId: "ada",
        schedule: "0 8 * * 1-5",
        timezone: "UTC",
        enabled: false,
        runs: [],
      },
    ],
    memory: [
      {
        id: "demo-memory-1",
        title: "A little context goes a long way",
        content:
          "Sample memory: prefer concise explanations with practical examples.",
        category: "preference",
        updatedAt: stamp,
      },
      {
        id: "demo-memory-2",
        title: "Your workspace, remembered",
        content:
          "Sample memory: keep project decisions close to the work they belong to.",
        category: "project",
        updatedAt: stamp,
      },
    ],
    tools: [
      [
        "browser",
        "Live browser sessions are available in the desktop app",
        "browser",
        "ask",
      ],
      [
        "web_search",
        "Search the web and return the top results",
        "browser",
        "allow",
      ],
      [
        "web_fetch",
        "Open a web page and read its text and links",
        "browser",
        "allow",
      ],
      [
        "shell_run",
        "Run a terminal command on this computer or an SSH server",
        "terminal",
        "ask",
      ],
      ["file_read", "Read a text file in the workspace", "filesystem", "allow"],
      ["file_list", "List a workspace folder", "filesystem", "allow"],
      [
        "text_search",
        "Search a workspace file for literal text",
        "filesystem",
        "allow",
      ],
      [
        "file_write",
        "Create or replace a file in the workspace",
        "filesystem",
        "ask",
      ],
      [
        "memory_search",
        "Search only this agent’s saved memory",
        "integration",
        "allow",
      ],
    ].map(([id, description, kind, permission]) => ({
      id,
      name: id.replaceAll("_", " "),
      description,
      kind: kind as Tool["kind"],
      status: id === "browser" ? ("unavailable" as const) : ("demo" as const),
      permission: permission as Permission,
    })),
    providers: [
      {
        id: "demo",
        name: "Demo model",
        kind: "compatible",
        configured: true,
        models: ["demo"],
        availability: "available",
        reason: "Scripted playback in this browser. No provider is connected.",
      },
    ],
    files: [],
  };
}
function makeId(): string {
  return globalThis.crypto.randomUUID();
}
function checkAbort(signal?: AbortSignal): void {
  signal?.throwIfAborted();
}
function delay(ms: number, signal?: AbortSignal): Promise<void> {
  checkAbort(signal);
  return new Promise((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      reject(signal?.reason ?? new DOMException("Cancelled", "AbortError"));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", abort, { once: true });
  });
}
export interface DemoAdapterOptions {
  storage?: Pick<Storage, "getItem" | "setItem">;
  delayMs?: number;
}
export class DemoAdapter implements KozmoAdapter {
  readonly mode = "demo" as const;
  private data = seed();
  private modelSettings: WorkspaceModelSettings = { defaultModel: "demo" };
  private approvalRecords: Approval[] = [];
  private taskControllers = new Map<string, AbortController>();
  private readonly storage?: Pick<Storage, "getItem" | "setItem">;
  private readonly delayMs: number;
  private approvals = new Map<string, (approved: boolean) => void>();
  private closed = false;
  constructor(options: DemoAdapterOptions = {}) {
    this.storage = options.storage;
    this.delayMs = options.delayMs ?? 20;
    try {
      const saved: unknown = JSON.parse(
        this.storage?.getItem(DEMO_STORAGE_KEY) ?? "null",
      );
      if (record(saved) && saved.tasks === undefined) saved.tasks = [];
      // Additive website migration keeps returning visitors' bot edits and characters.
      if (record(saved) && Array.isArray(saved.agents)) {
        for (const agent of saved.agents) {
          if (!record(agent)) continue;
          if (
            agent.appearance !== undefined &&
            !validAppearance(agent.appearance)
          )
            delete agent.appearance;
          if (agent.id === "kozmo") {
            agent.delegation ??= structuredClone(demoAgents[0].delegation);
            if (agent.description === "General questions and planning.")
              agent.description = demoAgents[0].description;
          }
        }
      }
      if (
        record(saved) &&
        Object.keys(this.data).every(
          (key) =>
            Array.isArray(saved[key]) &&
            (saved[key] as unknown[]).every((x) =>
              validResource(key as ResourceName, x),
            ),
        )
      ) {
        this.data = saved as typeof this.data;
        if (validModelSettings(saved._modelSettings))
          this.modelSettings =
            saved._modelSettings as unknown as WorkspaceModelSettings;
      }
      this.data.providers = seed().providers;
      this.modelSettings = { defaultModel: "demo" };
      if (!this.data.tools.some((tool) => tool.id === "browser"))
        this.data.tools.unshift(seed().tools[0]);
      for (const c of this.data.conversations) c.modelSource ??= "override";
      this.interruptActiveTasks();
      this.persist();
    } catch {
      /* Corrupted or unavailable browser storage falls back to the explicit demo seed. */
    }
  }
  private persist(): void {
    if (this.closed) return;
    try {
      this.storage?.setItem(
        DEMO_STORAGE_KEY,
        JSON.stringify({ ...this.data, _modelSettings: this.modelSettings }),
      );
    } catch {
      /* The demo remains usable when storage is full or blocked. */
    }
  }
  disconnect(): void {
    if (this.closed) return;
    for (const task of this.data.tasks) {
      if (["queued", "running", "awaiting_approval"].includes(task.status))
        task.status = "cancelled";
    }
    this.interruptActiveTasks();
    for (const controller of this.taskControllers.values()) controller.abort();
    this.taskControllers.clear();
    for (const a of this.approvalRecords)
      if (a.status === "pending") a.status = "expired";
    for (const approve of this.approvals.values()) approve(false);
    this.approvals.clear();
    this.persist();
    this.closed = true;
  }
  private interruptActiveTasks(): void {
    const interruptActivities = (activities?: ToolActivity[]) => {
      for (const activity of activities ?? []) {
        if (
          ["started", "running", "approval_required"].includes(activity.status)
        ) {
          activity.status = "failed";
          activity.approvalId = undefined;
        }
      }
    };
    for (const task of this.data.tasks) {
      if (["queued", "running", "awaiting_approval"].includes(task.status)) {
        task.status = "interrupted";
        task.outcomeReason = "interrupted";
        task.error =
          "Scripted playback stopped when the demo was reloaded. Retry the parent task to play it again.";
        task.updatedAt = new Date().toISOString();
      }
      task.pendingApprovalId = undefined;
      interruptActivities(task.activities);
    }
    for (const conversation of this.data.conversations)
      for (const message of conversation.messages) {
        if (message.status === "streaming") message.status = "cancelled";
        interruptActivities(message.activities);
      }
  }
  async status(signal?: AbortSignal): Promise<BackendStatus> {
    checkAbort(signal);
    return {
      name: "Kozmo demo",
      version: "0.1.0",
      apiVersion: API_VERSION,
      mode: "demo",
      capabilities: ["demo", "local-editing", "tasks"],
    };
  }
  async listSubscriptions(
    signal?: AbortSignal,
  ): Promise<SubscriptionConnection[]> {
    checkAbort(signal);
    return [];
  }
  async listModels(signal?: AbortSignal): Promise<ModelCatalogItem[]> {
    checkAbort(signal);
    return [
      {
        id: "demo",
        providerId: "demo",
        label: "Demo model (scripted)",
        source: "local",
        selectionKind: "explicit-model",
        availability: "available",
        reason: "Scripted sample responses. No inference or execution.",
        checkedAt: null,
        capabilities: { temperature: false, maxOutputTokens: false },
      },
    ];
  }
  async refreshModels(signal?: AbortSignal) {
    return this.listModels(signal);
  }
  async getModelSettings(signal?: AbortSignal) {
    checkAbort(signal);
    return structuredClone(this.modelSettings);
  }
  async setModelSettings(
    settings: WorkspaceModelSettings,
    signal?: AbortSignal,
  ) {
    checkAbort(signal);
    if (!validModelSettings(settings) || settings.defaultModel !== "demo")
      throw new ApiError(
        "Use a valid model ID.",
        "INVALID_MODEL",
        422,
        "defaultModel",
        false,
      );
    this.modelSettings = { defaultModel: settings.defaultModel };
    this.persist();
    return structuredClone(this.modelSettings);
  }
  async limits(signal?: AbortSignal) {
    checkAbort(signal);
    return structuredClone(CORE_LIMITS);
  }
  async validateProvider(
    _input: ProviderConfiguration,
    signal?: AbortSignal,
  ): Promise<ProviderValidationResult> {
    checkAbort(signal);
    throw new ApiError(
      "Provider validation is available in the desktop app. This demo never calls providers or accepts credentials.",
      "DEMO_ONLY",
    );
  }
  async testProvider(
    _id: string,
    signal?: AbortSignal,
  ): Promise<{ ok: boolean; message: string }> {
    checkAbort(signal);
    throw new ApiError(
      "Provider testing is available in the desktop app. No provider was contacted.",
      "DEMO_ONLY",
    );
  }
  async discoverModels(_id: string, signal?: AbortSignal): Promise<string[]> {
    checkAbort(signal);
    throw new ApiError(
      "Provider model discovery is available in the desktop app.",
      "DEMO_ONLY",
    );
  }
  async testTarget(
    _target: AgentTarget,
    signal?: AbortSignal,
  ): Promise<TargetTestResult> {
    checkAbort(signal);
    return {
      ok: false,
      code: "DEMO_ONLY",
      message:
        "SSH and terminal connection tests are available in the desktop app. No connection was made.",
      checkedAt: new Date().toISOString(),
    };
  }
  async reorderAgents(
    agentIds: string[],
    signal?: AbortSignal,
  ): Promise<Agent[]> {
    checkAbort(signal);
    const active = this.data.agents.filter((a) => !a.archived);
    if (
      agentIds.length !== active.length ||
      new Set(agentIds).size !== agentIds.length ||
      !agentIds.every((id) => active.some((a) => a.id === id))
    )
      throw new ApiError(
        "Provide every active bot ID exactly once.",
        "INVALID_ORDER",
        422,
        "agentIds",
        false,
      );
    this.data.agents = this.data.agents.map((a) =>
      a.archived ? a : { ...a, order: agentIds.indexOf(a.id) },
    );
    this.persist();
    return structuredClone(this.data.agents);
  }
  async listApprovals(
    status?: Approval["status"],
    signal?: AbortSignal,
  ): Promise<Approval[]> {
    checkAbort(signal);
    for (const a of this.approvalRecords)
      if (
        a.status === "pending" &&
        (Date.parse(a.expiresAt) <= Date.now() || !this.approvals.has(a.id))
      )
        a.status = "expired";
    return structuredClone(
      this.approvalRecords.filter((a) => !status || a.status === status),
    );
  }
  async getApproval(id: string, signal?: AbortSignal): Promise<Approval> {
    const value = (await this.listApprovals(undefined, signal)).find(
      (a) => a.id === id,
    );
    if (!value) throw new ApiError("Approval not found.", "NOT_FOUND", 404);
    return value;
  }
  private async resolveModel(
    agentId: string,
    override?: string,
    scope: "chat" | "task" = "task",
  ) {
    const agent = this.data.agents.find((a) => a.id === agentId && !a.archived);
    if (!agent)
      throw new ApiError(
        "Choose an active bot.",
        "INVALID_AGENT",
        422,
        "agentId",
        false,
      );
    try {
      return resolveModelSelection({
        override: override === "Demo model" ? "demo" : override,
        scope,
        botModel: agent.model,
        workspaceDefault: this.modelSettings.defaultModel,
        models: await this.listModels(),
      });
    } catch (error) {
      if (error instanceof ContractError)
        throw new ApiError(
          error.message,
          error.code,
          422,
          error.field,
          error.retryable,
          error.providerId,
        );
      throw error;
    }
  }
  async startTask(input: NewTask, signal?: AbortSignal): Promise<TaskRun> {
    checkAbort(signal);
    if (!input.prompt?.trim() || input.prompt.length > 50000)
      throw new ApiError(
        "Provide a task prompt of at most 50000 characters.",
        "INVALID_TASK",
        422,
        "prompt",
        false,
      );
    const modelProvenance = await this.resolveModel(input.agentId, input.model);
    const agent = this.data.agents.find((a) => a.id === input.agentId)!;
    const now = new Date().toISOString();
    const task: TaskRun = {
      id: makeId(),
      agentId: input.agentId,
      prompt: input.prompt,
      model: modelProvenance.effectiveId,
      modelProvenance,
      target: structuredClone(agent.target ?? { kind: "local" }),
      providerId: modelProvenance.providerId,
      conversationId: input.conversationId,
      assistantMessageId: input.assistantMessageId,
      status: "queued",
      output: "",
      createdAt: now,
      updatedAt: now,
      children: [],
    };
    this.data.tasks.push(task);
    this.persist();
    const controller = new AbortController();
    this.taskControllers.set(task.id, controller);
    void this.playTask(task, agent, controller.signal);
    return structuredClone(task);
  }
  /** A local playback clock, never a model call, subprocess or network request. */
  private async playTask(
    task: TaskRun,
    agent: Agent,
    signal: AbortSignal,
    releaseController = true,
  ): Promise<void> {
    const children: TaskRun[] = [];
    const update = (
      item: TaskRun,
      status: TaskRun["status"],
      output = item.output,
    ) => {
      item.status = status;
      item.output = output;
      item.updatedAt = new Date().toISOString();
      this.persist();
    };
    try {
      update(task, "running");
      await delay(this.delayMs * 25, signal);
      const eligible = agent.delegation?.enabled
        ? this.data.agents
            .filter(
              (a) =>
                !a.archived &&
                a.id !== agent.id &&
                agent.delegation!.agentIds.includes(a.id),
            )
            .slice(0, 3)
        : [];
      const assignments: Record<string, [string, string]> = {
        atlas: [
          "Outline implementation and checks",
          "Implementation outline: build one useful flow, add explicit error handling, and check the result at desktop and phone widths. No code was executed.",
        ],
        ada: [
          "Compare the research and flag open questions",
          "Research outline: compare primary sources, keep links beside each claim, and flag assumptions before making a decision. No sources were fetched.",
        ],
        muse: [
          "Draft the launch message",
          "Launch draft: Meet your new workspace. Bring your ideas, give each bot a clear job, and keep the next step close to the work. This is a sample draft.",
        ],
      };
      for (const specialist of eligible) {
        const now = new Date().toISOString();
        const child: TaskRun = {
          id: makeId(),
          parentId: task.id,
          agentId: specialist.id,
          model: task.model,
          modelProvenance: task.modelProvenance,
          providerId: task.providerId,
          target: structuredClone(specialist.target ?? { kind: "local" }),
          prompt: `Scripted: ${assignments[specialist.id]?.[0] ?? "Prepare a specialist outline"}`,
          status: "queued",
          output: "",
          children: [],
          createdAt: now,
          updatedAt: now,
        };
        children.push(child);
        task.children.push(child.id);
        this.data.tasks.push(child);
      }
      if (children.length) {
        task.activities = [
          {
            id: makeId(),
            name: "delegate_task",
            status: "running",
            description: `Scripted handoff to ${eligible.map((a) => a.name).join(", ")}. No bots or models are called.`,
          },
        ];
        this.persist();
        await delay(this.delayMs * 25, signal);
        for (const child of children) update(child, "running");
        for (const child of children) {
          await delay(this.delayMs * 40, signal);
          update(
            child,
            "completed",
            `${assignments[child.agentId]?.[1] ?? "Specialist outline prepared for review."}\n\n*Scripted demo result. No model or tools were called.*`,
          );
        }
        task.activities[0].status = "completed";
      } else {
        await delay(this.delayMs * 40, signal);
      }
      checkAbort(signal);
      update(
        task,
        "completed",
        children.length
          ? `## Scripted team summary\n\n${children.map((child) => `**${eligible.find((a) => a.id === child.agentId)!.name}**\n\n${child.output.split("\n\n")[0]}`).join("\n\n")}\n\nKozmo brings these sample contributions together: confirm the goal, review the evidence, build the first flow, then refine the launch draft.\n\n*Demo response: delegation and results are scripted. No model, network request or command was run.*`
          : `## Scripted task result\n\nA sample outline: clarify the goal, identify the smallest useful next step, and review the result.\n\n*Demo response: no model, network request or command was run.*`,
      );
    } catch (error) {
      const status = signal.aborted ? "cancelled" : "failed";
      for (const child of children)
        if (["queued", "running"].includes(child.status)) update(child, status);
      for (const activity of task.activities ?? [])
        if (activity.status === "running") activity.status = "failed";
      if (!signal.aborted)
        task.error =
          error instanceof Error ? error.message : "Scripted playback failed.";
      update(task, status);
    } finally {
      if (releaseController) this.taskControllers.delete(task.id);
    }
  }
  async *watchTask(
    id: string,
    signal?: AbortSignal,
  ): AsyncGenerator<TaskEvent> {
    while (true) {
      checkAbort(signal);
      const task = this.data.tasks.find((t) => t.id === id);
      if (!task) throw new ApiError("Task not found.", "NOT_FOUND", 404);
      yield { type: "task", task: structuredClone(task) };
      if (
        ["completed", "failed", "cancelled", "interrupted"].includes(
          task.status,
        )
      )
        return;
      await delay(Math.max(1, this.delayMs), signal);
    }
  }
  async cancelTask(id: string, signal?: AbortSignal) {
    checkAbort(signal);
    const task = this.data.tasks.find((t) => t.id === id);
    if (!task) throw new ApiError("Task not found.", "NOT_FOUND", 404);
    const root = task.parentId ?? task.id;
    this.taskControllers.get(root)?.abort();
    for (const item of this.data.tasks) {
      if (
        (item.id === root || item.parentId === root) &&
        ["queued", "running", "awaiting_approval"].includes(item.status)
      ) {
        item.status = "cancelled";
        item.outcomeReason = "stopped";
        item.pendingApprovalId = undefined;
        item.updatedAt = new Date().toISOString();
      }
    }
    this.persist();
  }
  async retryTask(id: string, signal?: AbortSignal) {
    const task = this.data.tasks.find((t) => t.id === id);
    if (!task) throw new ApiError("Task not found.", "NOT_FOUND", 404);
    if (
      task.parentId ||
      !["completed", "failed", "cancelled", "interrupted"].includes(task.status)
    )
      throw new ApiError("Retry a terminal root task.", "TASK_CONFLICT", 409);
    return this.startTask({ ...task, model: task.model }, signal);
  }
  async list<K extends ResourceName>(
    resource: K,
    signal?: AbortSignal,
  ): Promise<ResourceMap[K][]> {
    checkAbort(signal);
    return structuredClone(this.data[resource]);
  }
  async save<K extends ResourceName>(
    resource: K,
    value: ResourceMap[K],
    signal?: AbortSignal,
  ): Promise<ResourceMap[K]> {
    checkAbort(signal);
    value = structuredClone(value);
    if (!value.id)
      throw new ApiError(
        "This item needs an ID before it can be saved.",
        "INVALID_INPUT",
      );
    if (!validResource(resource, value))
      throw new ApiError("Invalid workspace record.", "INVALID_INPUT", 422);
    if (resource === "memory") {
      const memory = value as ResourceMap["memory"];
      if (
        !memory.title.trim() ||
        memory.title.length > CORE_LIMITS.memoryTitle.maxLength ||
        !memory.content.trim() ||
        memory.content.length > CORE_LIMITS.memoryContent.maxLength
      )
        throw new ApiError(
          "Use a memory title up to 200 characters and content up to 5000 characters.",
          "INVALID_MEMORY",
          422,
          "content",
          false,
        );
      const legacy = this.data.memory.some(
        (m) => m.id === memory.id && !m.agentId,
      );
      if (
        !(legacy && memory.agentId === undefined) &&
        !this.data.agents.some((a) => a.id === memory.agentId && !a.archived)
      )
        throw new ApiError(
          "Choose an active bot to own this memory.",
          "MEMORY_OWNER_REQUIRED",
          422,
          "agentId",
          false,
        );
    }
    if (resource === "conversations")
      (value as Conversation).modelSource ??= "override";
    if (
      resource === "agents" &&
      !this.data.agents.some((a) => a.id === value.id) &&
      (value as Agent).order === undefined
    )
      (value as Agent).order =
        Math.max(
          -1,
          ...this.data.agents
            .filter((a) => !a.archived)
            .map((a) => a.order ?? 0),
        ) + 1;
    const items = this.data[resource] as ResourceMap[K][];
    const index = items.findIndex((item) => item.id === value.id);
    if (index >= 0) items[index] = structuredClone(value);
    else items.push(structuredClone(value));
    this.persist();
    return structuredClone(value);
  }
  async remove(
    resource: ResourceName,
    id: string,
    signal?: AbortSignal,
  ): Promise<void> {
    checkAbort(signal);
    if (resource === "providers") return this.removeProvider(id, signal);
    const items: { id: string }[] = this.data[resource];
    const index = items.findIndex((item) => item.id === id);
    if (index >= 0) items.splice(index, 1);
    this.persist();
  }
  async createConversation(
    input: NewConversation,
    signal?: AbortSignal,
  ): Promise<Conversation> {
    checkAbort(signal);
    const conversation: Conversation = {
      ...input,
      modelSource: input.modelSource ?? "override",
      id: makeId(),
      updatedAt: new Date().toISOString(),
      pinned: false,
      messages: [],
    };
    this.data.conversations.unshift(conversation);
    this.persist();
    return structuredClone(conversation);
  }
  async *streamMessage(
    input: SendMessageInput,
    signal?: AbortSignal,
  ): AsyncGenerator<StreamEvent> {
    checkAbort(signal);
    const conversation = this.data.conversations.find(
      (c) => c.id === input.conversationId,
    );
    if (!conversation)
      throw new ApiError(
        "This conversation was not found. Start a new conversation.",
        "NOT_FOUND",
      );
    const source = input.modelSource ?? conversation.modelSource ?? "override";
    const modelProvenance = await this.resolveModel(
      conversation.agentId,
      source === "bot" ? undefined : input.model || conversation.model,
      "chat",
    );
    conversation.model = modelProvenance.effectiveId;
    conversation.modelSource = source;
    const messageId = makeId();
    if (input.regenerate && conversation.messages.at(-1)?.role === "assistant")
      conversation.messages.pop();
    if (!input.regenerate)
      conversation.messages.push({
        id: makeId(),
        role: "user",
        content: input.content,
        attachments: input.attachments,
        createdAt: new Date().toISOString(),
      });
    const assistant: Conversation["messages"][number] = {
      id: messageId,
      modelProvenance,
      role: "assistant",
      content: "",
      status: "streaming",
      createdAt: new Date().toISOString(),
    };
    conversation.messages.push(assistant);
    conversation.updatedAt = new Date().toISOString();
    this.persist();
    let chatTask: TaskRun | undefined;
    if (input.agentMode) {
      const now = new Date().toISOString();
      const agent = this.data.agents.find(
        (a) => a.id === conversation.agentId,
      )!;
      chatTask = {
        id: makeId(),
        agentId: agent.id,
        prompt: input.content,
        model: modelProvenance.effectiveId,
        modelProvenance,
        conversationId: conversation.id,
        assistantMessageId: messageId,
        target: structuredClone(agent.target ?? { kind: "local" }),
        status: "running",
        output: "",
        createdAt: now,
        updatedAt: now,
        children: [],
      };
      this.data.tasks.push(chatTask);
      assistant.taskId = chatTask.id;
      const controller = new AbortController();
      this.taskControllers.set(chatTask.id, controller);
      signal = signal
        ? AbortSignal.any([signal, controller.signal])
        : controller.signal;
      this.persist();
    }
    const record = (activity: ToolActivity) => {
      assistant.activities = [
        ...(assistant.activities ?? []).filter(
          (item) => item.id !== activity.id,
        ),
        activity,
      ];
      if (chatTask) chatTask.activities = structuredClone(assistant.activities);
      this.persist();
    };
    let completed = false;
    let playback: Promise<void> | undefined;
    try {
      yield { type: "start", messageId, modelProvenance, taskId: chatTask?.id };
      let response = demoResponse(input.content);
      const agent = this.data.agents.find((a) => a.id === conversation.agentId);
      const delegating =
        input.agentMode &&
        chatTask &&
        agent?.delegation?.enabled &&
        /\b(delegat\w*|team|coordinate|plan|project|launch|atlas|ada|muse)\b/i.test(
          input.content,
        );
      if (delegating && chatTask && agent) {
        playback = this.playTask(
          chatTask,
          agent,
          signal ?? new AbortController().signal,
          false,
        );
        let previous = "";
        for await (const event of this.watchTask(chatTask.id, signal)) {
          if (event.type !== "task") continue;
          const current = JSON.stringify(event.task.activities);
          if (current !== previous) {
            for (const activity of event.task.activities ?? []) {
              record(activity);
              yield { type: "tool", activity };
            }
            previous = current;
          }
          if (event.task.status === "completed") response = event.task.output;
          else if (
            ["cancelled", "failed", "interrupted"].includes(event.task.status)
          )
            response =
              "Scripted playback stopped. No model or tools were called. Retry the parent task in Tasks.";
        }
        await playback;
        checkAbort(signal);
        // The turn remains cancellable while its scripted summary streams.
        if (chatTask.status === "completed") {
          chatTask.status = "running";
          this.persist();
        }
      }
      if (
        !delegating &&
        input.agentMode &&
        agent?.tools.some((t) => t.startsWith("web_")) &&
        !/\b(terminal|execute|delete|run|command)\b/i.test(input.content)
      ) {
        // Scripted agent trace: shows the real event sequence without calling the network.
        const query = input.content.replace(/\s+/g, " ").trim().slice(0, 80);
        const steps: [string, string][] = [
          ["web_search", query],
          [
            "web_fetch",
            "https://en.wikipedia.org/wiki/Special:Search?search=" +
              encodeURIComponent(query.split(" ").slice(0, 4).join(" ")),
          ],
        ];
        for (const [name, description] of steps) {
          const id = makeId();
          record({ id, name, status: "running", description });
          yield {
            type: "tool",
            activity: { id, name, status: "running", description },
          };
          await delay(this.delayMs * 70, signal);
          record({ id, name, status: "completed", description });
          yield {
            type: "tool",
            activity: { id, name, status: "completed", description },
          };
        }
        response = demoAgentResponse(query);
      }
      if (
        !delegating &&
        input.agentMode &&
        /\b(terminal|execute|delete|run code|run|command)\b/i.test(
          input.content,
        ) &&
        agent?.tools.includes("shell_run")
      ) {
        const approvalId = makeId();
        const activity = {
          id: makeId(),
          name: "shell_run",
          status: "approval_required" as const,
          description: "demo $ ls -la ~/projects   (not executed in the demo)",
          approvalId,
        };
        const approval: Approval = {
          id: approvalId,
          taskId: chatTask?.id ?? messageId,
          assistantMessageId: messageId,
          conversationId: conversation.id,
          agentId: conversation.agentId,
          agentName: agent?.name,
          target: structuredClone(agent?.target ?? { kind: "local" }),
          createdAt: new Date().toISOString(),
          tool: "shell_run",
          payload: { command: "ls -la ~/projects" },
          expiresAt: new Date(Date.now() + 300000).toISOString(),
          status: "pending",
        };
        this.approvalRecords.push(approval);
        if (chatTask) {
          chatTask.status = "awaiting_approval";
          chatTask.pendingApprovalId = approval.id;
        }
        let accept: ((value: boolean) => void) | undefined;
        const approved = new Promise<boolean>((resolve) => {
          accept = resolve;
          this.approvals.set(approvalId, resolve);
        });
        const abort = () => {
          approval.status = "expired";
          accept?.(false);
        };
        signal?.addEventListener("abort", abort, { once: true });
        const timer = setTimeout(abort, 300000);
        try {
          record(activity);
          yield { type: "tool", activity };
          const allowed = await approved;
          checkAbort(signal);
          record({
            ...activity,
            status: allowed ? "completed" : "failed",
            description: allowed
              ? "demo $ ls -la ~/projects   (approved, nothing ran in the demo)"
              : "demo $ ls -la ~/projects   (declined, nothing ran)",
          });
          yield {
            type: "tool",
            activity: {
              ...activity,
              status: allowed ? "completed" : "failed",
              description: allowed
                ? "demo $ ls -la ~/projects   (approved, nothing ran in the demo)"
                : "demo $ ls -la ~/projects   (declined, nothing ran)",
            },
          };
          if (chatTask) {
            chatTask.status = "running";
            chatTask.pendingApprovalId = undefined;
            if (!allowed)
              chatTask.outcomeReason =
                approval.status === "expired" ? "expired" : "declined";
          }
          if (!allowed)
            response =
              "The demo action was declined. Nothing was executed. You remain in control of the tools your agents can use.\n\n*Demo response: no model or backend was called.*";
        } finally {
          clearTimeout(timer);
          signal?.removeEventListener("abort", abort);
          if (approval.status === "pending") approval.status = "expired";
          this.approvals.delete(approvalId);
        }
      }
      yield {
        type: "progress",
        completed: 0,
        total: 1,
        label: "Preparing a demo response",
      };
      const chunks = response.match(/.{1,9}(?:\s|$)|.{1,9}/gs) ?? [];
      for (const text of chunks) {
        await delay(this.delayMs, signal);
        assistant.content += text;
        yield { type: "delta", text };
      }
      assistant.status = "complete";
      if (chatTask) {
        chatTask.output = assistant.content;
        chatTask.status = "completed";
        chatTask.updatedAt = new Date().toISOString();
      }
      completed = true;
      yield {
        type: "progress",
        completed: 1,
        total: 1,
        label: "Demo response complete",
      };
      yield { type: "done", messageId, modelProvenance, taskId: chatTask?.id };
    } finally {
      if (playback) await playback;
      if (chatTask) this.taskControllers.delete(chatTask.id);
      if (!completed) {
        for (const activity of assistant.activities ?? []) {
          if (
            ["running", "started", "approval_required"].includes(
              activity.status,
            )
          ) {
            activity.status = "failed";
            delete activity.approvalId;
          }
        }
        if (chatTask)
          chatTask.activities = structuredClone(assistant.activities);
      }
      if (!completed) {
        if (assistant.status === "streaming")
          assistant.status = signal?.aborted ? "cancelled" : "failed";
        if (chatTask && chatTask.status !== "interrupted") {
          chatTask.status = signal?.aborted ? "cancelled" : "failed";
          chatTask.pendingApprovalId = undefined;
          chatTask.outcomeReason = signal?.aborted ? "stopped" : undefined;
        }
      }
      this.persist();
    }
  }
  async approve(
    approvalId: string,
    approved: boolean,
    signal?: AbortSignal,
  ): Promise<void> {
    checkAbort(signal);
    const resolve = this.approvals.get(approvalId);
    const pending = this.approvalRecords.find((a) => a.id === approvalId);
    if (
      !resolve ||
      !pending ||
      pending.status !== "pending" ||
      Date.parse(pending.expiresAt) <= Date.now()
    )
      throw new ApiError(
        "This approval is no longer pending.",
        "APPROVAL_EXPIRED",
      );
    const approval = this.approvalRecords.find((a) => a.id === approvalId);
    if (approval) {
      approval.status = approved ? "approved" : "denied";
      approval.decidedAt = new Date().toISOString();
    }
    this.approvals.delete(approvalId);
    resolve(approved);
  }
  async configureProvider(
    _id: string,
    _configuration: ProviderConfiguration,
    signal?: AbortSignal,
  ): Promise<Provider> {
    checkAbort(signal);
    throw new ApiError(
      "Provider setup is available in the desktop app. This demo never stores API keys.",
      "DEMO_ONLY",
    );
  }
  async removeProvider(id: string, signal?: AbortSignal): Promise<void> {
    checkAbort(signal);
    this.data.providers = this.data.providers.filter((p) => p.id !== id);
    this.persist();
  }
  async uploadFile(
    file: File,
    projectId?: string,
    signal?: AbortSignal,
  ): Promise<FileRecord> {
    checkAbort(signal);
    const value: FileRecord = {
      id: makeId(),
      name: file.name,
      size: file.size,
      mimeType: file.type,
      createdAt: new Date().toISOString(),
      projectId,
    };
    this.data.files.push(value);
    this.persist();
    return structuredClone(value);
  }
}
function demoAgentResponse(query: string): string {
  return `## Scripted search example\n\nFor **${query}**, the desktop app would search the web, open relevant pages, compare their evidence and cite the original URLs.\n\nThe activity above plays that sequence without fetching any pages. It contains no real search results.\n\n*Demo response: the search and page read above are scripted. No model, network request, or command was run.*`;
}
function demoResponse(content: string): string {
  if (/\b(terminal|execute|run|command|deploy|server|vps)\b/i.test(content))
    return "In a connected workspace, the approved command would run on this computer or on the agent’s SSH server, and I would read its output before answering. Each command waits for your approval first.\n\n*Demo response: nothing was executed. No model, network request, or command was run.*";
  const suffix =
    "\n\n*Demo response. No model or backend was called. Use the desktop app to connect your own account.*";
  if (/\b(code|build|function|typescript|python|app)\b/i.test(content)) {
    return (
      "A good place to start is a small, clear contract. Here’s a TypeScript example you can build on:\n\n```typescript\ninterface Project {\n  name: string;\n  goal: string;\n}\n\nfunction nextStep(project: Project): string {\n  return `Define the first milestone for ${project.name}.`;\n}\n```\n\nKeep the first milestone focused: one useful flow, explicit error handling, and a way to verify it." +
      suffix
    );
  }
  if (/\b(research|read|summari[sz]e|learn)\b/i.test(content)) {
    return (
      "Start by writing the question you need to answer. Save the original source links beside your notes, then compare what each source supports.\n\nThis demo has not searched for sources. Live browser tools are available in the desktop app." +
      suffix
    );
  }
  return (
    "You can try creating a bot from the sidebar. Set its name, character and instructions, then start a conversation with it.\n\nAsk Kozmo to plan a project with the team to see scripted delegation to Atlas, Ada and Muse.\n\nYour demo changes are saved in this browser when local storage is available." +
    suffix
  );
}
