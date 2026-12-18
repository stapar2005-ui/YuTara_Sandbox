/**
 * Client-side session synchronization utilities.
 *
 * Authentication and role enforcement are performed strictly on the server
 * via HttpOnly HMAC-signed cookies (/api/auth/login, /api/auth/session,
 * /api/auth/logout, /api/auth/register).
 *
 * No passwords or privileged credentials are shipped in client bundles.
 */

export type DemoRole =
  | "USER"
  | "ADMIN"
  | "AGENCY_ADMIN"
  | "AGENCY_OFFICER"
  | "AGENCY_PROCESSOR"
  | "AGENCY_VIEWER";

export type DemoUser = {
  id?: string;
  email: string;
  role: DemoRole;
  name: string;
  status?: "ACTIVE" | "SUSPENDED";
};

export const SESSION_KEY = "yutara-session";
export const SESSION_EVENT = "yutara-session-change";

function emitSessionChange(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function getStoredSession(): DemoUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DemoUser>;
    if (
      parsed &&
      typeof parsed === "object" &&
      typeof parsed.email === "string" &&
      (parsed.role === "ADMIN" ||
        parsed.role === "USER" ||
        parsed.role === "AGENCY_ADMIN" ||
        parsed.role === "AGENCY_OFFICER" ||
        parsed.role === "AGENCY_PROCESSOR" ||
        parsed.role === "AGENCY_VIEWER")
    ) {
      return {
        id: typeof parsed.id === "string" ? parsed.id : undefined,
        email: parsed.email,
        role: parsed.role,
        name: typeof parsed.name === "string" ? parsed.name : "YuTara User",
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function setStoredSession(user: DemoUser): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    emitSessionChange();
  } catch {
    // ignore storage errors
  }
}

export function clearStoredSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SESSION_KEY);
    emitSessionChange();
  } catch {
    // ignore storage errors
  }
}

/**
 * Synchronizes local UI session state with the authoritative HttpOnly server session.
 */
export async function syncServerSession(): Promise<DemoUser | null> {
  if (typeof window === "undefined") return null;
  try {
    const res = await fetch("/api/auth/session", {
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!res.ok) {
      clearStoredSession();
      return null;
    }
    const data = (await res.json()) as { user: DemoUser | null };
    if (data.user) {
      setStoredSession(data.user);
      return data.user;
    }
    clearStoredSession();
    return null;
  } catch {
    return getStoredSession();
  }
}

export async function logoutSession(): Promise<void> {
  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    // ignore network failure and clear local cache
  }
  clearStoredSession();
}
