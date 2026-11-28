/**
 * Token persistence. Tokens live only in browser storage (never in Redux state
 * and never rendered). The backend returns tokens in the JSON body, so an
 * httpOnly cookie is not available without backend changes.
 */
const ACCESS = "routesync_access_token";
const REFRESH = "routesync_refresh_token";

const hasWindow = () => typeof window !== "undefined";

export const tokenStorage = {
  getAccessToken(): string | null {
    return hasWindow() ? window.localStorage.getItem(ACCESS) : null;
  },
  getRefreshToken(): string | null {
    return hasWindow() ? window.localStorage.getItem(REFRESH) : null;
  },
  setTokens(accessToken: string, refreshToken?: string | null) {
    if (!hasWindow()) return;
    window.localStorage.setItem(ACCESS, accessToken);
    if (refreshToken) window.localStorage.setItem(REFRESH, refreshToken);
  },
  clear() {
    if (!hasWindow()) return;
    window.localStorage.removeItem(ACCESS);
    window.localStorage.removeItem(REFRESH);
  },
};
