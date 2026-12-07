/** Async event envelope, distinct from the synchronous ApiResponse envelope. See plan/standards/api/events-and-streaming.md. */
export interface ApiEvent<T = unknown> {
  api_version: string;
  created_at: string;
  data: T;
  id: string;
  type: ApiEventType;
}

export type ApiEventType =
  | "order.submitted"
  | "order.filled"
  | "order.rejected"
  | "order.cancelled"
  | "position.updated"
  | "deployment.paused"
  | "deployment.stopped"
  | "backtest.progress"
  | "backtest.completed"
  | "signal_search.candidate_found"
  | "data_ingest.failed"
  | "enrichment_job.completed";
