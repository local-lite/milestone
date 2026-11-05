/**
 * Configuration for Authentication Providers.
 *
 * Set `active: true` when you want the corresponding sign-in
 * option to appear on the login screen.
 */
export const AUTH_PROVIDERS = {
  google: {
    name: 'Google',
    active: true || process.env.EXPO_PUBLIC_ENABLE_GOOGLE_AUTH === 'true',
  },
  microsoft: {
    name: 'Microsoft',
    active: false || process.env.EXPO_PUBLIC_ENABLE_MICROSOFT_AUTH === 'true',
  },
  github: {
    name: 'GitHub',
    active: false || process.env.EXPO_PUBLIC_ENABLE_GITHUB_AUTH === 'true',
  },
  demo: {
    name: 'Demo Account',
    active: true,
  },
};
