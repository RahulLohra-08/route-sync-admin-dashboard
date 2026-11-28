/** Reads only the `exp` claim (seconds since epoch). Never logs the token. */
export function getTokenExpiryMs(token: string): number | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const exp = JSON.parse(json)?.exp;
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
}

export function isTokenExpiring(token: string, skewMs = 30_000): boolean {
  const expiry = getTokenExpiryMs(token);
  if (expiry === null) return false;
  return expiry - Date.now() <= skewMs;
}
