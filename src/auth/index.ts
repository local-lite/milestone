import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import AsyncStorage from 'expo-sqlite/kv-store';
import {
  GoogleAuthClient,
  createGoogleAuthTokenStore,
  type GoogleUser,
} from 'local-lite/auth';

WebBrowser.maybeCompleteAuthSession();

export const GOOGLE_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ||
  '612502220194-milestone-demo.apps.googleusercontent.com';

const storage = {
  getItem: async (key: string) => {
    try {
      const val = await AsyncStorage.getItem(key);
      return val ? JSON.parse(val) : null;
    } catch {
      return null;
    }
  },
  setItem: async (key: string, value: unknown) => {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.warn('Failed to persist auth key:', key, err);
    }
  },
  removeItem: async (key: string) => {
    try {
      await AsyncStorage.removeItem(key);
    } catch (err) {
      console.warn('Failed to remove auth key:', key, err);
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

export const googleAuthClient = new GoogleAuthClient({
  clientId: GOOGLE_CLIENT_ID,
  redirectUri: getRedirectUri(),
  scopes: ['openid', 'email', 'profile'],
  tokenStore: createGoogleAuthTokenStore(storage, 'kinder-milestone-auth'),
  authorize: async ({ authorizationUrl, redirectUri }) => {
    const result = await WebBrowser.openAuthSessionAsync(authorizationUrl, redirectUri);
    if (result.type !== 'success' || !result.url) {
      return null;
    }
    const callback = new URL(result.url);
    return {
      code: callback.searchParams.get('code') ?? '',
      state: callback.searchParams.get('state') ?? '',
    };
  },
});

export type { GoogleUser };
