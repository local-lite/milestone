import type { ConfigContext, ExpoConfig } from 'expo/config';
import pkg from './package.json' with { type: 'json' };

const APP_VARIANT = process.env.APP_VARIANT || 'production';
const IS_DEV = APP_VARIANT === 'development' || APP_VARIANT === 'dev';
const IS_PREVIEW = APP_VARIANT === 'preview';

const getUniqueIdentifier = (
  basePackage: string = 'com.ogsadmin.milestone',
): string => {
  if (IS_DEV) return `${basePackage}.dev`;
  if (IS_PREVIEW) return `${basePackage}.preview`;
  return basePackage;
};

const getAppName = (baseName: string = 'Milestone'): string => {
  if (IS_DEV) return `${baseName} Dev`;
  return baseName;
};

const APP_VERSION = pkg.version;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: getAppName(),
  slug: 'milestone',
  scheme: 'milestone',
  version: APP_VERSION,
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  userInterfaceStyle: 'automatic',
  ios: {
    ...config.ios,
    bundleIdentifier: getUniqueIdentifier(),
    icon: './assets/expo.icon',
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    ...config.android,
    package: getUniqueIdentifier(),
    adaptiveIcon: {
      backgroundColor: '#074FBB',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    ...config.web,
    output: 'static',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    [
      'expo-router',
      {
        apiRoutes: true,
      },
    ],
    [
      'expo-splash-screen',
      {
        backgroundColor: '#208AEF',
        image: './assets/images/splash-icon.png',
        imageWidth: 76,
      },
    ],
    'expo-sqlite',
    'expo-sharing',
    'expo-secure-store',
    [
      'expo-image-picker',
      {
        photosPermission:
          'Allow Milestone to access your photos so you can set a profile picture for your child.',
      },
    ],
    [
      'expo-notifications',
      {
        icon: './assets/images/icon.png',
        color: '#208AEF',
        sounds: ['./assets/sounds/nudge.wav'],
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          enableMinifyInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
          useLegacyPackaging: true,
        },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    ...config.extra,
    router: {
      apiRoutes: true,
      asyncRoutes: {
        web: true,
      },
    },
    eas: {
      projectId: '1c037225-baa0-4804-9098-0e3320383df9',
    },
    owner: 'georgechitechi',
  },
});
