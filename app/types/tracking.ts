/** Payload broadcast on /topic/trips/{tripId}/location (TripLocationWebSocketMessage). */
export interface TripLocationMessage {
  tripId: string;
  busId: string;
  busNumber: string;
  routeId: string;
  routeCode: string;
  latitude: number;
  longitude: number;
  speed: number | null;
  heading: number | null;
  accuracy: number | null;
  recordedAt: string;
}

export interface LiveLocation {
  tripId: string;
  busId: string;
  busNumber: string;
  routeId: string;
  routeCode: string;
  latitude: number;
  longitude: number;
  speed: number | null;
  heading: number | null;
  accuracy: number | null;
  /** Server timestamp (LocalDateTime string). */
  recordedAt: string | null;
  /** Client clock (ms) when this update was received; null for REST snapshots. */
  receivedAt: number | null;
  source: "websocket" | "snapshot";
}

export type SocketStatus = "disconnected" | "connecting" | "connected" | "error";
