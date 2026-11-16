export * from "./models";
import type {
  ModelCatalogItem,
  WorkspaceModelSettings,
  ResolvedModel,
  RecoverableError,
  CoreLimits,
} from "./models";
/** Kozmo Core v1 integration contract. The Core implementation is a separate service. */
export type Id = string;
export type AdapterMode = "demo" | "remote";
export type Permission = "ask" | "allow" | "deny";
export type ProviderKind =
  "openai" | "anthropic" | "google" | "ollama" | "compatible";

export interface BackendStatus {
  name: string;
  version: string;
  apiVersion: number;
  mode: AdapterMode;
  capabilities: string[];
}
/** Where an agent's terminal commands run: this computer, or a server reached with the user's SSH keys. */
export type AgentTarget =
  | { kind: "local" }
  | {
      kind: "ssh";
      host: string;
      user?: string;
      port?: number;
      directory?: string;
      label?: string;
    };
export interface Agent {
  id: Id;
  name: string;
  description: string;
  avatar: string;
  appearance?: {
    color: string;
    shape: "nomi" | "round" | "square";
    eyes: "general" | "research" | "code" | "writing";
    accessory: "none" | "crown" | "spark";
    image?: string;
  };
  model: string;
  instructions: string;
  tools: string[];
  permissions: Permission;
  memoryEnabled: boolean;
  favorite: boolean;
  greeting?: string;
  starters?: string[];
  identity?: string;
  personality?: string;
  generation?: { temperature?: number; maxOutputTokens?: number };
  archived?: boolean;
  order?: number;
  delegation?: {
    enabled: boolean;
    agentIds: Id[];
    maxDepth?: number;
    maxSteps?: number;
  };
  target?: AgentTarget;
}
export interface Attachment {
  id: Id;
  name: string;
  size: number;
  mimeType: string;
}
export interface Message {
  id: Id;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  attachments?: Attachment[];
  status?: "streaming" | "complete" | "failed" | "cancelled";
  /** Tool actions the agent took while writing this reply, kept so the conversation shows them later. */
  activities?: ToolActivity[];
  modelProvenance?: ResolvedModel;
  taskId?: Id;
  error?: RecoverableError;
}
export type ConversationModelSource = "bot" | "override";
export interface Conversation {
  id: Id;
  title: string;
  agentId: Id;
  model: string;
  /** Missing on older clients/records means override. */
  modelSource?: ConversationModelSource;
  updatedAt: string;
  pinned: boolean;
  projectId?: Id;
  messages: Message[];
}
export interface Project {
  id: Id;
  name: string;
  description: string;
  instructions: string;
  agentIds: Id[];
  fileIds: Id[];
  tasks: { id: Id; title: string; completed: boolean }[];
}
export interface Automation {
  id: Id;
  name: string;
  prompt: string;
  agentId: Id;
  schedule: string;
  timezone: string;
  enabled: boolean;
  lastRun?: string;
  runs: {
    id: Id;
    startedAt: string;
    status: "completed" | "failed" | "running";
    summary: string;
  }[];
}
export interface Memory {
  agentId?: Id;
  id: Id;
  title: string;
  content: string;
  category: "preference" | "project" | "context";
  updatedAt: string;
}
export interface Tool {
  id: Id;
  name: string;
  description: string;
  kind: "terminal" | "filesystem" | "browser" | "code" | "integration";
  status: "available" | "unavailable" | "demo";
  permission: Permission;
}
export interface Provider {
  id: Id;
  name: string;
  kind: ProviderKind;
  baseUrl?: string;
  configured: boolean;
  /** Enabled model IDs, including manually configured IDs. Discovery never edits this selection. */
  models: string[];
  /** Discovered suggestions; these are only enabled by an explicit configuration save. */
  discoveredModels?: string[];
  source?: "subscription" | "api";
  cli?: "codex" | "claude" | "gemini";
  availability?: import("./models").ModelAvailability;
  reason?: string;
  checkedAt?: string;
}
export interface SubscriptionConnection {
  id: "codex" | "claude" | "gemini";
  name: string;
  installed: boolean;
  authentication: "authenticated" | "required" | "unknown";
  loginCommand: string;
  installUrl: string;
  docsUrl: string;
}
/** Provider credentials are passed to Core, never persisted by the frontend adapter. */
export interface ProviderConfiguration {
  name?: string;
  kind: ProviderKind;
  baseUrl?: string;
  apiKey?: string;
  models?: string[];
}
export interface FileRecord extends Attachment {
  createdAt: string;
  projectId?: Id;
}
export interface ToolActivity {
  id: Id;
  name: string;
  status: "started" | "running" | "completed" | "approval_required" | "failed";
  description: string;
  approvalId?: Id;
}
export type StreamEvent =
  | {
      type: "start";
      messageId: Id;
      taskId?: Id;
      modelProvenance?: ResolvedModel;
    }
  | { type: "delta"; text: string }
  /** Replace the streamed text so far, e.g. when an agent turns a draft into a tool call. */
  | { type: "replace"; text: string }
  | { type: "tool"; activity: ToolActivity }
  | { type: "progress"; completed: number; total: number; label: string }
  | {
      type: "done";
      messageId: Id;
      taskId?: Id;
      modelProvenance?: ResolvedModel;
    }
  | {
      type: "error";
      message: string;
      code?: string;
      field?: string;
      retryable?: boolean;
      providerId?: string;
    };
export interface SendMessageInput {
  conversationId: Id;
  content: string;
  agentId: Id;
  model: string;
  modelSource?: ConversationModelSource;
  attachments?: Attachment[];
  regenerate?: boolean;
  /** Run the agent's tool loop (web, terminal, files, memory) instead of a plain chat reply. */
  agentMode?: boolean;
}
export interface NewConversation {
  modelSource?: ConversationModelSource;
  title: string;
  agentId: Id;
  model: string;
  projectId?: Id;
}
export interface ResourceMap {
  tasks: TaskRun;
  agents: Agent;
  conversations: Conversation;
  projects: Project;
  automations: Automation;
  memory: Memory;
  tools: Tool;
  providers: Provider;
  files: FileRecord;
}
export type ResourceName = keyof ResourceMap;
export interface KozmoAdapter {
  readonly mode: AdapterMode;
  status(signal?: AbortSignal): Promise<BackendStatus>;
  listModels?(signal?: AbortSignal): Promise<ModelCatalogItem[]>;
  refreshModels?(signal?: AbortSignal): Promise<ModelCatalogItem[]>;
  getModelSettings?(signal?: AbortSignal): Promise<WorkspaceModelSettings>;
  setModelSettings?(
    settings: WorkspaceModelSettings,
    signal?: AbortSignal,
  ): Promise<WorkspaceModelSettings>;
  limits?(signal?: AbortSignal): Promise<CoreLimits>;
  validateProvider?(
    input: ProviderConfiguration,
    signal?: AbortSignal,
  ): Promise<ProviderValidationResult>;
  reorderAgents?(agentIds: Id[], signal?: AbortSignal): Promise<Agent[]>;
  testTarget?(
    target: AgentTarget,
    signal?: AbortSignal,
  ): Promise<TargetTestResult>;
  listApprovals?(
    status?: Approval["status"],
    signal?: AbortSignal,
  ): Promise<Approval[]>;
  getApproval?(id: Id, signal?: AbortSignal): Promise<Approval>;
  listSubscriptions?(signal?: AbortSignal): Promise<SubscriptionConnection[]>;
  list<K extends ResourceName>(
    resource: K,
    signal?: AbortSignal,
  ): Promise<ResourceMap[K][]>;
  save<K extends ResourceName>(
    resource: K,
    value: ResourceMap[K],
    signal?: AbortSignal,
  ): Promise<ResourceMap[K]>;
  remove(resource: ResourceName, id: Id, signal?: AbortSignal): Promise<void>;
  createConversation(
    input: NewConversation,
    signal?: AbortSignal,
  ): Promise<Conversation>;
  streamMessage(
    input: SendMessageInput,
    signal?: AbortSignal,
  ): AsyncGenerator<StreamEvent>;
  approve(
    approvalId: Id,
    approved: boolean,
    signal?: AbortSignal,
  ): Promise<void>;
  configureProvider(
    id: Id,
    configuration: ProviderConfiguration,
    signal?: AbortSignal,
  ): Promise<Provider>;
  removeProvider(id: Id, signal?: AbortSignal): Promise<void>;
  uploadFile(
    file: File,
    projectId?: Id,
    signal?: AbortSignal,
  ): Promise<FileRecord>;
  startTask?(input: NewTask, signal?: AbortSignal): Promise<TaskRun>;
  watchTask?(id: Id, signal?: AbortSignal): AsyncGenerator<TaskEvent>;
  cancelTask?(id: Id, signal?: AbortSignal): Promise<void>;
  retryTask?(id: Id, signal?: AbortSignal): Promise<TaskRun>;
  testProvider?(
    id: Id,
    signal?: AbortSignal,
  ): Promise<{ ok: boolean; message: string }>;
  discoverModels?(id: Id, signal?: AbortSignal): Promise<string[]>;
  browserFrame?(agentId: Id, signal?: AbortSignal): Promise<BrowserFrame>;
  browserControl?(
    agentId: Id,
    action: BrowserAction | { type: "takeover" | "resume" | "close" },
    signal?: AbortSignal,
  ): Promise<void>;
  disconnect(): void;
}

export interface TaskRun {
  id: Id;
  parentId?: Id;
  conversationId?: Id;
  assistantMessageId?: Id;
  modelProvenance?: ResolvedModel;
  target?: AgentTarget;
  errorCode?: string;
  retryable?: boolean;
  providerId?: string;
  outcomeReason?: "declined" | "expired" | "stopped" | "interrupted";
  agentId: Id;
  prompt: string;
  model: string;
  status:
    | "queued"
    | "running"
    | "awaiting_approval"
    | "completed"
    | "failed"
    | "cancelled"
    | "interrupted";
  pendingApprovalId?: Id;
  output: string;
  error?: string;
  createdAt: string;
  updatedAt: string;
  children: Id[];
  activities?: ToolActivity[];
}
export interface NewTask {
  agentId: Id;
  prompt: string;
  model?: string;
  conversationId?: Id;
  assistantMessageId?: Id;
}
export interface Approval {
  id: Id;
  taskId: Id;
  parentTaskId?: Id;
  conversationId?: Id;
  assistantMessageId?: Id;
  agentId?: Id;
  agentName?: string;
  target?: AgentTarget;
  createdAt?: string;
  decidedAt?: string;
  tool: string;
  payload: Record<string, string>;
  expiresAt: string;
  status: "pending" | "approved" | "denied" | "expired";
}
export type TaskEvent =
  | { type: "task"; task: TaskRun }
  | { type: "delta"; text: string }
  | { type: "approval"; approval: Approval }
  | { type: "tool"; activity: ToolActivity };

export interface BrowserFrame {
  url: string;
  title: string;
  image: string;
  width: number;
  height: number;
  controlled: boolean;
}
export type BrowserAction =
  | { type: "navigate"; url: string }
  | { type: "click"; x: number; y: number }
  | { type: "type"; text: string }
  | { type: "key"; key: string }
  | { type: "scroll"; delta: number }
  | { type: "read" };

/** Draft discovery never persists credentials; model IDs are raw, ready for configureProvider. */
export interface ProviderValidationResult {
  ok: true;
  message: string;
  models: string[];
  checkedAt: string;
}
export interface TargetTestResult {
  ok: boolean;
  message: string;
  checkedAt: string;
  code?: string;
}
