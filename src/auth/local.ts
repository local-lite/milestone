import * as SQLite from 'expo-sqlite';
import {
  LocalAuthEngine,
  type LocalUser,
  type SignInResult,
  type SignUpOptions,
} from 'local-lite/auth';
import { ExpoSQLiteAdapter } from 'local-lite/expo-sqlite';

let localAuthInstance: LocalAuthEngine | null = null;
let initPromise: Promise<LocalAuthEngine> | null = null;

export function getConvexSiteBaseUrl(): string | null {
  const authUrl = process.env.EXPO_PUBLIC_CONVEX_AUTH_URL;
  if (authUrl) return authUrl.replace(/\/auth\/exchange\/?$/, '');
  const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;
  if (convexUrl) {
    return convexUrl.replace(/\.convex\.cloud\/?$/, '.convex.site');
  }
  return null;
}

export function getLocalAuthEngine(): LocalAuthEngine {
  if (!localAuthInstance) {
    const db = SQLite.openDatabaseSync('milestone_auth.db');
    const adapter = new ExpoSQLiteAdapter(db);
    const remoteUrl = getConvexSiteBaseUrl();
    localAuthInstance = new LocalAuthEngine(adapter, {
      minPasswordLength: 8,
      maxFailedAttempts: 5,
      lockoutDurationMs: 15 * 60 * 1000,
      resetTokenExpiryMs: 60 * 60 * 1000,
      remote: remoteUrl ? { url: remoteUrl } : undefined,
    });
  }
  return localAuthInstance;
}

export async function initLocalAuthEngine(): Promise<LocalAuthEngine> {
  const engine = getLocalAuthEngine();
  if (!initPromise) {
    initPromise = engine
      .initialize()
      .then(() => engine)
      .catch((err: unknown) => {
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
  return engine.signUp(options);
}

export async function signInLocal(
  identifier: string,
  password: string,
): Promise<SignInResult> {
  const engine = await initLocalAuthEngine();
  return engine.signIn({ identifier, password });
}

export async function signOutLocal(): Promise<void> {
  const engine = await initLocalAuthEngine();
  return engine.signOut();
}

/** Changes the password of a signed-in local account (verifies the old one). */
export async function changeLocalPassword(
  userId: string,
  oldPassword: string,
  newPassword: string,
): Promise<void> {
  const engine = await initLocalAuthEngine();
  const active = await engine.getCurrentUser();
  await engine.changePassword({
    userId: active?.id || userId,
    oldPassword,
    newPassword,
  });
}

/** Permanently deletes the currently signed-in local account and its session. */
export async function deleteCurrentLocalUser(): Promise<void> {
  const engine = await initLocalAuthEngine();
  const active = await engine.getCurrentUser();
  if (active?.id) {
    await engine.deleteUser(active.id);
  } else {
    await engine.signOut();
  }
}

export async function getRemoteSyncToken(): Promise<string | null> {
  const engine = await initLocalAuthEngine();
  let token = await engine.getRemoteAuthToken();
  if (!token) {
    const res = await engine.exchangeRemoteAuth();
    token = res?.token || null;
  }
  return token;
}

export { LocalAuthEngine, type LocalUser };
