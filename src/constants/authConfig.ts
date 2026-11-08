/**
 * Configuration for Authentication Providers.
 *
 * Set `active: true` when you want the corresponding sign-in
 * option to appear on the login screen.
 */
export const AUTH_PROVIDERS = {
  local: {
    name: 'Local Account',
    active: false,
  },
  google: {
    name: 'Google',
    active: true || process.env.EXPO_PUBLIC_ENABLE_GOOGLE_AUTH === 'true',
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
