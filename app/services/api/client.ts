import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

import { isTokenExpiring } from "~/lib/jwt";
import { tokenStorage } from "~/lib/tokenStorage";
import type { TokenResponse } from "~/types/auth";

export const API_BASE_URL: string =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5000/api/v1";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

/** Separate instance so refresh calls never recurse through the interceptors. */
const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

let refreshPromise: Promise<string> | null = null;
let sessionExpiredHandler: (() => void) | null = null;

export function setSessionExpiredHandler(handler: () => void) {
  sessionExpiredHandler = handler;
}

/**
 * Single-flight refresh: concurrent callers share one POST /auth/refresh.
 * The backend rotates refresh tokens, so the returned one replaces the old one.
 */
export function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refreshToken = tokenStorage.getRefreshToken();
      if (!refreshToken) throw new Error("No refresh token available");
      const { data } = await refreshClient.post<TokenResponse>("/auth/refresh", {
        refreshToken,
      });
      tokenStorage.setTokens(data.accessToken, data.refreshToken);
      return data.accessToken;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

const isAuthEndpoint = (url?: string) => !!url && url.startsWith("/auth/");

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

apiClient.interceptors.request.use(async (config) => {
  if (isAuthEndpoint(config.url)) return config;

  let token = tokenStorage.getAccessToken();
  if (token && isTokenExpiring(token)) {
    try {
      token = await refreshAccessToken();
    } catch {
      tokenStorage.clear();
      sessionExpiredHandler?.();
      throw new axios.CanceledError("Session expired");
    }
  }
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/**
 * The backend answers an invalid/expired JWT with 403 (no custom entry point),
 * not 401, so a single retry after refresh is attempted for both statuses when
 * the failure was not an auth endpoint. A 403 on a still-valid token is a real
 * permission error and is surfaced to the UI unchanged.
 */
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined;
    const status = error.response?.status;

    if (config && !config._retried && !isAuthEndpoint(config.url) && (status === 401 || status === 403)) {
      const current = tokenStorage.getAccessToken();
      const tokenLooksExpired = !current || isTokenExpiring(current, 0);
      if (status === 401 || tokenLooksExpired) {
        config._retried = true;
        try {
          const token = await refreshAccessToken();
          config.headers.Authorization = `Bearer ${token}`;
          return apiClient(config);
        } catch {
          tokenStorage.clear();
          sessionExpiredHandler?.();
        }
      }
    }
    return Promise.reject(error);
  },
);

/** Backend error body: { timestamp, status, error, message }. */
export function getApiErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (axios.isCancel(error)) return "Request cancelled.";
  if (axios.isAxiosError(error)) {
    if (!error.response) return "Cannot reach the server. Check your connection and the API address.";
    const message = (error.response.data as { message?: string } | undefined)?.message;
    if (error.response.status === 403) return message && message !== "Forbidden" ? message : "You do not have permission to perform this action.";
    if (message) return message;
  }
  return fallback;
}

export function isCancelled(error: unknown): boolean {
  return axios.isCancel(error);
}
