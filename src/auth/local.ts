import * as SecureStore from "expo-secure-store";
import * as SQLite from "expo-sqlite";
import {
  ExpoSQLiteAdapter,
  LocalAuthEngine,
  type LocalUser,
  type SignInResult,
  type SignUpOptions,
} from "local-lite";

const LOCAL_SESSION_KEY = "milestone_local_auth_session";

export interface LocalAuthSession {
  userId: string;
  email: string;
  displayName?: string;
  refreshToken?: string;
}

export async function setLocalAuthSession(
  session: LocalAuthSession,
): Promise<void> {
  try {
    await SecureStore.setItemAsync(LOCAL_SESSION_KEY, JSON.stringify(session), {
      keychainAccessible: SecureStore.WHEN_UNLOCKED,
    });
  } catch (err) {
    console.warn("Failed to save local auth session in SecureStore:", err);
  }
}

export async function getLocalAuthSession(): Promise<LocalAuthSession | null> {
  try {
    const raw = await SecureStore.getItemAsync(LOCAL_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function clearLocalAuthSession(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(LOCAL_SESSION_KEY);
  } catch (err) {
    console.warn("Failed to remove local auth session from SecureStore:", err);
  }
}

// Backward compatibility aliases
export type LocalAuthCredentials = LocalAuthSession;
export const getLocalAuthCredentials = getLocalAuthSession;
export const setLocalAuthCredentials = setLocalAuthSession;
export const clearLocalAuthCredentials = clearLocalAuthSession;

let localAuthInstance: LocalAuthEngine | null = null;
let initPromise: Promise<LocalAuthEngine> | null = null;

export function getLocalAuthEngine(): LocalAuthEngine {
  if (!localAuthInstance) {
    const db = SQLite.openDatabaseSync("milestone_auth.db");
    const adapter = new ExpoSQLiteAdapter(db);
    localAuthInstance = new LocalAuthEngine(adapter);
  }
  return localAuthInstance;
}

export async function initLocalAuthEngine(): Promise<LocalAuthEngine> {
  const engine = getLocalAuthEngine();
  if (!initPromise) {
    initPromise = engine
      .initialize()
      .then(() => engine)
      .catch((err) => {
        initPromise = null;
        throw err;
      });
  }
  return initPromise;
}

export async function signUpLocal(
  options: SignUpOptions,
): Promise<SignInResult> {
  const engine = await initLocalAuthEngine();
  const res = await engine.signUp(options);
  if (res.user) {
    await setLocalAuthSession({
      userId: res.user.id,
      email: res.user.email,
      displayName: options.displayName || undefined,
    });
  }
  return res;
}

export async function signInLocal(
  identifier: string,
  password: string,
): Promise<SignInResult> {
  const engine = await initLocalAuthEngine();
  const res = await engine.signIn({ identifier, password });
  if (res.user) {
    await setLocalAuthSession({
      userId: res.user.id,
      email: res.user.email,
      displayName: res.user.displayName || undefined,
    });
  }
  return res;
}

export async function signOutLocal(): Promise<void> {
  const session = await getLocalAuthSession();
  if (session?.refreshToken) {
    const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;
    const convexAuthUrl =
      process.env.EXPO_PUBLIC_CONVEX_AUTH_URL ||
      convexUrl?.replace(/\.convex\.cloud\/?$/, ".convex.site/auth/exchange");
    if (convexAuthUrl) {
      try {
        await fetch(convexAuthUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            provider: "local",
            action: "revoke",
            refreshToken: session.refreshToken,
          }),
        });
      } catch {}
    }
  }
  await clearLocalAuthSession();
  const engine = await initLocalAuthEngine();
  return engine.signOut();
}

export async function getCurrentLocalUser(): Promise<LocalUser | null> {
  const engine = await initLocalAuthEngine();
  return engine.getCurrentUser();
}

export { LocalAuthEngine, type LocalUser };
