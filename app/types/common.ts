export type Uuid = string;
/** LocalDateTime string serialised by the backend, without offset. */
export type ServerDateTime = string;

export type LoadStatus = "idle" | "loading" | "succeeded" | "failed";
