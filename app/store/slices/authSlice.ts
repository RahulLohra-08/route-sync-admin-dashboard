import { createAction, createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";

import { authApi, toUser } from "~/services/api/auth.api";
import { getApiErrorMessage } from "~/services/api/client";
import { tokenStorage } from "~/lib/tokenStorage";
import type { User } from "~/types/auth";
import type { ThunkConfig } from "../helpers";

/** Dispatched on logout and when the session can no longer be refreshed. */
export const loggedOut = createAction<"logout" | "expired">("auth/loggedOut");

interface AuthState {
  user: User | null;
  /** "idle": not checked yet (SSR / first paint); "checking": restoring session. */
  status: "idle" | "checking" | "authenticated" | "unauthenticated";
  notice: string | null;
}

const initialState: AuthState = { user: null, status: "idle", notice: null };

/** Validates the stored token against the backend and requires an active ADMIN. */
export const restoreSession = createAsyncThunk<User | null, void, ThunkConfig>(
  "auth/restoreSession",
  async (_, { rejectWithValue }) => {
    if (!tokenStorage.getAccessToken() && !tokenStorage.getRefreshToken()) return null;
    try {
      const me = toUser(await authApi.getMe());
      if (me.role !== "ADMIN" || !me.active) {
        tokenStorage.clear();
        return null;
      }
      return me;
    } catch (error) {
      // Keep the tokens when the server was simply unreachable; only a real HTTP rejection ends the session.
      if (axios.isAxiosError(error) && error.response) tokenStorage.clear();
      return rejectWithValue(getApiErrorMessage(error));
    }
  },
);

export const verifyOtpLogin = createAsyncThunk<User, { email: string; otp: string }, ThunkConfig>(
  "auth/verifyOtpLogin",
  async ({ email, otp }, { rejectWithValue }) => {
    try {
      const response = await authApi.verifyEmailOtp({ email, otp, purpose: "LOGIN" });
      // The dashboard is ADMIN-only; the backend still enforces roles on every call.
      if (response.role !== "ADMIN") {
        return rejectWithValue("Access denied. Only administrators can access this dashboard.");
      }
      if (!response.active) {
        return rejectWithValue("Your account is inactive. Please contact the administrator.");
      }
      tokenStorage.setTokens(response.accessToken, response.refreshToken);
      return {
        userId: response.userId,
        fullName: response.fullName,
        email: response.email,
        phoneNumber: response.phoneNumber,
        profileImage: response.profileImage,
        authProvider: response.authProvider,
        role: response.role,
        active: response.active,
      };
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error, "Invalid OTP. Please try again."));
    }
  },
);

export const logoutUser = createAsyncThunk<void, void>("auth/logoutUser", async (_, { dispatch }) => {
  const refreshToken = tokenStorage.getRefreshToken();
  try {
    if (refreshToken) await authApi.logout(refreshToken);
  } catch {
    /* best effort: local session is cleared regardless */
  }
  tokenStorage.clear();
  dispatch(loggedOut("logout"));
});

export const updateProfile = createAsyncThunk<
  User,
  { fullName: string; phoneNumber?: string },
  ThunkConfig
>("auth/updateProfile", async (payload, { rejectWithValue }) => {
  try {
    return toUser(await authApi.updateMe(payload));
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error));
  }
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.pending, (state) => {
        state.status = "checking";
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.user = action.payload;
        state.status = action.payload ? "authenticated" : "unauthenticated";
      })
      .addCase(restoreSession.rejected, (state) => {
        state.user = null;
        state.status = "unauthenticated";
      })
      .addCase(verifyOtpLogin.fulfilled, (state, action) => {
        state.user = action.payload;
        state.status = "authenticated";
        state.notice = null;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.user = action.payload;
      })
      .addCase(loggedOut, (state, action) => {
        state.user = null;
        state.status = "unauthenticated";
        state.notice = action.payload === "expired" ? "Your session expired. Please sign in again." : null;
      });
  },
});

export default authSlice.reducer;
