import NetInfo from '@react-native-community/netinfo';
import { ConvexClient } from 'convex/browser';
import { Directory, File, Paths } from 'expo-file-system';
import * as SQLite from 'expo-sqlite';
import { type LocalFirstClient, type RelationshipDefinition } from 'local-lite';
import { createSyncClient, defineSyncConfig } from 'local-lite/config';
import {
  ExpoFileDriver,
  createConvexStorageUploader,
} from 'local-lite/storage';
import {
  getOAuthAccessToken,
  isSessionExpiredError,
  notifySessionExpired,
  type OAuthProvider,
} from '../auth';
import { getRemoteSyncToken } from '../auth/local';
import { ensureSearchIndices } from '../services/searchService';
import { getCloudSyncEnabledSync } from '../services/settingsService';

let activeUserId: string | null = null;

export function setActiveDatabaseUser(userId: string | null): void {
  activeUserId = userId;
}

export function getActiveDatabaseUser(): string | null {
  return activeUserId;
}

function getDatabaseName(userId?: string | null): string {
  const uid = userId !== undefined ? userId : activeUserId;
  if (!uid) {
    return 'milestone_unauthenticated.db';
  }
  if (uid === 'demo-parent-001' || uid === 'demo') {
    return 'milestone_demo.db';
  }
  // Sanitize for safe filesystem filename
  const safeId = uid.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `milestone_user_${safeId}.db`;
}

const clientPromises = new Map<string, Promise<LocalFirstClient>>();

export function isCloudSyncConfigured(
  authProvider?: OAuthProvider | 'local' | 'demo' | null,
  overrideEnabled?: boolean,
): boolean {
  const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;
  const convexAuthUrl =
    process.env.EXPO_PUBLIC_CONVEX_AUTH_URL ||
    convexUrl?.replace(/\.convex\.cloud\/?$/, '.convex.site/auth/exchange');
  const userAllowed =
    overrideEnabled !== undefined ? overrideEnabled : getCloudSyncEnabledSync();
  return Boolean(
    convexUrl &&
    convexAuthUrl &&
    authProvider &&
    authProvider !== 'demo' &&
    userAllowed,
  );
}

/** Configure relationship delete behavior here; references targets the parent table's id. */
export const APP_RELATIONSHIPS: RelationshipDefinition[] = [
  {
    table: 'milestones',
    foreignKey: 'childId',
    references: 'children',
    onDelete: 'cascade',
  },
  {
    table: 'vaccines',
    foreignKey: 'childId',
    references: 'children',
    onDelete: 'cascade',
  },
  {
    table: 'medications',
    foreignKey: 'childId',
    references: 'children',
    onDelete: 'cascade',
  },
  {
    table: 'growth',
    foreignKey: 'childId',
    references: 'children',
    onDelete: 'cascade',
  },
  {
    table: 'teeth',
    foreignKey: 'childId',
    references: 'children',
    onDelete: 'cascade',
  },
  {
    table: 'visits',
    foreignKey: 'childId',
    references: 'children',
    onDelete: 'cascade',
  },
  {
    table: 'symptoms',
    foreignKey: 'childId',
    references: 'children',
    onDelete: 'cascade',
  },
  {
    table: 'family_members',
    foreignKey: 'familyId',
    references: 'families',
    onDelete: 'cascade',
  },
];

let sharedConvexClient: ConvexClient | undefined;
let sharedConvexClientUserId: string | null = null;

export function getSharedConvexClient(
  userId?: string | null,
  authProvider?: OAuthProvider | 'local' | 'demo',
): ConvexClient | undefined {
  const currentUid = userId !== undefined ? userId : getActiveDatabaseUser();

  if (sharedConvexClient && sharedConvexClientUserId === currentUid) {
    return sharedConvexClient;
  }

  if (sharedConvexClient) {
    try {
      sharedConvexClient.close();
    } catch {}
    sharedConvexClient = undefined;
    sharedConvexClientUserId = null;
  }

  if (!currentUid) {
    return undefined;
  }

  const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;
  const convexAuthUrl =
    process.env.EXPO_PUBLIC_CONVEX_AUTH_URL ||
    convexUrl?.replace(/\.convex\.cloud\/?$/, '.convex.site/auth/exchange');
  const canSync = isCloudSyncConfigured(authProvider);
  if (!canSync || !convexUrl) return undefined;

  const client = new ConvexClient(convexUrl);
  if (authProvider && authProvider !== 'demo') {
    client.setAuth(
      async ({ forceRefreshToken }) => {
        try {
          if (authProvider === 'local') {
            const remoteToken = await getRemoteSyncToken(forceRefreshToken);
            return remoteToken || (null as unknown as string);
          }

          const accessToken = await getOAuthAccessToken(authProvider);
          const requestBody = { provider: authProvider, accessToken };

          const response = await fetch(convexAuthUrl!, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody),
          });
          const result = (await response.json()) as {
            token?: string;
            error?: string;
          };
          if (!response.ok || !result.token) {
            console.warn(
              'Convex authentication failed:',
              result.error || response.statusText,
            );
            return null as unknown as string;
          }
          return result.token;
        } catch (error) {
          if (isSessionExpiredError(error)) {
            notifySessionExpired((error as Error)?.message);
          } else {
            console.warn(
              'Could not retrieve sync token for Convex:',
              (error as Error)?.message || error,
            );
          }
          return null as unknown as string;
        }
      },
      () => {},
    );
  }
  sharedConvexClient = client;
  sharedConvexClientUserId = currentUid;
  return client;
}

const mobileNetworkProvider = {
  isOnline: async (): Promise<boolean> => {
    try {
      const state = await NetInfo.fetch();
      return Boolean(state.isConnected && state.isInternetReachable !== false);
    } catch {
      return true;
    }
  },
  subscribe: (callback: (isOnline: boolean) => void): (() => void) => {
    return NetInfo.addEventListener((state) => {
      callback(
        Boolean(state.isConnected && state.isInternetReachable !== false),
      );
    });
  },
};

export function getSyncClient(
  userId?: string | null,
  authProvider?: OAuthProvider | 'local' | 'demo',
): Promise<LocalFirstClient> {
  const dbName = getDatabaseName(userId);
  let promise = clientPromises.get(dbName);

  if (!promise) {
    const canSync = isCloudSyncConfigured(authProvider);
    const convexClient = getSharedConvexClient(userId, authProvider);

    const config = defineSyncConfig({
      database: () => SQLite.openDatabaseAsync(dbName),
      tables: [
        'families',
        'family_members',
        'children',
        'milestones',
        'vaccines',
        'medications',
        'growth',
        'teeth',
        'visits',
        'symptoms',
        'doctors',
      ],
      relationships: APP_RELATIONSHIPS,
      autoSchema: true,
      touchUpdatedAt: 'updatedAt',
      localOnly: !canSync,
      autoStart: canSync,
      autoPauseOnBackground: false,
      network: mobileNetworkProvider,
      requestTimeoutMs: 15000,
      logger: {
        error: (message: string, ...args: unknown[]) => {
          console.warn('[local-lite]', message, ...args);
        },
        warn: (message: string, ...args: unknown[]) => {
          console.warn('[local-lite]', message, ...args);
        },
      },
      convex: convexClient
        ? {
            client: convexClient,
            pushMutation: 'sync:pushBatch',
            pullQuery: 'sync:pullDeltas',
            updatedAtColumn: 'updatedAt',
            deletedColumn: 'deleted',
          }
        : undefined,
      jsonColumns: {
        children: ['allergies'],
        medications: ['doseHistory'],
      },
    });

    const createdPromise = createSyncClient(config)
      .then(async (client) => {
        client.storage.setDriver(
          new ExpoFileDriver({ File, Directory, Paths }),
        );
        if (convexClient) {
          client.storage.setUploader(
            createConvexStorageUploader(convexClient, {
              uploadMutation: 'files:generateUploadUrl',
              getUrlQuery: 'files:getUrl',
              deleteMutation: 'files:deleteFile',
            }),
          );
        }
        void ensureSearchIndices(client);
        return client;
      })
      .catch((err: unknown) => {
        clientPromises.delete(dbName);
        throw err;
      });

    clientPromises.set(dbName, createdPromise);
    return createdPromise;
  }

  return promise;
}

export function resetSyncClientCache(userId?: string | null): void {
  if (sharedConvexClient) {
    try {
      sharedConvexClient.close();
    } catch {}
    sharedConvexClient = undefined;
    sharedConvexClientUserId = null;
  }
  if (userId !== undefined) {
    const dbName = getDatabaseName(userId);
    clientPromises.delete(dbName);
  } else {
    clientPromises.clear();
  }
}

/** Stops this account's background sync before logout and removes its client cache. */
export async function stopSyncClient(userId: string): Promise<void> {
  const dbName = getDatabaseName(userId);
  const clientPromise = clientPromises.get(dbName);
  if (!clientPromise) return;

  clientPromises.delete(dbName);
  try {
    const client = await clientPromise;
    await Promise.race([
      client.close(),
      new Promise((resolve) => setTimeout(resolve, 800)),
    ]);
  } catch (err) {
    console.warn('Error closing sync client:', err);
  }
}
