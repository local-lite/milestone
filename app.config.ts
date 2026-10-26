import { ConfigContext, ExpoConfig } from 'expo/config';

const APP_VARIANT = process.env.APP_VARIANT || 'production';
const IS_DEV = APP_VARIANT === 'development' || APP_VARIANT === 'dev';
const IS_PREVIEW = APP_VARIANT === 'preview';

const getUniqueIdentifier = (): string => {
  if (IS_DEV) return 'com.ogsadmin.milestone.dev';
  if (IS_PREVIEW) return 'com.ogsadmin.milestone.preview';
  return 'com.ogsadmin.milestone';
};

const getAppName = (baseName: string = 'Milestone'): string => {
  if (IS_DEV) return `${baseName} Dev`;
  if (IS_PREVIEW) return `${baseName} Preview`;
  return baseName;
};

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: getAppName(config.name || 'Milestone'),
  slug: config.slug || 'milestone',
  android: {
    ...config.android,
    package: getUniqueIdentifier(),
  },
  ios: {
    ...config.ios,
    bundleIdentifier: getUniqueIdentifier(),
  },
});
