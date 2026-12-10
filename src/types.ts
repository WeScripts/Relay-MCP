export type StepPhase = 'start' | 'finish' | 'meta';

export type StepStatus =
  | 'working'
  | 'done'
  | 'error'
  | 'blocked'
  | 'waiting_user'
  | 'skipped'
  | 'canceled'
  | 'note';

export interface StepRefs {
  branch?: string;
  commit?: string;
  [key: string]: unknown;
}

export interface StepMetrics {
  duration_ms?: number;
  model?: string;
  tokens?: number;
  files_touched?: number;
}

export interface RelayPostPayload {
  schema: number;
  task_id: string;
  agent: string;
  channel: string;
  role: string;
  step: number;
  phase: StepPhase;
  parent_step: number | null;
  status: StepStatus;
  milestone: boolean;
  closeout: boolean;
  text: string;
  error?: string | null;
  refs?: StepRefs | null;
  metrics?: StepMetrics;
  created_at: string;
  idempotency_key: string;
}

export interface RelayConfig {
  baseUrl: string;
  apiKey?: string;
  defaultAgent: string;
  defaultChannel: string;
  schemaVersion: number;
}
