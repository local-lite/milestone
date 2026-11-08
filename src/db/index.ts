import { ConvexClient } from "convex/browser";
import * as SQLite from "expo-sqlite";
import type { RelationshipDefinition } from "local-lite";
import {
  createSyncClient,
  defineSyncConfig,
  LocalFirstClient,
} from "local-lite";
import {
  getOAuthAccessToken,
  isSessionExpiredError,
  notifySessionExpired,
  type OAuthProvider,
} from "../auth";
import { getLocalAuthSession } from "../auth/local";
import { getCloudSyncEnabledSync } from "../services/settingsService";

export const DEFAULT_DB_NAME = "milestone.db";

let activeUserId: string | null = null;

export function setActiveDatabaseUser(userId: string | null): void {
  activeUserId = userId;
}

export function getActiveDatabaseUser(): string | null {
  return activeUserId;
}

export function getDatabaseName(userId?: string | null): string {
  const uid = userId !== undefined ? userId : activeUserId;
  if (!uid) {
    return "milestone_unauthenticated.db";
  }
  if (uid === "demo-parent-001" || uid === "demo") {
    return "milestone_demo.db";
  }
  // Sanitize for safe filesystem filename
  const safeId = uid.replace(/[^a-zA-Z0-9_-]/g, "_");
  return `milestone_user_${safeId}.db`;
}

const clientPromises = new Map<string, Promise<LocalFirstClient>>();

export function isCloudSyncConfigured(
  authProvider?: OAuthProvider | "local" | "demo" | null,
  overrideEnabled?: boolean,
): boolean {
  const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;
  const convexAuthUrl =
    process.env.EXPO_PUBLIC_CONVEX_AUTH_URL ||
    convexUrl?.replace(/\.convex\.cloud\/?$/, ".convex.site/auth/exchange");
  const userAllowed =
    overrideEnabled !== undefined ? overrideEnabled : getCloudSyncEnabledSync();
  return Boolean(
    convexUrl &&
    convexAuthUrl &&
    authProvider &&
    authProvider !== "demo" &&
    userAllowed,
  );
}

/** Configure relationship delete behavior here; references targets the parent table's id. */
export const APP_RELATIONSHIPS: RelationshipDefinition[] = [
  {
    table: "milestones",
    foreignKey: "childId",
    references: "children",
    onDelete: "cascade",
  },
  {
    table: "vaccines",
    foreignKey: "childId",
    references: "children",
    onDelete: "cascade",
  },
  {
    table: "medications",
    foreignKey: "childId",
    references: "children",
    onDelete: "cascade",
  },
  {
    table: "growth",
    foreignKey: "childId",
    references: "children",
    onDelete: "cascade",
  },
  {
    table: "teeth",
    foreignKey: "childId",
    references: "children",
    onDelete: "cascade",
  },
  {
    table: "visits",
    foreignKey: "childId",
    references: "children",
    onDelete: "cascade",
  },
  {
    table: "symptoms",
    foreignKey: "childId",
    references: "children",
    onDelete: "cascade",
  },
];

let sharedConvexClient: ConvexClient | undefined;
let sharedConvexClientUserId: string | null = null;

export function getSharedConvexClient(
  userId?: string | null,
  authProvider?: OAuthProvider | "local" | "demo",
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
    convexUrl?.replace(/\.convex\.cloud\/?$/, ".convex.site/auth/exchange");
  const canSync = isCloudSyncConfigured(authProvider);
  if (!canSync || !convexUrl) return undefined;

  const client = new ConvexClient(convexUrl);
  if (authProvider && authProvider !== "demo") {
    client.setAuth(
      async () => {
        try {
          let requestBody: Record<string, unknown>;
          if (authProvider === "local") {
            const session = await getLocalAuthSession();
            if (!session?.refreshToken) {
              throw new Error(
                "Local session refresh token not found in secure storage.",
              );
            }
            requestBody = {
              provider: "local",
              action: "refresh",
              refreshToken: session.refreshToken,
            };
          } else {
            const accessToken = await getOAuthAccessToken(authProvider);
            requestBody = { provider: authProvider, accessToken };
          }

          const response = await fetch(convexAuthUrl!, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(requestBody),
          });
          const result = (await response.json()) as {
            token?: string;
            error?: string;
          };
          if (!response.ok || !result.token) {
            throw new Error(result.error || "Convex authentication failed.");
          }
          return result.token;
        } catch (error) {
          if (isSessionExpiredError(error)) {
            notifySessionExpired((error as Error)?.message);
            return null as unknown as string;
          }
          throw error;
        }
      },
      () => {},
    );
  }
  sharedConvexClient = client;
  sharedConvexClientUserId = currentUid;
  return client;
}

export function getSyncClient(
  userId?: string | null,
  authProvider?: OAuthProvider | "local" | "demo",
): Promise<LocalFirstClient> {
  const dbName = getDatabaseName(userId);
  let promise = clientPromises.get(dbName);

  if (!promise) {
    const canSync = isCloudSyncConfigured(authProvider);
    const convexClient = getSharedConvexClient(userId, authProvider);

    const config = defineSyncConfig({
      database: () => SQLite.openDatabaseAsync(dbName),
      tables: [
        "children",
        "milestones",
        "vaccines",
        "medications",
        "growth",
        "teeth",
        "visits",
        "symptoms",
        "doctors",
      ],
      relationships: APP_RELATIONSHIPS,
      autoSchema: true,
      localOnly: !canSync,
      autoStart: canSync,
      // Avoid local-lite's dynamic `require('react-native')` AppState probe,
      // which Metro cannot resolve from this bundled client.
      autoPauseOnBackground: false,
      convex: convexClient
        ? {
            client: convexClient,
            pushMutation: "sync:pushBatch",
            pullQuery: "sync:pullDeltas",
            updatedAtColumn: "updatedAt",
            deletedColumn: "deleted",
          }
        : undefined,
      jsonColumns: {
        children: ["allergies"],
        medications: ["doseHistory"],
      },
    });

    promise = createSyncClient(config).catch((err) => {
      clientPromises.delete(dbName);
      throw err;
    });

    clientPromises.set(dbName, promise);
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
    console.warn("Error closing sync client:", err);
  }
}
