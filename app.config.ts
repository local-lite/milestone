import { ConfigContext, ExpoConfig } from 'expo/config';

const APP_VARIANT = process.env.APP_VARIANT || 'production';
const IS_DEV = APP_VARIANT === 'development' || APP_VARIANT === 'dev';
const IS_PREVIEW = APP_VARIANT === 'preview';

const getUniqueIdentifier = (basePackage: string = 'com.ogsadmin.milestone'): string => {
  if (IS_DEV) return `${basePackage}.dev`;
  if (IS_PREVIEW) return `${basePackage}.preview`;
  return basePackage;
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
