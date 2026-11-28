import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import { busApi } from "~/services/api/bus.api";
import { getApiErrorMessage, isCancelled } from "~/services/api/client";
import type { Bus, CreateBusRequest, UpdateBusRequest } from "~/types/bus";
import { initialList, removeById, upsert, type ListState, type ThunkConfig } from "../helpers";

export const fetchBuses = createAsyncThunk<Bus[], void, ThunkConfig>(
  "buses/fetch",
  async (_, { rejectWithValue, signal }) => {
    const controller = new AbortController();
    signal.addEventListener("abort", () => controller.abort());
    try {
      return await busApi.list(controller.signal);
    } catch (error) {
      return rejectWithValue(isCancelled(error) ? "cancelled" : getApiErrorMessage(error));
    }
  },
);

export const createBus = createAsyncThunk<Bus, CreateBusRequest, ThunkConfig>(
  "buses/create",
  async (request, { rejectWithValue }) => {
    try {
      return await busApi.create(request);
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

export const updateBus = createAsyncThunk<Bus, { id: string; changes: UpdateBusRequest }, ThunkConfig>(
  "buses/update",
  async ({ id, changes }, { rejectWithValue }) => {
    try {
      return await busApi.update(id, changes);
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

export const deactivateBus = createAsyncThunk<string, string, ThunkConfig>(
  "buses/deactivate",
  async (id, { rejectWithValue }) => {
    try {
      await busApi.deactivate(id);
      return id;
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

const slice = createSlice({
  name: "buses",
  initialState: initialList<Bus>() as ListState<Bus>,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchBuses.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchBuses.fulfilled, (state, action) => {
        state.items = action.payload;
        state.status = "succeeded";
        state.fetchedAt = Date.now();
      })
      .addCase(fetchBuses.rejected, (state, action) => {
        if (action.payload === "cancelled") {
          state.status = state.items.length ? "succeeded" : "idle";
          return;
        }
        state.status = "failed";
        state.error = action.payload ?? "Failed to load buses";
      })
      .addCase(createBus.fulfilled, (state, action) => upsert(state.items, action.payload))
      .addCase(updateBus.fulfilled, (state, action) => upsert(state.items, action.payload))
      .addCase(deactivateBus.fulfilled, (state, action) => removeById(state.items, action.payload));
  },
});

export default slice.reducer;
