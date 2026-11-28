import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import { getApiErrorMessage, isCancelled } from "~/services/api/client";
import { routeApi } from "~/services/api/route.api";
import { stopApi } from "~/services/api/stop.api";
import type { LoadStatus } from "~/types/common";
import type {
  BusRoute,
  CreateRouteRequest,
  CreateStopRequest,
  Stop,
  UpdateRouteRequest,
  UpdateStopRequest,
} from "~/types/route";
import { initialList, removeById, upsert, type ListState, type ThunkConfig } from "../helpers";

interface StopsEntry {
  items: Stop[];
  status: LoadStatus;
  error: string | null;
}

interface RouteState extends ListState<BusRoute> {
  stopsByRoute: Record<string, StopsEntry>;
}

const initialState: RouteState = { ...initialList<BusRoute>(), stopsByRoute: {} };

const sortStops = (stops: Stop[]) => stops.sort((a, b) => a.stopOrder - b.stopOrder);
const entry = (state: RouteState, routeId: string): StopsEntry =>
  (state.stopsByRoute[routeId] ??= { items: [], status: "idle", error: null });

export const fetchRoutes = createAsyncThunk<BusRoute[], void, ThunkConfig>(
  "routes/fetch",
  async (_, { rejectWithValue, signal }) => {
    const controller = new AbortController();
    signal.addEventListener("abort", () => controller.abort());
    try {
      return await routeApi.list(controller.signal);
    } catch (error) {
      return rejectWithValue(isCancelled(error) ? "cancelled" : getApiErrorMessage(error));
    }
  },
);

export const createRoute = createAsyncThunk<BusRoute, CreateRouteRequest, ThunkConfig>(
  "routes/create",
  async (request, { rejectWithValue }) => {
    try {
      return await routeApi.create(request);
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

export const updateRoute = createAsyncThunk<BusRoute, { id: string; changes: UpdateRouteRequest }, ThunkConfig>(
  "routes/update",
  async ({ id, changes }, { rejectWithValue }) => {
    try {
      return await routeApi.update(id, changes);
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

export const deactivateRoute = createAsyncThunk<string, string, ThunkConfig>(
  "routes/deactivate",
  async (id, { rejectWithValue }) => {
    try {
      await routeApi.deactivate(id);
      return id;
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

export const fetchStops = createAsyncThunk<{ routeId: string; stops: Stop[] }, string, ThunkConfig>(
  "routes/fetchStops",
  async (routeId, { rejectWithValue, signal }) => {
    const controller = new AbortController();
    signal.addEventListener("abort", () => controller.abort());
    try {
      return { routeId, stops: await stopApi.listActiveByRoute(routeId, controller.signal) };
    } catch (error) {
      return rejectWithValue(isCancelled(error) ? "cancelled" : getApiErrorMessage(error));
    }
  },
);

export const createStop = createAsyncThunk<Stop, { routeId: string; request: CreateStopRequest }, ThunkConfig>(
  "routes/createStop",
  async ({ routeId, request }, { rejectWithValue }) => {
    try {
      return await stopApi.create(routeId, request);
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

export const updateStop = createAsyncThunk<Stop, { stopId: string; changes: UpdateStopRequest }, ThunkConfig>(
  "routes/updateStop",
  async ({ stopId, changes }, { rejectWithValue }) => {
    try {
      return await stopApi.update(stopId, changes);
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

export const deactivateStop = createAsyncThunk<
  { routeId: string; stopId: string },
  { routeId: string; stopId: string },
  ThunkConfig
>("routes/deactivateStop", async (arg, { rejectWithValue }) => {
  try {
    await stopApi.deactivate(arg.stopId);
    return arg;
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});

const slice = createSlice({
  name: "routes",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchRoutes.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchRoutes.fulfilled, (state, action) => {
        state.items = action.payload;
        state.status = "succeeded";
        state.fetchedAt = Date.now();
      })
      .addCase(fetchRoutes.rejected, (state, action) => {
        if (action.payload === "cancelled") {
          state.status = state.items.length ? "succeeded" : "idle";
          return;
        }
        state.status = "failed";
        state.error = action.payload ?? "Failed to load routes";
      })
      .addCase(createRoute.fulfilled, (state, action) => upsert(state.items, action.payload))
      .addCase(updateRoute.fulfilled, (state, action) => {
        // An update can flip active=false, after which the backend stops listing it.
        if (action.payload.active) upsert(state.items, action.payload);
        else removeById(state.items, action.payload.id);
      })
      .addCase(deactivateRoute.fulfilled, (state, action) => removeById(state.items, action.payload))
      .addCase(fetchStops.pending, (state, action) => {
        const e = entry(state, action.meta.arg);
        e.status = "loading";
        e.error = null;
      })
      .addCase(fetchStops.fulfilled, (state, action) => {
        const e = entry(state, action.payload.routeId);
        e.items = sortStops(action.payload.stops);
        e.status = "succeeded";
      })
      .addCase(fetchStops.rejected, (state, action) => {
        const e = entry(state, action.meta.arg);
        if (action.payload === "cancelled") {
          e.status = e.items.length ? "succeeded" : "idle";
          return;
        }
        e.status = "failed";
        e.error = action.payload ?? "Failed to load stops";
      })
      .addCase(createStop.fulfilled, (state, action) => {
        const e = entry(state, action.payload.routeId);
        upsert(e.items, action.payload);
        sortStops(e.items);
      })
      .addCase(updateStop.fulfilled, (state, action) => {
        const e = entry(state, action.payload.routeId);
        upsert(e.items, action.payload);
        sortStops(e.items);
      })
      .addCase(deactivateStop.fulfilled, (state, action) => {
        removeById(entry(state, action.payload.routeId).items, action.payload.stopId);
      });
  },
});

export default slice.reducer;
