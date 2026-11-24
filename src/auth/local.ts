import * as SQLite from 'expo-sqlite';
import {
  LocalAuthEngine,
  resolveUnifiedUserId,
  type LocalUser,
  type RemoteAuthExchangeContext,
  type SignInResult,
  type SignUpOptions,
} from 'local-lite/auth';
import { ExpoSQLiteAdapter } from 'local-lite/expo-sqlite';

let localAuthInstance: LocalAuthEngine | null = null;
let initPromise: Promise<LocalAuthEngine> | null = null;

export function getLocalAuthEngine(): LocalAuthEngine {
  if (!localAuthInstance) {
    const db = SQLite.openDatabaseSync('milestone_auth.db');
    const adapter = new ExpoSQLiteAdapter(db);
    localAuthInstance = new LocalAuthEngine(adapter, {
      minPasswordLength: 8,
      maxFailedAttempts: 5,
      lockoutDurationMs: 15 * 60 * 1000,
      resetTokenExpiryMs: 60 * 60 * 1000,
      remoteAuthHandler: async ({
        user,
        session,
      }: RemoteAuthExchangeContext) => {
        const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;
        const convexAuthUrl =
          process.env.EXPO_PUBLIC_CONVEX_AUTH_URL ||
          convexUrl?.replace(
            /\.convex\.cloud\/?$/,
            '.convex.site/auth/exchange',
          );
        if (!convexAuthUrl) return null;

        try {
          const canonicalUserId = resolveUnifiedUserId(
            { id: user.id, email: user.email },
            'local',
            { requireVerifiedEmail: false },
          );
          const resp = await fetch(convexAuthUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              provider: 'local',
              userId: canonicalUserId,
              email: user.email,
              displayName: user.displayName,
              sessionToken: session.token || session.id,
            }),
          });
          if (!resp.ok) {
            const errBody = await resp.text().catch(() => '');
            console.warn('Convex auth exchange failed:', resp.status, errBody);
            return null;
          }
          const data = (await resp.json()) as { token: string };
          return data.token ? { token: data.token } : null;
        } catch (e) {
          console.warn('Convex auth exchange network error:', e);
          // Network unavailable: local offline auth remains valid
          return null;
        }
      },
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

export async function getCurrentLocalUser(): Promise<LocalUser | null> {
  const engine = await initLocalAuthEngine();
  return engine.getCurrentUser();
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

/** Creates a single-use 6-digit reset code (valid for the configured expiry). */
export async function createLocalPasswordResetCode(
  identifier: string,
): Promise<{ token: string; expiresAt: number }> {
  const engine = await initLocalAuthEngine();
  const res = await engine.createPasswordResetToken(identifier, {
    format: 'otp6',
  });
  return { token: res.token, expiresAt: res.expiresAt };
}

/** Resets a local password with a code from `createLocalPasswordResetCode`. */
export async function resetLocalPasswordWithCode(
  identifier: string,
  code: string,
  newPassword: string,
): Promise<void> {
  const engine = await initLocalAuthEngine();
  await engine.resetPasswordWithToken(code, newPassword, { identifier });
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
