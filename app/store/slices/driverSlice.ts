import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import { getApiErrorMessage, isCancelled } from "~/services/api/client";
import { driverApi } from "~/services/api/driver.api";
import type { CreateDriverRequest, Driver, UpdateDriverRequest } from "~/types/drivers";
import { initialList, removeById, upsert, type ListState, type ThunkConfig } from "../helpers";

export const fetchDrivers = createAsyncThunk<Driver[], void, ThunkConfig>(
  "drivers/fetch",
  async (_, { rejectWithValue, signal }) => {
    const controller = new AbortController();
    signal.addEventListener("abort", () => controller.abort());
    try {
      return await driverApi.list(controller.signal);
    } catch (error) {
      return rejectWithValue(isCancelled(error) ? "cancelled" : getApiErrorMessage(error));
    }
  },
);

export const createDriver = createAsyncThunk<Driver, CreateDriverRequest, ThunkConfig>(
  "drivers/create",
  async (request, { rejectWithValue }) => {
    try {
      return await driverApi.create(request);
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

export const updateDriver = createAsyncThunk<Driver, { id: string; changes: UpdateDriverRequest }, ThunkConfig>(
  "drivers/update",
  async ({ id, changes }, { rejectWithValue }) => {
    try {
      return await driverApi.update(id, changes);
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

export const deactivateDriver = createAsyncThunk<string, string, ThunkConfig>(
  "drivers/deactivate",
  async (id, { rejectWithValue }) => {
    try {
      await driverApi.deactivate(id);
      return id;
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

const slice = createSlice({
  name: "drivers",
  initialState: initialList<Driver>() as ListState<Driver>,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchDrivers.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchDrivers.fulfilled, (state, action) => {
        state.items = action.payload;
        state.status = "succeeded";
        state.fetchedAt = Date.now();
      })
      .addCase(fetchDrivers.rejected, (state, action) => {
        if (action.payload === "cancelled") {
          state.status = state.items.length ? "succeeded" : "idle";
          return;
        }
        state.status = "failed";
        state.error = action.payload ?? "Failed to load drivers";
      })
      .addCase(createDriver.fulfilled, (state, action) => upsert(state.items, action.payload))
      .addCase(updateDriver.fulfilled, (state, action) => upsert(state.items, action.payload))
      .addCase(deactivateDriver.fulfilled, (state, action) => removeById(state.items, action.payload));
  },
});

export default slice.reducer;
