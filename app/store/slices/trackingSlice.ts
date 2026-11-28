import { createAsyncThunk, createSlice, type PayloadAction } from "@reduxjs/toolkit";

import { TrackingSocket } from "~/services/tracking/trackingSocket";
import type { LiveLocation, SocketStatus, TripLocationMessage } from "~/types/tracking";
import type { Trip } from "~/types/trip";
import type { ListState } from "../helpers";
import { fetchTrips } from "./tripSlice";

interface TrackingState {
  status: SocketStatus;
  byTripId: Record<string, LiveLocation>;
}

const initialState: TrackingState = { status: "disconnected", byTripId: {} };

const slice = createSlice({
  name: "tracking",
  initialState,
  reducers: {
    socketStatusChanged(state, action: PayloadAction<SocketStatus>) {
      state.status = action.payload;
    },
    locationReceived(state, action: PayloadAction<TripLocationMessage>) {
      const m = action.payload;
      state.byTripId[m.tripId] = {
        tripId: m.tripId,
        busId: m.busId,
        busNumber: m.busNumber,
        routeId: m.routeId,
        routeCode: m.routeCode,
        latitude: m.latitude,
        longitude: m.longitude,
        speed: m.speed,
        heading: m.heading,
        accuracy: m.accuracy,
        recordedAt: m.recordedAt,
        receivedAt: Date.now(),
        source: "websocket",
      };
    },
  },
  extraReducers: (builder) => {
    /**
     * Snapshot recovery: TripResponse carries the latest stored coordinates, so
     * the map is populated after load/reconnect without waiting for the next
     * GPS message. Live (websocket) entries are never overwritten by snapshots.
     */
    builder.addCase(fetchTrips.fulfilled, (state, action) => {
      const live = new Set<string>();
      for (const trip of action.payload) {
        if (trip.status !== "IN_PROGRESS" || !trip.active) continue;
        live.add(trip.id);
        const existing = state.byTripId[trip.id];
        if (existing?.source === "websocket") continue;
        if (trip.currentLatitude === null || trip.currentLongitude === null) {
          delete state.byTripId[trip.id];
          continue;
        }
        state.byTripId[trip.id] = {
          tripId: trip.id,
          busId: trip.busId,
          busNumber: trip.busNumber,
          routeId: trip.routeId,
          routeCode: trip.routeCode,
          latitude: trip.currentLatitude,
          longitude: trip.currentLongitude,
          speed: null,
          heading: null,
          accuracy: null,
          recordedAt: trip.lastLocationUpdate,
          receivedAt: null,
          source: "snapshot",
        };
      }
      for (const tripId of Object.keys(state.byTripId)) {
        if (!live.has(tripId)) delete state.byTripId[tripId];
      }
    });
  },
});

export const { socketStatusChanged, locationReceived } = slice.actions;
export default slice.reducer;

/* ---------------------------------------------------------------- socket control */

let socket: TrackingSocket | null = null;

type TripsState = { trips: ListState<Trip> };

/** Subscribes to exactly the active IN_PROGRESS trips (the backend rejects others). */
export const syncSubscriptions = createAsyncThunk<void, void>(
  "tracking/sync",
  async (_, { getState }) => {
    const { trips } = getState() as TripsState;
    const ids = trips.items.filter((t) => t.active && t.status === "IN_PROGRESS").map((t) => t.id);
    socket?.sync(ids);
  },
);

/** Re-reads trips (snapshots + current set of active trips) and re-syncs subscriptions. */
export const refreshTracking = createAsyncThunk<void, void>(
  "tracking/refresh",
  async (_, { dispatch }) => {
    await dispatch(fetchTrips());
    await dispatch(syncSubscriptions());
  },
);

export const startTracking = createAsyncThunk<void, void>("tracking/start", async (_, { dispatch }) => {
  if (!socket) {
    socket = new TrackingSocket({
      onStatus: (status) => dispatch(socketStatusChanged(status)),
      onLocation: (message) => dispatch(locationReceived(message)),
      onBrokerError: () => {
        void dispatch(refreshTracking());
      },
    });
  }
  socket.connect();
  await dispatch(refreshTracking());
});

export const stopTracking = createAsyncThunk<void, void>("tracking/stop", async () => {
  socket?.disconnect();
  socket = null;
});
