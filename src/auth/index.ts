import * as Linking from 'expo-linking';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import {
  GoogleAuthClient,
  createGoogleAuthTokenStore,
  createUnifiedAuthUser,
  type AuthUser,
  type GoogleUser,
  type SupportedAuthProvider,
} from 'local-lite/auth';

WebBrowser.maybeCompleteAuthSession();

export const GOOGLE_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ||
  '612502220194-milestone-demo.apps.googleusercontent.com';

export const authStorage = {
  getItem: async (key: string) => {
    try {
      const val = await SecureStore.getItemAsync(key);
      return val ? JSON.parse(val) : null;
    } catch {
      return null;
    }
  },
  setItem: async (key: string, value: unknown) => {
    try {
      await SecureStore.setItemAsync(key, JSON.stringify(value), {
        keychainAccessible: SecureStore.WHEN_UNLOCKED,
      });
    } catch (err) {
      console.warn(
        'Failed to securely persist auth key in SecureStore:',
        key,
        err,
      );
    }
  },
  removeItem: async (key: string) => {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch (err) {
      console.warn(
        'Failed to remove secure auth key from SecureStore:',
        key,
        err,
      );
    }
  },
};

export const getRedirectUri = () => {
  if (process.env.EXPO_PUBLIC_GOOGLE_REDIRECT_URI) {
    return process.env.EXPO_PUBLIC_GOOGLE_REDIRECT_URI;
  }
  try {
    const uri = Linking.createURL('oauth');
    if (uri && uri.trim().length > 0) return uri;
  } catch {
    // ignore during static render
  }
  return 'milestone://oauth';
};

export const authorizeOAuth = async ({
  authorizationUrl,
  redirectUri,
}: {
  authorizationUrl: string;
  redirectUri: string;
}) => {
  let targetUrl = authorizationUrl;
  let expectedReturnUrl = redirectUri;

  // Handle Expo AuthSession proxy (auth.expo.io) in development
  if (redirectUri.includes('auth.expo.io')) {
    const appReturnUrl = Linking.createURL('oauth');
    targetUrl = `${redirectUri.replace(/\/+$/, '')}/start?authUrl=${encodeURIComponent(authorizationUrl)}&returnUrl=${encodeURIComponent(appReturnUrl)}`;
    expectedReturnUrl = appReturnUrl;
  }

  const result = await WebBrowser.openAuthSessionAsync(
    targetUrl,
    expectedReturnUrl,
  );
  if (result.type !== 'success' || !result.url) {
    return null;
  }
  let code = '';
  let state = '';
  try {
    const callback = new URL(result.url);
    code = callback.searchParams.get('code') ?? '';
    state = callback.searchParams.get('state') ?? '';
  } catch {
    // Fallback for custom schemes in React Native
  }

  if (!code) {
    const codeMatch = result.url.match(/[?&#]code=([^&#]+)/);
    if (codeMatch) code = decodeURIComponent(codeMatch[1]);
  }
  if (!state) {
    const stateMatch = result.url.match(/[?&#]state=([^&#]+)/);
    if (stateMatch) state = decodeURIComponent(stateMatch[1]);
  }

  return { code, state };
};

function getGoogleTokenProxyUrl(): string | null {
  const authUrl = process.env.EXPO_PUBLIC_CONVEX_AUTH_URL;
  if (authUrl) return authUrl.replace(/\/auth\/exchange\/?$/, '/auth/google/token');
  const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;
  if (convexUrl) {
    return convexUrl.replace(/\.convex\.cloud\/?$/, '.convex.site/auth/google/token');
  }
  return null;
}

export const googleFetch: typeof fetch = async (input, init) => {
  const url =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.toString()
        : (input as Request).url;

  if (url.includes('oauth2.googleapis.com/token') && init?.body) {
    const proxyUrl = getGoogleTokenProxyUrl();
    if (proxyUrl) {
      return fetch(proxyUrl, {
        ...init,
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          ...(init.headers as Record<string, string> | undefined),
        },
      });
    }
  }

  return fetch(input, init);
};

export const googleAuthClient = new GoogleAuthClient({
  clientId: GOOGLE_CLIENT_ID,
  redirectUri: getRedirectUri(),
  scopes: ['openid', 'email', 'profile'],
  prompt: 'consent',
  accessType: 'offline',
  tokenStore: createGoogleAuthTokenStore(authStorage, 'milestone-google-auth'),
  authorize: authorizeOAuth,
  fetch: googleFetch,
});

export type OAuthProvider = 'google';

export type SessionExpiredListener = (reason?: string) => void;
const sessionExpiredListeners = new Set<SessionExpiredListener>();

export function onSessionExpired(listener: SessionExpiredListener): () => void {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

export function notifySessionExpired(reason?: string): void {
  for (const listener of sessionExpiredListeners) {
    try {
      listener(reason);
    } catch (e) {
      console.warn('Error in session expired listener:', e);
    }
  }
}

export function isSessionExpiredError(error: unknown): boolean {
  if (!error) return false;
  const message = (error as any)?.message || String(error);
  return (
    message.includes('expired') ||
    message.includes('invalid_grant') ||
    message.includes('token revoked')
  );
}

/** Gets a current provider access token for the server-side Convex token exchange. */
export async function getOAuthAccessToken(
  _provider: OAuthProvider,
): Promise<string> {
  return await googleAuthClient.getValidAccessToken();
}

export function resolveCanonicalAuthUser(
  rawUser: Record<string, any>,
  provider: SupportedAuthProvider,
): AuthUser {
  return createUnifiedAuthUser(rawUser, provider, {
    requireVerifiedEmail: false,
  });
}

export type { GoogleUser };

export * from './local';

export { AUTH_PROVIDERS } from '../constants/authConfig';
