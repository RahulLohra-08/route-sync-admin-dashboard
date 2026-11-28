import { Client, type StompSubscription } from "@stomp/stompjs";

import { isTokenExpiring } from "~/lib/jwt";
import { tokenStorage } from "~/lib/tokenStorage";
import { API_BASE_URL, refreshAccessToken } from "~/services/api/client";
import type { SocketStatus, TripLocationMessage } from "~/types/tracking";

/**
 * The backend registers a plain WebSocket STOMP endpoint at /ws (no SockJS),
 * so a native WebSocket brokerURL is used. Override with VITE_WS_URL.
 */
export function getWsUrl(): string {
  const configured = import.meta.env.VITE_WS_URL as string | undefined;
  if (configured) return configured;
  const origin = API_BASE_URL.replace(/\/api\/v1\/?$/, "");
  return `${origin.replace(/^http/, "ws")}/ws`;
}

interface Handlers {
  onStatus: (status: SocketStatus) => void;
  onLocation: (message: TripLocationMessage) => void;
  /** Called after a broker ERROR so the app can re-sync the trip list. */
  onBrokerError: (message: string) => void;
}

const topic = (tripId: string) => `/topic/trips/${tripId}/location`;

/**
 * One STOMP connection with one subscription per trip. Subscribing is only
 * allowed by the backend for active trips; a rejected SUBSCRIBE makes the broker
 * send ERROR and close the socket, so callers must pass active trip ids only.
 */
export class TrackingSocket {
  private client: Client | null = null;
  private subscriptions = new Map<string, StompSubscription>();
  private desired = new Set<string>();
  private connected = false;

  constructor(private readonly handlers: Handlers) {}

  connect() {
    if (this.client) return; // prevents duplicate connections
    this.handlers.onStatus("connecting");

    const client = new Client({
      brokerURL: getWsUrl(),
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      beforeConnect: async () => {
        let token = tokenStorage.getAccessToken();
        if (token && isTokenExpiring(token)) {
          try {
            token = await refreshAccessToken();
          } catch {
            /* connect will be rejected by the backend; status reflects it */
          }
        }
        client.connectHeaders = token ? { Authorization: `Bearer ${token}` } : {};
      },
      onConnect: () => {
        this.connected = true;
        this.subscriptions.clear(); // old subscriptions died with the old session
        this.handlers.onStatus("connected");
        this.applyDesired();
      },
      onWebSocketClose: () => {
        this.connected = false;
        this.subscriptions.clear();
        this.handlers.onStatus(this.client ? "connecting" : "disconnected");
      },
      onStompError: (frame) => {
        this.connected = false;
        this.desired.clear();
        this.subscriptions.clear();
        this.handlers.onStatus("error");
        this.handlers.onBrokerError(frame.headers["message"] ?? "STOMP error");
      },
    });

    this.client = client;
    client.activate();
  }

  disconnect() {
    const client = this.client;
    this.client = null;
    this.connected = false;
    this.subscriptions.clear();
    this.desired.clear();
    this.handlers.onStatus("disconnected");
    void client?.deactivate();
  }

  /** Declares the full set of trips to follow; adds/removes subscriptions to match. */
  sync(tripIds: string[]) {
    this.desired = new Set(tripIds);
    if (this.connected) this.applyDesired();
  }

  private applyDesired() {
    const client = this.client;
    if (!client || !this.connected) return;

    for (const [tripId, subscription] of this.subscriptions) {
      if (!this.desired.has(tripId)) {
        subscription.unsubscribe();
        this.subscriptions.delete(tripId);
      }
    }
    for (const tripId of this.desired) {
      if (this.subscriptions.has(tripId)) continue; // no duplicate subscriptions
      const subscription = client.subscribe(topic(tripId), (frame) => {
        try {
          this.handlers.onLocation(JSON.parse(frame.body) as TripLocationMessage);
        } catch {
          /* ignore malformed frame */
        }
      });
      this.subscriptions.set(tripId, subscription);
    }
  }
}
