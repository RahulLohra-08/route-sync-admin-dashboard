import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import { getApiErrorMessage, isCancelled } from "~/services/api/client";
import { userApi } from "~/services/api/user.api";
import type { UserResponse } from "~/types/user";
import { initialList, type ListState, type ThunkConfig } from "../helpers";

/** All users of every role; passengers and driver names are derived from it. */
export const fetchUsers = createAsyncThunk<UserResponse[], void, ThunkConfig>(
  "users/fetch",
  async (_, { rejectWithValue, signal }) => {
    const controller = new AbortController();
    signal.addEventListener("abort", () => controller.abort());
    try {
      return await userApi.list(controller.signal);
    } catch (error) {
      return rejectWithValue(isCancelled(error) ? "cancelled" : getApiErrorMessage(error));
    }
  },
);

const slice = createSlice({
  name: "users",
  initialState: initialList<UserResponse>() as ListState<UserResponse>,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.items = action.payload;
        state.status = "succeeded";
        state.fetchedAt = Date.now();
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        if (action.payload === "cancelled") {
          state.status = state.items.length ? "succeeded" : "idle";
          return;
        }
        state.status = "failed";
        state.error = action.payload ?? "Failed to load users";
      });
  },
});

export default slice.reducer;
