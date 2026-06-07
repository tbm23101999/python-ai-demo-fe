export const AUTH_COOKIE_NAME = "access_token";

export function getTokenExpiration(token: string): number | null {
  try {
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
    );

    if (typeof payload.exp === "number") {
      return payload.exp * 1000;
    }
  } catch {
    // Not a JWT — rely on cookie maxAge instead.
  }

  return null;
}

export function getTokenMaxAge(token: string): number {
  const expiration = getTokenExpiration(token);

  if (expiration) {
    return Math.max(
      0,
      Math.floor(expiration / 1000) - Math.floor(Date.now() / 1000),
    );
  }

  return 60 * 60 * 24;
}

export function isTokenValid(token: string | undefined | null): boolean {
  if (!token) {
    return false;
  }

  const expiration = getTokenExpiration(token);

  if (expiration !== null) {
    return expiration > Date.now();
  }

  return true;
}

export function getAuthTokenFromCookie(): string | null {
  if (typeof document === "undefined") {
    return null;
  }

  const match = document.cookie.match(
    new RegExp(`(?:^|; )${AUTH_COOKIE_NAME}=([^;]*)`),
  );

  return match ? decodeURIComponent(match[1]) : null;
}
