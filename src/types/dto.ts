import type { AgentAction } from "@/schemas/agent-schema";
import type { AppSchema } from "@/schemas/app-schema";

export type ProjectStatus = "EMPTY" | "READY" | "FAILED";

export interface ProjectSummaryDTO {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  currentVersion: number | null;
  schemaTitle: string | null;
  recordCount: number;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface MessageDTO {
  id: string;
  role: "USER" | "ASSISTANT" | "SYSTEM";
  kind: "GENERATE" | "MODIFY" | "CHAT" | "ERROR";
  content: string;
  status: "PENDING" | "SUCCESS" | "ERROR";
  error: string | null;
  schemaVersionId: string | null;
  createdAt: string;
}

export interface SchemaVersionDTO {
  id: string;
  version: number;
  status: "DRAFT" | "ACTIVE" | "FAILED";
  title: string | null;
  validationError: string | null;
  createdAt: string;
}

export interface ProjectDetailDTO extends ProjectSummaryDTO {
  schema: AppSchema | null;
  messages: MessageDTO[];
  schemaVersions: SchemaVersionDTO[];
}

export interface ChatResponseDTO {
  action: AgentAction;
  message: MessageDTO;
  schemaVersion: SchemaVersionDTO | null;
  schema: AppSchema | null;
  record: AppRecordDTO | null;
  error: string | null;
}

export interface AppRecordDTO {
  id: string;
  entityKey: string;
  data: Record<string, unknown>;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface DeleteRecordResponseDTO {
  success: true;
}

export interface ActivateVersionResponseDTO {
  project: ProjectDetailDTO;
  schema: AppSchema;
}
