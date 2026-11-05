import * as Linking from 'expo-linking';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import {
  GitHubAuthClient,
  GoogleAuthClient,
  MicrosoftAuthClient,
  createGitHubAuthTokenStore,
  createGoogleAuthTokenStore,
  createMicrosoftAuthTokenStore,
  type GitHubUser,
  type GoogleUser,
  type MicrosoftUser,
} from 'local-lite/auth';

WebBrowser.maybeCompleteAuthSession();

export const GOOGLE_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ||
  '612502220194-milestone-demo.apps.googleusercontent.com';

export const MICROSOFT_CLIENT_ID =
  process.env.EXPO_PUBLIC_MICROSOFT_CLIENT_ID ||
  'milestone-demo-microsoft-client-id';

export const GITHUB_CLIENT_ID =
  process.env.EXPO_PUBLIC_GITHUB_CLIENT_ID ||
  'milestone-demo-github-client-id';

const storage = {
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
      console.warn('Failed to securely persist auth key in SecureStore:', key, err);
    }
  },
  removeItem: async (key: string) => {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch (err) {
      console.warn('Failed to remove secure auth key from SecureStore:', key, err);
    }
  },
};

const getRedirectUri = () => {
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

const authorizeOAuth = async ({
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

  const result = await WebBrowser.openAuthSessionAsync(targetUrl, expectedReturnUrl);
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

export const GOOGLE_CLIENT_SECRET =
  process.env.EXPO_PUBLIC_GOOGLE_CLIENT_SECRET;

const googleFetch: typeof fetch = async (input, init) => {
  const url =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.toString()
        : (input as Request).url;

  const clientSecret = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_SECRET;

  if (
    url.includes('oauth2.googleapis.com/token') &&
    clientSecret &&
    init?.body
  ) {
    const params = new URLSearchParams(typeof init.body === 'string' ? init.body : '');
    if (!params.has('client_secret')) {
      params.append('client_secret', clientSecret);
      init = {
        ...init,
        body: params.toString(),
      };
    }
  }

  return fetch(input, init);
};

export const googleAuthClient = new GoogleAuthClient({
  clientId: GOOGLE_CLIENT_ID,
  redirectUri: getRedirectUri(),
  scopes: [
    'openid',
    'email',
    'profile',
    'https://www.googleapis.com/auth/drive.file',
  ],
  prompt: 'consent',
  accessType: 'offline',
  tokenStore: createGoogleAuthTokenStore(storage, 'milestone-google-auth'),
  authorize: authorizeOAuth,
  fetch: googleFetch,
});

export const microsoftAuthClient = new MicrosoftAuthClient({
  clientId: MICROSOFT_CLIENT_ID,
  redirectUri: getRedirectUri(),
  scopes: ['openid', 'profile', 'email', 'User.Read', 'Files.ReadWrite.AppFolder'],
  tokenStore: createMicrosoftAuthTokenStore(storage, 'milestone-ms-auth'),
  authorize: authorizeOAuth,
});

export const oneDriveAuthClient = microsoftAuthClient;

export const gitHubAuthClient = new GitHubAuthClient({
  clientId: GITHUB_CLIENT_ID,
  clientSecret: process.env.EXPO_PUBLIC_GITHUB_CLIENT_SECRET,
  tokenExchangeUrl: process.env.EXPO_PUBLIC_GITHUB_TOKEN_EXCHANGE_URL,
  redirectUri: getRedirectUri(),
  scopes: ['read:user', 'user:email'],
  tokenStore: createGitHubAuthTokenStore(storage, 'milestone-gh-auth'),
  authorize: authorizeOAuth,
});

export type OAuthProvider = 'google' | 'microsoft' | 'github';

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
    message.includes('Please sign in') ||
    message.includes('No Google account signed in') ||
    message.includes('No Microsoft account signed in') ||
    message.includes('invalid_grant')
  );
}

/** Gets a current provider access token for the server-side Convex token exchange. */
export async function getOAuthAccessToken(provider: OAuthProvider): Promise<string> {
  try {
    switch (provider) {
      case 'google':
        return await googleAuthClient.getValidAccessToken();
      case 'microsoft':
        return await microsoftAuthClient.getValidAccessToken();
      case 'github':
        return await gitHubAuthClient.getValidAccessToken();
    }
  } catch (error) {
    if (isSessionExpiredError(error)) {
      notifySessionExpired((error as Error)?.message);
    }
    throw error;
  }
}

export type { GitHubUser, GoogleUser, MicrosoftUser };


export { AUTH_PROVIDERS } from '../constants/authConfig';
