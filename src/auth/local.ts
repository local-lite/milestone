import * as SQLite from 'expo-sqlite';
import {
  LocalAuthEngine,
  type SignInResult,
  type SignUpOptions,
} from 'local-lite/auth';
import { ExpoSQLiteAdapter } from 'local-lite/expo-sqlite';

let localAuthInstance: LocalAuthEngine | null = null;
let initPromise: Promise<LocalAuthEngine> | null = null;
let pendingAuthExchange: Promise<unknown> | null = null;

export function getConvexSiteBaseUrl(): string | null {
  const siteUrl = process.env.EXPO_PUBLIC_CONVEX_SITE_URL;
  if (siteUrl) return siteUrl.replace(/\/+$/, '');
  const authUrl = process.env.EXPO_PUBLIC_CONVEX_AUTH_URL;
  if (authUrl) return authUrl.replace(/\/auth\/exchange\/?$/, '');
  const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;
  if (convexUrl) {
    return convexUrl.replace(/\.convex\.cloud\/?$/, '.convex.site');
  }
  return null;
}

const loggingFetch: typeof fetch = async (input, init) => {
  const res = await fetch(input, init);
  if (!res.ok) {
    const body = await res
      .clone()
      .text()
      .catch(() => '');
    console.warn('[local-auth] remote exchange failed:', res.status, body);
  }
  return res;
};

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
      remote: remoteUrl ? { url: remoteUrl, fetch: loggingFetch } : undefined,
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
  const task = engine.signUp(options);
  pendingAuthExchange = task;
  try {
    return await task;
  } finally {
    if (pendingAuthExchange === task) pendingAuthExchange = null;
  }
}

export async function signInLocal(
  identifier: string,
  password: string,
): Promise<SignInResult> {
  const engine = await initLocalAuthEngine();
  const task = engine.signIn({ identifier, password });
  pendingAuthExchange = task;
  try {
    return await task;
  } finally {
    if (pendingAuthExchange === task) pendingAuthExchange = null;
  }
}

export async function signOutLocal(): Promise<void> {
  const engine = await initLocalAuthEngine();
  return engine.signOut();
}

/** Changes the password of a signed-in local account (local SQLite + Convex sync). */
export async function changeLocalPassword(
  userId: string,
  oldPassword: string,
  newPassword: string,
): Promise<void> {
  const engine = await initLocalAuthEngine();
  const active = await engine.getCurrentUser();
  const targetUserId = active?.id || userId;
  await engine.changePassword({
    userId: targetUserId,
    oldPassword,
    newPassword,
  });

  const baseUrl = getConvexSiteBaseUrl();
  if (!baseUrl || !active?.email) return;

  try {
    const res = await fetch(`${baseUrl}/auth/local/password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: active.email.trim().toLowerCase(),
        oldPassword,
        newPassword,
        displayName: active.displayName,
      }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      // Revert local password so local & cloud credentials never diverge on server rejection.
      await engine
        .changePassword({
          userId: targetUserId,
          oldPassword: newPassword,
          newPassword: oldPassword,
        })
        .catch(() => {});
      throw new Error(data.error || 'Could not update cloud password.');
    }
  } catch (err: any) {
    // Allow offline local password changes; rethrow explicit server rejections.
    if (err instanceof TypeError) {
      console.warn(
        '[local-auth] Offline during password change; cloud password will sync on next reset.',
      );
      return;
    }
    throw err;
  }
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

/** Requests a 6-digit password reset code emailed via Convex. */
export async function requestLocalPasswordReset(
  email: string,
): Promise<string> {
  const baseUrl = getConvexSiteBaseUrl();
  if (!baseUrl) {
    throw new Error('Password reset requires a configured cloud connection.');
  }
  const res = await fetch(`${baseUrl}/auth/local/forgot`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    message?: string;
    error?: string;
  };
  if (!res.ok) throw new Error(data.error || 'Could not send reset code.');
  return (
    data.message ||
    'If an account exists for that email, a 6-digit reset code has been sent.'
  );
}

/** Verifies the 6-digit reset code on Convex and updates both cloud and local SQLite passwords. */
export async function confirmLocalPasswordReset(
  email: string,
  code: string,
  newPassword: string,
): Promise<void> {
  const normalized = email.trim().toLowerCase();
  const baseUrl = getConvexSiteBaseUrl();
  if (!baseUrl) {
    throw new Error('Password reset requires a configured cloud connection.');
  }
  const res = await fetch(`${baseUrl}/auth/local/reset`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: normalized, code: code.trim(), newPassword }),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(data.error || 'Could not reset password.');

  // Sync the new password to local SQLite if the account exists on this device.
  const engine = await initLocalAuthEngine();
  const localUser = await engine.getUserByEmail(normalized);
  if (localUser) {
    const localToken = await engine.createPasswordResetToken(normalized);
    await engine.resetPasswordWithToken(localToken.token, newPassword, {
      identifier: normalized,
    });
  }
}

export async function getRemoteSyncToken(
  forceRefresh: boolean = false,
): Promise<string | null> {
  if (pendingAuthExchange) {
    await pendingAuthExchange.catch(() => {});
  }
  const engine = await initLocalAuthEngine();
  if (forceRefresh) {
    const refreshed = await engine.exchangeRemoteAuth().catch(() => null);
    if (refreshed?.token) return refreshed.token;
  }
  let token = await engine.getRemoteAuthToken();
  if (!token) {
    const res = await engine.exchangeRemoteAuth().catch(() => null);
    token = res?.token || null;
  }
  if (!token) {
    console.warn(
      '[local-auth] No remote sync token cached for this session. Sign out and sign back in to refresh Cloud Sync.',
    );
  }
  return token;
}
