import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import { getApiErrorMessage, isCancelled } from "~/services/api/client";
import { tripApi } from "~/services/api/trip.api";
import type { CreateTripRequest, Trip, UpdateTripRequest } from "~/types/trip";
import { initialList, removeById, upsert, type ListState, type ThunkConfig } from "../helpers";

export const fetchTrips = createAsyncThunk<Trip[], void, ThunkConfig>(
  "trips/fetch",
  async (_, { rejectWithValue, signal }) => {
    const controller = new AbortController();
    signal.addEventListener("abort", () => controller.abort());
    try {
      return await tripApi.list(controller.signal);
    } catch (error) {
      return rejectWithValue(isCancelled(error) ? "cancelled" : getApiErrorMessage(error));
    }
  },
);

const wrap = <Arg>(name: string, call: (arg: Arg) => Promise<Trip>) =>
  createAsyncThunk<Trip, Arg, ThunkConfig>(`trips/${name}`, async (arg, { rejectWithValue }) => {
    try {
      return await call(arg);
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  });

export const createTrip = wrap<CreateTripRequest>("create", (r) => tripApi.create(r));
export const updateTrip = wrap<{ id: string; changes: UpdateTripRequest }>("update", ({ id, changes }) =>
  tripApi.update(id, changes),
);
export const startTrip = wrap<string>("start", (id) => tripApi.start(id));
export const completeTrip = wrap<string>("complete", (id) => tripApi.complete(id));
export const cancelTrip = wrap<string>("cancel", (id) => tripApi.cancel(id));

export const deactivateTrip = createAsyncThunk<string, string, ThunkConfig>(
  "trips/deactivate",
  async (id, { rejectWithValue }) => {
    try {
      await tripApi.deactivate(id);
      return id;
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

const slice = createSlice({
  name: "trips",
  initialState: initialList<Trip>() as ListState<Trip>,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchTrips.pending, (state) => {
        state.status = state.items.length ? state.status : "loading";
        state.error = null;
      })
      .addCase(fetchTrips.fulfilled, (state, action) => {
        state.items = action.payload;
        state.status = "succeeded";
        state.fetchedAt = Date.now();
      })
      .addCase(fetchTrips.rejected, (state, action) => {
        if (action.payload === "cancelled") {
          state.status = state.items.length ? "succeeded" : "idle";
          return;
        }
        state.status = "failed";
        state.error = action.payload ?? "Failed to load trips";
      })
      .addCase(createTrip.fulfilled, (state, action) => upsert(state.items, action.payload))
      .addCase(updateTrip.fulfilled, (state, action) => upsert(state.items, action.payload))
      .addCase(startTrip.fulfilled, (state, action) => upsert(state.items, action.payload))
      .addCase(completeTrip.fulfilled, (state, action) => upsert(state.items, action.payload))
      .addCase(cancelTrip.fulfilled, (state, action) => upsert(state.items, action.payload))
      .addCase(deactivateTrip.fulfilled, (state, action) => removeById(state.items, action.payload));
  },
});

export default slice.reducer;
