/** Safe, recoverable errors shared by model resolution, Core and adapters. */
export interface RecoverableError {
  code: string;
  message: string;
  field?: string;
  retryable: boolean;
  providerId?: string;
}
export class ContractError extends Error implements RecoverableError {
  constructor(
    message: string,
    readonly code: string,
    readonly field?: string,
    readonly retryable = true,
    readonly providerId?: string,
  ) {
    super(message);
  }
}
export type ModelAvailability =
  | "available"
  | "sign-in-required"
  | "unverified"
  | "offline"
  | "not-configured"
  | "missing"
  | "checking";
export interface ModelCatalogItem {
  id: string;
  providerId: string;
  label: string;
  source: "subscription" | "api" | "local";
  selectionKind: "explicit-model" | "cli-default";
  availability: ModelAvailability;
  reason: string;
  checkedAt: string | null;
  capabilities?: { temperature: boolean; maxOutputTokens: boolean };
  parameterLimits?: {
    temperature?: { min: number; max: number };
    maxOutputTokens?: { min: number; max: number };
  };
}
export interface WorkspaceModelSettings {
  /** Empty means unchosen. Catalog resolution initializes it from a verified available connection. */
  defaultModel: string;
}
export interface ResolvedModel {
  /** The requested selection; /default records CLI default, not an invented concrete model. */
  requestedId: string;
  effectiveId: string;
  inheritedFrom: "chat" | "task" | "bot" | "workspace";
  providerId: string;
}
export const CORE_LIMITS = {
  temperature: { min: 0, max: 2 },
  maxOutputTokens: { min: 1, max: 32000 },
  delegationDepth: { min: 1, max: 3, default: 2 },
  delegationSteps: { min: 1, max: 12, default: 8 },
  greeting: { maxLength: 2000 },
  starters: { maxItems: 4, maxLength: 2000 },
  memoryTitle: { maxLength: 200 },
  memoryContent: { maxLength: 5000 },
} as const;
export type CoreLimits = typeof CORE_LIMITS;
/** Namespaced IDs may include slashes (compatible model repos), never flags, whitespace or shell syntax. */
export function validModelId(id: unknown): id is string {
  if (typeof id !== "string") return false;
  const slash = id.indexOf("/");
  return (
    slash > 0 &&
    /^[a-z][a-z0-9_-]{0,63}$/.test(id.slice(0, slash)) &&
    validModelName(id.slice(slash + 1))
  );
}
export function validModelName(name: unknown): name is string {
  return (
    typeof name === "string" &&
    name.length <= 180 &&
    /^[A-Za-z0-9][A-Za-z0-9._:@+-]*(?:\/[A-Za-z0-9][A-Za-z0-9._:@+-]*)*$/.test(
      name,
    )
  );
}
/** The single selection hierarchy for chat, tasks and delegated bots. Unverified selections can be attempted deliberately. */
export function resolveModelSelection(input: {
  override?: string;
  scope?: "chat" | "task";
  botModel: string;
  workspaceDefault: string;
  models: ModelCatalogItem[];
}): ResolvedModel {
  const id = input.override || input.botModel || input.workspaceDefault;
  const inheritedFrom = input.override
    ? (input.scope ?? "chat")
    : input.botModel
      ? "bot"
      : "workspace";
  const field = input.override
    ? "model"
    : input.botModel
      ? "agent.model"
      : "defaultModel";
  if (!id)
    throw new ContractError(
      "Connect a model and choose a workspace default before starting work.",
      "MODEL_REQUIRED",
      field,
    );
  if (!validModelId(id) && id !== "demo")
    throw new ContractError(
      "Use a valid provider/model ID.",
      "INVALID_MODEL",
      field,
      false,
    );
  const item = input.models.find((m) => m.id === id);
  if (!item || !["available", "unverified"].includes(item.availability))
    throw new ContractError(
      item?.reason ||
        "This model is unavailable. Choose a model or configure its provider.",
      "MODEL_UNAVAILABLE",
      field,
      true,
      id.split("/")[0],
    );
  return {
    requestedId: id,
    effectiveId: id,
    inheritedFrom,
    providerId: item.providerId,
  };
}
